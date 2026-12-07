// Host feedback (reviews, step 6, 2026-12-07): a guest's private rating of the evening for the host.
// 1–5 stars, fixed "what stood out" tags, a private note and a private comment on the evening. One per
// guest per event, editable while the review window is open.
//
// Who writes it: the same people as event reviews (a confirmed guest who came, or crew who worked a
// shift, verified, within 30 days of the end), minus anyone who can read it.
// Who reads it: only the event's guest-list managers (canReadHostFeedback): its creator and people
// with "See and manage guests" on the host circle. Platform admins don't (Tim, 2026-12-07), nor do
// the admins of artist circles on the bill, delegated edit rights or not. The one getter is
// getHostFeedbackForEvent; nothing else reads this collection.

import { ObjectId } from "mongodb";
import { HostFeedbacks } from "./db";
import { isAuthorized } from "@/lib/auth/auth";
import { features } from "./constants";
import { getEventAttendance } from "./event-reviews";
import { hostFeedbackTagSchema, type HostFeedbackTag } from "@/models/models";

HostFeedbacks?.createIndex({ eventId: 1, authorDid: 1 }, { unique: true });

export const HOST_FEEDBACK_TEXT_MAX = 1000;
export const HOST_FEEDBACK_NEEDS_RATING = "Choose from 1 to 5 stars.";
export const HOST_FEEDBACK_NOT_FOR_HOSTS = "Organisers of this event can't give it feedback.";

/**
 * Whether this person may read an event's host feedback: its creator, or someone with "See and manage
 * guests" on the host circle. No platform-admin bypass (unlike canSeeEventGuests).
 */
export const canReadHostFeedback = async (
    event: { createdBy?: string; circleId?: string },
    viewerDid?: string | null,
): Promise<boolean> => {
    if (!viewerDid) return false;
    if (event.createdBy && event.createdBy === viewerDid) return true;
    if (!event.circleId || !ObjectId.isValid(String(event.circleId))) return false;
    return isAuthorized(viewerDid, String(event.circleId), features.events.guests);
};

export type MyHostFeedback = {
    rating: number;
    tags: HostFeedbackTag[];
    note?: string;
    eveningComment?: string;
};

export type HostFeedbackEligibility =
    | { eligible: true; closesAt: Date; hostCircleId: string }
    | { eligible: false; reason: string };

export const getHostFeedbackEligibility = async (
    eventId: string,
    viewerDid: string | undefined,
    now: Date = new Date(),
): Promise<HostFeedbackEligibility> => {
    const attendance = await getEventAttendance(eventId, viewerDid, now);
    if (!attendance.ok) return { eligible: false, reason: attendance.reason };
    if (await canReadHostFeedback(attendance.event, viewerDid)) {
        return { eligible: false, reason: HOST_FEEDBACK_NOT_FOR_HOSTS };
    }
    return { eligible: true, closesAt: attendance.closesAt, hostCircleId: String(attendance.event.circleId) };
};

// The viewer's own feedback for this event (owner-only read).
export const getMyHostFeedback = async (eventId: string, authorDid: string): Promise<MyHostFeedback | null> => {
    const doc = await HostFeedbacks.findOne(
        { eventId: String(eventId), authorDid },
        { projection: { rating: 1, tags: 1, note: 1, eveningComment: 1 } },
    );
    if (!doc) return null;
    return {
        rating: doc.rating,
        tags: doc.tags ?? [],
        ...(doc.note ? { note: doc.note } : {}),
        ...(doc.eveningComment ? { eveningComment: doc.eveningComment } : {}),
    };
};

export type SaveHostFeedbackInput = {
    rating: number;
    tags?: string[];
    note?: string;
    eveningComment?: string;
};

export const saveHostFeedback = async (
    eventId: string,
    authorDid: string,
    input: SaveHostFeedbackInput,
    now: Date = new Date(),
): Promise<{ ok: true } | { ok: false; message: string }> => {
    const rating = Number(input?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5)
        return { ok: false, message: HOST_FEEDBACK_NEEDS_RATING };
    const tags: HostFeedbackTag[] = [];
    for (const tag of input?.tags ?? []) {
        const parsed = hostFeedbackTagSchema.safeParse(tag);
        if (!parsed.success) return { ok: false, message: "Unknown tag" };
        if (!tags.includes(parsed.data)) tags.push(parsed.data);
    }
    const note = typeof input?.note === "string" ? input.note.trim() : "";
    const eveningComment = typeof input?.eveningComment === "string" ? input.eveningComment.trim() : "";
    if (note.length > HOST_FEEDBACK_TEXT_MAX || eveningComment.length > HOST_FEEDBACK_TEXT_MAX) {
        return { ok: false, message: `Each text can be up to ${HOST_FEEDBACK_TEXT_MAX} characters.` };
    }

    const eligibility = await getHostFeedbackEligibility(eventId, authorDid, now);
    if (!eligibility.eligible) return { ok: false, message: eligibility.reason };

    const unset: Record<string, ""> = {};
    if (!note) unset.note = "";
    if (!eveningComment) unset.eveningComment = "";
    await HostFeedbacks.updateOne(
        { eventId: String(eventId), authorDid },
        {
            $set: {
                hostCircleId: eligibility.hostCircleId,
                rating,
                tags,
                ...(note ? { note } : {}),
                ...(eveningComment ? { eveningComment } : {}),
                updatedAt: now,
            },
            $setOnInsert: { createdAt: now },
            ...(Object.keys(unset).length ? { $unset: unset } : {}),
        } as any,
        { upsert: true },
    );
    return { ok: true };
};

export type HostFeedbackEntry = {
    rating: number;
    tags: HostFeedbackTag[];
    note?: string;
    eveningComment?: string;
    createdAt: Date;
};

export type HostFeedbackForEvent = {
    count: number;
    averageRating: number | null;
    tagCounts: Partial<Record<HostFeedbackTag, number>>;
    // Without their authors.
    entries: HostFeedbackEntry[];
};

/**
 * The one reader of host feedback. Null unless the viewer may read it (canReadHostFeedback). Entries
 * come without their authors.
 */
export const getHostFeedbackForEvent = async (
    event: { _id?: unknown; createdBy?: string; circleId?: string },
    viewerDid?: string | null,
): Promise<HostFeedbackForEvent | null> => {
    if (!event?._id || !(await canReadHostFeedback(event, viewerDid))) return null;
    const docs = await HostFeedbacks.find(
        { eventId: String(event._id) },
        { projection: { rating: 1, tags: 1, note: 1, eveningComment: 1, createdAt: 1 } },
    )
        .sort({ createdAt: -1 })
        .toArray();
    const tagCounts: Partial<Record<HostFeedbackTag, number>> = {};
    for (const doc of docs) for (const tag of doc.tags ?? []) tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
    const total = docs.reduce((sum, doc) => sum + (doc.rating ?? 0), 0);
    return {
        count: docs.length,
        averageRating: docs.length ? Math.round((total / docs.length) * 10) / 10 : null,
        tagCounts,
        entries: docs.map((doc) => ({
            rating: doc.rating,
            tags: doc.tags ?? [],
            ...(doc.note ? { note: doc.note } : {}),
            ...(doc.eveningComment ? { eveningComment: doc.eveningComment } : {}),
            createdAt: doc.createdAt,
        })),
    };
};

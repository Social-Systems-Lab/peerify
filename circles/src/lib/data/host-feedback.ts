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
import { REVIEW_WINDOW_DAYS } from "@/lib/reviews/review-display";
import { HOST_FEEDBACK_TAGS, hostFeedbackTagSchema, type HostFeedbackTag } from "@/models/models";

// Release rule (Tim, 2026-12-07): the organisers see the feedback (average, tag counts and entries)
// only once HOST_FEEDBACK_RELEASE_COUNT guests have responded or the review window has closed,
// whichever comes first, so a single guest's rating can't be singled out early.
export const HOST_FEEDBACK_RELEASE_COUNT = 3;
export const HOST_FEEDBACK_NOT_RELEASED_TEXT =
    "Feedback appears after 3 guests have responded or when the review window closes.";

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
};

export type HostFeedbackForEvent =
    | ({ released: true } & HostFeedbackSummary)
    // Nothing about the feedback before release: not even how many have responded.
    | { released: false };

export type HostFeedbackSummary = {
    count: number;
    averageRating: number | null;
    tagCounts: Partial<Record<HostFeedbackTag, number>>;
    // Without their authors.
    entries: HostFeedbackEntry[];
};

/**
 * The one reader of host feedback. Null unless the viewer may read it (canReadHostFeedback). Entries
 * come without their authors or any timestamp, sorted by stars (compareEntries).
 */
export const getHostFeedbackForEvent = async (
    event: { _id?: unknown; createdBy?: string; circleId?: string; endAt?: Date | string | null },
    viewerDid?: string | null,
    now: Date = new Date(),
): Promise<HostFeedbackForEvent | null> => {
    if (!event?._id || !(await canReadHostFeedback(event, viewerDid))) return null;
    const docs = await HostFeedbacks.find(
        { eventId: String(event._id) },
        { projection: { rating: 1, tags: 1, note: 1, eveningComment: 1 } },
    ).toArray();
    const end = event.endAt ? new Date(event.endAt).getTime() : NaN;
    const windowClosed = Number.isFinite(end) && now.getTime() >= end + REVIEW_WINDOW_DAYS * 24 * 60 * 60 * 1000;
    if (docs.length < HOST_FEEDBACK_RELEASE_COUNT && !windowClosed) return { released: false };
    // Tag counts in the fixed tag order, not the order the feedback came in.
    const tagCounts: Partial<Record<HostFeedbackTag, number>> = {};
    for (const tag of HOST_FEEDBACK_TAGS) {
        const count = docs.filter((doc) => (doc.tags ?? []).includes(tag)).length;
        if (count) tagCounts[tag] = count;
    }
    const total = docs.reduce((sum, doc) => sum + (doc.rating ?? 0), 0);
    const entries: HostFeedbackEntry[] = docs.map((doc) => ({
        rating: doc.rating,
        tags: HOST_FEEDBACK_TAGS.filter((tag) => (doc.tags ?? []).includes(tag)),
        ...(doc.note ? { note: doc.note } : {}),
        ...(doc.eveningComment ? { eveningComment: doc.eveningComment } : {}),
    }));
    entries.sort(compareEntries);
    return {
        released: true,
        count: docs.length,
        averageRating: docs.length ? Math.round((total / docs.length) * 10) / 10 : null,
        tagCounts,
        entries,
    };
};

// Entries order (Tim, 2026-12-07): by stars, highest first, never by time, so the order can't hint at
// who wrote what. Ties go by content (more tags first, then the texts alphabetically), which says
// nothing about when or by whom an entry was written. No timestamps leave the server.
const compareEntries = (a: HostFeedbackEntry, b: HostFeedbackEntry): number =>
    b.rating - a.rating ||
    b.tags.length - a.tags.length ||
    (a.eveningComment ?? "").localeCompare(b.eveningComment ?? "") ||
    (a.note ?? "").localeCompare(b.note ?? "") ||
    a.tags.join().localeCompare(b.tags.join());

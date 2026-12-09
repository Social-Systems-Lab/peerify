// "Review this show" prompts (reviews, step 11, 2026-12-08). Run hourly by the event-review-prompts cron
// route (scripts/cron). For each one-off open event that ended 24–48 hours ago and hasn't been prompted:
// - guests who came and crew who worked it, who may review it now (getEventReviewEligibility: verified,
//   an artist on the bill they may review) and haven't reviewed it yet, get "How was ⟨event⟩? Review
//   this show" (event_review_prompt);
// - if guests said they're going but the organisers confirmed nobody, nobody can review it (only
//   confirmed guests count as having come), so the organisers get "Tick who came to ⟨event⟩ so they can
//   review the show" instead (event_attendance_prompt, G9). Organisers: the event's creator and people
//   with "See and manage guests" on the host circle (canReadHostFeedback).
// Each event is claimed first by setting reviewPromptSentAt atomically, so overlapping or repeated runs
// never prompt a show twice. Payloads carry the host circle, the event id and its name only.
//
// A guest ticked as attended after the show has ended (and while reviews are open) gets the prompt
// right then (promptGuestAfterAttendanceTick, Tim 2026-12-08). Each guest is prompted at most once,
// by whichever comes first: their confirmation entry's reviewPromptedAt is set atomically before
// notifying. Crew aren't on the guest list; the event claim alone covers them.

import { ObjectId } from "mongodb";
import { EventRsvps, Events, Members, Reviews, Tasks } from "./db";
import { getEventReviewEligibility } from "./event-reviews";
import { canReadHostFeedback } from "./host-feedback";
import { getCircleById } from "./circle";
import { eventHasEnded } from "@/lib/events/guest-attendance";
import { REVIEW_WINDOW_DAYS } from "@/lib/reviews/review-display";
import { sendNotifications } from "./notifications";
import { sanitizeObjectForJSON } from "@/lib/utils/sanitize";

const HOUR_MS = 60 * 60 * 1000;
export const REVIEW_PROMPT_WINDOW_NEWEST_MS = 24 * HOUR_MS;
export const REVIEW_PROMPT_WINDOW_OLDEST_MS = 48 * HOUR_MS;

type PromptEvent = {
    _id: ObjectId;
    circleId: string;
    title?: string;
    createdBy?: string;
    recurrence?: unknown;
    stage?: string;
    endAt: Date;
    reviewPromptSentAt?: Date;
    guestConfirmations?: { userDid: string; attendance?: string; reviewPromptedAt?: Date }[];
};

export type ReviewPromptRunOptions = { now?: Date; dryRun?: boolean };

// Counts only: the route returns this as is.
export type ReviewPromptRunStats = {
    dryRun: boolean;
    windowFrom: string;
    windowTo: string;
    events: number;
    promptedEvents: number;
    reviewPrompts: number;
    attendancePrompts: number;
};

// Guests who came (confirmed, not a no-show) and crew who worked a shift (confirmed, not absent).
const attendeeDids = async (event: PromptEvent): Promise<string[]> => {
    const guests = (event.guestConfirmations ?? []).filter((c) => c.attendance !== "no_show").map((c) => c.userDid);
    const shifts = await Tasks.find({ eventId: String(event._id), taskType: "shift" } as any, {
        projection: { participants: 1 },
    }).toArray();
    const crew = shifts.flatMap((task) =>
        (task.participants ?? [])
            .filter((p) => p.verifiedAt && p.attendanceStatus !== "did_not_attend")
            .map((p) => p.userDid),
    );
    return Array.from(new Set([...guests, ...crew].filter((did): did is string => !!did)));
};

const reviewPromptRecipients = async (event: PromptEvent, now: Date): Promise<string[]> => {
    const eventId = String(event._id);
    const recipients: string[] = [];
    // Guests already prompted (ticked as attended after the show) aren't counted again.
    const prompted = new Set((event.guestConfirmations ?? []).filter((c) => c.reviewPromptedAt).map((c) => c.userDid));
    for (const did of await attendeeDids(event)) {
        if (prompted.has(did)) continue;
        if (await Reviews.findOne({ eventId, authorDid: did } as any, { projection: { _id: 1 } })) continue;
        const eligibility = await getEventReviewEligibility(eventId, did, now);
        if (eligibility.eligible) recipients.push(did);
    }
    return recipients;
};

// G9: "going" guests, nobody confirmed. The organisers who can tick who came.
const attendancePromptRecipients = async (event: PromptEvent): Promise<string[]> => {
    if ((event.guestConfirmations ?? []).length > 0) return [];
    const going = await EventRsvps.findOne({ eventId: String(event._id), status: "going" } as any, {
        projection: { _id: 1 },
    });
    if (!going) return [];
    const members = await Members.find({ circleId: String(event.circleId) } as any, {
        projection: { userDid: 1 },
    }).toArray();
    const candidates = Array.from(
        new Set([event.createdBy, ...members.map((m) => m.userDid)].filter((did): did is string => !!did)),
    );
    const organisers: string[] = [];
    for (const did of candidates) {
        if (await canReadHostFeedback(event, did)) organisers.push(did);
    }
    return organisers;
};

// Claim one guest's prompt: sets reviewPromptedAt on their confirmation entry if it isn't set yet.
const claimGuestPrompt = async (eventId: ObjectId, guestDid: string, now: Date): Promise<boolean> => {
    const result = await Events.updateOne(
        {
            _id: eventId,
            guestConfirmations: { $elemMatch: { userDid: guestDid, reviewPromptedAt: { $exists: false } } },
        } as any,
        { $set: { "guestConfirmations.$.reviewPromptedAt": now } } as any,
    );
    return result.modifiedCount > 0;
};

// Of these reviewers, the ones to notify now: guests whose prompt this call claimed, and crew who
// aren't on the guest list.
const claimReviewers = async (event: PromptEvent, dids: string[], now: Date): Promise<string[]> => {
    const guests = new Set((event.guestConfirmations ?? []).map((c) => c.userDid));
    const claimed: string[] = [];
    for (const did of dids) {
        if (!guests.has(did) || (await claimGuestPrompt(event._id, did, now))) claimed.push(did);
    }
    return claimed;
};

const notifyEvent = async (
    type: "event_review_prompt" | "event_attendance_prompt",
    event: PromptEvent,
    dids: string[],
) => {
    if (!dids.length) return false;
    const circle = await getCircleById(String(event.circleId));
    if (!circle) return false;
    await sendNotifications(
        type,
        dids.map((did) => ({ did })),
        sanitizeObjectForJSON({ circle, eventId: String(event._id), eventName: event.title }),
    );
    return true;
};

/**
 * An organiser ticked this guest as attended. If the show has ended, reviews are still open, and the
 * guest may review it, hasn't, and was never prompted, send them "Review this show" now. Returns
 * whether it did. Never throws.
 */
export const promptGuestAfterAttendanceTick = async (
    eventId: string,
    guestDid: string,
    now: Date = new Date(),
): Promise<boolean> => {
    try {
        if (!ObjectId.isValid(String(eventId)) || String(eventId).includes("_")) return false;
        const event = (await Events.findOne({ _id: new ObjectId(String(eventId)) } as any, {
            projection: { circleId: 1, title: 1, recurrence: 1, startAt: 1, endAt: 1, guestConfirmations: 1 },
        })) as unknown as PromptEvent | null;
        if (!event || !eventHasEnded(event, now)) return false;
        const entry = (event.guestConfirmations ?? []).find((c) => c.userDid === guestDid);
        if (!entry || entry.attendance === "no_show" || entry.reviewPromptedAt) return false;
        if (
            await Reviews.findOne({ eventId: String(event._id), authorDid: guestDid } as any, {
                projection: { _id: 1 },
            })
        )
            return false;
        if (!(await getEventReviewEligibility(String(event._id), guestDid, now)).eligible) return false;
        if (!(await claimGuestPrompt(event._id, guestDid, now))) return false;
        return await notifyEvent("event_review_prompt", event, [guestDid]);
    } catch (error) {
        console.error(`Error prompting a ticked guest for event ${eventId}:`, error);
        return false;
    }
};

export const MANUAL_REVIEW_PROMPT_UNAVAILABLE =
    "Guests can be asked to review only after the show, while reviews are open.";
export const MANUAL_REVIEW_PROMPT_ALREADY_SENT = "Guests have already been asked to review this show.";
export const MANUAL_REVIEW_PROMPT_NOBODY = "There's nobody to ask: everyone who came has been asked or has reviewed.";

// For the guest list (organisers only; the caller checks). Absent: the show hasn't ended, reviews have
// closed, or it can't be reviewed (repeating, not open).
export type ManualReviewPromptState = { sentAt?: Date; recipients: number };

const loadManualPromptEvent = async (eventId: string, now: Date): Promise<PromptEvent | null> => {
    if (!ObjectId.isValid(String(eventId)) || String(eventId).includes("_")) return null;
    const event = (await Events.findOne({ _id: new ObjectId(String(eventId)) } as any, {
        projection: {
            circleId: 1,
            title: 1,
            stage: 1,
            recurrence: 1,
            startAt: 1,
            endAt: 1,
            reviewPromptSentAt: 1,
            guestConfirmations: 1,
        },
    })) as unknown as PromptEvent | null;
    if (!event || event.stage !== "open" || event.recurrence || !event.endAt) return null;
    if (!eventHasEnded(event, now)) return null;
    const closesAt = new Date(event.endAt).getTime() + REVIEW_WINDOW_DAYS * 24 * HOUR_MS;
    return now.getTime() < closesAt ? event : null;
};

export const getManualReviewPromptState = async (
    eventId: string,
    now: Date = new Date(),
): Promise<ManualReviewPromptState | null> => {
    const event = await loadManualPromptEvent(eventId, now);
    if (!event) return null;
    if (event.reviewPromptSentAt) return { sentAt: event.reviewPromptSentAt, recipients: 0 };
    return { recipients: (await reviewPromptRecipients(event, now)).length };
};

/** An organiser asks the show's reviewers by hand, once per event (the caller checks they're an organiser). */
export const sendManualReviewPrompt = async (
    eventId: string,
    now: Date = new Date(),
): Promise<{ ok: true; sent: number } | { ok: false; message: string }> => {
    const event = await loadManualPromptEvent(eventId, now);
    if (!event) return { ok: false, message: MANUAL_REVIEW_PROMPT_UNAVAILABLE };
    if (event.reviewPromptSentAt) return { ok: false, message: MANUAL_REVIEW_PROMPT_ALREADY_SENT };
    const reviewers = await reviewPromptRecipients(event, now);
    if (!reviewers.length) return { ok: false, message: MANUAL_REVIEW_PROMPT_NOBODY };
    const claim = await Events.updateOne(
        { _id: event._id, reviewPromptSentAt: { $exists: false } } as any,
        { $set: { reviewPromptSentAt: now } } as any,
    );
    if (!claim.modifiedCount) return { ok: false, message: MANUAL_REVIEW_PROMPT_ALREADY_SENT };
    const claimed = await claimReviewers(event, reviewers, now);
    const sent = (await notifyEvent("event_review_prompt", event, claimed)) ? claimed.length : 0;
    return { ok: true, sent };
};

export const processEventReviewPrompts = async (
    options: ReviewPromptRunOptions = {},
): Promise<ReviewPromptRunStats> => {
    const now = options.now ?? new Date();
    const dryRun = !!options.dryRun;
    const windowFrom = new Date(now.getTime() - REVIEW_PROMPT_WINDOW_OLDEST_MS);
    const windowTo = new Date(now.getTime() - REVIEW_PROMPT_WINDOW_NEWEST_MS);
    const stats: ReviewPromptRunStats = {
        dryRun,
        windowFrom: windowFrom.toISOString(),
        windowTo: windowTo.toISOString(),
        events: 0,
        promptedEvents: 0,
        reviewPrompts: 0,
        attendancePrompts: 0,
    };

    const events = (
        (await Events.find(
            {
                stage: "open",
                endAt: { $gt: windowFrom, $lte: windowTo },
                reviewPromptSentAt: { $exists: false },
            } as any,
            {
                projection: {
                    circleId: 1,
                    title: 1,
                    createdBy: 1,
                    recurrence: 1,
                    endAt: 1,
                    guestConfirmations: 1,
                },
            },
        ).toArray()) as unknown as PromptEvent[]
    ).filter((event) => !event.recurrence);
    stats.events = events.length;

    for (const event of events) {
        try {
            const reviewers = await reviewPromptRecipients(event, now);
            const organisers = await attendancePromptRecipients(event);
            if (dryRun) {
                stats.reviewPrompts += reviewers.length;
                stats.attendancePrompts += organisers.length;
                continue;
            }

            // Claim the event first: only the run that sets reviewPromptSentAt notifies.
            const claim = await Events.updateOne(
                { _id: event._id, reviewPromptSentAt: { $exists: false } } as any,
                { $set: { reviewPromptSentAt: now } } as any,
            );
            if (!claim.modifiedCount) continue;
            stats.promptedEvents += 1;
            const claimed = await claimReviewers(event, reviewers, now);
            if (await notifyEvent("event_review_prompt", event, claimed)) stats.reviewPrompts += claimed.length;
            if (await notifyEvent("event_attendance_prompt", event, organisers)) {
                stats.attendancePrompts += organisers.length;
            }
        } catch (error) {
            console.error(`Error sending review prompts for event ${String(event._id)}:`, error);
        }
    }

    return stats;
};

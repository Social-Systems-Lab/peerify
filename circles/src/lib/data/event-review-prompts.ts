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
//
// Organisers can also ask by hand from the guest list ("Ask guests to review", 2026-12-09), once per
// PERSON (Tim, 2026-12-09): while reviews are open, each press asks the guests who may review now and
// were never asked (per-guest reviewPromptedAt again), e.g. guests who completed their profile since.
// Crew are asked only with the show's first prompt (by hand or hourly), since only that claims the
// event. The hourly run stays once per event. The guest list also shows, as counts only, who is left
// out and why.

import { ObjectId } from "mongodb";
import { EventRsvps, Events, Members, Reviews, Tasks } from "./db";
import {
    REVIEW_NEEDS_VERIFIED,
    REVIEW_NO_ARTISTS,
    eventBillHasArtist,
    getEventReviewEligibility,
} from "./event-reviews";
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
    additionalArtistCircleIds?: string[];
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

// Why people who came aren't asked now. Counts only; never who.
export type ReviewPromptLeftOut = {
    reviewed: number;
    // Guests asked before (by hand, hourly, or when ticked late).
    asked: number;
    // Crew, after the show's first prompt: they're asked only with that one.
    crewAskedOnce: number;
    incompleteProfile: number;
    // An admin or moderator of every artist on the bill (or the artist themselves).
    ownArtist: number;
    // The bill has no artist profile at all: nobody can review this show.
    noArtist: number;
    other: number;
};

type AttendeeSort = { recipients: string[]; leftOut: ReviewPromptLeftOut };

// Everyone who came, sorted into the ones to ask now and the reasons for the rest.
const sortAttendees = async (event: PromptEvent, now: Date): Promise<AttendeeSort> => {
    const eventId = String(event._id);
    const leftOut: ReviewPromptLeftOut = {
        reviewed: 0,
        asked: 0,
        crewAskedOnce: 0,
        incompleteProfile: 0,
        ownArtist: 0,
        noArtist: 0,
        other: 0,
    };
    const recipients: string[] = [];
    const guests = new Set((event.guestConfirmations ?? []).map((c) => c.userDid));
    const prompted = new Set((event.guestConfirmations ?? []).filter((c) => c.reviewPromptedAt).map((c) => c.userDid));
    let billHasArtist: boolean | undefined;
    for (const did of await attendeeDids(event)) {
        if (await Reviews.findOne({ eventId, authorDid: did } as any, { projection: { _id: 1 } })) {
            leftOut.reviewed += 1;
        } else if (prompted.has(did)) {
            leftOut.asked += 1;
        } else if (!guests.has(did) && event.reviewPromptSentAt) {
            leftOut.crewAskedOnce += 1;
        } else {
            const eligibility = await getEventReviewEligibility(eventId, did, now);
            if (eligibility.eligible) recipients.push(did);
            else if (eligibility.reason === REVIEW_NEEDS_VERIFIED) leftOut.incompleteProfile += 1;
            else if (eligibility.reason === REVIEW_NO_ARTISTS) {
                billHasArtist ??= await eventBillHasArtist(event);
                if (billHasArtist) leftOut.ownArtist += 1;
                else leftOut.noArtist += 1;
            } else leftOut.other += 1;
        }
    }
    return { recipients, leftOut };
};

const reviewPromptRecipients = async (event: PromptEvent, now: Date): Promise<string[]> =>
    (await sortAttendees(event, now)).recipients;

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
export const MANUAL_REVIEW_PROMPT_NOBODY =
    "There's nobody new to ask: everyone who may review has been asked or has reviewed.";

// For the guest list (organisers only; the caller checks). Absent: the show hasn't ended, reviews have
// closed, or it can't be reviewed (repeating, not open). lastAskedAt: the latest prompt for this show,
// by hand, hourly or after a late tick.
export type ManualReviewPromptState = { lastAskedAt?: Date; recipients: number; leftOut: ReviewPromptLeftOut };

const loadManualPromptEvent = async (eventId: string, now: Date): Promise<PromptEvent | null> => {
    if (!ObjectId.isValid(String(eventId)) || String(eventId).includes("_")) return null;
    const event = (await Events.findOne({ _id: new ObjectId(String(eventId)) } as any, {
        projection: {
            circleId: 1,
            additionalArtistCircleIds: 1,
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

const lastAskedAt = (event: PromptEvent): Date | undefined => {
    const times = [event.reviewPromptSentAt, ...(event.guestConfirmations ?? []).map((c) => c.reviewPromptedAt)]
        .filter((t): t is Date => !!t)
        .map((t) => new Date(t).getTime());
    return times.length ? new Date(Math.max(...times)) : undefined;
};

export const getManualReviewPromptState = async (
    eventId: string,
    now: Date = new Date(),
): Promise<ManualReviewPromptState | null> => {
    const event = await loadManualPromptEvent(eventId, now);
    if (!event) return null;
    const { recipients, leftOut } = await sortAttendees(event, now);
    const askedAt = lastAskedAt(event);
    return { ...(askedAt ? { lastAskedAt: askedAt } : {}), recipients: recipients.length, leftOut };
};

/**
 * An organiser asks the show's reviewers by hand (the caller checks they're an organiser): everyone who
 * may review now and was never asked. Can be pressed again while reviews are open; each guest is asked
 * at most once (reviewPromptedAt), crew only with the show's first prompt.
 */
export const sendManualReviewPrompt = async (
    eventId: string,
    now: Date = new Date(),
): Promise<{ ok: true; sent: number } | { ok: false; message: string }> => {
    const event = await loadManualPromptEvent(eventId, now);
    if (!event) return { ok: false, message: MANUAL_REVIEW_PROMPT_UNAVAILABLE };
    const { recipients } = await sortAttendees(event, now);
    if (!recipients.length) return { ok: false, message: MANUAL_REVIEW_PROMPT_NOBODY };
    // The show's first prompt claims the event, so the hourly run skips it and crew are asked this
    // once. A press that loses that race, or comes later, asks guests only.
    const claim = event.reviewPromptSentAt
        ? null
        : await Events.updateOne(
              { _id: event._id, reviewPromptSentAt: { $exists: false } } as any,
              { $set: { reviewPromptSentAt: now } } as any,
          );
    const first = !!claim?.modifiedCount;
    const guests = new Set((event.guestConfirmations ?? []).map((c) => c.userDid));
    const claimed = await claimReviewers(event, first ? recipients : recipients.filter((did) => guests.has(did)), now);
    if (!claimed.length) return { ok: false, message: MANUAL_REVIEW_PROMPT_NOBODY };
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
                    additionalArtistCircleIds: 1,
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

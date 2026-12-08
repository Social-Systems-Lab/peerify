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

import { ObjectId } from "mongodb";
import { EventRsvps, Events, Members, Reviews, Tasks } from "./db";
import { getEventReviewEligibility } from "./event-reviews";
import { canReadHostFeedback } from "./host-feedback";
import { getCircleById } from "./circle";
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
    endAt: Date;
    guestConfirmations?: { userDid: string; attendance?: string }[];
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
    for (const did of await attendeeDids(event)) {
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
            if (!reviewers.length && !organisers.length) continue;

            const circle = await getCircleById(String(event.circleId));
            if (!circle) continue;
            const payload = sanitizeObjectForJSON({
                circle,
                eventId: String(event._id),
                eventName: event.title,
            });
            if (reviewers.length) {
                await sendNotifications(
                    "event_review_prompt",
                    reviewers.map((did) => ({ did })),
                    payload,
                );
                stats.reviewPrompts += reviewers.length;
            }
            if (organisers.length) {
                await sendNotifications(
                    "event_attendance_prompt",
                    organisers.map((did) => ({ did })),
                    payload,
                );
                stats.attendancePrompts += organisers.length;
            }
        } catch (error) {
            console.error(`Error sending review prompts for event ${String(event._id)}:`, error);
        }
    }

    return stats;
};

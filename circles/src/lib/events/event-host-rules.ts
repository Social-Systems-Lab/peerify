// Event host v1 (2026-12-26): a person named as host of an event, separate from the venue (the event's
// circle), which keeps full control. Pure: no database, so lib/data/event.ts can strip the raw field
// without an import cycle, and the rules can be tested on their own.
//
// - The raw `host` (userDid, circleId, status, dates) never reaches a browser, for anyone: managers
//   and platform admins included. stripEventHost runs on every event shapeEventsForViewer and
//   sanitizePeerifyPublicEventDisplay return, and getEventAction strips its own result too.
// - A host can be invited, and can accept, only on an open, non-repeating event that everyone may
//   see, until HOST_WINDOW_DAYS after it ends (the review window).

import { REVIEW_WINDOW_DAYS } from "@/lib/reviews/review-display";

export const HOST_WINDOW_DAYS = REVIEW_WINDOW_DAYS;
const DAY_MS = 24 * 60 * 60 * 1000;

export const HOST_NOT_OPEN = "A host can only be added to a published event.";
export const HOST_REPEATING = "A host can't be added to a repeating event yet.";
export const HOST_NOT_PUBLIC = "A host can only be added to an event that everyone can see.";
export const HOST_WINDOW_CLOSED = `A host can be added up to ${HOST_WINDOW_DAYS} days after the event ends.`;
export const HOST_ALREADY_SET = "This event already has a host. Remove them first.";
export const HOST_NOT_A_CONNECTION = "You can only add someone you're connected with as host.";
export const HOST_PROFILE_NOT_PUBLISHED =
    "This person's profile isn't published, so they can't be shown as host. Ask them to publish their profile first.";
export const HOST_INVITATION_GONE = "This invitation is no longer open.";
export const HOST_NO_CONNECTIONS =
    "You have no connections yet. You can only add someone you're connected with as host.";

type HostRuleEvent = {
    stage?: string;
    visibility?: string;
    userGroups?: string[] | null;
    recurrence?: unknown;
    endAt?: Date | string | null;
};

// Why a host can't be invited to (or accept) this event now, or null if they can.
export const getHostRefusal = (event: HostRuleEvent, now: Date = new Date()): string | null => {
    if (event.stage !== "open") return HOST_NOT_OPEN;
    if (event.recurrence) return HOST_REPEATING;
    const groups = event.userGroups ?? [];
    const openAudience = groups.length === 0 || groups.includes("everyone");
    if (event.visibility === "private" || !openAudience) return HOST_NOT_PUBLIC;
    if (event.endAt) {
        const closes = new Date(event.endAt).getTime() + HOST_WINDOW_DAYS * DAY_MS;
        if (!Number.isFinite(closes) || now.getTime() >= closes) return HOST_WINDOW_CLOSED;
    }
    return null;
};

// The event without its raw host record. Every event a page or action sends goes through this.
export const stripEventHost = <T extends object>(event: T): T => {
    if (!event || typeof event !== "object" || !("host" in event)) return event;
    const { host: _host, ...rest } = event as T & { host?: unknown };
    return rest as T;
};

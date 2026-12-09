// Links that open an event page with something ready (2026-12-09): the "Review this show" notice opens
// the review form, the "Tick who came" notice the guest list. Used by the bell, push and the event page.

export const EVENT_PAGE_OPEN_PARAM = "open";
export type EventPageOpen = "review" | "guests";
export const EVENT_GUEST_LIST_ID = "event-guest-list";

export const eventPageHref = (circleHandle: string, eventId: string, open?: EventPageOpen): string =>
    `/circles/${circleHandle}/events/${eventId}${open ? `?${EVENT_PAGE_OPEN_PARAM}=${open}` : ""}`;

export const readEventPageOpen = (value: string | null | undefined): EventPageOpen | null =>
    value === "review" || value === "guests" ? value : null;

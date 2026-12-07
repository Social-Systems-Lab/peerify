// Attendance on confirmed guests (reviews, step 1, 2026-12-07). Once an event has started, its
// organisers tick who came on the guest list. A confirmed guest counts as attended unless an organiser
// unticks them ("no_show"); ticking someone who clicked Attend but wasn't confirmed confirms them too,
// without the capacity cap (more people may have turned up than planned). Nothing here reads the
// database.

import type { EventGuestAttendance } from "@/models/models";

export const ATTENDANCE_BEFORE_START = "Attendance can be marked once the event has started";
export const ATTENDANCE_NEEDS_ATTEND = "Only someone who clicked Attend can be marked as attended";

type Confirmation = { attendance?: EventGuestAttendance | null };

// A confirmed guest counts as attended unless marked as a no-show.
export const countsAsAttended = (confirmation: Confirmation | null | undefined): boolean =>
    !!confirmation && confirmation.attendance !== "no_show";

// Whether the event has started (attendance can be marked from then on).
export const eventHasStarted = (event: { startAt?: Date | string | null }, now: Date = new Date()): boolean => {
    if (!event.startAt) return false;
    const start = new Date(event.startAt).getTime();
    return Number.isFinite(start) && start <= now.getTime();
};

// How a review is labelled and where its show is described (reviews, step 3, 2026-12-07). Nothing here
// reads the database. Decisions G3 and G7 of the build plan:
// - Name shown: "Anonymous guest" on an anonymous review, the person's name on a named one.
// - Badge: "Attended" for a guest, "Crew" for crew, "Member review" for a member review.
// - A venue is named only when the event shows it publicly (venueDisclosure "public" and a
//   venueCircleId, the public event metadata's own rule). Otherwise "Home show" (venue type tag
//   "home") or "Private venue", with the city the public event page itself shows, never the street
//   (Tim, 2026-12-07):
//   - location "public" (the default when unset): the address's city;
//   - "approximate": the public map pin's city if there is one, else the address's city;
//   - hidden until acceptance, or to be disclosed: only the public area label or the public map city.

import type { ReviewAuthorRole } from "@/models/models";

export const ANONYMOUS_REVIEWER_NAME = "Anonymous guest";
// An anonymous member review (step 7): its author needn't have been a guest.
export const ANONYMOUS_MEMBER_REVIEWER_NAME = "Anonymous member";
export const anonymousReviewerName = (kind?: string): string =>
    kind === "member" ? ANONYMOUS_MEMBER_REVIEWER_NAME : ANONYMOUS_REVIEWER_NAME;

// Event reviews can be written and edited for this many days after the show ends (step 4).
export const REVIEW_WINDOW_DAYS = 30;
export const REVIEW_MAX_LENGTH = 2000;

// A review an artist flag hid, or a superadmin removed (steps 12-13), can't be changed or deleted by its
// author: the decision is about the text that was reported.
export const REVIEW_HIDDEN_LOCKED = "Your review is hidden while we look at it, so it can't be changed for now.";
export const REVIEW_REMOVED_LOCKED = "Your review was removed, so it can't be changed or written again.";
export const lockedReviewMessage = (review: { hiddenAt?: unknown; removedAt?: unknown } | null | undefined) =>
    review?.removedAt ? REVIEW_REMOVED_LOCKED : review?.hiddenAt ? REVIEW_HIDDEN_LOCKED : null;

export const REVIEW_BADGES: Record<ReviewAuthorRole, string> = {
    guest: "Attended",
    crew: "Crew",
    member: "Member review",
};

export const reviewBadge = (role: ReviewAuthorRole): string => REVIEW_BADGES[role] ?? REVIEW_BADGES.member;

type ReviewedEvent = {
    startAt?: Date | string | null;
    endAt?: Date | string | null;
    tags?: { venueType?: string | null } | null;
    location?: { city?: string | null } | null;
    metadata?: {
        peerify?: {
            venueDisclosure?: string | null;
            locationDisclosure?: string | null;
            venueCircleId?: string | null;
            publicLocationLabel?: string | null;
            publicMapLocation?: { city?: string | null } | null;
        } | null;
    } | null;
};

// "Dec 2026", in UTC so the server and the browser agree.
const monthYear = (value?: Date | string | null): string | null => {
    if (!value) return null;
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return null;
    return date.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
};

// The venue circle's id, only when the event names its venue publicly.
export const publicVenueCircleId = (event: ReviewedEvent): string | null => {
    const peerify = event.metadata?.peerify;
    return peerify?.venueDisclosure === "public" && peerify.venueCircleId ? String(peerify.venueCircleId) : null;
};

/**
 * One line describing the show under a review: "The Blue Room · Dec 2026" when the venue is public
 * (and its name was looked up), else "Home show · Cape Town · Dec 2026" or "Private venue · Dec 2026".
 */
export const reviewEventLine = (event: ReviewedEvent, publicVenueName?: string | null): string => {
    const when = monthYear(event.startAt ?? event.endAt);
    const venueName = publicVenueCircleId(event) && publicVenueName?.trim() ? publicVenueName.trim() : null;
    if (venueName) return [venueName, when].filter(Boolean).join(" · ");

    const peerify = event.metadata?.peerify;
    const place = event.tags?.venueType === "home" ? "Home show" : "Private venue";
    const disclosure = peerify?.locationDisclosure ?? "public";
    const addressCity = event.location?.city?.trim() || null;
    const mapCity = peerify?.publicMapLocation?.city?.trim() || null;
    const label = peerify?.publicLocationLabel?.trim() || null;
    const city =
        disclosure === "public"
            ? addressCity || label || mapCity
            : disclosure === "approximate"
              ? mapCity || addressCity || label
              : label || mapCity;
    return [place, city, when].filter(Boolean).join(" · ");
};

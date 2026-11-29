import type { Circle, Location } from "@/models/models";
import { requiresArtistPublishBar } from "@/lib/peerify/artist-profile";

// A published artist profile (signup, admin-made or Create → Artist: artist, band, DJ, producer) must
// keep a map pin (2026-11-29): its location can be changed but not removed, because the publish bar
// required one and removing it silently takes the profile off the Explore map. To come off the map,
// the owner unpublishes first. Drafts can be saved without a location. Venues are not affected.
export const PUBLISHED_ARTIST_NEEDS_LOCATION_MESSAGE =
    'A published artist profile needs a map location. You can move it, but not remove it. To take the profile off the map, unpublish it first ("Unpublish (back to draft)" at the top of this page).';

const hasPin = (location: Partial<Location> | null | undefined): boolean => {
    const lngLat = location?.lngLat;
    return Boolean(lngLat && Number.isFinite(lngLat.lng) && Number.isFinite(lngLat.lat));
};

// Returns the refusal message when this write would leave a published artist profile without a map
// pin, or null when it's fine. nextLocation: the location being written; null removes it; undefined
// means the write doesn't touch the location.
export const checkPublishedArtistLocation = (
    existingCircle: Partial<Circle>,
    nextLocation: Partial<Location> | null | undefined,
): string | null => {
    if (nextLocation === undefined) return null;
    if ((existingCircle.publishStatus ?? "published") !== "published") return null;
    if (existingCircle.circleType === "user" || !requiresArtistPublishBar(existingCircle)) return null;
    return hasPin(nextLocation) ? null : PUBLISHED_ARTIST_NEEDS_LOCATION_MESSAGE;
};

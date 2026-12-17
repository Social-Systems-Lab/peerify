import type { Circle, Location } from "@/models/models";
import { getPeerifyMetadata, PEERIFY_ARTIST_IDENTITY_TYPES } from "@/lib/peerify/artist-profile";

// Artist map spots (Tim, 2026-11-30). An artist, band, DJ or producer profile picks a public spot for
// its map pin (a neighbourhood, a venue they play, a landmark). The public sees the pin exactly where
// it was put and can zoom in to street level; the label stops at the city and the street name is
// never sent.
//
// - location.publicSpotAt marks a spot picked with the artist picker. Only that picker sets it, so a
//   location saved under the old wording never becomes an exact public pin by itself: without the
//   marker, precision 4 keeps the ~5 km grid pin and precision 0-3 keeps no pin (capLocationToPrecision).
// - An artist who ticked "Show my exact location publicly" before this (exactConfirmedAt) keeps the
//   exact pin, with the street now hidden (Tim's decision 1).
// - Venues and personal profiles are unchanged; the marker is stripped on save for them.
// - Offer pins keep their own rules (getOfferPinLocation, Tim's decision 4); artist circles aren't on
//   the offer map. Since the same day no offer pin shows a street, except a venue's with a public address.

// Managed artist identities: artist, band, DJ, producer. Not venues, not personal profiles.
export const usesArtistMapSpot = (circle?: Pick<Partial<Circle>, "circleType" | "metadata"> | null): boolean => {
    if (!circle || circle.circleType === "user") return false;
    const peerify = getPeerifyMetadata(circle as Partial<Circle>);
    return (
        peerify.managedIdentity === true &&
        (PEERIFY_ARTIST_IDENTITY_TYPES as readonly string[]).includes(String(peerify.identityType ?? ""))
    );
};

// Settings: a published artist profile keeps a map spot (F14, Tim 2026-12-01), so its location field
// has no clear button; the spot can still be moved. Drafts and every other profile can clear it.
export const canClearProfileLocation = (
    circle?: Pick<Partial<Circle>, "circleType" | "metadata" | "publishStatus"> | null,
): boolean => !(usesArtistMapSpot(circle) && (circle?.publishStatus ?? "published") === "published");

const hasValidLngLat = (location: Partial<Location> | null | undefined): boolean => {
    const lngLat = location?.lngLat;
    return Boolean(lngLat && Number.isFinite(lngLat.lng) && Number.isFinite(lngLat.lat));
};

const isValidDate = (value: unknown): boolean => {
    if (value === undefined || value === null || value === "") return false;
    const date = value instanceof Date ? value : new Date(value as string);
    return !Number.isNaN(date.getTime());
};

// A stored artist location that the public sees as an exact pin: a picked spot, or an exact location
// the owner confirmed under the old checkbox. Callers check usesArtistMapSpot first.
export const hasPublicArtistSpot = (location: Location | undefined): boolean =>
    !!location &&
    location.precision === 4 &&
    hasValidLngLat(location) &&
    (isValidDate(location.publicSpotAt) || isValidDate(location.exactConfirmedAt));

// What the public sees of an artist's spot: the exact pin and the city/region/country. The street name
// is dropped, but the pin itself is exact, so the wording never says the street is hidden (F25).
// Precision 2 so labels stop at the city. Callers must not redact the result again (city level would
// then drop the pin), the same as toUnconfirmedExactPublicLocation in lib/utils.ts.
// exactPin (F20): output only, so the Explore map's "Zoom in" can go close on an exact pin that's
// labelled at city level (lib/map-focus-zoom.ts). It tells nothing the pin itself doesn't. Never
// stored: normalizeArtistSpotMarker drops it on every write.
export type PublicLocation = Location & { exactPin?: true };

export const toPublicArtistSpotLocation = (location: Location): PublicLocation => {
    const { street: _street, exactConfirmedAt: _confirmed, publicSpotAt: _spot, ...rest } = location;
    return {
        ...rest,
        precision: 2,
        lngLat: { lng: location.lngLat!.lng, lat: location.lngLat!.lat },
        exactPin: true,
    };
};

// Server side, on every circle write (updateCircle, createCircle). Drops the output-only exactPin.
// Keeps publicSpotAt only on an artist identity's location with a valid date and coordinates, and
// stores such a spot at precision 4. Anything else loses the marker. Returns the same reference when
// nothing changes.
export const normalizeArtistSpotMarker = <T extends Partial<Location> | null | undefined>(
    location: T,
    circle: Pick<Partial<Circle>, "circleType" | "metadata">,
): T => {
    if (location && typeof location === "object" && "exactPin" in location) {
        // Output only (toPublicArtistSpotLocation): never stored, whatever a client sends back.
        const { exactPin: _exactPin, ...withoutFlag } = location as PublicLocation;
        return normalizeArtistSpotMarker(withoutFlag as T, circle);
    }
    if (!location || typeof location !== "object" || !("publicSpotAt" in location)) return location;
    const { publicSpotAt, ...rest } = location as Partial<Location>;
    if (usesArtistMapSpot(circle) && isValidDate(publicSpotAt) && hasValidLngLat(location)) {
        const date = publicSpotAt instanceof Date ? publicSpotAt : new Date(publicSpotAt as unknown as string);
        if (location.precision === 4 && publicSpotAt instanceof Date) return location;
        return { ...rest, precision: 4, publicSpotAt: date } as T;
    }
    return rest as T;
};

// Client side: what the artist picker (LocationPicker, audience "artist-spot") saves when the owner
// picks a spot: precision 4, the spot marker, and no old exact opt-in. Only a pick calls this, so
// opening the picker on an old location never marks it.
export const toPickedArtistSpot = (location: Location, pickedAt: Date = new Date()): Location => {
    const { exactConfirmedAt: _confirmed, ...rest } = location;
    return { ...rest, precision: 4, publicSpotAt: pickedAt };
};

// Settings notice for an artist profile whose location isn't a picked public spot yet (2026-11-30):
// one saved under the old wording, or none at all. Worked out from the location in the form, so it
// goes away as soon as the owner picks a spot (and comes back if they clear it). No notice once the
// location is a public spot, including an exact location ticked under the old checkbox.
// - "draft": the profile isn't published, so nothing is on the public map yet whatever is stored; the
//   wording says where the pin will be once it is (Tim, 2026-11-30).
// - "approximate": published, precision 4 with coordinates but no marker; the public sees the ~5 km
//   grid pin.
// - "off-map": published, no coordinates or a precision below 4; the public sees no pin.
// Each says the spot will be exact and zoomable by anyone, labelled with the town or city (F25, Tim
// 2026-12-05).
export type ArtistSpotNotice = { kind: "draft" | "approximate" | "off-map"; text: string };

export const ARTIST_SPOT_NOTICE_APPROXIMATE =
    "Your map pin is approximate at the moment: the public sees it within about 5 km of where you put it. Pick a spot where you'd like fans to find you, and save. It will then be shown exactly there on the map, where anyone can zoom in to it, labelled with your town or city.";
export const ARTIST_SPOT_NOTICE_OFF_MAP =
    "Your profile isn't on the public map at the moment. Pick a spot where you'd like fans to find you, and save. It will be shown exactly there on the map, where anyone can zoom in to it, labelled with your town or city.";

export const ARTIST_SPOT_NOTICE_DRAFT =
    "Pick a spot where you'd like fans to find you. Once your profile is published, it will be shown exactly there on the map, where anyone can zoom in to it, labelled with your town or city.";

// published: the circle's publishStatus is "published" (or unset, which counts as published, as in
// checkPublishedArtistLocation).
export const getArtistSpotNotice = (
    location: Partial<Location> | null | undefined,
    published: boolean,
): ArtistSpotNotice | null => {
    if (hasPublicArtistSpot(location as Location | undefined)) return null;
    if (!published) return { kind: "draft", text: ARTIST_SPOT_NOTICE_DRAFT };
    if (location?.precision === 4 && hasValidLngLat(location)) {
        return { kind: "approximate", text: ARTIST_SPOT_NOTICE_APPROXIMATE };
    }
    return { kind: "off-map", text: ARTIST_SPOT_NOTICE_OFF_MAP };
};

// Warning when an artist's picked spot is very close to the person's own personal-profile location
// (Tim, 2026-11-30: 250 m). A soft warning: it never blocks saving. Only the picker's own personal
// location is compared, never another admin's or member's, so nobody can probe where someone else
// lives by moving the pin around.
export const ARTIST_SPOT_NEAR_PERSONAL_METERS = 250;
export const ARTIST_SPOT_NEAR_PERSONAL_WARNING =
    "This spot is very close to the location on your personal profile, and fans will see the pin exactly here. If it's your home, please pick a different spot, such as your neighbourhood, a venue you play or a landmark.";

// Venues and their offers (Tim, 2026-12-17): the same check, for the venue's map pin.
export const VENUE_SPOT_NEAR_PERSONAL_WARNING =
    "This spot is very close to the location on your personal profile. If it's your home, please pick a neutral spot nearby instead, like a park, a corner or a shop.";

const EARTH_RADIUS_METERS = 6_371_000;

// Great-circle distance in metres (haversine).
export const distanceMeters = (a: { lng: number; lat: number }, b: { lng: number; lat: number }): number => {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
};

const isLngLat = (value: unknown): value is { lng: number; lat: number } => {
    const v = value as { lng?: unknown; lat?: unknown } | null | undefined;
    return (
        typeof v?.lng === "number" &&
        typeof v.lat === "number" &&
        Number.isFinite(v.lng) &&
        Number.isFinite(v.lat) &&
        Math.abs(v.lng) <= 180 &&
        Math.abs(v.lat) <= 90
    );
};

// True when both points are valid and at most ARTIST_SPOT_NEAR_PERSONAL_METERS apart.
export const isSpotNearPersonalLocation = (spot: unknown, personal: unknown): boolean =>
    isLngLat(spot) && isLngLat(personal) && distanceMeters(spot, personal) <= ARTIST_SPOT_NEAR_PERSONAL_METERS;

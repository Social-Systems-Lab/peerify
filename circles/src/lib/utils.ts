// used by tailwindcss to merge classnames, shadcn/ui CLI assumes the file is here

import { ChatRoom, Circle, Feed, Location } from "@/models/models";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { getModuleFeatures, features } from "./data/constants";
import { isPeerifyVenueIdentity, getPeerifyVenueProfile } from "./peerify/artist-profile";
import { hasPublicArtistSpot, toPublicArtistSpotLocation, usesArtistMapSpot } from "./artist-map-spot";
import { getValidOfferSpot } from "./offer-spot";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function generateSlug(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "") // Remove special characters
        .replace(/\s+/g, "-") // Replace spaces with hyphens
        .replace(/-+/g, "-") // Replace multiple hyphens with a single hyphen
        .trim(); // Trim leading/trailing spaces
}

type Identifiable = {
    handle: string;
    readOnly?: boolean;
};

export function safeModifyArray<T extends Identifiable>(existingArray: T[], submittedArray: T[]): T[] {
    if (!existingArray) {
        return submittedArray;
    }
    if (!submittedArray) {
        return existingArray;
    }

    const updatedArray: T[] = [];
    const handleSet = new Set<string>();

    // process submitted items
    for (const submittedItem of submittedArray) {
        handleSet.add(submittedItem.handle);
        updatedArray.push(submittedItem);
    }

    // ensure existing read-only items are in updatedArray
    for (const existingItem of existingArray) {
        if (existingItem.readOnly) {
            if (handleSet.has(existingItem.handle)) {
                var index = updatedArray.findIndex((x) => x.handle === existingItem.handle);
                if (index !== -1) {
                    updatedArray[index] = existingItem;
                } else {
                    updatedArray.unshift(existingItem);
                }
            } else {
                updatedArray.unshift(existingItem);
            }
        }
    }

    return updatedArray;
}

export function removeLast(str: string, pattern: string): string {
    const n = str.lastIndexOf(pattern);
    if (n >= 0 && n + pattern.length >= str.length) {
        return str.substring(0, n);
    }
    return str;
}

export function safeModifyAccessRules(
    existingRules?: Record<string, string[]>,
    submittedRules?: Record<string, string[]>,
): Record<string, string[]> {
    // circle access rules can only be modified by users not added or removed
    if (!existingRules) {
        throw new Error("Existing rules must be provided");
    }
    if (!submittedRules) {
        return existingRules;
    }

    const updatedRules: Record<string, string[]> = {};
    const featureSet = new Set<string>();

    // add existing rules
    for (const feature in existingRules) {
        featureSet.add(feature);
        updatedRules[feature] = existingRules[feature];
    }

    // process submitted items - include both existing and new features
    for (const feature in submittedRules) {
        updatedRules[feature] = submittedRules[feature];
    }

    // make sure admins have access to essential features
    if (!updatedRules["settings_edit"]?.includes("admins")) {
        throw new Error("Admins must have access to edit settings");
    }

    return updatedRules;
}

// User input is matched literally, never as a pattern: "." must not match every name.
export const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// People and invite search ignore a leading "@" (Tim, 2026-11-24): "@tim" searches for "tim", and
// "@" alone is an empty search.
export const stripSearchAt = (query: string | undefined | null): string =>
    (query ?? "").trim().replace(/^@+/, "").trim();

// A place name for a list (Discover, 2026-11-24), at the precision the owner chose and never more
// precise: the city at City or finer (Street and Exact included), the region at Region, the
// country at Country. Never a street or coordinates. Falls back to a coarser name when the finer
// one isn't stored; no stored precision means the country at most.
export function getPublicPlaceLabel(location?: Partial<Location> | null): string | undefined {
    if (!location) return undefined;
    const precision = typeof location.precision === "number" ? location.precision : 0;
    const candidates = [
        precision >= 2 ? location.city : undefined,
        precision >= 1 ? location.region : undefined,
        location.country,
    ];
    return candidates.map((value) => value?.trim()).find((value) => !!value) || undefined;
}

export function getFullLocationName(location?: Location): string {
    if (!location) {
        return "";
    }

    let name = "";
    // factor in precision in name as well
    if (location.precision >= 0) {
        if (location.country) {
            name += location.country;
        }
    }
    if (location.precision >= 1) {
        if (location.region) {
            name += ", " + location.region;
        }
    }
    if (location.precision >= 2) {
        if (location.city) {
            name += ", " + location.city;
        }
    }
    if (location.precision >= 3) {
        if (location.street) {
            name += ", " + location.street;
        }
    }
    return name;
}

// Who's asking. Resolved by the caller from a trusted DB lookup (never a caller-supplied
// boolean) before being passed in here — see getSwipeCircles/searchDiscoverableCircles for the
// existing pattern this mirrors.
export type LocationViewerContext = {
    viewerDid?: string;
    viewerIsAdmin?: boolean;
};

// Public location rule: city or coarser unless the owner explicitly opted into "exact".
// LocationPicker used to default to Exact (4) — in compact mode without even showing the choice —
// so a stored precision 4 isn't a disclosure decision on its own. Only a location whose owner
// ticked "Show my exact location publicly" (LocationPicker stores exactConfirmedAt) is shown
// exactly; any other precision-4 location is shown at city level with its pin snapped to a
// ~5 km grid. Owners and platform admins bypass this, like every other redaction here.
export const PUBLIC_COARSE_PIN_GRID_DEGREES = 0.05;

export function hasConfirmedExactLocation(location: Location | undefined): boolean {
    return location?.precision === 4 && !!location.exactConfirmedAt;
}

const snapToGrid = (value: number, gridDegrees: number) =>
    Math.round(Math.round(value / gridDegrees) * gridDegrees * 1e6) / 1e6;

// gridDegrees: the public pin grid unless a caller needs a coarser one (private spaces use 0.1°).
export function coarsenLngLat(
    lngLat: Location["lngLat"],
    gridDegrees: number = PUBLIC_COARSE_PIN_GRID_DEGREES,
): Location["lngLat"] {
    if (!lngLat || typeof lngLat.lng !== "number" || typeof lngLat.lat !== "number") {
        return undefined;
    }
    return { lng: snapToGrid(lngLat.lng, gridDegrees), lat: snapToGrid(lngLat.lat, gridDegrees) };
}

// An unconfirmed "exact" location as the public sees it: city level, no street, coarse pin.
// Callers must not redact the result again (city level would then drop the pin).
function toUnconfirmedExactPublicLocation(location: Location): Location {
    const { street: _street, exactConfirmedAt: _confirmed, ...rest } = location;
    return { ...rest, precision: 2, lngLat: coarsenLngLat(location.lngLat) };
}

// Offer pins sit 200–400 m from the real point (Tim, 2026-10-28): close enough to be useful, never
// on the building. Looser than the public profile pin grid on purpose: an individual's offer pin
// carries no name, handle or picture. The offset is random, one per circle, stored on the circle
// (offerPinOffset) and never changed, so every load shows the same pin and refreshing reveals
// nothing. One offset per circle, not per offer: the centre of several independently moved pins
// would sit near the address.
// Personal profiles' offer pins (getOfferPinLocation): the stored point snapped to this grid, the
// same 0.1° as private spaces (PRIVATE_SPACE_GRID_DEGREES, lib/spaces/space-rules.ts) and the area
// snap planned in BACKLOG 99.
export const PERSONAL_OFFER_PIN_GRID_DEGREES = 0.1;

export const OFFER_PIN_OFFSET_MIN_METERS = 200;
export const OFFER_PIN_OFFSET_MAX_METERS = 400;

const METERS_PER_DEGREE_LAT = 111_320;

export type OfferPinOffset = NonNullable<Circle["offerPinOffset"]>;

export function isValidOfferPinOffset(offset: unknown): offset is OfferPinOffset {
    const value = offset as Partial<OfferPinOffset> | undefined;
    return (
        typeof value?.bearingDeg === "number" &&
        typeof value.distanceM === "number" &&
        Number.isFinite(value.bearingDeg) &&
        value.distanceM >= OFFER_PIN_OFFSET_MIN_METERS &&
        value.distanceM <= OFFER_PIN_OFFSET_MAX_METERS
    );
}

// Moves a point distanceM metres along bearingDeg (0 = north, 90 = east). Flat-earth maths is
// well under a metre off at these distances.
export function applyOfferPinOffset(
    lngLat: NonNullable<Location["lngLat"]>,
    offset: OfferPinOffset,
): NonNullable<Location["lngLat"]> {
    const bearing = (offset.bearingDeg * Math.PI) / 180;
    const dLat = (offset.distanceM * Math.cos(bearing)) / METERS_PER_DEGREE_LAT;
    const dLng =
        (offset.distanceM * Math.sin(bearing)) / (METERS_PER_DEGREE_LAT * Math.cos((lngLat.lat * Math.PI) / 180));
    const round = (value: number) => Math.round(value * 1e6) / 1e6;
    return { lng: round(lngLat.lng + dLng), lat: round(lngLat.lat + dLat) };
}

// A venue's "Approximate" pin (Tim, 2026-12-17): 500 m–1 km from the saved point, like an offer pin
// but further, because it carries the venue's name. (Snapping to the ~5 km grid put Cape Town venues
// on Table Mountain.) The bearing and distance come from an HMAC of the venue's did, keyed with a key
// derived from JWT_SECRET (like lib/offer-pin-id.ts): the same pin on every load and for every viewer,
// so averaging reveals nothing, and nothing is stored. Keyed, because the code is public: an offset
// computed from the did alone could be undone by anyone. Rotating JWT_SECRET would move every
// Approximate pin once (a before and after view would then narrow the spot to where two rings cross),
// so it must not be rotated lightly.
// This file is also bundled for the browser, so Node's crypto is loaded only when it runs, on the
// server. Without crypto or the secret there is no pin at all (fails closed); redaction only ever
// runs on the server.
export const VENUE_APPROXIMATE_PIN_MIN_METERS = 500;
export const VENUE_APPROXIMATE_PIN_MAX_METERS = 1000;
const VENUE_APPROXIMATE_PIN_KEY_LABEL = "peerify-venue-approximate-pin-v1";

export function getVenueApproximatePinOffset(did: string | undefined): OfferPinOffset | undefined {
    if (!did || typeof process === "undefined" || typeof process.getBuiltinModule !== "function") {
        return undefined;
    }
    const secret = process.env.CIRCLES_JWT_SECRET || process.env.JWT_SECRET;
    if (!secret) {
        return undefined;
    }
    const crypto = process.getBuiltinModule("crypto") as typeof import("crypto") | undefined;
    if (!crypto?.createHmac) {
        return undefined;
    }
    const key = crypto.createHmac("sha256", secret).update(VENUE_APPROXIMATE_PIN_KEY_LABEL).digest();
    const digest = crypto.createHmac("sha256", key).update(did).digest();
    const unit = (offset: number) => digest.readUInt32BE(offset) / 2 ** 32;
    const min2 = VENUE_APPROXIMATE_PIN_MIN_METERS ** 2;
    const max2 = VENUE_APPROXIMATE_PIN_MAX_METERS ** 2;
    // Uniform by area over the ring, any bearing (as generateOfferPinOffset).
    return {
        bearingDeg: Math.round(unit(0) * 360 * 100) / 100,
        distanceM: Math.round(Math.sqrt(min2 + unit(4) * (max2 - min2))),
    };
}

// Offers map pins (lib/data/circle.ts) — see the comment above its caller there. The same for
// every viewer, logged out included:
// - a venue that confirmed "exact" and whose addressVisibility is "public" (the same ceiling
//   redactCircleLocationForViewer applies to its profile pin): the real pin and the street;
// - a personal profile with a chosen offer spot (lib/offer-spot.ts): exactly that spot, no area names;
// - any other personal profile (F28, Tim 2026-12-05; BACKLOG 99 stopgap, Tim 2026-12-18): never the real
//   point and never a pin worked out from it with a small shift. The stored point snapped to the
//   0.1° grid (about 11 km north-south, 6 km east-west in Sweden), city label, no street; set to
//   Region or Country, no point at all (and no offer pin: getOfferMapPins drops it). Not moved
//   by offerPinOffset: the grid point is public knowledge, so an offset added to it would give the
//   offset away, and with an older pin (the real point plus that same offset) the home. The same
//   offset also moves the person's private space pins. Pins of several people sharing a grid point
//   are spread on the map by jitterSameCoordinateOfferPins (map-explorer.tsx);
// - any other confirmed-exact pin (not on the Offers map today): the exact pin with the city, no
//   street (2026-11-30);
// - everything else: city level at most, with the pin moved by the circle's stored offerPinOffset,
//   or, without a valid offset yet (before the backfill, or if writing it failed), snapped to the
//   public ~5 km grid. Never the real point, never the street.
// exactConfirmedAt and publicSpotAt never go out on any of these.
// Venue is decided by identityType alone, the same test getOfferMapPins uses to attach identity.
export function getOfferPinLocation(
    circle: Pick<Circle, "location" | "metadata" | "offerPinOffset"> &
        Partial<Pick<Circle, "circleType" | "offerSpot">>,
): Location | undefined {
    const isVenue = circle.metadata?.peerify?.identityType === "venue";
    const isPersonal = circle.circleType === "user";
    // A personal profile's chosen offer spot (lib/offer-spot.ts, Tim 2026-12-18): exactly that point,
    // whatever the profile's own location or precision, and nothing from the profile's location (no
    // town, region or country, since the spot can be elsewhere; the pin carries the spot's own label).
    // exactPin lets the Explore map zoom in close, as for an artist spot.
    const spot = isPersonal ? getValidOfferSpot(circle.offerSpot) : undefined;
    if (spot) {
        return { precision: 2, lngLat: { lng: spot.lngLat.lng, lat: spot.lngLat.lat }, exactPin: true } as Location;
    }
    const location = circle.location;
    if (!location) {
        return location;
    }
    const venueAddressPublic = getPeerifyVenueProfile(circle).addressVisibility === "public";
    const { street: _street, exactConfirmedAt: _confirmed, publicSpotAt: _spot, ...rest } = location;
    if (isPersonal) {
        const precision = location.precision ?? 2;
        // Region or Country (Tim, 2026-12-18): no point at all, and nothing finer than they chose.
        // getOfferMapPins then leaves their offers off the map.
        if (precision < 2) {
            const { city: _city, lngLat: _lngLat, ...coarse } = rest;
            return precision === 0 ? { ...coarse, region: undefined, precision } : { ...coarse, precision };
        }
        return {
            ...rest,
            precision: 2,
            lngLat: coarsenLngLat(location.lngLat, PERSONAL_OFFER_PIN_GRID_DEGREES),
        };
    }
    if (hasConfirmedExactLocation(location) && isVenue && venueAddressPublic) {
        const { exactConfirmedAt: _venueConfirmed, publicSpotAt: _venueSpot, ...venueLocation } = location;
        return venueLocation;
    }
    if (hasConfirmedExactLocation(location) && !isVenue && !isPersonal) {
        return { ...rest, precision: 2 };
    }
    const precision = Math.min(location.precision ?? 2, 2);
    const lngLat = location.lngLat;
    if (!lngLat) {
        return { ...rest, precision };
    }
    if (
        Number.isFinite(lngLat.lng) &&
        Number.isFinite(lngLat.lat) &&
        isValidOfferPinOffset(circle.offerPinOffset)
    ) {
        return { ...rest, precision, lngLat: applyOfferPinOffset(lngLat, circle.offerPinOffset) };
    }
    return { ...rest, precision, lngLat: coarsenLngLat(lngLat) };
}

// Pure: returns a new Location object (or the same reference when nothing changes), never
// mutates its input. Strips fields above the location's own declared precision.
function capLocationToPrecision(location: Location): Location {
    // The artist spot marker only means something in redactCircleLocationForViewer, which knows the
    // circle is an artist (lib/artist-map-spot.ts). Here it never goes out and changes nothing.
    if ("publicSpotAt" in location) {
        const { publicSpotAt: _spot, ...rest } = location;
        return capLocationToPrecision(rest);
    }
    if (location.precision === 4 && !hasConfirmedExactLocation(location)) {
        return toUnconfirmedExactPublicLocation(location);
    }
    switch (location.precision) {
        default:
        case 0: // country
            if (
                location.region === undefined &&
                location.city === undefined &&
                location.street === undefined &&
                location.lngLat === undefined
            ) {
                return location;
            }
            return { ...location, region: undefined, city: undefined, street: undefined, lngLat: undefined };
        case 1: // region
            if (location.city === undefined && location.street === undefined && location.lngLat === undefined) {
                return location;
            }
            return { ...location, city: undefined, street: undefined, lngLat: undefined };
        case 2: // city
            if (location.street === undefined && location.lngLat === undefined) {
                return location;
            }
            return { ...location, street: undefined, lngLat: undefined };
        case 3: // street
            if (location.lngLat === undefined) {
                return location;
            }
            return { ...location, lngLat: undefined };
        case 4: // exact
            return location;
    }
}

// Personal profiles (display cap, Tim, 18 December 2026): everyone but the owner, platform admins
// included, sees at most the city, whatever is stored: no street, no point (so no pin and no distance), and a
// precision of City at most. Country and Region stay as chosen. Stored data is unchanged (BACKLOG 99's
// snap script does that in January); saves already store only an area (lib/personal-location.ts).
const PERSONAL_DISPLAY_PRECISION_CEILING = 2;
export function capPersonalLocationForOthers(location: Location): Location {
    const precision =
        typeof location.precision === "number" && Number.isFinite(location.precision)
            ? Math.min(Math.max(Math.trunc(location.precision), 0), PERSONAL_DISPLAY_PRECISION_CEILING)
            : PERSONAL_DISPLAY_PRECISION_CEILING;
    const area: Location = { precision };
    if (location.country !== undefined) area.country = location.country;
    if (location.countryCode !== undefined) area.countryCode = location.countryCode;
    if (location.region !== undefined) area.region = location.region;
    if (location.city !== undefined) area.city = location.city;
    return capLocationToPrecision(area);
}

// A personal profile's stored location goes to its owner only, never to platform admins (Tim,
// 18 December 2026). Use with capPersonalLocationForOthers for everyone else.
export function viewerOwnsPersonalLocation(ownerDid: string | undefined, viewer: LocationViewerContext): boolean {
    return !!viewer.viewerDid && !!ownerDid && viewer.viewerDid === ownerDid;
}

// Shared by redactLocationForViewer and redactCircleLocationForViewer below — bypass only when
// the viewer IS the location's owner, or is a platform admin (mirrors the existing
// mapVisible/searchable admin bypass elsewhere).
export function viewerBypassesLocationRedaction(ownerDid: string | undefined, viewer: LocationViewerContext): boolean {
    return viewer.viewerIsAdmin === true || (!!viewer.viewerDid && !!ownerDid && viewer.viewerDid === ownerDid);
}

// The single point where "does this viewer get the exact location, or the owner's chosen
// precision" is decided. ownerDid is whoever the location belongs to (a circle's own `did`, a
// member's `userDid`, a post/comment's `createdBy`).
export function redactLocationForViewer(
    location: Location | undefined,
    ownerDid: string | undefined,
    viewer: LocationViewerContext,
): Location | undefined {
    if (!location) {
        return location;
    }
    if (viewerBypassesLocationRedaction(ownerDid, viewer)) {
        return location;
    }
    return capLocationToPrecision(location);
}

// Array form of redactLocationForViewer for lists of items that each carry their own `location`
// field — e.g. members. ownerDidOf resolves the owning DID per item (not assumed to be a fixed
// field name, since callers project location from different source shapes). Non-mutating:
// returns a new array; only clones an individual item when its location actually changes.
export function filterLocations<T extends { location?: Location }>(
    items: T[],
    ownerDidOf: (item: T) => string | undefined,
    viewer: LocationViewerContext,
): T[] {
    return items.map((item) => {
        if (!item.location) {
            return item;
        }
        const redacted = redactLocationForViewer(item.location, ownerDidOf(item), viewer);
        if (redacted === item.location) {
            return item;
        }
        return { ...item, location: redacted };
    });
}

// Circle-aware variant of redactLocationForViewer, used anywhere a general-purpose (non-Offers)
// surface shows circle pins/results to arbitrary viewers — getSwipeCircles (the Explore map) and
// search.ts today. A venue circle (isPeerifyVenueIdentity) gets an extra ceiling here: its own
// addressVisibility choice ("private"/"city_area" vs "public") caps what a non-owner/non-admin
// viewer sees, at city-level (2) unless explicitly "public" — independent of the venue's raw
// stored location.precision, which since the venue-participation-in-Offers work is the venue's
// own discovery-quality signal (drives getOfferPinLocation's real-vs-coarse coordinate choice for
// Offer pins, lib/data/circle.ts), not a public-display gate. This mirrors the cap
// normalizePeerifyVenueLocation (settings/about/actions.ts) used to enforce at write time, before
// that coupling was removed — moved here so it governs only what general-viewer-facing surfaces
// show, never what's stored, and never the Offer-pin path (which bypasses this whole redaction
// system entirely — see getOfferPinLocation's own comment for why). Non-venue circles behave
// exactly like plain redactLocationForViewer.
export function redactCircleLocationForViewer(
    circle: Pick<Circle, "location" | "did" | "metadata"> & Partial<Pick<Circle, "circleType">>,
    viewer: LocationViewerContext,
): Location | undefined {
    if (!circle.location) {
        return circle.location;
    }
    // Personal profiles: the stored value for the owner only; everyone else, platform admins
    // included, the city at most, whatever is stored (capPersonalLocationForOthers).
    if (circle.circleType === "user") {
        return viewerOwnsPersonalLocation(circle.did, viewer)
            ? circle.location
            : capPersonalLocationForOthers(circle.location);
    }
    if (viewerBypassesLocationRedaction(circle.did, viewer)) {
        return circle.location;
    }
    // Artist, band, DJ and producer profiles (2026-11-30): a picked spot, or an exact location
    // confirmed under the old checkbox, is shown as an exact pin labelled with the city (no street name).
    // Anything else falls through to the usual rule (grid pin at precision 4, no pin below).
    if (usesArtistMapSpot(circle) && hasPublicArtistSpot(circle.location)) {
        return toPublicArtistSpotLocation(circle.location);
    }
    const venueAddressVisibility = isPeerifyVenueIdentity(circle)
        ? getPeerifyVenueProfile(circle).addressVisibility
        : undefined;
    if (!isPeerifyVenueIdentity(circle) || venueAddressVisibility === "public") {
        return capLocationToPrecision(circle.location);
    }
    // "Approximate" (city_area, Tim 2026-12-17): a pin 500 m–1 km from the saved point, in a fixed
    // direction (getVenueApproximatePinOffset), labelled at city level. Only from a point saved at city
    // level or finer; region and country stay without a pin. "Private" stays city level with no pin.
    if (venueAddressVisibility === "city_area" && (circle.location.precision ?? 4) >= 2 && circle.location.lngLat) {
        const offset = getVenueApproximatePinOffset(circle.did);
        const saved = circle.location.lngLat;
        const lngLat =
            offset && typeof saved.lng === "number" && typeof saved.lat === "number"
                ? applyOfferPinOffset(saved, offset)
                : undefined;
        if (lngLat) {
            const { street: _street, exactConfirmedAt: _confirmed, publicSpotAt: _spot, ...rest } = circle.location;
            return { ...rest, precision: 2, lngLat };
        }
    }
    const VENUE_NON_PUBLIC_PRECISION_CEILING = 2; // "city" — same cap normalizePeerifyVenueLocation used
    const ceilingedLocation =
        (circle.location.precision ?? 4) > VENUE_NON_PUBLIC_PRECISION_CEILING
            ? { ...circle.location, precision: VENUE_NON_PUBLIC_PRECISION_CEILING }
            : circle.location;
    return capLocationToPrecision(ceilingedLocation);
}

export function safeModifyMemberUserGroups(
    existingUserGroups: string[],
    submittedUserGroups: string[],
    circle: Circle,
    accessLevel: number,
    canEditSameLevel: boolean,
): string[] {
    let circleUserGroups = circle.userGroups ?? [];

    const userGroupsMap = new Map(circleUserGroups.map((group) => [group.handle, group.accessLevel]));

    // create a set of user groups that the user has permission to modify: a lower accessLevel number
    // means more power, so only groups whose level is below the editor's own (a higher number), or
    // equal to it with canEditSameLevel. A group without a level counts as 0 (the most powerful), so
    // it is never permissible. The parentheses matter: `a ?? 0 >= b` parses as `a ?? (0 >= b)`,
    // which let a moderator grant "admins" (fixed 2026-11-14).
    const permissibleGroups = new Set(
        circleUserGroups
            .filter((group) => {
                const groupAccessLevel = userGroupsMap.get(group.handle) ?? 0;
                return canEditSameLevel ? groupAccessLevel >= accessLevel : groupAccessLevel > accessLevel;
            })
            .map((group) => group.handle),
    );

    // initialize the resulting user groups with the existing ones
    const resultingUserGroups = new Set(existingUserGroups);

    // add or remove user groups based on the submitted groups and permissible groups
    for (const group of submittedUserGroups) {
        if (permissibleGroups.has(group)) {
            resultingUserGroups.add(group);
        }
    }

    for (const group of existingUserGroups) {
        if (permissibleGroups.has(group) && !submittedUserGroups.includes(group)) {
            resultingUserGroups.delete(group);
        }
    }

    // convert the resulting user groups to an array
    const resultingUserGroupsArray = Array.from(resultingUserGroups);

    // sort the resulting user groups by access level
    resultingUserGroupsArray.sort((a, b) => (userGroupsMap.get(a) ?? 0) - (userGroupsMap.get(b) ?? 0));

    return resultingUserGroupsArray;
}

export const timeSince = (date: Date, timeUntil: boolean, useShort = false) => {
    if (typeof date !== "object") {
        date = new Date(date);
    }

    let seconds = 0;
    if (timeUntil) {
        seconds = Math.floor((date.valueOf() - new Date().valueOf()) / 1000);
    } else {
        seconds = Math.floor((new Date().valueOf() - date.valueOf()) / 1000);
    }
    var intervalType;

    var interval = Math.floor(seconds / 31536000);
    if (interval >= 1) {
        intervalType = interval == 1 ? (useShort ? "y" : "year") : useShort ? "y" : "years";
    } else {
        interval = Math.floor(seconds / 2592000);
        if (interval >= 1) {
            intervalType = interval == 1 ? (useShort ? "mo" : "month") : useShort ? "mo" : "months";
        } else {
            interval = Math.floor(seconds / 86400);
            if (interval >= 1) {
                intervalType = interval == 1 ? (useShort ? "d" : "day") : useShort ? "d" : "days";
            } else {
                interval = Math.floor(seconds / 3600);
                if (interval >= 1) {
                    intervalType = interval == 1 ? (useShort ? "h" : "hour") : useShort ? "h" : "hours";
                } else {
                    interval = Math.floor(seconds / 60);
                    if (interval >= 1) {
                        intervalType = interval == 1 ? (useShort ? "m" : "minute") : useShort ? "m" : "minutes";
                    } else {
                        interval = seconds;
                        intervalType = interval == 1 ? (useShort ? "s" : "second") : useShort ? "s" : "seconds";
                    }
                }
            }
        }
    }
    if (useShort) return interval + intervalType;
    else return interval + " " + intervalType;
};

export const getDateLong = (date: Date) => {
    return date?.toLocaleDateString?.(undefined, { month: "long", day: "numeric" });
};

export const isToday = (date: Date) => {
    let currentDate = new Date().setHours(0, 0, 0, 0);
    let compareDate = new Date(date).setHours(0, 0, 0, 0);
    return currentDate === compareDate;
};

export const getPublishTime = (createdAt: Date) => {
    if (!createdAt) return "";

    if (isToday(createdAt)) {
        return timeSince(createdAt, false, true);
    } else {
        return getDateLong(createdAt);
    }
};

export const truncateText = (text: string, maxLength: number): string => {
    if (!text) return "";
    if (text.length <= maxLength) {
        return text;
    }
    return text.substring(0, maxLength) + "...";
};

export function haversineKm(a?: [number, number] | { lng: number; lat: number }, b?: [number, number] | { lng: number; lat: number }) {
    if (!a || !b) return Number.POSITIVE_INFINITY;
    const toRad = (x: number) => (x * Math.PI) / 180;
    
    let lng1, lat1, lng2, lat2;

    if (Array.isArray(a)) {
        [lng1, lat1] = a;
    } else {
        lng1 = a.lng;
        lat1 = a.lat;
    }

    if (Array.isArray(b)) {
        [lng2, lat2] = b;
    } else {
        lng2 = b.lng;
        lat2 = b.lat;
    }

    const R = 6371; // km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lng2 - lng1);
    const s1 = Math.sin(dLat / 2);
    const s2 = Math.sin(dLon / 2);
    const aa = s1 * s1 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * s2 * s2;
    const c = 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
    return R * c;
}

export function getUserLocation(user: any): [number, number] | undefined {
    const loc = user?.location;
    const ll = loc?.lngLat;
    
    if (ll) {
        if (Array.isArray(ll) && ll.length === 2) {
            return [ll[0], ll[1]];
        }
        if (typeof ll === "object" && "lng" in ll && "lat" in ll) {
            return [ll.lng, ll.lat];
        }
    }

    const coords = loc?.coordinates;
    if (Array.isArray(coords) && coords.length === 2) {
        return [coords[0], coords[1]] as [number, number];
    }
    return undefined;
}

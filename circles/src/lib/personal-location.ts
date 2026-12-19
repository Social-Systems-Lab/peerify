import type { Location } from "@/models/models";

// Personal profiles store only an area (stopgap, Tim, 18 December 2026, before BACKLOG 99 in
// January). Every save of a personal profile's location goes through updateCircle/createCircle
// (lib/data/circle.ts), which call toPersonalAreaLocation for circleType "user": Settings → About,
// the onboarding location step, the pilot onboarding and the circle wizard, and any future caller.
// Artists, venues, events and spaces are untouched.

// LocationPicker's precision levels: 0 Country, 1 Region, 2 City, 3 Street, 4 Exact.
export const PERSONAL_LOCATION_MAX_PRECISION = 2;
export const PERSONAL_LOCATION_PRECISIONS = [0, 1, 2] as const;

const text = (value: unknown): string | undefined =>
    typeof value === "string" && value.trim() ? value.trim() : undefined;

const capPrecision = (value: unknown): number => {
    if (typeof value !== "number" || !Number.isFinite(value)) return PERSONAL_LOCATION_MAX_PRECISION;
    return Math.min(Math.max(Math.trunc(value), 0), PERSONAL_LOCATION_MAX_PRECISION);
};

// Allow-list rebuild: precision capped at City, country / region / city names, and the point
// exactly as tapped (Tim, 19 December 2026: no 0.1° snap, so the pin stays where the person put
// it, like offer spots). The street, exactConfirmedAt, publicSpotAt and anything else a client
// sends are dropped, so the street is never stored. Others never see the point: the display cap
// (capPersonalLocationForOthers, lib/utils.ts) shows them city at most, no pin, no distance.
// null and undefined (a cleared location, or none sent) pass through unchanged.
export function toPersonalAreaLocation<T extends Partial<Location> | null | undefined>(location: T): T {
    if (!location || typeof location !== "object") return location;
    const lng = location.lngLat?.lng;
    const lat = location.lngLat?.lat;
    const area: Location = { precision: capPrecision(location.precision) };
    const country = text(location.country);
    const countryCode = text(location.countryCode);
    const region = text(location.region);
    const city = text(location.city);
    if (country) area.country = country;
    if (countryCode) area.countryCode = countryCode;
    if (region) area.region = region;
    if (city) area.city = city;
    if (typeof lng === "number" && typeof lat === "number" && Number.isFinite(lng) && Number.isFinite(lat)) {
        area.lngLat = { lng, lat };
    }
    return area as T;
}

// Under the map on a personal profile, in Settings → About and the onboarding location steps
// (wording Tim, 19 December 2026).
export const PERSONAL_AREA_NOTE =
    "Your pin is only used to show things near you. Others see only your town or city. For extra privacy, pick a nearby public spot instead of your home.";

import type { Location } from "@/models/models";
import { coarsenLngLat, PERSONAL_OFFER_PIN_GRID_DEGREES } from "@/lib/utils";

// Personal profiles store only an area (stopgap, Tim, 18 December 2026, before BACKLOG 99 in
// January). Every save of a personal profile's location goes through updateCircle/createCircle
// (lib/data/circle.ts), which call toPersonalAreaLocation for circleType "user": Settings → About,
// the onboarding location step, the pilot onboarding and the circle wizard, and any future caller.
// Artists, venues, events and spaces are untouched.

// LocationPicker's precision levels: 0 Country, 1 Region, 2 City, 3 Street, 4 Exact.
export const PERSONAL_LOCATION_MAX_PRECISION = 2;
export const PERSONAL_LOCATION_PRECISIONS = [0, 1, 2] as const;
// The same 0.1° grid as personal offer pins and private spaces, and BACKLOG 99's snap.
export const PERSONAL_LOCATION_GRID_DEGREES = PERSONAL_OFFER_PIN_GRID_DEGREES;

const text = (value: unknown): string | undefined =>
    typeof value === "string" && value.trim() ? value.trim() : undefined;

const capPrecision = (value: unknown): number => {
    if (typeof value !== "number" || !Number.isFinite(value)) return PERSONAL_LOCATION_MAX_PRECISION;
    return Math.min(Math.max(Math.trunc(value), 0), PERSONAL_LOCATION_MAX_PRECISION);
};

// Allow-list rebuild: precision capped at City, country / region / city names, and the point
// snapped to the 0.1° grid. The street, exactConfirmedAt, publicSpotAt and anything else a client
// sends are dropped, so the tapped point and the street are never stored. null and undefined (a
// cleared location, or none sent) pass through unchanged.
export function toPersonalAreaLocation<T extends Partial<Location> | null | undefined>(location: T): T {
    if (!location || typeof location !== "object") return location;
    const lngLat = coarsenLngLat(location.lngLat, PERSONAL_LOCATION_GRID_DEGREES);
    const area: Location = { precision: capPrecision(location.precision) };
    const country = text(location.country);
    const countryCode = text(location.countryCode);
    const region = text(location.region);
    const city = text(location.city);
    if (country) area.country = country;
    if (countryCode) area.countryCode = countryCode;
    if (region) area.region = region;
    if (city) area.city = city;
    if (lngLat && Number.isFinite(lngLat.lng) && Number.isFinite(lngLat.lat)) area.lngLat = lngLat;
    return area as T;
}

// Under the map in Settings → About on a personal profile (stopgap wording, until BACKLOG 99's
// "Your area" search replaces the map).
export const PERSONAL_AREA_NOTE =
    "Personal profiles show at most your town or city. Only a rough point for your area is saved, never the exact spot you tap.";

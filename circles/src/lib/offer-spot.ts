import type { Circle, LngLat } from "@/models/models";

// Offer spots (Tim, 2026-12-18). A personal profile picks one public spot for all its offer pins: a
// park, corner, shop or landmark near them, not their home. The Offers map shows the spot exactly,
// with the owner's own short label instead of a town. Only the point and the label are stored: no
// street, no reverse-geocoded address, no offset, no grid.
// - One spot per person, shared by every offer (Tim's brief allowed per-offer "if just as simple";
//   one spot is simpler for the owner, for the home check and for the server, and per-offer spots
//   would put several exact points of one person on the map).
// - Without a spot, offer pins stay on the 0.1° grid (getOfferPinLocation); a profile set to Region
//   or Country gets no pin unless it chooses a spot, which is its explicit choice to show that spot.
// - The "too close to home" check runs only in the browser: it compares the device's current
//   position with the chosen spot and warns under OFFER_SPOT_HOME_WARNING_METERS. The position is
//   never sent or stored (offer-spot-picker.tsx).
// - Venues are unchanged: their offer pins follow the venue's own location rules.

export const OFFER_SPOT_LABEL_MAX_LENGTH = 60;
export const OFFER_SPOT_HOME_WARNING_METERS = 300;

export const OFFER_SPOT_PICKER_HINT =
    "Pick a public spot near you: a park, corner, shop or landmark, not your home. People see this spot exactly.";
export const OFFER_SPOT_LABEL_HINT = "A short name for the spot, like “Vasaparken” or “the corner by the library”.";
export const OFFER_SPOT_HOME_CHECK_BUTTON = "Check it isn't too close to home (do this at home)";
export const OFFER_SPOT_HOME_CHECK_PRIVACY =
    "Your browser compares where you are with the spot. Your position isn't sent or saved.";
export const OFFER_SPOT_TOO_CLOSE_WARNING =
    "This spot is less than 300 m from where you are now. If you're at home, please pick a spot further away.";
export const OFFER_SPOT_FAR_ENOUGH = "Good: the spot is more than 300 m from where you are now.";
export const OFFER_SPOT_NONE_NOTE =
    "Without a spot, your offer pins show only your area, within about 10 km. Set to Region or Country: no pins.";

export type OfferSpot = NonNullable<Circle["offerSpot"]>;
export type OfferSpotInput = { lngLat: LngLat; label: string };

const isCoordinate = (value: unknown, limit: number): value is number =>
    typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;

// Stored to 6 decimals (about 10 cm): the spot is meant to be shown exactly.
const round6 = (value: number) => Math.round(value * 1e6) / 1e6;

// Server side: what setOfferSpot stores. Only lng, lat and a trimmed one-line label; anything else
// the client sends is dropped.
export const parseOfferSpotInput = (
    input: unknown,
    now: Date = new Date(),
): { ok: true; spot: OfferSpot } | { ok: false; message: string } => {
    const value = input as Partial<OfferSpotInput> | null | undefined;
    const lng = value?.lngLat?.lng;
    const lat = value?.lngLat?.lat;
    if (!isCoordinate(lng, 180) || !isCoordinate(lat, 90)) {
        return { ok: false, message: "Pick the spot on the map first." };
    }
    const label = typeof value?.label === "string" ? value.label.replace(/\s+/g, " ").trim() : "";
    if (!label) return { ok: false, message: "Give the spot a short name." };
    if (label.length > OFFER_SPOT_LABEL_MAX_LENGTH) {
        return { ok: false, message: `Keep the name to ${OFFER_SPOT_LABEL_MAX_LENGTH} characters.` };
    }
    return { ok: true, spot: { lngLat: { lng: round6(lng), lat: round6(lat) }, label, setAt: now } };
};

// A stored spot that can be shown: valid coordinates and a label. Anything else counts as no spot.
export const getValidOfferSpot = (spot: unknown): OfferSpot | undefined => {
    const value = spot as Partial<OfferSpot> | null | undefined;
    if (!value || !isCoordinate(value.lngLat?.lng, 180) || !isCoordinate(value.lngLat?.lat, 90)) return undefined;
    if (typeof value.label !== "string" || !value.label.trim()) return undefined;
    return value as OfferSpot;
};

// Great-circle distance in metres (haversine).
export const distanceMeters = (a: LngLat, b: LngLat): number => {
    const R = 6_371_000;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};

// The browser-only home check: true when the device is within the warning distance of the spot.
export const isOfferSpotTooCloseToHere = (here: LngLat, spot: LngLat): boolean =>
    distanceMeters(here, spot) < OFFER_SPOT_HOME_WARNING_METERS;

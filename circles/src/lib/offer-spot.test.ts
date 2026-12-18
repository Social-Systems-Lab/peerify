// Run: IS_BUILD=true bun test src/lib/offer-spot.test.ts
// Offer spots (Tim, 2026-12-18), the pure rules in lib/offer-spot.ts: what is stored (point and a
// one-line label only), what counts as a usable spot, the distance maths and the 300 m home check,
// and getOfferPinLocation's choice between a chosen spot and the 0.1° grid.

import { describe, expect, test } from "bun:test";
import {
    OFFER_SPOT_HOME_WARNING_METERS,
    OFFER_SPOT_LABEL_MAX_LENGTH,
    OFFER_SPOT_PICKER_HINT,
    distanceMeters,
    getValidOfferSpot,
    isOfferSpotTooCloseToHere,
    parseOfferSpotInput,
} from "./offer-spot";
import { getOfferPinLocation } from "./utils";

const SPOT = { lng: 18.071234, lat: 59.312345 };
const HOME = { lng: 18.064312, lat: 59.334591 };
const north = (from: { lng: number; lat: number }, meters: number) => ({
    lng: from.lng,
    lat: from.lat + meters / 111_195,
});

describe("parseOfferSpotInput", () => {
    test("keeps only the point (6 decimals) and a trimmed one-line label", () => {
        const now = new Date("2026-12-18T12:00:00Z");
        const result = parseOfferSpotInput(
            {
                lngLat: { lng: 18.07123456, lat: 59.31234549 },
                label: "  Vasaparken \n  bench ",
                street: "Hemgatan 1",
                city: "Stockholm",
            } as never,
            now,
        );
        expect(result).toEqual({
            ok: true,
            spot: { lngLat: { lng: 18.071235, lat: 59.312345 }, label: "Vasaparken bench", setAt: now },
        });
    });

    test("refuses a missing or impossible point, an empty label and a long label", () => {
        const refused = (input: unknown) => parseOfferSpotInput(input).ok === false;
        expect(refused(null)).toBe(true);
        expect(refused({ label: "Park" })).toBe(true);
        expect(refused({ lngLat: { lng: 200, lat: 10 }, label: "Park" })).toBe(true);
        expect(refused({ lngLat: { lng: 10, lat: Number.NaN }, label: "Park" })).toBe(true);
        expect(refused({ lngLat: { lng: "18", lat: "59" }, label: "Park" })).toBe(true);
        expect(refused({ lngLat: SPOT, label: "   " })).toBe(true);
        expect(refused({ lngLat: SPOT, label: "x".repeat(OFFER_SPOT_LABEL_MAX_LENGTH + 1) })).toBe(true);
        expect(refused({ lngLat: SPOT, label: "x".repeat(OFFER_SPOT_LABEL_MAX_LENGTH) })).toBe(false);
    });
});

describe("getValidOfferSpot", () => {
    test("a stored spot with a point and a label counts; anything else is no spot", () => {
        expect(getValidOfferSpot({ lngLat: SPOT, label: "Park", setAt: new Date() })?.label).toBe("Park");
        expect(getValidOfferSpot(undefined)).toBeUndefined();
        expect(getValidOfferSpot({ lngLat: SPOT, label: "" })).toBeUndefined();
        expect(getValidOfferSpot({ lngLat: { lng: Number.NaN, lat: 1 }, label: "Park" })).toBeUndefined();
    });
});

describe("the home check", () => {
    test("distance maths: 1 km north is 1 km", () => {
        expect(Math.abs(distanceMeters(SPOT, north(SPOT, 1000)) - 1000) < 2).toBe(true);
    });

    test("warns under 300 m, not at 310 m", () => {
        expect(OFFER_SPOT_HOME_WARNING_METERS).toBe(300);
        expect(isOfferSpotTooCloseToHere(north(SPOT, 100), SPOT)).toBe(true);
        expect(isOfferSpotTooCloseToHere(north(SPOT, 290), SPOT)).toBe(true);
        expect(isOfferSpotTooCloseToHere(north(SPOT, 310), SPOT)).toBe(false);
    });

    test("the wording Tim gave", () => {
        expect(OFFER_SPOT_PICKER_HINT).toBe(
            "Pick a public spot near you: a park, corner, shop or landmark, not your home. People see this spot exactly.",
        );
    });
});

describe("getOfferPinLocation with an offer spot", () => {
    const personal = (location: Record<string, unknown> | undefined, offerSpot?: unknown) =>
        ({ circleType: "user", location, offerSpot }) as never;
    const homeLocation = { precision: 4, street: "Hemgatan 1", city: "Stockholm", country: "Sweden", lngLat: HOME };

    test("a personal profile with a spot: exactly the spot, nothing from the profile's location", () => {
        const pin = getOfferPinLocation(personal(homeLocation, { lngLat: SPOT, label: "Park", setAt: new Date() }));
        expect(pin).toEqual({ precision: 2, lngLat: SPOT, exactPin: true } as never);
        expect(JSON.stringify(pin)).not.toContain("Hemgatan");
        expect(JSON.stringify(pin)).not.toContain("Stockholm");
    });

    test("set to Region or Country, or with no location at all: the chosen spot is still shown", () => {
        const spot = { lngLat: SPOT, label: "Park", setAt: new Date() };
        for (const location of [{ ...homeLocation, precision: 1 }, { ...homeLocation, precision: 0 }, undefined]) {
            expect(getOfferPinLocation(personal(location, spot))?.lngLat).toEqual(SPOT);
        }
    });

    test("no spot, or a broken one: the 0.1° grid as before; Region: no point", () => {
        for (const offerSpot of [undefined, { lngLat: { lng: Number.NaN, lat: 1 }, label: "x" }]) {
            const pin = getOfferPinLocation(personal(homeLocation, offerSpot));
            expect(pin?.lngLat).toEqual({ lng: 18.1, lat: 59.3 });
            expect(pin?.street).toBeUndefined();
        }
        expect(getOfferPinLocation(personal({ ...homeLocation, precision: 1 }))?.lngLat).toBeUndefined();
    });

    test("a venue ignores offerSpot (venue offers unchanged)", () => {
        const venue = {
            circleType: "circle",
            metadata: { peerify: { identityType: "venue" } },
            location: { precision: 2, city: "Stockholm", lngLat: HOME },
            offerSpot: { lngLat: SPOT, label: "Park", setAt: new Date() },
        } as never;
        expect(getOfferPinLocation(venue)?.lngLat).not.toEqual(SPOT);
    });
});

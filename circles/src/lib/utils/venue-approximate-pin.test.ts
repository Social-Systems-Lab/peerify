// Run: IS_BUILD=true bun test src/lib/utils/venue-approximate-pin.test.ts
// Tim, 2026-12-17: honest venue map labels. "Public — show a pin on the map", "Private — no pin; city
// only", and "Approximate" is a real pin: 500 m–1 km from the saved point, in a direction derived from
// the venue's did with a server key (stable on every load, never random per request), labelled at city
// level, never the street or the exact spot. (It first snapped to the ~5 km grid, which put a Cape Town
// venue on Table Mountain.) Stored values (private / city_area / public) unchanged. Pure: no database.

import { describe, expect, test } from "bun:test";
import type { Circle, Location } from "@/models/models";
import {
    VENUE_APPROXIMATE_PIN_MAX_METERS,
    VENUE_APPROXIMATE_PIN_MIN_METERS,
    coarsenLngLat,
    getVenueApproximatePinOffset,
    redactCircleLocationForViewer,
} from "../utils";
import { toPublicCircle, toPublicCircleListItem } from "./public-circle";
import { VENUE_ADDRESS_VISIBILITY_HELP, VENUE_ADDRESS_VISIBILITY_OPTIONS } from "@/lib/profile-location-copy";

const TEST_SECRET = "test-secret-for-venue-approximate-pin";
process.env.CIRCLES_JWT_SECRET = TEST_SECRET;

const STREET = "Keizersgracht 123";
const EXACT = { lng: 4.883421, lat: 52.370512 };
const location = (precision: number, confirmed = false): Location => ({
    precision,
    country: "Netherlands",
    region: "North Holland",
    city: "Amsterdam",
    street: STREET,
    lngLat: { ...EXACT },
    ...(confirmed ? { exactConfirmedAt: new Date("2026-12-01T10:00:00Z") } : {}),
});
const OWNER = "did:test:venue";
const venue = (addressVisibility: string | undefined, loc: Location, did = OWNER) =>
    ({
        _id: "665f00000000000000000009",
        did,
        handle: "the-secret-lounge",
        name: "The Secret Lounge",
        circleType: "circle",
        location: loc,
        metadata: { peerify: { managedIdentity: true, identityType: "venue", venueProfile: { addressVisibility } } },
    }) as unknown as Circle;

const visitor = { viewerDid: undefined, viewerIsPlatformAdmin: false };
const mapItem = (circle: Circle) => toPublicCircleListItem(circle, visitor);
const GRID_PIN = coarsenLngLat(EXACT);

// Great-circle distance in metres.
const metersBetween = (a: { lng: number; lat: number }, b: { lng: number; lat: number }) => {
    const rad = (d: number) => (d * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
};
const containsExact = (value: unknown) => {
    const text = JSON.stringify(value);
    return text.includes(String(EXACT.lng)) || text.includes(String(EXACT.lat)) || text.includes(STREET);
};

describe("Approximate (city_area): a pin 500 m–1 km away, always the same", () => {
    test("confirmed exact, unconfirmed exact and city-level points all give the moved pin, city label", () => {
        for (const loc of [location(4, true), location(4), location(3), location(2)]) {
            const item = mapItem(venue("city_area", loc));
            expect(item.location?.lngLat).not.toBeUndefined();
            expect(item.location?.precision).toBe(2);
            expect(item.location?.city).toBe("Amsterdam");
            expect(item.location?.street).toBeUndefined();
            expect(containsExact(item)).toBe(false);
            expect(JSON.stringify(item)).not.toContain("exactConfirmedAt");
            expect(JSON.stringify(item)).not.toContain("publicSpotAt");
        }
    });

    test("the pin is 500 m–1 km from the saved point, for many venues", () => {
        for (let i = 0; i < 200; i++) {
            const pin = mapItem(venue("city_area", location(4, true), `did:test:venue-${i}`)).location!.lngLat!;
            const distance = metersBetween(EXACT, pin);
            expect(distance >= VENUE_APPROXIMATE_PIN_MIN_METERS - 1).toBe(true);
            expect(distance <= VENUE_APPROXIMATE_PIN_MAX_METERS + 1).toBe(true);
        }
    });

    test("stable: the same pin on every load, for every visitor and on every surface", () => {
        const circle = venue("city_area", location(4, true));
        const first = mapItem(circle).location!.lngLat;
        for (let i = 0; i < 20; i++) {
            expect(mapItem(venue("city_area", location(4, true))).location!.lngLat).toEqual(first);
        }
        expect(
            toPublicCircleListItem(circle, { viewerDid: "did:test:someone-else", viewerIsPlatformAdmin: false })
                .location!.lngLat,
        ).toEqual(first);
        expect(redactCircleLocationForViewer(circle, { viewerDid: undefined })!.lngLat).toEqual(first);
        expect(getVenueApproximatePinOffset(OWNER)).toEqual(getVenueApproximatePinOffset(OWNER));
    });

    test("the direction differs between venues, so it can't be undone by knowing it", () => {
        const bearings = new Set<number>();
        for (let i = 0; i < 50; i++) {
            bearings.add(Math.floor(getVenueApproximatePinOffset(`did:test:venue-${i}`)!.bearingDeg / 45));
        }
        expect(bearings.size >= 6).toBe(true);
    });

    test("keyed with the server secret: the did alone doesn't decide the pin", () => {
        const withTestSecret = getVenueApproximatePinOffset(OWNER);
        process.env.CIRCLES_JWT_SECRET = "a-different-secret";
        try {
            expect(getVenueApproximatePinOffset(OWNER)).not.toEqual(withTestSecret);
        } finally {
            process.env.CIRCLES_JWT_SECRET = TEST_SECRET;
        }
    });

    test("without the secret there is no pin at all, never the exact spot", () => {
        const savedJwt = process.env.JWT_SECRET;
        delete process.env.CIRCLES_JWT_SECRET;
        delete process.env.JWT_SECRET;
        try {
            const item = mapItem(venue("city_area", location(4, true)));
            expect(item.location?.lngLat).toBeUndefined();
            expect(containsExact(item)).toBe(false);
        } finally {
            process.env.CIRCLES_JWT_SECRET = TEST_SECRET;
            if (savedJwt !== undefined) process.env.JWT_SECRET = savedJwt;
        }
    });

    test("a region- or country-level location stays without a pin", () => {
        for (const precision of [0, 1]) {
            expect(mapItem(venue("city_area", location(precision))).location?.lngLat).toBeUndefined();
        }
    });

    test("the venue's own page (no pins there) still gets no point or street", () => {
        const page = toPublicCircle(venue("city_area", location(4, true)), { ...visitor, viewerCanManage: false });
        expect(page.location?.lngLat).toBeUndefined();
        expect(page.location?.street).toBeUndefined();
        expect(containsExact(page)).toBe(false);
    });
});

describe("Private, unset and Public: unchanged", () => {
    test("Private and unset: city only, no pin", () => {
        for (const visibility of ["private", undefined]) {
            const item = mapItem(venue(visibility, location(4, true)));
            expect(item.location?.lngLat).toBeUndefined();
            expect(item.location?.street).toBeUndefined();
            expect(item.location?.city).toBe("Amsterdam");
        }
    });

    test("Public: exact once confirmed, the grid pin otherwise", () => {
        expect(mapItem(venue("public", location(4, true))).location?.lngLat).toEqual(EXACT);
        expect(mapItem(venue("public", location(4))).location?.lngLat).toEqual(GRID_PIN);
    });

    test("the venue itself and platform admins still get the stored location", () => {
        const circle = venue("city_area", location(4, true));
        expect(
            toPublicCircleListItem(circle, { viewerDid: OWNER, viewerIsPlatformAdmin: false }).location?.lngLat,
        ).toEqual(EXACT);
        expect(
            toPublicCircleListItem(circle, { viewerDid: undefined, viewerIsPlatformAdmin: true }).location?.lngLat,
        ).toEqual(EXACT);
    });
});

describe("the labels say what visitors get", () => {
    test("the three choices, with the stored values unchanged", () => {
        expect(VENUE_ADDRESS_VISIBILITY_OPTIONS.map((o) => [o.value, o.label])).toEqual([
            ["private", "Private — no pin; city only"],
            ["city_area", "Approximate — a pin within about 1 km; city only"],
            ["public", "Public — show a pin on the map"],
        ]);
    });

    test("each help text matches its rule", () => {
        expect(VENUE_ADDRESS_VISIBILITY_HELP.private).toContain("no pin");
        expect(VENUE_ADDRESS_VISIBILITY_HELP.city_area).toContain("500 m to 1 km");
        expect(VENUE_ADDRESS_VISIBILITY_HELP.city_area).toContain("same direction");
        expect(VENUE_ADDRESS_VISIBILITY_HELP.public).toContain("pin on the map");
    });

    test("venue Settings uses them", () => {
        const { readFileSync } = require("node:fs") as typeof import("node:fs");
        const form = readFileSync("src/components/forms/circle-settings/about-settings-form.tsx", "utf8");
        expect(form).toContain("const ADDRESS_VISIBILITY_OPTIONS = [...VENUE_ADDRESS_VISIBILITY_OPTIONS];");
        expect(form).toContain("VENUE_ADDRESS_VISIBILITY_HELP[");
        expect(form).not.toContain("Approximate — show general area");
    });
});

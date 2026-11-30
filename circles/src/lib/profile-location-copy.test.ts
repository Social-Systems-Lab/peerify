// Run: IS_BUILD=true bun test src/lib/profile-location-copy.test.ts
// Onboarding location, 2026-11-29 (F2/F6/F7 and the artist map pin):
// - an artist or band who leaves "Show my exact location publicly" unticked in onboarding is saved at
//   precision 4 without the opt-in, so anonymous visitors get the city and a ~5 km pin on the Explore
//   map (it used to save city level, which has no public pin, so the artist wasn't on the map);
// - a personal profile unticked stays city level, and is never on the map anyway;
// - the checkbox wording describes both states and matches what the public really gets.
// getSwipeCircles runs on the in-memory fakes, so nothing real is touched.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const { getSwipeCircles } = await import("@/lib/data/circle");
const { getCompactProfilePrecision, getExactLocationCopy } = await import("./profile-location-copy");

const SPOT = { lng: 18.07123, lat: 59.33456 };
const savedLocation = (precision: number, exactConfirmedAt?: Date) => ({
    precision,
    street: "Hornsgatan",
    city: "Stockholm",
    country: "Sweden",
    lngLat: { ...SPOT },
    ...(exactConfirmedAt ? { exactConfirmedAt } : {}),
});
const artist = (handle: string, location: Record<string, unknown>) => ({
    _id: handle,
    did: `did:test:${handle}`,
    handle,
    name: handle,
    circleType: "circle",
    publishStatus: "published",
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
    location,
});

describe("what the compact picker saves", () => {
    test("artist/band onboarding: exact precision whether ticked or not", () => {
        expect(getCompactProfilePrecision("map-approximate", false)).toBe(4);
        expect(getCompactProfilePrecision("map-approximate", true)).toBe(4);
    });
    test("personal and other compact pickers: city unless ticked", () => {
        expect(getCompactProfilePrecision("personal", false)).toBe(2);
        expect(getCompactProfilePrecision("default", false)).toBe(2);
        expect(getCompactProfilePrecision("personal", true)).toBe(4);
        expect(getCompactProfilePrecision("default", true)).toBe(4);
    });
});

describe("the Explore map for an anonymous visitor", () => {
    beforeEach(() => {
        fakeDb.reset({
            Circles: [
                artist("unticked-now", savedLocation(getCompactProfilePrecision("map-approximate", false))),
                artist("ticked", savedLocation(4, new Date())),
                artist("city-level-before-the-fix", savedLocation(2)),
            ],
        });
    });

    test("unticked artist: city and an approximate pin, no street", async () => {
        const circle = (await getSwipeCircles()).find((c) => c.handle === "unticked-now")!;
        expect(circle.location?.city).toBe("Stockholm");
        expect(circle.location?.street).toBeUndefined();
        const pin = circle.location?.lngLat;
        expect(pin === undefined).toBe(false);
        expect(pin!.lng === SPOT.lng && pin!.lat === SPOT.lat).toBe(false);
        // Within the ~5 km grid (0.05 degrees).
        expect(Math.abs(pin!.lat - SPOT.lat)).toBeLessThanOrEqual(0.025);
        expect(Math.abs(pin!.lng - SPOT.lng)).toBeLessThanOrEqual(0.025);
    });

    // Since 2026-11-30 (artist map spots, lib/artist-map-spot.ts) an artist never shows the street:
    // a location ticked under the old checkbox keeps its exact pin, with the street hidden.
    test("ticked artist: the exact spot, but not the street", async () => {
        const circle = (await getSwipeCircles()).find((c) => c.handle === "ticked")!;
        expect(circle.location?.street).toBeUndefined();
        expect(circle.location?.lngLat).toEqual(SPOT);
    });

    test("saved at city level (before the fix): no pin, so not drawn on the map", async () => {
        const circle = (await getSwipeCircles()).find((c) => c.handle === "city-level-before-the-fix")!;
        expect(circle.location?.city).toBe("Stockholm");
        expect(circle.location?.lngLat).toBeUndefined();
    });
});

describe("checkbox wording", () => {
    test("personal: both states say the profile is never on the Explore map, and neither mentions a pin", () => {
        const copy = getExactLocationCopy("personal", true);
        for (const text of [copy.ticked, copy.unticked]) {
            expect(text).toContain("never shown on the Explore map");
            expect(text.includes("pin")).toBe(false);
        }
    });
    test("artist/band onboarding and Settings: unticked promises the approximate pin", () => {
        expect(getExactLocationCopy("map-approximate", true).unticked).toContain("within about 5 km");
        expect(getExactLocationCopy("default", false).unticked).toContain("within about 5 km");
    });
    test("other compact pickers: unticked says there's no pin", () => {
        expect(getExactLocationCopy("default", true).unticked).toContain("no pin on the map");
    });
    test("each state is labelled", () => {
        for (const audience of ["personal", "map-approximate", "default"] as const) {
            const copy = getExactLocationCopy(audience, true);
            expect(copy.ticked.startsWith("Ticked:")).toBe(true);
            expect(copy.unticked.startsWith("Not ticked:")).toBe(true);
        }
    });
});

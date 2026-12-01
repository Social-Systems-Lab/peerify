// Run: IS_BUILD=true bun test src/lib/map-focus-zoom.test.ts
// How close the Explore map zooms by itself (F20, Tim 2026-12-01): exact pins to 18 (artist spots
// used to stop at 12, as they're labelled at city level; confirmed exact locations at 17), "my
// location" to the neighbourhood (15, was 12); approximate public pins still only to city level, so
// they don't look exact. Real public pins from getSwipeCircles (the in-memory fakes) are checked, and
// the output-only exactPin flag is never stored.

import { describe, expect, mock, test } from "bun:test";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const { getSwipeCircles } = await import("@/lib/data/circle");
const { getFocusZoom, MY_LOCATION_ZOOM, PRECISION_FOCUS_ZOOM } = await import("./map-focus-zoom");
const { precisionLevels } = await import("@/components/forms/location-picker");
const { normalizeArtistSpotMarker } = await import("./artist-map-spot");

const SPOT = { lng: 18.07123, lat: 59.33456 };
const band = { circleType: "circle" as const, metadata: { peerify: { managedIdentity: true, identityType: "band" } } };
const located = (handle: string, location: Record<string, unknown>) => ({
    _id: handle,
    did: `did:test:${handle}`,
    handle,
    name: handle,
    publishStatus: "published",
    ...band,
    location,
});

describe("automatic zoom on the Explore map", () => {
    test("exact pins go to 18 (an artist spot too), street level to 15", () => {
        expect(getFocusZoom({ precision: 4 })).toBe(18);
        expect(getFocusZoom({ precision: 2, exactPin: true })).toBe(18);
        expect(getFocusZoom({ precision: 3 })).toBe(15);
    });

    test("city, region and country stay at their own level; unknown precision is 14", () => {
        expect(getFocusZoom({ precision: 2 })).toBe(12);
        expect(getFocusZoom({ precision: 1 })).toBe(5);
        expect(getFocusZoom({ precision: 0 })).toBe(3);
        expect(getFocusZoom(undefined)).toBe(14);
        expect(getFocusZoom({ precision: 7 })).toBe(14);
    });

    test("'my location' goes to the neighbourhood", () => {
        expect(MY_LOCATION_ZOOM).toBe(15);
    });

    test("the same levels as the location picker's", () => {
        expect([...PRECISION_FOCUS_ZOOM]).toEqual(precisionLevels.map((level) => level.zoom));
    });

    test("real public pins: an artist spot goes close, an approximate pin stays at city level", async () => {
        fakeDb.reset({
            Circles: [
                located("approximate", { precision: 4, city: "Stockholm", lngLat: { ...SPOT } }),
                located("spot", { precision: 4, city: "Stockholm", lngLat: { ...SPOT }, publicSpotAt: new Date() }),
            ],
        });
        const circles = await getSwipeCircles();
        const approximate = circles.find((c) => c.handle === "approximate")!.location as any;
        const spot = circles.find((c) => c.handle === "spot")!.location as any;

        expect(approximate.lngLat === undefined).toBe(false);
        expect(approximate.exactPin).toBeUndefined();
        expect(getFocusZoom(approximate)).toBe(12);

        // Labelled at city level, but the pin is exact.
        expect(spot.precision).toBe(2);
        expect(spot.lngLat).toEqual(SPOT);
        expect(spot.exactPin).toBe(true);
        expect(getFocusZoom(spot)).toBe(18);
    });

    test("exactPin is never stored: a write drops it, whatever a client sends", () => {
        const sentBack = { precision: 2, city: "Stockholm", lngLat: { lng: 18.05, lat: 59.3 }, exactPin: true } as any;
        const stored = normalizeArtistSpotMarker(sentBack, band as any) as any;
        expect("exactPin" in stored).toBe(false);
        expect(stored.precision).toBe(2);

        const storedSpot = normalizeArtistSpotMarker(
            { ...sentBack, precision: 4, publicSpotAt: new Date() },
            band as any,
        ) as any;
        expect("exactPin" in storedSpot).toBe(false);
        expect(storedSpot.publicSpotAt instanceof Date).toBe(true);
        expect(storedSpot.precision).toBe(4);
    });
});

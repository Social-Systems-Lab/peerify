// Run: IS_BUILD=true bun test src/lib/utils/venue-approximate-pin.test.ts
// Tim, 2026-12-17: honest venue map labels. "Public — show a pin on the map", "Private — no pin; city
// only", and "Approximate" is now a real rough pin: snapped to the public ~5 km grid, labelled at city
// level, never the street or the exact spot. Stored values (private / city_area / public) unchanged.
// Pure: no database.

import { describe, expect, test } from "bun:test";
import type { Circle, Location } from "@/models/models";
import { PUBLIC_COARSE_PIN_GRID_DEGREES, coarsenLngLat } from "../utils";
import { toPublicCircle, toPublicCircleListItem } from "./public-circle";
import { VENUE_ADDRESS_VISIBILITY_HELP, VENUE_ADDRESS_VISIBILITY_OPTIONS } from "@/lib/profile-location-copy";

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
const venue = (addressVisibility: string | undefined, loc: Location) =>
    ({
        _id: "665f00000000000000000009",
        did: OWNER,
        handle: "the-secret-lounge",
        name: "The Secret Lounge",
        circleType: "circle",
        location: loc,
        metadata: { peerify: { managedIdentity: true, identityType: "venue", venueProfile: { addressVisibility } } },
    }) as unknown as Circle;

const visitor = { viewerDid: undefined, viewerIsPlatformAdmin: false };
const mapItem = (circle: Circle) => toPublicCircleListItem(circle, visitor);
const GRID_PIN = coarsenLngLat(EXACT);

describe("Approximate (city_area): a real rough pin", () => {
    test("confirmed exact, unconfirmed exact and city-level points all give the ~5 km grid pin, city label", () => {
        for (const loc of [location(4, true), location(4), location(3), location(2)]) {
            const item = mapItem(venue("city_area", loc));
            expect(item.location?.lngLat).toEqual(GRID_PIN);
            expect(item.location?.precision).toBe(2);
            expect(item.location?.city).toBe("Amsterdam");
            expect(item.location?.street).toBeUndefined();
            expect(JSON.stringify(item)).not.toContain(String(EXACT.lng));
            expect(JSON.stringify(item)).not.toContain("exactConfirmedAt");
        }
    });

    test("the pin is on the grid, never the exact spot", () => {
        const pin = mapItem(venue("city_area", location(4, true))).location!.lngLat!;
        const onGrid = (v: number) =>
            Math.abs(v / PUBLIC_COARSE_PIN_GRID_DEGREES - Math.round(v / PUBLIC_COARSE_PIN_GRID_DEGREES)) < 1e-6;
        expect(onGrid(pin.lng) && onGrid(pin.lat)).toBe(true);
        expect(pin).not.toEqual(EXACT);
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
            ["city_area", "Approximate — a rough pin (within about 5 km); city only"],
            ["public", "Public — show a pin on the map"],
        ]);
    });

    test("each help text matches its rule", () => {
        expect(VENUE_ADDRESS_VISIBILITY_HELP.private).toContain("no pin");
        expect(VENUE_ADDRESS_VISIBILITY_HELP.city_area).toContain("rough pin");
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

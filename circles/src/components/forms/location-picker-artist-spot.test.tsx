// Run: IS_BUILD=true bun test src/components/forms/location-picker-artist-spot.test.tsx
// Artist spot picker (2026-11-30): LocationPicker with audience "artist-spot" (artist, band, DJ and
// producer profiles in onboarding, Create → Artist and Settings) has no exact-location checkbox, no
// precision slider and no "Use Current Location", shows the note that the pin is exact and the street
// is never shown, and labels the location with the city only. Opening it on a location saved under the
// old wording never changes that location: only picking a spot does (toPickedArtistSpot), so old
// locations keep their grid pin or no pin. Mounts the real picker in jsdom; mapbox-gl is a stub and no
// key is set, so no map is created.

import { describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/circles/the-band/settings/about",
    pretendToBeVisual: true,
});
const g = globalThis as any;
for (const key of Object.getOwnPropertyNames(dom.window)) {
    if (!(key in g)) {
        try {
            g[key] = (dom.window as any)[key];
        } catch {
            // some window getters throw outside a document; not needed here
        }
    }
}
g.window = dom.window;
g.document = dom.window.document;
g.navigator = dom.window.navigator;
g.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};
g.IS_REACT_ACT_ENVIRONMENT = true;

mock.module("mapbox-gl", () => ({
    default: { Map: class {}, Marker: class {}, accessToken: "" },
}));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { default: LocationPicker } = await import("./location-picker");
const { ARTIST_SPOT_PUBLIC_NOTE } = await import("@/lib/profile-location-copy");
const { toPickedArtistSpot } = await import("@/lib/artist-map-spot");
import type { Location } from "@/models/models";

const SPOT = { lng: 18.07123, lat: 59.33456 };
const base = { country: "Sweden", city: "Stockholm", street: "Hornsgatan 12", lngLat: SPOT };

const mount = async (props: React.ComponentProps<typeof LocationPicker>) => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
        root.render(<LocationPicker {...props} />);
    });
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
    });
    const html = container.innerHTML;
    const inputValues = Array.from(container.querySelectorAll("input")).map((input) => input.value);
    await act(async () => root.unmount());
    container.remove();
    return { html, inputValues };
};

describe("LocationPicker, artist spot", () => {
    for (const compact of [true, false]) {
        test(`${compact ? "compact" : "full (Settings)"}: no checkbox, slider or current location; the public note`, async () => {
            const { html } = await mount({
                value: { ...base, precision: 4, publicSpotAt: new Date() },
                onChange: () => undefined,
                compact,
                profileLocation: true,
                audience: "artist-spot",
            });
            expect(html).not.toContain("Show my exact location publicly");
            expect(html).not.toContain("Location Precision");
            expect(html).not.toContain("Use Current Location");
            expect(html).toContain(ARTIST_SPOT_PUBLIC_NOTE.split(".")[0]);
        });
    }

    test("the label shows the city, not the street", async () => {
        const { inputValues, html } = await mount({
            value: { ...base, precision: 4, publicSpotAt: new Date() },
            onChange: () => undefined,
            profileLocation: true,
            audience: "artist-spot",
        });
        expect(inputValues.some((v) => v.includes("Stockholm"))).toBe(true);
        expect(html).not.toContain("Hornsgatan");
        expect(inputValues.join(" ")).not.toContain("Hornsgatan");
    });

    const oldLocations: [string, Location][] = [
        ["city level (off the map)", { ...base, precision: 2 }],
        ["precision 4 without opt-in (grid pin)", { ...base, precision: 4 }],
        ["ticked exact under the old checkbox", { ...base, precision: 4, exactConfirmedAt: new Date() }],
    ];
    for (const [label, value] of oldLocations) {
        for (const compact of [true, false]) {
            test(`opening it on an old location doesn't change it: ${label}, ${compact ? "compact" : "full"}`, async () => {
                const changes: Location[] = [];
                await mount({
                    value,
                    onChange: (next) => changes.push(next),
                    compact,
                    profileLocation: true,
                    audience: "artist-spot",
                });
                expect(changes).toEqual([]);
            });
        }
    }

    test("the other audiences still have the checkbox", async () => {
        const { html } = await mount({
            value: { ...base, precision: 4 },
            onChange: () => undefined,
            compact: true,
            profileLocation: true,
            audience: "map-approximate",
        });
        expect(html).toContain("Show my exact location publicly");
    });
});

describe("what a pick saves", () => {
    test("precision 4, the spot marker, and no old exact opt-in", () => {
        const at = new Date("2026-11-30T12:00:00Z");
        const saved = toPickedArtistSpot({ ...base, precision: 2, exactConfirmedAt: new Date() }, at);
        expect(saved.precision).toBe(4);
        expect(saved.publicSpotAt).toEqual(at);
        expect("exactConfirmedAt" in saved).toBe(false);
        expect(saved.lngLat).toEqual(SPOT);
    });
});

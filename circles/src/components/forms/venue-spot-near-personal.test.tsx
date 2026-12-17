// Run: IS_BUILD=true bun test src/components/forms/venue-spot-near-personal.test.tsx
// Venue pins near home (Tim, 2026-12-17): the artists' 250 m check for venues. After each pick in
// Create Venue and venue Settings, the picker warns when the pin is within 250 m of the signed-in
// person's own personal-profile location. A warning only: the pick is saved either way. Offers use
// the profile's map location (a venue's is checked here; a personal profile's offer pin is its own
// location, moved 200-400 m automatically).
// The real LocationPicker in jsdom: mapbox-gl and reverse geocoding stubbed, the database in-memory.

import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";
import { createFakeDb } from "@/lib/testing/fake-db";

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

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let signedInDid: string | undefined = "did:test:me";
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => signedInDid,
}));

// mapbox-gl stub: keeps the map's click handler so the test can "tap the map".
let clickHandler: ((e: { lngLat: { lng: number; lat: number } }) => void) | undefined;
class StubMap {
    on(event: string, handler: any) {
        if (event === "click") clickHandler = handler;
    }
    remove() {}
    setZoom() {}
    getZoom() {
        return 1;
    }
    setCenter() {}
    flyTo() {}
}
class StubMarker {
    private lngLat: any;
    setLngLat(lngLat: any) {
        this.lngLat = lngLat;
        return this;
    }
    getLngLat() {
        return this.lngLat;
    }
    addTo() {
        return this;
    }
    remove() {}
    getElement() {
        return { parentNode: {} };
    }
}
mock.module("mapbox-gl", () => ({ default: { Map: StubMap, Marker: StubMarker, accessToken: "" } }));

const { VENUE_SPOT_NEAR_PERSONAL_WARNING, ARTIST_SPOT_NEAR_PERSONAL_WARNING } = await import("@/lib/artist-map-spot");
const { readFileSync } = await import("node:fs");

const HOME = { lng: 18.07, lat: 59.33 };
const north = (from: { lng: number; lat: number }, meters: number) => ({
    lng: from.lng,
    lat: from.lat + meters / 111_195,
});

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { createStore, Provider } = await import("jotai");
const { mapboxKeyAtom } = await import("@/lib/data/atoms");
const { default: LocationPicker } = await import("./location-picker");

describe("LocationPicker for a venue: the 250 m warning", () => {
    // Reverse geocoding: one feature in Stockholm.
    g.fetch = async () => ({
        json: async () => ({
            features: [
                {
                    text: "Hornsgatan",
                    context: [
                        { id: "place.1", text: "Stockholm" },
                        { id: "country.1", text: "Sweden", short_code: "se" },
                    ],
                },
            ],
        }),
    });

    const pickAt = async (lngLat: { lng: number; lat: number }, warnNearPersonal: boolean) => {
        const changes: any[] = [];
        const store = createStore();
        store.set(mapboxKeyAtom, "test-key");
        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () => {
            root.render(
                <Provider store={store}>
                    <LocationPicker
                        value={undefined}
                        onChange={(next) => changes.push(next)}
                        compact
                        profileLocation
                        warnNearPersonal={warnNearPersonal}
                    />
                </Provider>,
            );
        });
        await act(async () => {
            clickHandler?.({ lngLat });
            await new Promise((resolve) => setTimeout(resolve, 30));
        });
        const html = container.innerHTML;
        await act(async () => root.unmount());
        container.remove();
        return { changes, html };
    };

    beforeEach(() => {
        signedInDid = "did:test:me";
        clickHandler = undefined;
        fakeDb.reset({
            Circles: [
                {
                    _id: "me",
                    did: "did:test:me",
                    handle: "me",
                    circleType: "user",
                    location: { precision: 2, lngLat: HOME },
                },
            ],
        });
    });

    test("a pin 100 m from my personal location: saved, with the venue warning", async () => {
        const { changes, html } = await pickAt(north(HOME, 100), true);
        expect(changes.at(-1)?.lngLat).not.toBeUndefined();
        expect(html).toContain("data-venue-spot-near-personal");
        expect(html).toContain("please pick a neutral spot nearby instead");
        expect(ARTIST_SPOT_NEAR_PERSONAL_WARNING).toContain("fans will see the pin exactly here");
        expect(html).not.toContain("fans will see the pin exactly here");
    });

    test("a pin 2 km away: saved, no warning", async () => {
        const { changes, html } = await pickAt(north(HOME, 2000), true);
        expect(changes.at(-1)?.lngLat).not.toBeUndefined();
        expect(html).not.toContain("data-venue-spot-near-personal");
    });

    test("other pickers (no warnNearPersonal): no check, no warning", async () => {
        const { html } = await pickAt(north(HOME, 100), false);
        expect(html).not.toContain("data-venue-spot-near-personal");
    });

    test("the wording", () => {
        expect(VENUE_SPOT_NEAR_PERSONAL_WARNING).toBe(
            "This spot is very close to the location on your personal profile. If it's your home, please pick a neutral spot nearby instead, like a park, a corner or a shop.",
        );
    });

    test("Create Venue and venue Settings ask for it", () => {
        const dialog = readFileSync("src/components/global-create/create-peerify-venue-dialog.tsx", "utf8");
        expect(/<LocationPicker[^>]*warnNearPersonal/.test(dialog)).toBe(true);
        const settings = readFileSync("src/components/forms/circle-settings/about-settings-form.tsx", "utf8");
        const mapField = settings.slice(settings.indexOf('label: "Map location",'));
        expect(mapField.slice(0, 600)).toContain("warnNearPersonal");
    });
});

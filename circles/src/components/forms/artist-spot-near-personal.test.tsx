// Run: IS_BUILD=true bun test src/components/forms/artist-spot-near-personal.test.tsx
// Artist spot near home (Tim, 2026-11-30): when an artist picks a spot within 250 m of the signed-in
// person's own personal-profile location, the picker shows a soft warning. Saving never depends on it.
// - the distance check itself;
// - the server action, on the in-memory fake database with the session stubbed: only the person's
//   own personal location counts, and a yes/no is all that comes back;
// - the real LocationPicker in jsdom: a map click (mapbox-gl stubbed, reverse geocoding stubbed)
//   saves the picked spot, and the warning shows only when the action says it's near.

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

const { checkArtistSpotNearPersonalLocationAction } = await import("./artist-spot-actions");
const { distanceMeters, isSpotNearPersonalLocation, ARTIST_SPOT_NEAR_PERSONAL_WARNING } = await import(
    "@/lib/artist-map-spot"
);

const HOME = { lng: 18.07, lat: 59.33 };
// Metres north of a point, as a lngLat.
const north = (from: { lng: number; lat: number }, meters: number) => ({
    lng: from.lng,
    lat: from.lat + meters / 111_195,
});

describe("distance", () => {
    test("one degree of latitude is about 111 km", () => {
        expect(Math.round(distanceMeters({ lng: 0, lat: 0 }, { lng: 0, lat: 1 }) / 1000)).toBe(111);
    });

    test("near means 250 m or less", () => {
        expect(isSpotNearPersonalLocation(north(HOME, 200), HOME)).toBe(true);
        expect(isSpotNearPersonalLocation(north(HOME, 249), HOME)).toBe(true);
        expect(isSpotNearPersonalLocation(north(HOME, 260), HOME)).toBe(false);
        expect(isSpotNearPersonalLocation(north(HOME, 2000), HOME)).toBe(false);
    });

    test("anything missing or invalid is not near", () => {
        expect(isSpotNearPersonalLocation(HOME, undefined)).toBe(false);
        expect(isSpotNearPersonalLocation(undefined, HOME)).toBe(false);
        expect(isSpotNearPersonalLocation({ lng: "18", lat: 59 }, HOME)).toBe(false);
        expect(isSpotNearPersonalLocation({ lng: 500, lat: 59 }, HOME)).toBe(false);
    });
});

describe("checkArtistSpotNearPersonalLocationAction", () => {
    beforeEach(() => {
        signedInDid = "did:test:me";
        fakeDb.reset({
            Circles: [
                {
                    _id: "me",
                    did: "did:test:me",
                    handle: "me",
                    circleType: "user",
                    location: { precision: 2, city: "Stockholm", lngLat: HOME },
                },
                {
                    _id: "other",
                    did: "did:test:other",
                    handle: "other",
                    circleType: "user",
                    location: { precision: 4, lngLat: { lng: 11.97, lat: 57.7 } },
                },
                {
                    _id: "band",
                    did: "did:test:band",
                    handle: "band",
                    circleType: "circle",
                    location: { precision: 4, lngLat: { lng: 11.97, lat: 57.7 } },
                },
            ],
        });
    });

    test("near my own personal location (even saved at city level): near, and nothing else comes back", async () => {
        const result = await checkArtistSpotNearPersonalLocationAction(north(HOME, 100));
        expect(result).toEqual({ near: true });
    });

    test("far from my own personal location: not near", async () => {
        expect(await checkArtistSpotNearPersonalLocationAction(north(HOME, 1000))).toEqual({ near: false });
    });

    test("next to someone else's location, or another circle's: not near (only mine is compared)", async () => {
        expect(await checkArtistSpotNearPersonalLocationAction({ lng: 11.97, lat: 57.7 })).toEqual({ near: false });
    });

    test("not signed in, or no personal location: not near", async () => {
        signedInDid = undefined;
        expect(await checkArtistSpotNearPersonalLocationAction(HOME)).toEqual({ near: false });
        signedInDid = "did:test:nobody";
        expect(await checkArtistSpotNearPersonalLocationAction(HOME)).toEqual({ near: false });
    });

    test("a malformed spot: not near", async () => {
        expect(await checkArtistSpotNearPersonalLocationAction("59.33,18.07")).toEqual({ near: false });
        expect(await checkArtistSpotNearPersonalLocationAction(null)).toEqual({ near: false });
    });
});

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { createStore, Provider } = await import("jotai");
const { mapboxKeyAtom } = await import("@/lib/data/atoms");
const { default: LocationPicker } = await import("./location-picker");

describe("LocationPicker, artist spot: the warning", () => {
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

    const pickAt = async (lngLat: { lng: number; lat: number }) => {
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
                        audience="artist-spot"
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

    test("a spot 100 m from my personal location: saved, with the warning", async () => {
        const { changes, html } = await pickAt(north(HOME, 100));
        expect(changes.at(-1)?.publicSpotAt instanceof Date).toBe(true);
        expect(changes.at(-1)?.precision).toBe(4);
        expect(html).toContain("data-artist-spot-near-personal");
        expect(html).toContain(ARTIST_SPOT_NEAR_PERSONAL_WARNING.split(",")[0]);
    });

    test("a spot 2 km away: saved, no warning", async () => {
        const { changes, html } = await pickAt(north(HOME, 2000));
        expect(changes.at(-1)?.publicSpotAt instanceof Date).toBe(true);
        expect(html).not.toContain("data-artist-spot-near-personal");
    });
});

// Run: IS_BUILD=true bun test src/components/forms/location-picker-search.test.tsx
// Location search (staging finding, 2026-12-01): searching "Touch of Madness" for an artist spot gave
// "No results found". Mapbox Geocoding v5 no longer returns points of interest, so asking for "poi" did
// nothing; the artist spot search now asks only for places, neighbourhoods and addresses, and the hint
// says to search for the area and then tap the map. Also, the search box no longer filters the results
// a second time against the typed text (cmdk shouldFilter), which could hide results the API returned.
// Password managers skip the field (2026-12-01): it isn't a login field, but read as a one-time-code box
// it showed their inline icon.
// Street search (F16, 2026-12-01): searching a street found only cities, because a picker at city
// precision (every profile location by default) asked Mapbox only for countries, regions and places.
// Every picker now asks for the same types, addresses included; what's saved still follows the precision.
// Mounts the real picker in jsdom; mapbox-gl and fetch are stubs.

import { beforeEach, describe, expect, mock, test } from "bun:test";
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
// cmdk scrolls the selected item into view; jsdom has no layout.
g.Element.prototype.scrollIntoView ??= () => undefined;

class StubMap {
    on() {}
    remove() {}
    setZoom() {}
    getZoom() {
        return 1;
    }
    setCenter() {}
    flyTo() {}
}
class StubMarker {
    setLngLat() {
        return this;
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

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { createStore, Provider } = await import("jotai");
const { mapboxKeyAtom } = await import("@/lib/data/atoms");
const { default: LocationPicker } = await import("./location-picker");
const { ARTIST_SPOT_HINT } = await import("@/lib/profile-location-copy");

let requested: string[] = [];
// The API's answer: a label that doesn't contain the typed words, to show it isn't filtered out.
const FEATURE = { center: [18.476, -33.937], place_name: "Observatory, Cape Town, Western Cape, South Africa" };

beforeEach(() => {
    requested = [];
    g.fetch = async (url: string) => {
        requested.push(String(url));
        return { json: async () => ({ features: [FEATURE] }) };
    };
});

const search = async (audience: "artist-spot" | "personal" | "default", text: string) => {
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
                    onChange={() => undefined}
                    compact
                    profileLocation
                    audience={audience}
                />
            </Provider>,
        );
    });
    const input = container.querySelector("input:not([type=checkbox])") as HTMLInputElement;
    await act(async () => {
        input.focus();
        input.dispatchEvent(new window.FocusEvent("focus", { bubbles: true }));
        const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!;
        setValue.call(input, text);
        input.dispatchEvent(new window.Event("input", { bubbles: true }));
        await new Promise((resolve) => setTimeout(resolve, 30));
    });
    const html = container.innerHTML;
    await act(async () => root.unmount());
    container.remove();
    const searchUrl = requested.find((url) => url.includes(encodeURIComponent(text)));
    const types = searchUrl ? new URL(searchUrl).searchParams.get("types")!.split(",") : [];
    return { html, searchUrl, types };
};

describe("artist spot search", () => {
    test("uses Geocoding v5 without 'poi', and still finds neighbourhoods and addresses", async () => {
        const { searchUrl, types } = await search("artist-spot", "Touch of Madness");
        expect(searchUrl?.startsWith("https://api.mapbox.com/geocoding/v5/mapbox.places/")).toBe(true);
        expect(types.includes("poi")).toBe(false);
        for (const type of ["place", "locality", "neighborhood", "address"]) expect(types.includes(type)).toBe(true);
    });

    test("the hint says to search for the area, then tap the map", () => {
        expect(ARTIST_SPOT_HINT.startsWith("Search for your area, then tap the map to place your pin")).toBe(true);
        expect(ARTIST_SPOT_HINT).toContain("Please don't use your home address.");
    });
});

describe("the search results aren't filtered again", () => {
    for (const audience of ["artist-spot", "personal", "default"] as const) {
        test(`${audience}: a result whose label doesn't contain the typed words is listed`, async () => {
            const { html } = await search(audience, "Touch of Madness");
            expect(html).toContain(FEATURE.place_name);
            expect(html).not.toContain("No results found");
        });
    }

    test("other pickers don't ask for 'poi' either (unchanged)", async () => {
        const { types } = await search("personal", "Observatory");
        expect(types.includes("poi")).toBe(false);
    });
});

describe("street search in every picker (F16)", () => {
    for (const audience of ["artist-spot", "personal", "default", "map-approximate"] as const) {
        test(`${audience}: asks for streets and addresses, still no 'poi', up to 10 results`, async () => {
            const { searchUrl, types } = await search(audience as any, "Hornsgatan");
            for (const type of ["address", "neighborhood", "locality", "place"])
                expect(types.includes(type)).toBe(true);
            expect(types.includes("poi")).toBe(false);
            expect(new URL(searchUrl!).searchParams.get("limit")).toBe("10");
        });
    }

    test("a personal picker at city level found by street still saves only at city level", async () => {
        const store = createStore();
        store.set(mapboxKeyAtom, "test-key");
        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        const saved: any[] = [];
        await act(async () => {
            root.render(
                <Provider store={store}>
                    <LocationPicker
                        value={undefined}
                        onChange={(v) => saved.push(v)}
                        compact
                        profileLocation
                        audience="personal"
                    />
                </Provider>,
            );
        });
        const input = container.querySelector("input:not([type=checkbox])") as HTMLInputElement;
        await act(async () => {
            input.focus();
            input.dispatchEvent(new window.FocusEvent("focus", { bubbles: true }));
            const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!;
            setValue.call(input, "Hornsgatan");
            input.dispatchEvent(new window.Event("input", { bubbles: true }));
            await new Promise((resolve) => setTimeout(resolve, 30));
        });
        const option = [...container.querySelectorAll("[cmdk-item]")].find((el) =>
            el.textContent?.includes(FEATURE.place_name),
        ) as HTMLElement;
        expect(option === undefined).toBe(false);
        await act(async () => {
            option.dispatchEvent(new window.MouseEvent("mousedown", { bubbles: true }));
            option.click();
            await new Promise((resolve) => setTimeout(resolve, 30));
        });
        await act(async () => root.unmount());
        container.remove();
        const last = saved.at(-1);
        expect(last?.precision).toBe(2);
        expect(last?.exactConfirmedAt).toBeUndefined();
    });
});

describe("password managers skip the map search field", () => {
    test("the field carries the skip attributes and keeps autocomplete one-time-code", async () => {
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
                        onChange={() => undefined}
                        compact
                        profileLocation
                        audience="artist-spot"
                    />
                </Provider>,
            );
        });
        const input = container.querySelector("input[cmdk-input]") as HTMLInputElement;
        const attributes = {
            "data-1p-ignore": input.getAttribute("data-1p-ignore"),
            "data-lpignore": input.getAttribute("data-lpignore"),
            "data-bwignore": input.getAttribute("data-bwignore"),
            "data-form-type": input.getAttribute("data-form-type"),
            autocomplete: input.getAttribute("autocomplete"),
        };
        await act(async () => root.unmount());
        container.remove();
        expect(attributes).toEqual({
            "data-1p-ignore": "true",
            "data-lpignore": "true",
            "data-bwignore": "true",
            "data-form-type": "other",
            autocomplete: "one-time-code",
        });
    });
});

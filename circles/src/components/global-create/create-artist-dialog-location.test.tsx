// Run: IS_BUILD=true bun test src/components/global-create/create-artist-dialog-location.test.tsx
// Create -> Artist dialog (F22, Tim 2026-12-01): the map location was labelled "Optional", but it's on
// the publish checklist ("Set your map location"). The dialog now says it's needed before publishing.
// The real dialog renders in jsdom; mapbox-gl and the server actions are stubs.

import { describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/explore",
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
// Radix's dialog dispatches events made with the global constructors; they must be jsdom's.
for (const name of ["Event", "CustomEvent", "FocusEvent", "KeyboardEvent", "MouseEvent", "PointerEvent"]) {
    if ((dom.window as any)[name]) g[name] = (dom.window as any)[name];
}
g.window = dom.window;
g.document = dom.window.document;
g.navigator = dom.window.navigator;
g.IS_REACT_ACT_ENVIRONMENT = true;
g.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};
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
mock.module("@/components/circle-wizard/actions", () => ({
    createPeerifyManagedArtistIdentityAction: async () => ({ success: false, message: "stub" }),
}));
mock.module("@/components/modules/home/actions", () => ({ getUserPrivateAction: async () => null }));
mock.module("@/components/forms/artist-spot-actions", () => ({
    checkArtistSpotNearPersonalLocationAction: async () => ({ near: false }),
}));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { createStore, Provider } = await import("jotai");
const { CreatePeerifyArtistDialog } = await import("./create-peerify-artist-dialog");
const { ARTIST_MAP_LOCATION_LABEL, ARTIST_MAP_LOCATION_NEEDED } = await import("@/lib/profile-location-copy");

describe("Create -> Artist: the map location", () => {
    test("says it's needed before publishing, not 'Optional'", async () => {
        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () => {
            root.render(
                <Provider store={createStore()}>
                    <CreatePeerifyArtistDialog isOpen onOpenChange={() => undefined} onSuccess={() => undefined} />
                </Provider>,
            );
        });
        const note = document.body.querySelector("[data-map-location-note]");
        const text = document.body.textContent ?? "";
        await act(async () => root.unmount());
        container.remove();

        expect(note === null).toBe(false);
        expect(note!.textContent!.startsWith(ARTIST_MAP_LOCATION_NEEDED)).toBe(true);
        expect(note!.textContent).not.toContain("Optional");
        expect(text).toContain(ARTIST_MAP_LOCATION_LABEL);
        expect(ARTIST_MAP_LOCATION_NEEDED).toBe(
            "Needed before the profile can be published. You can pick it now or later in Settings.",
        );
    });
});

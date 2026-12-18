// Run: IS_BUILD=true bun test src/components/forms/circle-settings/offer-spot-picker.test.tsx
// The offer spot picker (Tim, 2026-12-18) in jsdom, with mapbox-gl stubbed:
//   - tapping the map and saving sends only the point and the label (no reverse geocoding: nothing
//     is looked up, so no street can be saved);
//   - the home check compares the browser's position with the spot on the device and warns under
//     300 m; the position is never sent anywhere (no server action, no network request);
//   - the personal Offers settings show the picker; venue offer settings don't.

import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/circles/person/settings/presence",
    pretendToBeVisual: true,
});
const g = globalThis as any;
for (const key of Object.getOwnPropertyNames(dom.window)) {
    if (!(key in g)) {
        try {
            g[key] = (dom.window as any)[key];
        } catch {
            // some window getters throw outside a document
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

// Every server call the picker makes goes through this one action.
const actionCalls: unknown[][] = [];
mock.module("@/app/circles/[handle]/settings/presence/offer-spot-actions", () => ({
    setOfferSpotAction: async (...args: unknown[]) => {
        actionCalls.push(args);
        const input = args[1] as { lngLat: unknown; label: string } | null;
        return {
            success: true,
            message: input ? "Spot saved" : "Spot removed",
            data: input ? { lngLat: input.lngLat, label: input.label.trim() } : null,
        };
    },
}));

let clickHandler: ((e: { lngLat: { lng: number; lat: number } }) => void) | undefined;
class StubMap {
    on(event: string, handler: any) {
        if (event === "click") clickHandler = handler;
    }
    remove() {}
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
}
mock.module("mapbox-gl", () => ({ default: { Map: StubMap, Marker: StubMarker, accessToken: "" } }));

const fetchCalls: string[] = [];
g.fetch = async (url: string) => {
    fetchCalls.push(String(url));
    return { json: async () => ({ features: [] }) };
};

let devicePosition = { lng: 0, lat: 0 };
Object.defineProperty(g.navigator, "geolocation", {
    configurable: true,
    value: {
        getCurrentPosition: (ok: (p: any) => void) =>
            ok({ coords: { longitude: devicePosition.lng, latitude: devicePosition.lat } }),
    },
});

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { createStore, Provider } = await import("jotai");
const { mapboxKeyAtom } = await import("@/lib/data/atoms");
const { OfferSpotPicker } = await import("./offer-spot-picker");
const { OFFER_SPOT_TOO_CLOSE_WARNING, OFFER_SPOT_PICKER_HINT } = await import("@/lib/offer-spot");

const SPOT = { lng: 18.071234, lat: 59.312345 };
const north = (from: { lng: number; lat: number }, meters: number) => ({
    lng: from.lng,
    lat: from.lat + meters / 111_195,
});

const mount = async (initialSpot?: { lngLat: typeof SPOT; label: string }) => {
    const store = createStore();
    store.set(mapboxKeyAtom, "test-key");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
        root.render(
            <Provider store={store}>
                <OfferSpotPicker circleId="64b100000000000000000001" handle="person" initialSpot={initialSpot} />
            </Provider>,
        );
    });
    const q = (id: string) => container.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
    const click = async (id: string) => {
        await act(async () => {
            q(id)!.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
            await new Promise((resolve) => setTimeout(resolve, 10));
        });
    };
    const typeLabel = async (text: string) => {
        const input = container.querySelector("#offer-spot-label") as HTMLInputElement;
        const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")!.set!;
        await act(async () => {
            setter.call(input, text);
            input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
        });
    };
    const tapMap = async (lngLat: typeof SPOT) => {
        await act(async () => clickHandler?.({ lngLat }));
    };
    const unmount = async () => {
        await act(async () => root.unmount());
        container.remove();
    };
    return { container, q, click, typeLabel, tapMap, unmount };
};

describe("OfferSpotPicker", () => {
    beforeEach(() => {
        actionCalls.length = 0;
        fetchCalls.length = 0;
        clickHandler = undefined;
    });

    test("tap, name, save: only the point and the label go to the server, and nothing is geocoded", async () => {
        const ui = await mount();
        expect(ui.container.textContent).toContain(OFFER_SPOT_PICKER_HINT);
        await ui.tapMap(SPOT);
        await ui.typeLabel("Vasaparken");
        await ui.click("offer-spot-save");
        expect(actionCalls).toHaveLength(1);
        expect(actionCalls[0][0]).toBe("64b100000000000000000001");
        expect(actionCalls[0][1]).toEqual({ lngLat: SPOT, label: "Vasaparken" });
        expect(fetchCalls).toEqual([]);
        await ui.unmount();
    });

    test("the home check at home (100 m away): a warning; nothing sent, nothing fetched", async () => {
        const ui = await mount({ lngLat: SPOT, label: "Vasaparken" });
        devicePosition = north(SPOT, 100);
        await ui.click("offer-spot-home-check");
        expect(ui.q("offer-spot-too-close")?.textContent).toBe(OFFER_SPOT_TOO_CLOSE_WARNING);
        expect(actionCalls).toEqual([]);
        expect(fetchCalls).toEqual([]);
        expect(ui.container.innerHTML).not.toContain(String(devicePosition.lat));
        await ui.unmount();
    });

    test("1 km away: no warning, a reassurance; still nothing sent", async () => {
        const ui = await mount({ lngLat: SPOT, label: "Vasaparken" });
        devicePosition = north(SPOT, 1000);
        await ui.click("offer-spot-home-check");
        expect(ui.q("offer-spot-too-close")).toBeNull();
        expect(ui.q("offer-spot-far-enough")).not.toBeNull();
        expect(actionCalls).toEqual([]);
        expect(fetchCalls).toEqual([]);
        await ui.unmount();
    });

    test("the check uses the newly tapped point before it's saved", async () => {
        const ui = await mount({ lngLat: SPOT, label: "Vasaparken" });
        const moved = north(SPOT, 2000);
        await ui.tapMap(moved);
        devicePosition = north(moved, 50);
        await ui.click("offer-spot-home-check");
        expect(ui.q("offer-spot-too-close")).not.toBeNull();
        await ui.unmount();
    });

    test("Remove spot sends null", async () => {
        const ui = await mount({ lngLat: SPOT, label: "Vasaparken" });
        await ui.click("offer-spot-remove");
        expect(actionCalls).toEqual([["64b100000000000000000001", null, "person"]]);
        expect(ui.q("offer-spot-remove")).toBeNull();
        await ui.unmount();
    });
});

describe("where the picker is", () => {
    test("personal Offers settings have it; venue offer settings don't", async () => {
        const { readFileSync } = await import("node:fs");
        const form = readFileSync("src/components/forms/circle-settings/presence-settings-form.tsx", "utf8");
        const userCard = form.slice(form.indexOf("{isUser && ("), form.indexOf("{isVenue && ("));
        const venueCard = form.slice(form.indexOf("{isVenue && ("));
        expect(userCard).toContain("<OfferSpotPicker");
        expect(venueCard).not.toContain("<OfferSpotPicker");
    });
});

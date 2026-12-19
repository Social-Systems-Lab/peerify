// Run: IS_BUILD=true bun test src/components/forms/location-picker-personal-area.test.tsx
// Personal location stopgap (Tim, 2026-12-18, before BACKLOG 99): LocationPicker with audience
// "personal" (Settings → About and both onboarding location steps on a personal profile) offers only Country,
// Region or City, has no "Show my exact location publicly" tick, and sends no street or exact opt-in.
// Opening it on an old Street/Exact location moves the form value to City without the street (the
// server caps it anyway). Other audiences (venues, circles, artists) are unchanged. Mounts the real
// picker in jsdom; mapbox-gl is a stub and no key is set, so no map is created.

import { readFileSync } from "node:fs";
import { describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/circles/person/settings/about",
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
const { PERSONAL_AREA_NOTE } = await import("@/lib/personal-location");
import type { Location } from "@/models/models";

const HOME = { lng: 18.064312, lat: 59.334591 };
const base = { country: "Sweden", region: "Stockholm", city: "Stockholm", street: "Hemgatan 12", lngLat: HOME };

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
    const sliderMax = container.querySelector("[role=slider]")?.getAttribute("aria-valuemax") ?? null;
    const inputValues = Array.from(container.querySelectorAll("input")).map((input) => input.value);
    await act(async () => root.unmount());
    container.remove();
    return { html, inputValues, sliderMax };
};

describe("LocationPicker, personal profile", () => {
    test("Settings: the slider stops at City, no tick, the area note", async () => {
        const { html, sliderMax } = await mount({
            value: { ...base, precision: 2 },
            onChange: () => undefined,
            profileLocation: true,
            audience: "personal",
        });
        expect(sliderMax).toBe("2");
        expect(html).not.toContain("Show my exact location publicly");
        expect(html).toContain(PERSONAL_AREA_NOTE);
        expect(html).toContain("Location Precision");
    });

    test("compact (onboarding): no tick either, the same note", async () => {
        const { html, sliderMax } = await mount({
            value: { ...base, precision: 2 },
            onChange: () => undefined,
            compact: true,
            profileLocation: true,
            audience: "personal",
        });
        expect(html).not.toContain("Show my exact location publicly");
        expect(html).toContain(PERSONAL_AREA_NOTE);
        expect(sliderMax === null || sliderMax === "2").toBe(true);
    });

    test("the note has Tim's wording (19 December)", () => {
        expect(PERSONAL_AREA_NOTE).toBe(
            "Your pin is only used to show things near you. Others see only your town or city. For extra privacy, pick a nearby public spot instead of your home.",
        );
    });

    test("the old location line is gone from personal profiles; artist and circle texts stay", () => {
        const OLD = "If you choose a location, this will help with location-based information";
        for (const file of [
            "src/components/forms/circle-settings/about-settings-form.tsx",
            "src/components/onboarding/profile-location-step.tsx",
            "src/components/onboarding/pilot/frames/location-step.tsx",
            "src/components/forms/dynamic-field.tsx",
        ]) {
            expect(readFileSync(file, "utf8")).not.toContain(OLD);
        }
        const about = readFileSync("src/components/forms/circle-settings/about-settings-form.tsx", "utf8");
        const at = about.indexOf("(PERSONAL_AREA_NOTE) replaces the old line");
        expect(at > 0).toBe(true);
        const field = about.slice(at, at + 600);
        expect(field).toContain("? undefined");
        expect(field).toContain("ARTIST_SPOT_HINT");
        expect(field).toContain("Specify the location of the circle.");
    });

    test("both onboarding location steps open the picker as a personal profile", () => {
        const legacy = readFileSync("src/components/onboarding/profile-location-step.tsx", "utf8");
        expect(legacy).toContain('audience="personal"');
        expect(legacy).toContain("profileLocation");
        const pilot = readFileSync("src/components/onboarding/pilot/frames/location-step.tsx", "utf8");
        expect(pilot).toContain("profileLocation audience={audience}");
    });

    const old: [string, Location][] = [
        ["Exact, ticked", { ...base, precision: 4, exactConfirmedAt: new Date() }],
        ["Exact, not ticked", { ...base, precision: 4 }],
        ["Street", { ...base, precision: 3 }],
        ["City with a stored street", { ...base, precision: 2 }],
    ];
    for (const [label, value] of old) {
        test(`opening it on an old location (${label}) moves the form to City, no street, no opt-in`, async () => {
            const changes: Location[] = [];
            const { html, inputValues } = await mount({
                value,
                onChange: (next) => changes.push(next),
                profileLocation: true,
                audience: "personal",
            });
            expect(changes.length).toBeGreaterThan(0);
            const last = changes[changes.length - 1];
            expect(last.precision).toBe(2);
            expect("street" in last).toBe(false);
            expect("exactConfirmedAt" in last).toBe(false);
            expect(html).not.toContain("Hemgatan");
            expect(inputValues.join(" ")).not.toContain("Hemgatan");
        });
    }

    test("Country and Region are kept as chosen", async () => {
        for (const precision of [0, 1]) {
            const changes: Location[] = [];
            await mount({
                value: { country: "Sweden", region: "Stockholm", lngLat: HOME, precision },
                onChange: (next) => changes.push(next),
                profileLocation: true,
                audience: "personal",
            });
            expect(changes).toEqual([]);
        }
    });
});

describe("other audiences unchanged", () => {
    test("a circle or venue profile (default): slider up to Exact, the tick on Exact", async () => {
        const { html, sliderMax } = await mount({
            value: { ...base, precision: 4 },
            onChange: () => undefined,
            profileLocation: true,
            audience: "default",
        });
        expect(sliderMax).toBe("4");
        expect(html).toContain("Show my exact location publicly");
        expect(html).not.toContain(PERSONAL_AREA_NOTE);
    });

    test("a post or event location (not a profile): slider up to Exact, street kept", async () => {
        const changes: Location[] = [];
        const { sliderMax } = await mount({ value: { ...base, precision: 4 }, onChange: (n) => changes.push(n) });
        expect(sliderMax).toBe("4");
        expect(changes).toEqual([]);
    });
});

// Run: IS_BUILD=true bun test src/components/onboarding/pilot/frames/location-step-required.test.tsx
// F3 (2026-11-29): in onboarding, an artist or band profile's location is required. The artist frame
// has no "Skip for now", and Continue is disabled until a spot is picked. The personal frame keeps Skip.
// The map picker and the save action are stubbed; LocationStep itself is the real component.

import { describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("@/components/forms/location-picker", () => ({ default: () => null }));
mock.module("@/app/onboarding/pilot/actions", () => ({
    savePilotLocationAction: async () => ({ success: true, message: "" }),
}));
mock.module("@/components/ui/use-toast", () => ({ useToast: () => ({ toast: () => undefined }) }));

const { LocationStep } = await import("./location-step");

const SPOT = { precision: 4, city: "Stockholm", lngLat: { lng: 18.07, lat: 59.33 } };

const render = (props: Partial<React.ComponentProps<typeof LocationStep>>) =>
    renderToStaticMarkup(
        <LocationStep
            circleId="c1"
            showSearchToggle={false}
            audience="artist-spot"
            onContinue={() => undefined}
            {...props}
        />,
    );

// The Continue button's opening tag (the last button, and the only one ending in "Continue").
const continueButton = (html: string) =>
    html
        .split("<button")
        .map((part) => `<button${part}`)
        .find((part) => /^<button[^>]*>(?:(?!<\/button>).)*Continue<\/button>/.test(part))
        ?.split(">")[0] ?? "";
// The disabled attribute itself; the class list also contains Tailwind's "disabled:" variants.
const isDisabled = (tag: string) => / disabled=""/.test(tag);

describe("LocationStep", () => {
    test("required, no spot yet: no Skip, Continue disabled, a hint says why", () => {
        const html = render({ required: true });
        expect(html.includes("Skip for now")).toBe(false);
        expect(isDisabled(continueButton(html))).toBe(true);
        expect(html).toContain("Search for a place or tap the map to continue.");
    });

    test("required, spot already saved: Continue enabled, still no Skip", () => {
        const html = render({ required: true, initialLocation: SPOT as any });
        expect(html.includes("Skip for now")).toBe(false);
        expect(isDisabled(continueButton(html))).toBe(false);
        expect(html.includes("Search for a place or tap the map to continue.")).toBe(false);
    });

    test("not required (personal profile): Skip for now is there and Continue is enabled", () => {
        const html = render({ audience: "personal", onSkip: () => undefined });
        expect(html).toContain("Skip for now");
        expect(isDisabled(continueButton(html))).toBe(false);
    });

    // 2026-11-30: the artist frame asks for a public spot; the personal frame keeps the rough hint.
    test("artist frame: the pick-a-spot wording", () => {
        const html = render({ required: true });
        expect(html).toContain("Pick a spot where you&#x27;d like fans to find you on the map");
        expect(html).toContain("Please don&#x27;t use your home address.");
        expect(html).not.toContain("a nearby street or landmark");
    });

    test("personal frame: the rough-location hint", () => {
        const html = render({ audience: "personal", onSkip: () => undefined });
        expect(html).toContain("a nearby street or landmark is better than your home address");
    });
});

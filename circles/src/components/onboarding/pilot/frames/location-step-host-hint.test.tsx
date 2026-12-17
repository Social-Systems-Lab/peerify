// Run: IS_BUILD=true bun test src/components/onboarding/pilot/frames/location-step-host-hint.test.tsx
// Tim, 2026-12-17: the neutral-spot hint at the home-host onboarding location step. Onboarding has no
// separate home-host path: everyone sets their personal location in one shared step, and offer pins
// (hosting a show, a place to stay) come from it. So that step adds "Hosting shows or offering a place
// to stay? Place your pin at a neutral spot nearby, …". The artist spot step keeps its own hint.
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
const { HOST_ONBOARDING_LOCATION_HINT, NEUTRAL_SPOT_HINT, ARTIST_SPOT_HINT } = await import(
    "@/lib/profile-location-copy"
);

const textOf = (html: string) =>
    html
        .replace(/&#x27;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&");
const render = (audience: "personal" | "artist-spot") =>
    textOf(
        renderToStaticMarkup(
            <LocationStep circleId="c1" showSearchToggle={false} audience={audience} onContinue={() => undefined} />,
        ),
    );

describe("onboarding location step: the hosts' neutral-spot hint", () => {
    test("the wording: for hosts, then Tim's neutral-spot text", () => {
        expect(HOST_ONBOARDING_LOCATION_HINT).toBe(`Hosting shows or offering a place to stay? ${NEUTRAL_SPOT_HINT}`);
    });

    test("the personal location step (where hosts set the location their offer pins use) shows it", () => {
        expect(render("personal")).toContain(HOST_ONBOARDING_LOCATION_HINT);
    });

    test("the artist spot step doesn't: it keeps its own hint", () => {
        const html = render("artist-spot");
        expect(html).toContain(ARTIST_SPOT_HINT);
        expect(html).not.toContain(NEUTRAL_SPOT_HINT);
    });
});

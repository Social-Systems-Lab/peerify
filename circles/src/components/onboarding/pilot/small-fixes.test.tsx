// Run: IS_BUILD=true bun test src/components/onboarding/pilot/small-fixes.test.tsx
// Small fixes from the runsheet (Tim, 2026-12-01):
// - F14: a published artist profile's location in Settings has no clear button (it keeps a map spot;
//   picking a new spot still works); drafts and other profiles keep it;
// - F15: a picture saved in Settings shows in the profile header without a reload (EditableImage
//   follows its src);
// - F9: the end-of-setup screen says "You can publish now" only when nothing is missing; the checklist
//   includes "Confirm your email", so an artist who hasn't confirmed sees "Almost there";
// - F10: "Your personal profile is now active" says the personal profile is never on the public map.
// Real components in jsdom (mapbox-gl stubbed, the readiness check stubbed), the in-memory fake database.

import { describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";
import { createFakeDb } from "@/lib/testing/fake-db";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/onboarding/pilot",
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
mock.module("mapbox-gl", () => ({ default: { Map: class {}, Marker: class {}, accessToken: "" } }));
mock.module("next/navigation", () => ({
    useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
    usePathname: () => "/onboarding/pilot",
    redirect: () => undefined,
}));
mock.module("@/components/modules/home/actions", () => ({
    getUserPrivateAction: async () => null,
    updateCircleField: async () => ({ success: true }),
}));
let freshReadiness: { isReady: boolean; title?: string; items?: unknown[] } | null = null;
const realPilotActions = await import("@/app/onboarding/pilot/actions");
mock.module("@/app/onboarding/pilot/actions", () => ({
    ...realPilotActions,
    getPilotArtistReadinessAction: async () => freshReadiness && { title: "Step 2 of 2", items: [], ...freshReadiness },
}));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { canClearProfileLocation } = await import("@/lib/artist-map-spot");
const { getPilotArtistCircleReadiness, isPilotArtistCircleReadyToPublish } = await import("@/lib/data/circle");
const { default: LocationPicker } = await import("@/components/forms/location-picker");
const { default: EditableImage } = await import("@/components/modules/home/editable-image");
const { getArtistReadyCopy } = await import("./frames/artist/artist-ready-step");
const { PilotOnboardingFlow } = await import("./pilot-onboarding-flow");
const { RoleExplainerStep } = await import("./frames/role-explainer-step");

const mount = async (element: React.ReactElement) => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(element));
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
    });
    return {
        container,
        rerender: async (next: React.ReactElement) => {
            await act(async () => root.render(next));
        },
        unmount: async () => {
            await act(async () => root.unmount());
            container.remove();
        },
    };
};

const band = (publishStatus?: string) => ({
    circleType: "circle",
    publishStatus,
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
});

describe("F14: no clear button on a published artist's location", () => {
    test("published artist: can't clear; draft artist, personal and other profiles: can", () => {
        expect(canClearProfileLocation(band("published") as any)).toBe(false);
        expect(canClearProfileLocation(band(undefined) as any)).toBe(false); // no status = published
        expect(canClearProfileLocation(band("draft") as any)).toBe(true);
        expect(canClearProfileLocation({ circleType: "user" } as any)).toBe(true);
        expect(canClearProfileLocation({ circleType: "circle", publishStatus: "published" } as any)).toBe(true);
    });

    const spot = {
        precision: 4,
        city: "Stockholm",
        lngLat: { lng: 18.07, lat: 59.33 },
        publicSpotAt: new Date(),
    };
    const hasClearButton = async (allowClear?: boolean) => {
        const view = await mount(
            <LocationPicker
                value={spot as any}
                onChange={() => undefined}
                profileLocation
                audience="artist-spot"
                {...(allowClear === undefined ? {} : { allowClear })}
            />,
        );
        const found = Boolean(view.container.querySelector('button[aria-label="Clear location"]'));
        await view.unmount();
        return found;
    };

    test("the picker: the clear button by default, none with allowClear={false}", async () => {
        expect(await hasClearButton()).toBe(true);
        expect(await hasClearButton(false)).toBe(false);
    });
});

describe("F15: the header picture follows a picture saved in Settings", () => {
    test("a new src (after the page refreshes) is shown without a reload", async () => {
        const image = (src: string) => (
            <EditableImage id="picture" src={src} alt="Picture" fill circleId="c1" triggerGallery />
        );
        const view = await mount(image("/storage/c1/picture-old.png"));
        const shown = () => view.container.querySelector("img")?.getAttribute("src") ?? "";
        expect(shown()).toContain(encodeURIComponent("/storage/c1/picture-old.png"));
        await view.rerender(image("/storage/c1/picture-new.png"));
        expect(shown()).toContain(encodeURIComponent("/storage/c1/picture-new.png"));
        await view.unmount();
    });
});

describe("F9: the end-of-setup screen", () => {
    test("the wording: 'publish now' only when ready", () => {
        expect(getArtistReadyCopy(true).subtitle).toBe("You can publish now, or add more information first.");
        expect(getArtistReadyCopy(false).subtitle.includes("publish now")).toBe(false);
        expect(getArtistReadyCopy(false).subtitle).toContain("still missing");
        expect(getArtistReadyCopy(null).subtitle.includes("publish now")).toBe(false);
    });

    const endScreen = async (isReady: boolean) => {
        freshReadiness = { isReady };
        const view = await mount(
            <PilotOnboardingFlow
                personalCircle={{ _id: "me", did: "did-me", handle: "me", circleType: "user" } as any}
                artistCircle={{ _id: "a1", handle: "owls", circleType: "circle", enabledModules: ["home"] } as any}
                initialArtistReadiness={{ isReady: false, title: "Step 2 of 2", items: [] } as any}
                initialArtistTracks={[]}
                initialStep={"artist-ready" as any}
            />,
        );
        const html = view.container.innerHTML;
        await view.unmount();
        return html;
    };

    test("items missing: no 'You can publish now'", async () => {
        const html = await endScreen(false);
        expect(html).toContain("Almost there");
        expect(html.includes("You can publish now")).toBe(false);
    });

    test("nothing missing: 'You can publish now'", async () => {
        const html = await endScreen(true);
        expect(html).toContain("Your artist profile is set up");
        expect(html).toContain("You can publish now");
    });
});

describe("F9 follow-up: 'Confirm your email' on the checklist", () => {
    const agreed = Object.fromEntries(
        ["truth", "constructive", "respect", "privacy", "responsibility"].map((id) => [
            id,
            { accepted: true, acceptedAt: new Date() },
        ]),
    );
    // An artist profile with everything else done, made by "did-creator".
    const artist = {
        _id: "a1",
        handle: "owls",
        circleType: "circle",
        createdBy: "did-creator",
        publishStatus: "draft",
        picture: { url: "/storage/a1/picture.png" },
        description: "We play loud.",
        location: { precision: 4, city: "Stockholm", lngLat: { lng: 18.07, lat: 59.33 }, publicSpotAt: new Date() },
        metadata: { peerify: { autoProvisionedFromSignup: true, managedIdentity: true, identityType: "band" } },
    };
    const withCreator = (extra: Record<string, unknown>) =>
        fakeDb.reset({
            Circles: [
                { _id: "me", did: "did-creator", circleType: "user", communityGuidelinesAcceptance: agreed, ...extra },
            ],
        });

    test("unconfirmed creator: the email item is unticked and the checklist isn't ready", async () => {
        withCreator({ isEmailVerified: false });
        const readiness = await getPilotArtistCircleReadiness(artist as any);
        expect(readiness.items.find((item) => item.key === "email")).toEqual({
            key: "email",
            label: "Confirm your email",
            complete: false,
        });
        expect(readiness.isReady).toBe(false);
        // The server's publish bar is unchanged: the publish email check refuses with its own message.
        expect(await isPilotArtistCircleReadyToPublish(artist as any)).toBe(true);
    });

    test("confirmed, or an account from before email confirmation (no field): ticked, ready", async () => {
        withCreator({ isEmailVerified: true });
        expect((await getPilotArtistCircleReadiness(artist as any)).isReady).toBe(true);
        withCreator({});
        expect((await getPilotArtistCircleReadiness(artist as any)).isReady).toBe(true);
    });

    test("the end-of-setup screen for an unconfirmed artist: 'Almost there', with the email item", async () => {
        withCreator({ isEmailVerified: false });
        freshReadiness = await getPilotArtistCircleReadiness(artist as any);
        const view = await mount(
            <PilotOnboardingFlow
                personalCircle={{ _id: "me", did: "did-creator", handle: "me", circleType: "user" } as any}
                artistCircle={artist as any}
                initialArtistReadiness={{ isReady: false, title: "Step 2 of 2", items: [] } as any}
                initialArtistTracks={[]}
                initialStep={"artist-ready" as any}
            />,
        );
        const html = view.container.innerHTML;
        await view.unmount();
        expect(html).toContain("Almost there");
        expect(html).toContain("Confirm your email");
        expect(html.includes("You can publish now")).toBe(false);
    });
});

describe("F10: 'Your personal profile is now active'", () => {
    test("says the personal profile is never on the public map", async () => {
        const view = await mount(
            <RoleExplainerStep role="artist" onGoToProfile={() => undefined} onContinueSetup={() => undefined} />,
        );
        const text = view.container.textContent ?? "";
        await view.unmount();
        expect(text).toContain("Your personal profile is never shown on the public map");
        expect(text.includes("by default")).toBe(false);
    });
});

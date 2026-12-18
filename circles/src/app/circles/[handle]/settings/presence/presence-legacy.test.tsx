// Run: IS_BUILD=true bun test "src/app/circles/[handle]/settings/presence/presence-legacy.test.tsx"
// Legacy Kamooni "Offers and needs" hidden from Settings (Tim, 2026-12-06): the Offers entry and page
// are for personal profiles and venues only (Crew offers). Artists and plain circles don't see the
// entry, and an old link to the page goes to About. Session, permission check and circle lookup are
// stubbed; nothing is read from or written to a database.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

let circle: Record<string, unknown> = {};
let pathname = "/circles/x/settings/about";

class Redirect extends Error {
    constructor(public url: string) {
        super("NEXT_REDIRECT");
    }
}
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    redirect: (url: string) => {
        throw new Redirect(url);
    },
    usePathname: () => pathname,
    useRouter: () => ({ push: () => undefined, refresh: () => undefined, replace: () => undefined }),
    useSearchParams: () => new URLSearchParams(),
}));
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => "did:test:owner",
    isAuthorized: async () => true,
}));
const realCircle = await import("@/lib/data/circle");
mock.module("@/lib/data/circle", () => ({ ...realCircle, getCircleByHandle: async () => circle }));
// The personal offer spot read (2026-12-18): no database here.
mock.module("@/lib/data/offer-spot", () => ({ getOfferSpot: async () => undefined, setOfferSpot: async () => false }));
// Neither the form nor the banner is under test.
mock.module("@/components/forms/circle-settings/presence-settings-form", () => ({
    PresenceSettingsForm: () => <div data-presence-form="" />,
}));
mock.module("@/components/modules/community/community-participation-banner", () => ({
    CommunityParticipationBanner: () => null,
}));

const { default: PresenceSettingsPage } = await import("./page");
const { SettingsLayoutWrapper } = await import("../settings-layout-wrapper");

const managed = (identityType: string) => ({
    _id: "64fc00000000000000000001",
    handle: "x",
    circleType: "circle",
    metadata: { peerify: { managedIdentity: true, identityType } },
});
const personal = { _id: "64fc00000000000000000002", handle: "x", circleType: "user" };
const plainCircle = { _id: "64fc00000000000000000003", handle: "x", circleType: "circle" };
const LEGACY_TYPES = {
    artist: managed("artist"),
    band: managed("band"),
    dj: managed("dj"),
    producer: managed("producer"),
    plainCircle,
};

const renderPage = async () =>
    PresenceSettingsPage({ params: Promise.resolve({ handle: "x" }), searchParams: Promise.resolve({}) });

beforeEach(() => {
    pathname = "/circles/x/settings/about";
});

describe("the Offers page", () => {
    test("artists and plain circles: redirected to About", async () => {
        for (const [name, value] of Object.entries(LEGACY_TYPES)) {
            circle = value;
            const error = await renderPage().then(
                () => null,
                (e: unknown) => e,
            );
            expect(error instanceof Redirect ? error.url : `no redirect (${name})`).toBe("/circles/x/settings/about");
        }
    });

    test("a personal profile and a venue: the page with the form", async () => {
        for (const value of [personal, managed("venue")]) {
            circle = value;
            const html = renderToStaticMarkup(await renderPage());
            expect(html).toContain("data-presence-form");
            expect(html).toContain("Offers");
            expect(html).not.toContain("Offers and needs");
        }
    });
});

describe("the Settings nav", () => {
    const nav = (value: Record<string, unknown>) =>
        renderToStaticMarkup(
            <SettingsLayoutWrapper circle={value as any}>
                <div />
            </SettingsLayoutWrapper>,
        );

    test("artists and plain circles: no Offers entry", () => {
        for (const value of Object.values(LEGACY_TYPES)) {
            const html = nav(value);
            expect(html).toContain("About");
            expect(html).not.toContain("settings/presence");
            expect(html).not.toContain("Offers");
        }
    });

    test("a personal profile and a venue: the Offers entry", () => {
        for (const value of [personal, managed("venue")]) {
            const html = nav(value);
            expect(html).toContain("Offers");
            expect(html).not.toContain("Offers and needs");
        }
    });
});

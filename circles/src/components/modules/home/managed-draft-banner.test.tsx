// Run: IS_BUILD=true bun test src/components/modules/home/managed-draft-banner.test.tsx
// The Draft banner on a draft profile's home page (F24, Tim 2026-12-01): it said "Publish when you're
// ready" (and left Publish enabled) while the creator's email was unconfirmed, though the publish check
// refuses that. It now lists what's still needed, in the checklist's words, the email included, and
// Publish is disabled until nothing is. The team looking at someone else's draft reads that the creator
// has to confirm. Real data layer on the in-memory fake database; the banner renders to HTML.

import { describe, expect, mock, test } from "bun:test";
import { readFileSync } from "fs";
import path from "path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
mock.module("next/navigation", () => ({
    useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
    usePathname: () => "/circles/owls/home",
}));

const { getDraftPublishMissing } = await import("@/lib/data/draft-publish-checklist");
const { getPilotArtistCircleReadiness } = await import("@/lib/data/circle");
const { CREATOR_CONFIRM_EMAIL_ITEM, DRAFT_BANNER_READY } = await import("@/lib/peerify/draft-banner-copy");
const { ManagedDraftBanner } = await import("./managed-draft-banner");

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
} as any;
// A venue: no artist publish bar, but the same email check on publishing.
const venue = {
    _id: "v1",
    handle: "hall",
    circleType: "circle",
    createdBy: "did-creator",
    publishStatus: "draft",
    metadata: { peerify: { managedIdentity: true, identityType: "venue" } },
} as any;
const withCreator = (extra: Record<string, unknown>) =>
    fakeDb.reset({
        Circles: [
            { _id: "me", did: "did-creator", circleType: "user", communityGuidelinesAcceptance: agreed, ...extra },
        ],
    });

describe("what the Draft banner lists (server)", () => {
    test("only the email missing: the checklist's own words, not 'ready'", async () => {
        withCreator({ isEmailVerified: false });
        const missing = await getDraftPublishMissing(artist, "did-creator");
        const checklist = await getPilotArtistCircleReadiness(artist);
        expect(missing).toEqual(["Confirm your email"]);
        expect(missing).toEqual(checklist.items.filter((i) => !i.complete).map((i) => i.label));
    });

    test("the team looking at someone else's draft: the creator has to confirm", async () => {
        withCreator({ isEmailVerified: false });
        expect(await getDraftPublishMissing(artist, "did-admin")).toEqual([CREATOR_CONFIRM_EMAIL_ITEM]);
    });

    test("several things missing: all of them, in the checklist's order", async () => {
        withCreator({ isEmailVerified: false });
        const missing = await getDraftPublishMissing({ ...artist, picture: undefined, description: "" }, "did-creator");
        expect(missing).toEqual(["Add a picture", "Add About text", "Confirm your email"]);
    });

    test("nothing missing: confirmed, or an account from before email confirmation", async () => {
        withCreator({ isEmailVerified: true });
        expect(await getDraftPublishMissing(artist, "did-creator")).toEqual([]);
        withCreator({});
        expect(await getDraftPublishMissing(artist, "did-creator")).toEqual([]);
    });

    test("a venue: the email only, as the publish check asks of every profile", async () => {
        withCreator({ isEmailVerified: false });
        expect(await getDraftPublishMissing(venue, "did-creator")).toEqual(["Confirm your email"]);
        expect(await getDraftPublishMissing(venue, "did-admin")).toEqual([CREATOR_CONFIRM_EMAIL_ITEM]);
        withCreator({ isEmailVerified: true });
        expect(await getDraftPublishMissing(venue, "did-creator")).toEqual([]);
    });
});

describe("the banner", () => {
    const render = (missing: string[], showContinueSetup = false) =>
        renderToStaticMarkup(
            <ManagedDraftBanner circleId="a1" missing={missing} showContinueSetup={showContinueSetup} />,
        );

    test("email unconfirmed: says so, not 'Publish when you're ready', and Publish is disabled", () => {
        const html = render(["Confirm your email"]);
        expect(html).toContain("Still needed before it can be published: confirm your email.");
        expect(html).not.toContain("Publish when you&#x27;re ready");
        const publishButton =
            /<button[^>]*disabled=""[^>]*title="Still needed before it can be published: confirm your email\."/;
        expect(publishButton.test(html)).toBe(true);
        expect(html).not.toContain("Continue setup");
    });

    test("nothing missing: 'Publish when you're ready', Publish enabled", () => {
        const html = render([]);
        expect(html).toContain(DRAFT_BANNER_READY.replace("'", "&#x27;"));
        expect(html).toContain("Publish profile");
        expect(html).not.toContain('disabled=""');
    });

    test("setup steps left on the owner's own artist profile: Continue setup, and the list", () => {
        const html = render(["Add a picture", "Confirm your email"], true);
        expect(html).toContain("Continue setup");
        expect(html).toContain("add a picture, confirm your email.");
    });

    test("the home page passes the server's list to the banner", () => {
        const layout = readFileSync(path.join(process.cwd(), "src/app/circles/[handle]/layout.tsx"), "utf8");
        const home = readFileSync(path.join(process.cwd(), "src/components/modules/home/home-content.tsx"), "utf8");
        expect(layout).toContain("await getDraftPublishMissing(circle, userDid)");
        expect(layout).toContain("draftPublishMissing={draftPublishMissing}");
        expect(home).toContain("missing={draftPublishMissing}");
        expect(home).not.toContain("Publish when you");
    });
});

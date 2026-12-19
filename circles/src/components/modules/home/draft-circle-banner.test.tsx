// Run: IS_BUILD=true bun test src/components/modules/home/draft-circle-banner.test.tsx
// BACKLOG 45 (Tim, 19 December 2026): a draft circle's own pages show its admins a clear "Draft — not
// visible to others yet" banner with a link to where they publish (the Settings → About publish card).
// Only for drafts, only for those who can edit, never on personal profiles; managed artist and venue
// drafts keep their own banner (same first line, own Publish button), so never two banners.

import { describe, expect, mock, test } from "bun:test";
import { readFileSync } from "fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("next/navigation", () => ({
    useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
    usePathname: () => "/circles/owls/home",
}));

const { DRAFT_NOT_VISIBLE, DRAFT_PUBLISH_ANCHOR, draftPublishHref, showsDraftCircleBanner } = await import(
    "@/lib/peerify/draft-banner-copy"
);
const { DraftCircleBanner } = await import("./draft-circle-banner");
const { ManagedDraftBanner } = await import("./managed-draft-banner");

describe("who sees the Draft banner", () => {
    test("a draft circle, for those who can edit it", () => {
        expect(showsDraftCircleBanner({ circleType: "circle", publishStatus: "draft" }, true)).toBe(true);
        expect(showsDraftCircleBanner({ circleType: "project", publishStatus: "draft" }, true)).toBe(true);
    });
    test("not for visitors, members or moderators who can't edit", () => {
        expect(showsDraftCircleBanner({ circleType: "circle", publishStatus: "draft" }, false)).toBe(false);
    });
    test("not once it's published or pending verification, nor on an old circle without a status", () => {
        expect(showsDraftCircleBanner({ circleType: "circle", publishStatus: "published" }, true)).toBe(false);
        expect(showsDraftCircleBanner({ circleType: "circle", publishStatus: "pending_verification" }, true)).toBe(
            false,
        );
        expect(showsDraftCircleBanner({ circleType: "circle" }, true)).toBe(false);
    });
    test("never on a personal profile", () => {
        expect(showsDraftCircleBanner({ circleType: "user", publishStatus: "draft" }, true)).toBe(false);
        expect(showsDraftCircleBanner(undefined, true)).toBe(false);
    });
});

describe("what it says and where it links", () => {
    test("the clear line and a link to the publish card in Settings → About", () => {
        const html = renderToStaticMarkup(<DraftCircleBanner handle="owls" />);
        expect(html).toContain(DRAFT_NOT_VISIBLE);
        expect(DRAFT_NOT_VISIBLE).toBe("Draft — not visible to others yet.");
        expect(html).toContain('href="/circles/owls/settings/about#publish"');
        expect(html).toContain("Go to Publish");
    });
    test("an odd handle is encoded", () => {
        expect(draftPublishHref("a b")).toBe("/circles/a%20b/settings/about#publish");
    });
    test("the publish card carries the anchor", () => {
        const page = readFileSync("src/app/circles/[handle]/settings/about/page.tsx", "utf8");
        expect(page).toContain("id={DRAFT_PUBLISH_ANCHOR}");
        expect(DRAFT_PUBLISH_ANCHOR).toBe("publish");
    });
    test("the managed artist/venue banner opens with the same line", () => {
        const html = renderToStaticMarkup(<ManagedDraftBanner circleId="a1" missing={[]} showContinueSetup={false} />);
        expect(html).toContain(DRAFT_NOT_VISIBLE);
        expect(html).not.toContain("only admins and moderators can see this");
    });
    test("HomeContent (every tab, from the circle layout) shows it, never alongside the managed banner", () => {
        const home = readFileSync("src/components/modules/home/home-content.tsx", "utf8");
        expect(home).toContain("!showManagedDraftBanner && showsDraftCircleBanner(circle, authorizedToEdit)");
        const layout = readFileSync("src/app/circles/[handle]/layout.tsx", "utf8");
        expect(layout).toContain("<HomeContent");
        expect(layout).toContain("authorizedToEdit={authorizedToEdit}");
    });
});

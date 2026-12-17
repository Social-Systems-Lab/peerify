// Run: IS_BUILD=true bun test src/components/modules/feeds/signed-out-noticeboard.test.tsx
// Staging, 2026-12-16: signed out, a profile's Noticeboard (/circles/<handle>/feed) stayed on
// "Feed loading…" for ever. getFeedByHandleAction returned nothing to anyone signed out (since
// 2025-03), so the page never got its feed. Now the feed's own access rule decides, as it already
// did for the posts (getPostsAction): the Noticeboard is open to "everyone" by default, Crew isn't.
// A refused or missing feed shows "Nothing to show here." instead of loading for ever. Community needs
// sign-in (2026-12-17; community-sign-in.test.tsx).
// Mounted in jsdom with the real server actions; the database is in-memory fakes, the session stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/circles/tim-solo/feed",
    pretendToBeVisual: true,
});
const g = globalThis as any;
for (const key of Object.getOwnPropertyNames(dom.window)) {
    if (!(key in g)) {
        try {
            g[key] = (dom.window as any)[key];
        } catch {
            // not needed here
        }
    }
}
g.window = dom.window;
g.document = dom.window.document;
g.IS_REACT_ACT_ENVIRONMENT = true;
const matchMedia = (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
});
g.matchMedia = matchMedia;
dom.window.matchMedia = matchMedia;

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid, // isAuthorized stays real: the access rules are tested
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined }),
    usePathname: () => "/circles/tim-solo/feed",
    useSearchParams: () => new URLSearchParams(),
    redirect: (url: string) => {
        throw new Error(`redirect ${url}`);
    },
}));

const { getFeedByHandleAction, getPostsAction } = await import("./actions");
const { createStore, Provider } = await import("jotai");
const { default: FeedsModule } = await import("./feeds");
const { default: CommunityModule } = await import("../community/community");
const { createRoot } = await import("react-dom/client");
const { act } = await import("react");

const BAND_ID = "64f700000000000000000001";
const NOTICEBOARD = "64f7000000000000000000f1";
const COMMUNITY = "64f7000000000000000000f2";
const CREW = "64f7000000000000000000f3";
const ADMIN = "did:test:admin";
const BAND = {
    _id: new ObjectId(BAND_ID),
    did: "did:test:band",
    handle: "tim-solo",
    name: "Tim Solo",
    circleType: "circle",
    publishStatus: "published",
    metadata: { peerify: { managedIdentity: true } },
};
const AUTHOR = { _id: "64f7000000000000000000a1", did: ADMIN, handle: "tim", name: "Tim", isVerified: true };
const POST = {
    _id: "64f7000000000000000000p1",
    feedId: NOTICEBOARD,
    createdBy: ADMIN,
    author: AUTHOR,
    content: "Gig tonight",
    createdAt: new Date("2026-12-15T12:00:00Z"),
    reactions: {},
    comments: 0,
    media: [],
    userGroups: ["everyone"],
};

beforeEach(() => {
    sessionDid = undefined;
    document.body.innerHTML = "";
    fakeDb.reset({
        Circles: [
            BAND,
            { _id: new ObjectId(AUTHOR._id), did: ADMIN, handle: "tim", circleType: "user", isVerified: true },
        ],
        Feeds: [
            { _id: new ObjectId(NOTICEBOARD), circleId: BAND_ID, handle: "default", name: "Noticeboard" },
            { _id: new ObjectId(COMMUNITY), circleId: BAND_ID, handle: "community", name: "Community" },
            { _id: new ObjectId(CREW), circleId: BAND_ID, handle: "crew", name: "Crew" },
        ],
        Members: [{ userDid: ADMIN, circleId: BAND_ID, userGroups: ["admins", "moderators", "members"] }],
    });
    // What the posts pipeline returns for this feed (the fake has no pipeline engine).
    fakeDb.setAggregateResult("Posts", [POST]);
});

const plainBand = () => JSON.parse(JSON.stringify(BAND));
const mount = async (element: React.ReactElement) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
        root.render(<Provider store={createStore()}>{element}</Provider>);
    });
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
    });
    return host;
};

describe("signed out: a profile's Noticeboard", () => {
    test("shows its posts, not 'Feed loading…'", async () => {
        const host = await mount(<FeedsModule circle={plainBand()} searchParams={Promise.resolve({})} />);

        expect(host.textContent).not.toContain("Feed loading");
        expect(host.textContent).toContain("Gig tonight");
    });

    test("the feed and its posts come from the server actions, as for a signed-in visitor", async () => {
        const feed = await getFeedByHandleAction(BAND_ID, "default");
        expect(feed?._id?.toString()).toBe(NOTICEBOARD);
        const posts = await getPostsAction(NOTICEBOARD, BAND_ID, 20, 0, "new");
        expect(posts.map((p) => p.content)).toEqual(["Gig tonight"]);

        sessionDid = ADMIN;
        expect((await getFeedByHandleAction(BAND_ID, "default"))?._id?.toString()).toBe(NOTICEBOARD);
    });

    test("a Noticeboard closed to visitors by its rules: refused, and the page says so", async () => {
        await (fakeDb.module as any).Circles.updateOne(
            { _id: new ObjectId(BAND_ID) },
            { $set: { accessRules: { feed: { view: ["admins", "moderators", "members"] } } } },
        );
        expect(await getFeedByHandleAction(BAND_ID, "default")).toBeNull();

        const host = await mount(<FeedsModule circle={plainBand()} searchParams={Promise.resolve({})} />);
        expect(host.textContent).toContain("Nothing to show here.");
        expect(host.textContent).not.toContain("Gig tonight");
    });

    test("a profile with no Noticeboard yet: 'Nothing to show here.', not loading for ever", async () => {
        await (fakeDb.module as any).Feeds.deleteMany({});
        const host = await mount(<FeedsModule circle={plainBand()} searchParams={Promise.resolve({})} />);
        expect(host.textContent).toContain("Nothing to show here.");
    });
});

describe("signed out: Crew and Community", () => {
    test("Crew stays refused (admins, moderators and Crew only)", async () => {
        expect(await getFeedByHandleAction(BAND_ID, "crew")).toBeNull();
    });

    test("Community needs sign-in (Tim, 2026-12-17): refused signed out, even when open to everyone", async () => {
        expect(await getFeedByHandleAction(BAND_ID, "community")).toBeNull();

        sessionDid = ADMIN;
        expect((await getFeedByHandleAction(BAND_ID, "community"))?._id?.toString()).toBe(COMMUNITY);
    });

    test("Community closed by its rules to someone signed in: refused, and the page says so", async () => {
        await (fakeDb.module as any).Circles.updateOne(
            { _id: new ObjectId(BAND_ID) },
            { $set: { accessRules: { community: { view: ["admins", "moderators"] } } } },
        );
        sessionDid = "did:test:stranger";
        expect(await getFeedByHandleAction(BAND_ID, "community")).toBeNull();

        const host = await mount(<CommunityModule circle={plainBand()} />);
        expect(host.textContent).toContain("Nothing to show here.");
        expect(host.textContent).not.toContain("Community loading");
    });
});

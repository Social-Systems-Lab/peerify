// Run: IS_BUILD=true bun test "src/app/circles/[handle]/community/community-sign-in.test.tsx"
// Tim, 2026-12-17: Community is for signed-in people. A visitor sees "Sign in to see the community"
// instead of posts, and the server refuses them too: features.community.view has needsSignIn, which
// isAuthorized (server and client) applies before the access rules, so "everyone" means anyone
// signed in. Covers the feed, its posts, a Community post's own page check and previews
// (canUserViewPost). The Noticeboard stays open to visitors. Fake db; the session is stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { renderToStaticMarkup } from "react-dom/server";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid, // isAuthorized stays real
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    redirect: (url: string) => {
        throw new Error(`redirect ${url}`);
    },
    notFound: () => {
        throw new Error("notFound");
    },
}));

const { default: CommunityPage } = await import("./page");
const { default: CommunityModule } = await import("@/components/modules/community/community");
const { getFeedByHandleAction, getPostsAction } = await import("@/components/modules/feeds/actions");
const { canUserViewPost } = await import("@/lib/data/feed");
const { isAuthorized } = await import("@/lib/auth/auth");
const clientAuth = await import("@/lib/auth/client-auth");
const { features } = await import("@/lib/data/constants");

const BAND_ID = "64f800000000000000000001";
const COMMUNITY = "64f8000000000000000000f2";
const NOTICEBOARD = "64f8000000000000000000f1";
const POST_ID = "64f8000000000000000000a1";
const FAN = "did:test:fan"; // signed in, verified, follows nobody
const BAND = {
    _id: new ObjectId(BAND_ID),
    did: "did:test:band",
    handle: "tim-solo",
    name: "Tim Solo",
    circleType: "circle",
    publishStatus: "published",
    metadata: { peerify: { managedIdentity: true } },
};

beforeEach(() => {
    sessionDid = undefined;
    fakeDb.reset({
        Circles: [BAND, { _id: new ObjectId(), did: FAN, handle: "fan", circleType: "user", isVerified: true }],
        Feeds: [
            { _id: new ObjectId(NOTICEBOARD), circleId: BAND_ID, handle: "default", name: "Noticeboard" },
            { _id: new ObjectId(COMMUNITY), circleId: BAND_ID, handle: "community", name: "Community" },
        ],
        Posts: [
            {
                _id: new ObjectId(POST_ID),
                feedId: COMMUNITY,
                createdBy: FAN,
                postType: "community",
                content: "Who's going tonight?",
                createdAt: new Date("2026-12-16T12:00:00Z"),
                userGroups: ["everyone"],
                reactions: {},
                comments: 0,
            },
        ],
        Members: [],
    });
});

const openPage = async () => CommunityPage({ params: Promise.resolve({ handle: "tim-solo" }) });
const communityPost = async () => {
    const doc = await (fakeDb.module as any).Posts.findOne({ _id: new ObjectId(POST_ID) });
    return { ...doc, _id: POST_ID } as any;
};

describe("the Community page", () => {
    test("signed out: 'Sign in to see the community' and a sign-in link back here, no posts, no feed made", async () => {
        await (fakeDb.module as any).Feeds.deleteMany({ handle: "community" });
        const html = renderToStaticMarkup(await openPage());

        expect(html).toContain("Sign in to see the community");
        expect(html).toContain(`href="/login?redirectTo=${encodeURIComponent("/circles/tim-solo/community")}"`);
        expect(html).not.toContain("Who&#x27;s going tonight?");
        expect(await (fakeDb.module as any).Feeds.findOne({ handle: "community" })).toBeNull();
    });

    test("signed in: the Community itself", async () => {
        sessionDid = FAN;
        const page = (await openPage()) as any;
        expect(page.type).toBe(CommunityModule);
    });
});

describe("the server refuses visitors too", () => {
    test("the feed: refused signed out, given to anyone signed in", async () => {
        expect(await getFeedByHandleAction(BAND_ID, "community")).toBeNull();
        sessionDid = FAN;
        expect((await getFeedByHandleAction(BAND_ID, "community"))?._id?.toString()).toBe(COMMUNITY);
    });

    test("the posts: refused signed out", async () => {
        const refusal = await getPostsAction(COMMUNITY, BAND_ID, 20, 0, "new", undefined, "community").then(
            () => "no refusal",
            (error: Error) => error.message,
        );
        expect(refusal).toBe("redirect /unauthorized");
    });

    test("a Community post's own page and previews: refused signed out, open to someone signed in", async () => {
        expect(await canUserViewPost(await communityPost(), undefined)).toBe(false);
        expect(await canUserViewPost(await communityPost(), FAN)).toBe(true);
    });

    test("even a circle whose rules say 'everyone' can't open Community to visitors", async () => {
        await (fakeDb.module as any).Circles.updateOne(
            { _id: new ObjectId(BAND_ID) },
            { $set: { accessRules: { community: { view: ["everyone"] } } } },
        );
        expect(await isAuthorized(undefined, BAND_ID, features.community.view)).toBe(false);
        expect(await isAuthorized(FAN, BAND_ID, features.community.view)).toBe(true);
    });

    test("the Noticeboard stays open to visitors", async () => {
        expect(await isAuthorized(undefined, BAND_ID, features.feed.view)).toBe(true);
        expect((await getFeedByHandleAction(BAND_ID, "default"))?._id?.toString()).toBe(NOTICEBOARD);
    });
});

describe("the in-browser check agrees", () => {
    const circle = { _id: BAND_ID, accessRules: { community: { view: ["everyone"] }, feed: { view: ["everyone"] } } };
    const fan = { did: FAN, isVerified: true, memberships: [] };

    test("Community: no for a visitor, yes for someone signed in; the Noticeboard: yes for both", () => {
        expect(clientAuth.isAuthorized(undefined, circle as any, features.community.view)).toBe(false);
        expect(clientAuth.hasFeatureAccessIgnoringVerification(undefined, circle as any, features.community.view)).toBe(
            false,
        );
        expect(clientAuth.isAuthorized(fan as any, circle as any, features.community.view)).toBe(true);
        expect(clientAuth.isAuthorized(undefined, circle as any, features.feed.view)).toBe(true);
    });
});

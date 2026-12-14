// Run: IS_BUILD=true bun test src/lib/data/acting-author-refusal.test.ts
// Acting as a circle never falls back to the person (2026-12-14). On prod, a band without a did
// posted in its own Community as the admin behind it (name and picture), revealing who runs the band:
// resolveActingAuthor silently used the account's own did whenever acting as the circle wasn't
// possible. It now refuses with a message, and nothing is stored: posts (Noticeboard, Community,
// Crew, discussions), post comments, song comments, likes and unlikes.
// Real actions on the in-memory database; the session is stubbed and the permission to post/comment
// is allowed (not what is tested). Acting as the circle is checked for real.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    isAuthorized: async () => true,
    getAuthenticatedUserDid: async () => sessionDid,
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realChat = await import("@/lib/data/chat");
mock.module("@/lib/data/chat", () => ({ ...realChat, validateMentionPermissions: async () => undefined }));
const realNotifications = await import("@/lib/data/notifications");
mock.module("@/lib/data/notifications", () => ({
    ...realNotifications,
    sendNotifications: async () => undefined,
    notifyPostLike: async () => undefined,
    notifyCommentLike: async () => undefined,
}));

// createPostAction sets unused optional fields to undefined (the real driver stores them as null);
// the fake refuses explicit undefined, so they're dropped here. Not what is tested.
const realFeed = { ...(await import("@/lib/data/feed")) }; // a copy: mock.module rebinds the live module
const realCreatePost = realFeed.createPost;
mock.module("@/lib/data/feed", () => ({
    ...realFeed,
    createPost: (post: Record<string, unknown>) =>
        realCreatePost(Object.fromEntries(Object.entries(post).filter(([, v]) => v !== undefined)) as any),
}));

const { createPostAction, createCommentAction, likeContentAction, unlikeContentAction } = await import(
    "@/components/modules/feeds/actions"
);
const { createTrackCommentAction } = await import("@/components/modules/music/comment-actions");
const { resolveActingAuthor } = await import("./acting-identity");

const BAND_ID = "64c700000000000000000001"; // managed identity, has a did
const OLD_BAND_ID = "64c700000000000000000002"; // managed identity, NO did (the prod case)
const PLAIN_ID = "64c700000000000000000003"; // an ordinary circle, not a managed identity
const OTHER_BAND_ID = "64c700000000000000000004"; // managed identity the admin doesn't run
const FEED_ID = "64c7000000000000000000f1"; // OLD_BAND's Community feed
const POST_ID = "64c7000000000000000000a1";
const TRACK_ID = "64c7000000000000000000d1";
const ADMIN = "did:test:admin";
const ADMIN_NAME = "Private Admin Person";

const managed = (id: string, name: string, did?: string) => ({
    _id: new ObjectId(id),
    ...(did ? { did } : {}),
    name,
    handle: name.toLowerCase().replace(/\s+/g, "-"),
    circleType: "circle",
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
});

beforeEach(() => {
    sessionDid = ADMIN;
    fakeDb.reset({
        Circles: [
            managed(BAND_ID, "Good Band", "did:test:band"),
            managed(OLD_BAND_ID, "Old Band"),
            managed(OTHER_BAND_ID, "Other Band", "did:test:other-band"),
            {
                _id: new ObjectId(PLAIN_ID),
                did: "did:test:plain",
                name: "Plain",
                handle: "plain",
                circleType: "circle",
            },
            {
                _id: new ObjectId(),
                did: ADMIN,
                name: ADMIN_NAME,
                handle: "admin",
                circleType: "user",
                verificationStatus: "verified",
                isVerified: true,
            },
        ],
        Members: [
            { userDid: ADMIN, circleId: BAND_ID, userGroups: ["admins", "members"] },
            { userDid: ADMIN, circleId: OLD_BAND_ID, userGroups: ["admins", "members"] },
            { userDid: ADMIN, circleId: PLAIN_ID, userGroups: ["admins", "members"] },
            { userDid: ADMIN, circleId: OTHER_BAND_ID, userGroups: ["members"] },
        ],
        Feeds: [{ _id: new ObjectId(FEED_ID), circleId: OLD_BAND_ID, handle: "community", name: "Community" }],
        Posts: [
            {
                _id: new ObjectId(POST_ID),
                feedId: FEED_ID,
                createdBy: "did:test:someone",
                content: "a post",
                createdAt: new Date(),
                reactions: {},
                comments: 0,
            },
        ],
        Tracks: [{ _id: new ObjectId(TRACK_ID), artistProfileId: OLD_BAND_ID, title: "Song" }],
    });
});

const communityPost = (circleId: string, postAsCircleId?: string) => {
    const formData = new FormData();
    formData.append("circleId", circleId);
    if (postAsCircleId) formData.append("postAsCircleId", postAsCircleId);
    formData.append("postType", "community");
    formData.append("content", "hello");
    formData.append("userGroups", "everyone");
    return createPostAction(formData);
};
const postsBy = (did: string) => fakeDb.col("Posts").docs.filter((p) => p.createdBy === did);

describe("resolveActingAuthor", () => {
    test("no circle asked for, or your own: you", async () => {
        expect(await resolveActingAuthor(ADMIN)).toEqual({ ok: true, authorDid: ADMIN });
        const own = String(fakeDb.col("Circles").docs.find((c) => c.did === ADMIN)!._id);
        const asOwn = await resolveActingAuthor(ADMIN, own);
        expect(asOwn.ok && asOwn.authorDid).toBe(ADMIN);
    });

    test("a managed identity you administer, with a did: the circle", async () => {
        const asBand = await resolveActingAuthor(ADMIN, BAND_ID);
        expect(asBand.ok && asBand.authorDid).toBe("did:test:band");
    });

    test("refused, never you: no did, not a managed identity, not an admin, gone", async () => {
        const noDid = await resolveActingAuthor(ADMIN, OLD_BAND_ID);
        expect(noDid).toEqual({
            ok: false,
            message:
                "Old Band isn't set up for posting as it yet. Please contact Peerify support. Nothing was sent under your own name.",
        });
        expect((await resolveActingAuthor(ADMIN, PLAIN_ID)).ok).toBe(false);
        expect(await resolveActingAuthor(ADMIN, OTHER_BAND_ID)).toEqual({
            ok: false,
            message: "You're not an admin of Other Band, so you can't act as it. Nothing was sent under your own name.",
        });
        expect((await resolveActingAuthor(ADMIN, "64c7000000000000000000ff")).ok).toBe(false);
    });
});

describe("the prod case: acting as a band without a did", () => {
    test("Community post: refused, nothing posted as the person", async () => {
        const result = await communityPost(OLD_BAND_ID, OLD_BAND_ID);
        expect(result.success).toBe(false);
        expect(result.message).toContain("Old Band isn't set up for posting as it yet");
        expect(postsBy(ADMIN)).toEqual([]);
    });

    test("comment: refused, nothing stored", async () => {
        const result = await createCommentAction(POST_ID, null, "hi", OLD_BAND_ID);
        expect(result.success).toBe(false);
        expect(fakeDb.col("Comments").docs).toEqual([]);
    });

    test("song comment: refused, nothing stored", async () => {
        const result = await createTrackCommentAction(TRACK_ID, "hi", OLD_BAND_ID);
        expect(result.success).toBe(false);
        expect(fakeDb.col("Comments").docs).toEqual([]);
    });

    test("like and unlike: refused, no reaction recorded or removed as the person", async () => {
        expect((await likeContentAction(POST_ID, "post", "like", OLD_BAND_ID)).success).toBe(false);
        expect(fakeDb.col("Reactions").docs).toEqual([]);
        expect((await unlikeContentAction(POST_ID, "post", "like", OLD_BAND_ID)).success).toBe(false);
    });
});

describe("still works", () => {
    test("Community post as a band with a did: the band", async () => {
        expect((await communityPost(BAND_ID, BAND_ID)).success).toBe(true);
        expect(postsBy("did:test:band").length).toBe(1);
        expect(postsBy(ADMIN)).toEqual([]);
    });

    test("Community post as yourself (no postAsCircleId): you", async () => {
        expect((await communityPost(OLD_BAND_ID)).success).toBe(true);
        expect(postsBy(ADMIN).length).toBe(1);
    });

    test("posting into a plain circle as yourself is no longer sent as that circle, and works", async () => {
        expect((await communityPost(PLAIN_ID)).success).toBe(true);
        expect(postsBy(ADMIN).length).toBe(1);
    });
});

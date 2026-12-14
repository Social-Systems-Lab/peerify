// Run: IS_BUILD=true bun test src/components/modules/feeds/post-as-band-elsewhere.test.ts
// Acting as a band on another circle's Noticeboard (2026-12-14): allowed, and the post goes up as the
// band (what the composer shows). Permission to post there is still the account's own. Posting as the
// band on your own personal profile is refused: it would show who runs the band.
// Real createPostAction on the in-memory database; the session is stubbed, permissions are real.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realChat = await import("@/lib/data/chat");
mock.module("@/lib/data/chat", () => ({ ...realChat, validateMentionPermissions: async () => undefined }));
// createPostAction sets unused optional fields to undefined (the real driver stores them as null);
// the fake refuses explicit undefined, so they're dropped here. Not what is tested.
const realFeed = { ...(await import("@/lib/data/feed")) };
const realCreatePost = realFeed.createPost;
mock.module("@/lib/data/feed", () => ({
    ...realFeed,
    createPost: (post: Record<string, unknown>) =>
        realCreatePost(Object.fromEntries(Object.entries(post).filter(([, v]) => v !== undefined)) as any),
}));
const realCircleData = { ...(await import("@/lib/data/circle")) };
mock.module("@/lib/data/circle", () => ({ ...realCircleData, ensureModuleIsEnabledOnCircle: async () => undefined }));

const { createPostAction } = await import("./actions");

const BAND_ID = "64c800000000000000000001";
const VENUE_ID = "64c800000000000000000002"; // someone else's circle; the admin moderates it
const STRANGER_ID = "64c800000000000000000003"; // a circle the admin isn't in
const OWN_ID = "64c800000000000000000004";
const ADMIN = "did:test:admin";
const BAND_DID = "did:test:band";

beforeEach(() => {
    sessionDid = ADMIN;
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(BAND_ID),
                did: BAND_DID,
                name: "The Band",
                handle: "the-band",
                circleType: "circle",
                metadata: { peerify: { managedIdentity: true, identityType: "band" } },
            },
            {
                _id: new ObjectId(VENUE_ID),
                did: "did:test:venue",
                name: "Venue",
                handle: "venue",
                circleType: "circle",
            },
            {
                _id: new ObjectId(STRANGER_ID),
                did: "did:test:stranger",
                name: "Closed",
                handle: "closed",
                circleType: "circle",
            },
            {
                _id: new ObjectId(OWN_ID),
                did: ADMIN,
                name: "Private Admin Person",
                handle: "admin",
                circleType: "user",
                verificationStatus: "verified",
                isVerified: true,
            },
        ],
        Members: [
            { userDid: ADMIN, circleId: BAND_ID, userGroups: ["admins", "members"] },
            { userDid: ADMIN, circleId: VENUE_ID, userGroups: ["moderators", "members"] }, // Noticeboard: admins/moderators post
        ],
    });
});

const noticeboardPost = (circleId: string, postAsCircleId?: string) => {
    const formData = new FormData();
    formData.append("circleId", circleId);
    if (postAsCircleId) formData.append("postAsCircleId", postAsCircleId);
    formData.append("title", "Gig on Friday");
    formData.append("content", "hello");
    formData.append("userGroups", "everyone");
    return createPostAction(formData);
};
const postsBy = (did: string) => fakeDb.col("Posts").docs.filter((p) => p.createdBy === did);

describe("acting as the band on another circle's Noticeboard", () => {
    test("allowed, posted as the band, never the person", async () => {
        const result = await noticeboardPost(VENUE_ID, BAND_ID);
        expect(result.success).toBe(true);
        expect(postsBy(BAND_DID).length).toBe(1);
        expect(postsBy(ADMIN)).toEqual([]);
    });

    test("only where the account itself may post", async () => {
        const result = await noticeboardPost(STRANGER_ID, BAND_ID);
        expect(result.success).toBe(false);
        expect(fakeDb.col("Posts").docs).toEqual([]);
    });
});

describe("your own personal profile", () => {
    test("as the band: refused, nothing posted", async () => {
        const result = await noticeboardPost(OWN_ID, BAND_ID);
        expect(result).toEqual({
            success: false,
            message: "You're acting as The Band. Switch to your own profile to post on it.",
        });
        expect(fakeDb.col("Posts").docs).toEqual([]);
    });

    test("as yourself: posted as you", async () => {
        expect((await noticeboardPost(OWN_ID)).success).toBe(true);
        expect(postsBy(ADMIN).length).toBe(1);
    });
});

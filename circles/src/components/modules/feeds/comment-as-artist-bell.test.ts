// Run: IS_BUILD=true bun test src/components/modules/feeds/comment-as-artist-bell.test.ts
// Noticeboard comments posted as an artist (2026-12-13): the bell ("commented on your post", "replied
// to your comment", "mentioned you") names the artist, never the admin behind it, and that admin gets
// no bell about their own comment. As on song comments (song-comment-actions.test.ts).
// Real notification code on the in-memory database; the session is stubbed, and the permission to
// comment is allowed (not what is tested). Acting as the artist is checked for real (admins only).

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

const { createCommentAction } = await import("./actions");

const COMMUNITY_ID = "64c600000000000000000001";
const ARTIST_ID = "64c600000000000000000002";
const OTHER_ARTIST_ID = "64c600000000000000000003";
const FEED_ID = "64c6000000000000000000f1";
const FAN_POST_ID = "64c6000000000000000000b1";
const ADMIN_POST_ID = "64c6000000000000000000b2";
const FAN_COMMENT_ID = "64c6000000000000000000c1";
const ARTIST_DID = "did:test:artist";
const OTHER_ARTIST_DID = "did:test:other-artist";
const ADMIN = "did:test:admin";
const FAN = "did:test:fan";
const ADMIN_NAME = "Private Admin Person";

const person = (did: string, name: string) => ({
    _id: new ObjectId(),
    did,
    name,
    handle: did.split(":").pop(),
    circleType: "user",
    verificationStatus: "verified",
    isVerified: true,
});
const artist = (id: string, did: string, name: string) => ({
    _id: new ObjectId(id),
    did,
    name,
    handle: name.toLowerCase().replace(/\s+/g, "-"),
    circleType: "circle",
    metadata: { peerify: { managedIdentity: true, identityType: "artist" } },
});
const post = (id: string, createdBy: string) => ({
    _id: new ObjectId(id),
    feedId: FEED_ID,
    createdBy,
    content: "a post",
    createdAt: new Date(),
    reactions: {},
    comments: 0,
});

beforeEach(() => {
    sessionDid = ADMIN;
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(COMMUNITY_ID), handle: "community", name: "Community", circleType: "circle" },
            artist(ARTIST_ID, ARTIST_DID, "The Artist"),
            artist(OTHER_ARTIST_ID, OTHER_ARTIST_DID, "Other Artist"),
            person(ADMIN, ADMIN_NAME),
            person(FAN, "Fan Person"),
        ],
        Members: [
            { userDid: ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: ADMIN, circleId: COMMUNITY_ID, userGroups: ["members"] },
            { userDid: FAN, circleId: COMMUNITY_ID, userGroups: ["members"] },
        ],
        Feeds: [{ _id: new ObjectId(FEED_ID), circleId: COMMUNITY_ID, handle: "default", name: "Noticeboard" }],
        Posts: [post(FAN_POST_ID, FAN), post(ADMIN_POST_ID, ADMIN)],
        Comments: [
            {
                _id: new ObjectId(FAN_COMMENT_ID),
                postId: FAN_POST_ID,
                parentCommentId: null,
                content: "fan comment",
                createdBy: FAN,
                createdAt: new Date(),
                reactions: {},
                replies: 0,
            },
        ],
    });
});

const bellsFor = (did: string, type?: string) =>
    fakeDb.col("Notifications").docs.filter((n) => n.userId === did && (!type || n.type === type));
const fanCircleId = () => String(fakeDb.col("Circles").docs.find((c) => c.did === FAN)!._id);

const expectNamesTheArtist = (bell: any) => {
    expect(bell.content.user.name).toBe("The Artist");
    expect(bell.content.user.did).toBe(ARTIST_DID);
    expect(bell.content.body).toContain("The Artist");
    const json = JSON.stringify(bell);
    expect(json).not.toContain(ADMIN_NAME);
    expect(json).not.toContain(ADMIN);
};

describe("commenting as the artist on the Noticeboard", () => {
    test("the post's author is told the artist commented", async () => {
        expect((await createCommentAction(FAN_POST_ID, null, "nice", ARTIST_ID)).success).toBe(true);
        const [bell] = bellsFor(FAN, "post_comment");
        expectNamesTheArtist(bell);
    });

    test("the commenter is told the artist replied", async () => {
        expect((await createCommentAction(FAN_POST_ID, FAN_COMMENT_ID, "thanks", ARTIST_ID)).success).toBe(true);
        const [bell] = bellsFor(FAN, "comment_reply");
        expectNamesTheArtist(bell);
    });

    test("someone mentioned is told the artist mentioned them", async () => {
        const text = `hey [Fan Person](/circles/${fanCircleId()})`;
        expect((await createCommentAction(FAN_POST_ID, null, text, ARTIST_ID)).success).toBe(true);
        const [bell] = bellsFor(FAN, "comment_mention");
        expectNamesTheArtist(bell);
    });

    test("the admin gets no bell about their own comment, even on their own post", async () => {
        expect((await createCommentAction(ADMIN_POST_ID, null, "as the artist", ARTIST_ID)).success).toBe(true);
        expect(bellsFor(ADMIN)).toEqual([]);
    });
});

describe("as before", () => {
    test("commenting as yourself names you", async () => {
        expect((await createCommentAction(FAN_POST_ID, null, "as me")).success).toBe(true);
        const [bell] = bellsFor(FAN, "post_comment");
        expect(bell.content.user.name).toBe(ADMIN_NAME);
    });

    // Until 2026-12-14 this fell back to commenting as yourself; acting as a circle now never does.
    test("claiming an artist you don't administer is refused: nothing posted, no bell", async () => {
        const result = await createCommentAction(FAN_POST_ID, null, "sneaky", OTHER_ARTIST_ID);
        expect(result.success).toBe(false);
        expect(result.message).toContain("You're not an admin of Other Artist");
        expect(bellsFor(FAN)).toEqual([]);
        expect(fakeDb.col("Comments").docs.filter((c) => c.content === "sneaky")).toEqual([]);
    });

    test("the fan commenting on the admin's post still reaches the admin", async () => {
        sessionDid = FAN;
        expect((await createCommentAction(ADMIN_POST_ID, null, "hello")).success).toBe(true);
        expect(bellsFor(ADMIN, "post_comment").length).toBe(1);
    });
});

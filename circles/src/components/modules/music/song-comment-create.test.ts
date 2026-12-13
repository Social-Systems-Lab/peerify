// Run: IS_BUILD=true bun test src/components/modules/music/song-comment-create.test.ts
// Posting a song comment (createTrackCommentAction).
//  - 2026-12-13: "Quote & reply" is gone from song comments. Fans don't reply to each other; only the
//    artist answers a comment. An old client that still sends a quoted comment's id gets an ordinary
//    comment: nothing about the quote is stored and no "replied to your comment" bell is sent.
//  - 2026-12-13: a comment posted as an artist is shown with the artist's name and picture, but its
//    bell notifications named the admin's own personal profile: the @mentioned fan, and the song's
//    artist admins, saw who was behind the artist. They now name the identity the comment is shown as.
// The database is in-memory fakes; the session is stubbed, permissions are the real isAuthorized.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realChat = await import("@/lib/data/chat");
mock.module("@/lib/data/chat", () => ({ ...realChat, validateMentionPermissions: async () => undefined }));

type Call = { kind: string; actor: any; recipients?: unknown };
let calls: Call[] = [];
let sent: string[] = [];
const realNotifications = await import("@/lib/data/notifications");
mock.module("@/lib/data/notifications", () => ({
    ...realNotifications,
    sendNotifications: async (type: string) => {
        sent.push(type);
    },
    notifyTrackComment: async (_t: unknown, _c: unknown, _comment: unknown, actor: any) => {
        calls.push({ kind: "track_comment", actor });
    },
    notifyTrackCommentMentions: async (_c: unknown, _t: unknown, actor: any) => {
        calls.push({ kind: "mention", actor });
    },
}));

const { createTrackCommentAction } = await import("./comment-actions");

const SONG_ARTIST_ID = "64c300000000000000000001"; // the artist whose song it is
const ACTING_ARTIST_ID = "64c300000000000000000002"; // an artist the commenter administers
const FAN_CIRCLE_ID = "64c300000000000000000003";
const TRACK_ID = "64c3000000000000000000a1";
const FAN_COMMENT_ID = "64c3000000000000000000c1";
const ADMIN = "did:test:admin-person";
const FAN = "did:test:fan";
const ACTING_ARTIST_DID = "did:test:acting-artist";

const person = (did: string, name: string, id = new ObjectId()) => ({
    _id: id,
    did,
    name,
    handle: name.toLowerCase().replace(/\s+/g, "-"),
    circleType: "user",
    verificationStatus: "verified",
});

beforeEach(() => {
    sessionDid = ADMIN;
    calls = [];
    sent = [];
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(SONG_ARTIST_ID), handle: "song-artist", name: "Song Artist", circleType: "circle" },
            {
                _id: new ObjectId(ACTING_ARTIST_ID),
                did: ACTING_ARTIST_DID,
                handle: "acting-artist",
                name: "Acting Artist",
                circleType: "circle",
                metadata: { peerify: { managedIdentity: true, identityType: "artist" } },
            },
            person(ADMIN, "Private Person"),
            person(FAN, "Fan", new ObjectId(FAN_CIRCLE_ID)),
        ],
        Members: [{ userDid: ADMIN, circleId: ACTING_ARTIST_ID, userGroups: ["admins", "members"] }],
        Tracks: [
            { _id: new ObjectId(TRACK_ID), artistProfileId: SONG_ARTIST_ID, createdBy: "did:test:uploader" },
        ],
        Comments: [
            {
                _id: new ObjectId(FAN_COMMENT_ID),
                trackId: TRACK_ID,
                parentCommentId: null,
                content: "fan says hi",
                createdBy: FAN,
                createdAt: new Date(),
                reactions: {},
                replies: 0,
            },
        ],
    });
});

const newComments = () => fakeDb.col("Comments").docs.filter((c) => String(c._id) !== FAN_COMMENT_ID);

describe("song comments: no Quote & reply", () => {
    test("a quoted comment id from an old client is ignored", async () => {
        const create = createTrackCommentAction as (...args: unknown[]) => ReturnType<typeof createTrackCommentAction>;
        const result = await create(TRACK_ID, "> fan says hi\n\nme too", undefined, FAN_COMMENT_ID);
        expect(result.success).toBe(true);

        const stored = newComments();
        expect(stored.length).toBe(1);
        expect("quotedCommentId" in stored[0]).toBe(false);
        expect(stored[0].parentCommentId).toBeNull();
        expect(sent).not.toContain("comment_reply");
        expect(calls.map((c) => c.kind)).toEqual(["track_comment"]);
    });

    test("an ordinary comment stores no quote field", async () => {
        const result = await createTrackCommentAction(TRACK_ID, "lovely");
        expect(result.success).toBe(true);
        expect("quotedCommentId" in newComments()[0]).toBe(false);
    });
});

describe("song comment notifications name the identity the comment is shown as", () => {
    test("posted as the artist: the bell names the artist, never the person", async () => {
        const result = await createTrackCommentAction(
            TRACK_ID,
            `thanks [Fan](/circles/${FAN_CIRCLE_ID})`,
            ACTING_ARTIST_ID,
        );
        expect(result.success).toBe(true);
        expect(result.comment?.createdBy).toBe(ACTING_ARTIST_DID);

        expect(calls.map((c) => c.kind).sort()).toEqual(["mention", "track_comment"]);
        for (const call of calls) {
            expect(call.actor.name).toBe("Acting Artist");
            expect(call.actor.did).toBe(ACTING_ARTIST_DID);
            expect(JSON.stringify(call.actor)).not.toContain(ADMIN);
            expect(JSON.stringify(call.actor)).not.toContain("Private Person");
        }
    });

    test("posted as yourself: the bell names you, as before", async () => {
        const result = await createTrackCommentAction(TRACK_ID, `hello [Fan](/circles/${FAN_CIRCLE_ID})`);
        expect(result.success).toBe(true);
        expect(calls.length).toBe(2);
        for (const call of calls) {
            expect(call.actor.did).toBe(ADMIN);
            expect(call.actor.name).toBe("Private Person");
        }
    });

    test("claiming an artist you don't administer falls back to yourself", async () => {
        fakeDb.col("Members").docs.length = 0;
        const result = await createTrackCommentAction(TRACK_ID, "hello", ACTING_ARTIST_ID);
        expect(result.success).toBe(true);
        expect(result.comment?.createdBy).toBe(ADMIN);
        expect(calls[0].actor.did).toBe(ADMIN);
    });
});

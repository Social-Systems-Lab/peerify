// Run: IS_BUILD=true bun test src/components/modules/music/song-comment-actions.test.ts
// Song comment actions: posting, editing and deleting.
//  - 2026-12-13: "Quote & reply" is gone from song comments. Fans don't reply to each other; only the
//    artist answers a comment. An old client that still sends a quoted comment's id gets an ordinary
//    comment: nothing about the quote is stored and no "replied to your comment" bell is sent.
//  - 2026-12-13: a comment posted as an artist is shown with the artist's name and picture, but its
//    bell notifications named the admin's own personal profile: the @mentioned fan, and the song's
//    artist admins, saw who was behind the artist. They now name the identity the comment is shown as.
//  - 2026-12-13: a comment posted as an artist can be edited and deleted by that artist's admins
//    (before, only an account whose own did matched could edit, which never matched an artist comment).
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

const { createTrackCommentAction, editTrackCommentAction, deleteTrackCommentAction } = await import(
    "./comment-actions"
);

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
        Tracks: [{ _id: new ObjectId(TRACK_ID), artistProfileId: SONG_ARTIST_ID, createdBy: "did:test:uploader" }],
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

    // Until 2026-12-14 this fell back to commenting as yourself; acting as a circle now never does.
    test("claiming an artist you don't administer is refused: nothing posted, no bell", async () => {
        fakeDb.col("Members").docs.length = 0;
        const result = await createTrackCommentAction(TRACK_ID, "hello", ACTING_ARTIST_ID);
        expect(result.success).toBe(false);
        expect(result.comment).toBeUndefined();
        expect(calls).toEqual([]);
    });
});

describe("comments posted as an artist: edit and delete", () => {
    const ARTIST_COMMENT_ID = "64c3000000000000000000c2";
    const OTHER_ADMIN = "did:test:someone-else";

    beforeEach(() => {
        fakeDb.col("Circles").docs.push(person(OTHER_ADMIN, "Someone Else"));
        fakeDb.col("Comments").docs.push({
            _id: new ObjectId(ARTIST_COMMENT_ID),
            trackId: TRACK_ID,
            parentCommentId: null,
            content: "from the acting artist",
            createdBy: ACTING_ARTIST_DID,
            createdAt: new Date(),
            reactions: {},
            replies: 0,
        });
        fakeDb.col("Tracks").docs[0].commentCount = 2;
    });

    const contentOf = (id: string) => fakeDb.col("Comments").docs.find((c) => String(c._id) === id)?.content;

    test("an admin of that artist can edit it, whatever persona they have selected", async () => {
        const result = await editTrackCommentAction(ARTIST_COMMENT_ID, "edited by an admin");
        expect(result.success).toBe(true);
        expect(contentOf(ARTIST_COMMENT_ID)).toBe("edited by an admin");
    });

    test("someone who doesn't administer that artist can't edit or delete it", async () => {
        sessionDid = OTHER_ADMIN;
        expect((await editTrackCommentAction(ARTIST_COMMENT_ID, "hijack")).success).toBe(false);
        expect(contentOf(ARTIST_COMMENT_ID)).toBe("from the acting artist");
        expect((await deleteTrackCommentAction(ARTIST_COMMENT_ID)).success).toBe(false);
        expect(contentOf(ARTIST_COMMENT_ID)).toBe("from the acting artist");
    });

    test("an admin who was removed from the artist can no longer edit it", async () => {
        fakeDb.col("Members").docs[0].userGroups = ["members"];
        expect((await editTrackCommentAction(ARTIST_COMMENT_ID, "too late")).success).toBe(false);
    });

    test("an admin of that artist can delete it", async () => {
        expect((await deleteTrackCommentAction(ARTIST_COMMENT_ID)).success).toBe(true);
        expect(contentOf(ARTIST_COMMENT_ID)).toBeUndefined();
    });

    test("a fan still can't edit someone else's comment", async () => {
        sessionDid = FAN;
        expect((await editTrackCommentAction(ARTIST_COMMENT_ID, "nope")).success).toBe(false);
    });
});

describe("fans edit and delete their own song comments (typos, wrong song)", () => {
    const OTHER_FAN = "did:test:other-fan";
    const fanComment = () => fakeDb.col("Comments").docs.find((c) => String(c._id) === FAN_COMMENT_ID);

    beforeEach(() => {
        sessionDid = FAN;
        fakeDb.col("Circles").docs.push(person(OTHER_FAN, "Other Fan"));
        fakeDb.col("Tracks").docs[0].commentCount = 1;
    });

    test("the commenter can edit it", async () => {
        expect((await editTrackCommentAction(FAN_COMMENT_ID, "fan says hello")).success).toBe(true);
        expect(fanComment()?.content).toBe("fan says hello");
    });

    test("the commenter can delete it, and the song's comment count goes down", async () => {
        expect((await deleteTrackCommentAction(FAN_COMMENT_ID)).success).toBe(true);
        expect(fanComment()).toBeUndefined();
        expect(fakeDb.col("Tracks").docs[0].commentCount).toBe(0);
    });

    test("deleting it also deletes the artist's reply and reactions on it", async () => {
        Object.assign(fanComment()!, {
            artistReply: { content: "thanks!", createdAt: new Date() },
            artistReactions: ["heart", "fire"],
        });
        expect((await deleteTrackCommentAction(FAN_COMMENT_ID)).success).toBe(true);
        const left = fakeDb
            .col("Comments")
            .docs.filter((c) => String(c._id) === FAN_COMMENT_ID || c.artistReply || c.artistReactions);
        expect(left).toEqual([]);
    });

    test("another fan can't edit or delete it", async () => {
        sessionDid = OTHER_FAN;
        expect((await editTrackCommentAction(FAN_COMMENT_ID, "hijack")).success).toBe(false);
        expect((await deleteTrackCommentAction(FAN_COMMENT_ID)).success).toBe(false);
        expect(fanComment()?.content).toBe("fan says hi");
    });

    test("signed out: neither", async () => {
        sessionDid = undefined;
        expect((await editTrackCommentAction(FAN_COMMENT_ID, "x")).success).toBe(false);
        expect((await deleteTrackCommentAction(FAN_COMMENT_ID)).success).toBe(false);
        expect(fanComment()?.content).toBe("fan says hi");
    });
});

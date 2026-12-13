// Run: IS_BUILD=true bun test src/components/modules/music/artist-comment-responses.test.ts
// The artist's reply and reactions on a song comment (2026-12-13).
//  - Only admins of the song's artist circle, with a verified profile, can reply, edit or delete the
//    reply, or react; whatever persona they have selected. Fans, moderators, members, admins of
//    another artist and signed-out visitors can't.
//  - One plain-text reply per comment. Reactions: several of ♥ 🙏 🔥 😂 at once, nothing else.
//  - Nothing stored or returned says which admin did it. Reactions are kept on the comment, never as
//    rows in `reactions`, so ovations, likes and favourites (and their counts) are untouched.
// The database is in-memory fakes; the session is stubbed, permissions are the real ones.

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

let sent: { type: string; recipients: any[]; content: any }[] = [];
const realNotifications = await import("@/lib/data/notifications");
mock.module("@/lib/data/notifications", () => ({
    ...realNotifications,
    sendNotifications: async (type: string, recipients: any[], content: any) => {
        sent.push({ type, recipients, content });
    },
}));

const {
    replyToTrackCommentAction,
    editArtistReplyAction,
    deleteArtistReplyAction,
    setArtistReactionAction,
    getTrackCommentsAction,
    deleteTrackCommentAction,
} = await import("./comment-actions");

const ARTIST_ID = "64c400000000000000000001";
const OTHER_ARTIST_ID = "64c400000000000000000002";
const TRACK_ID = "64c4000000000000000000a1";
const OTHER_TRACK_ID = "64c4000000000000000000a2";
const FAN_COMMENT_ID = "64c4000000000000000000c1";
const ARTIST_OWN_COMMENT_ID = "64c4000000000000000000c2";
const NOTICEBOARD_COMMENT_ID = "64c4000000000000000000c3";

const ARTIST_DID = "did:test:artist";
const ADMIN = "did:test:admin";
const SECOND_ADMIN = "did:test:second-admin";
const UNVERIFIED_ADMIN = "did:test:unverified-admin";
const MODERATOR = "did:test:moderator";
const MEMBER = "did:test:member";
const OTHER_ARTIST_ADMIN = "did:test:other-artist-admin";
const FAN = "did:test:fan";

const person = (did: string, name: string, verified = true) => ({
    _id: new ObjectId(),
    did,
    name,
    handle: did.split(":").pop(),
    circleType: "user",
    verificationStatus: verified ? "verified" : "unverified",
    email: `${did.split(":").pop()}@example.test`,
});

const songComment = (id: string, createdBy: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(id),
    trackId: TRACK_ID,
    parentCommentId: null,
    content: "a comment",
    createdBy,
    createdAt: new Date("2026-12-13T10:00:00Z"),
    reactions: {},
    replies: 0,
    ...extra,
});

// What a fan and the artist have already done with the song: an ovation, a favourite, a like.
const SEEDED_REACTIONS = [
    { contentId: TRACK_ID, contentType: "track", userDid: FAN, reactionType: "ovation", count: 7 },
    { contentId: TRACK_ID, contentType: "track", userDid: FAN, reactionType: "favorite", count: 1 },
];

beforeEach(() => {
    sessionDid = ADMIN;
    sent = [];
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(ARTIST_ID),
                did: ARTIST_DID,
                handle: "the-artist",
                name: "The Artist",
                circleType: "circle",
                metadata: { peerify: { managedIdentity: true, identityType: "artist" } },
            },
            { _id: new ObjectId(OTHER_ARTIST_ID), handle: "other-artist", name: "Other Artist", circleType: "circle" },
            person(ADMIN, "Admin Person"),
            person(SECOND_ADMIN, "Second Admin"),
            person(UNVERIFIED_ADMIN, "Unverified Admin", false),
            person(MODERATOR, "Moderator"),
            person(MEMBER, "Member"),
            person(OTHER_ARTIST_ADMIN, "Other Admin"),
            person(FAN, "Fan Person"),
        ],
        Members: [
            { userDid: ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: SECOND_ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: UNVERIFIED_ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: MODERATOR, circleId: ARTIST_ID, userGroups: ["moderators", "members"] },
            { userDid: MEMBER, circleId: ARTIST_ID, userGroups: ["members"] },
            { userDid: OTHER_ARTIST_ADMIN, circleId: OTHER_ARTIST_ID, userGroups: ["admins", "members"] },
        ],
        Tracks: [
            {
                _id: new ObjectId(TRACK_ID),
                artistProfileId: ARTIST_ID,
                title: "Song",
                createdBy: ADMIN,
                commentCount: 2,
            },
            { _id: new ObjectId(OTHER_TRACK_ID), artistProfileId: OTHER_ARTIST_ID, title: "Other", createdBy: "x" },
        ],
        Comments: [
            songComment(FAN_COMMENT_ID, FAN),
            songComment(ARTIST_OWN_COMMENT_ID, ARTIST_DID),
            {
                _id: new ObjectId(NOTICEBOARD_COMMENT_ID),
                postId: "64c4000000000000000000d1",
                parentCommentId: null,
                content: "noticeboard",
                createdBy: FAN,
                createdAt: new Date(),
                reactions: {},
                replies: 0,
            },
        ],
        Reactions: SEEDED_REACTIONS.map((r) => ({ ...r, _id: new ObjectId(), createdAt: new Date() })),
    });
});

const stored = (id = FAN_COMMENT_ID) => fakeDb.col("Comments").docs.find((c) => String(c._id) === id) as any;
const reactionRows = () => JSON.stringify(fakeDb.col("Reactions").docs);
const PERSONAL = [ADMIN, "Admin Person", "admin@example.test"];

describe("who can respond as the artist", () => {
    test("an admin of the artist can reply, edit, react and delete the reply", async () => {
        expect((await replyToTrackCommentAction(FAN_COMMENT_ID, "  thank you!  ")).success).toBe(true);
        expect(stored().artistReply.content).toBe("thank you!");

        sessionDid = SECOND_ADMIN; // any admin of the artist, not only the one who wrote it
        expect((await editArtistReplyAction(FAN_COMMENT_ID, "thank you so much")).success).toBe(true);
        expect(stored().artistReply.content).toBe("thank you so much");
        expect(stored().artistReply.editedAt instanceof Date).toBe(true);

        const reacted = await setArtistReactionAction(FAN_COMMENT_ID, "heart", true);
        expect(reacted.success).toBe(true);
        expect(reacted.artistReactions).toEqual(["heart"]);

        expect((await deleteArtistReplyAction(FAN_COMMENT_ID)).success).toBe(true);
        expect(stored().artistReply).toBeUndefined();
        expect(stored().artistReactions).toEqual(["heart"]); // reactions stay
    });

    const refused: [string, string | undefined][] = [
        ["a fan", FAN],
        ["a moderator of the artist", MODERATOR],
        ["a member of the artist", MEMBER],
        ["an admin of another artist", OTHER_ARTIST_ADMIN],
        ["an admin without a verified profile", UNVERIFIED_ADMIN],
        ["a signed-out visitor", undefined],
    ];
    for (const [who, did] of refused) {
        test(`${who} can't reply, edit, delete or react`, async () => {
            sessionDid = ADMIN;
            await replyToTrackCommentAction(FAN_COMMENT_ID, "the real reply");
            await setArtistReactionAction(FAN_COMMENT_ID, "fire", true);
            const before = JSON.stringify(stored());

            sessionDid = did;
            expect((await replyToTrackCommentAction(FAN_COMMENT_ID, "fake")).success).toBe(false);
            expect((await editArtistReplyAction(FAN_COMMENT_ID, "fake")).success).toBe(false);
            expect((await deleteArtistReplyAction(FAN_COMMENT_ID)).success).toBe(false);
            expect((await setArtistReactionAction(FAN_COMMENT_ID, "heart", true)).success).toBe(false);
            expect((await setArtistReactionAction(FAN_COMMENT_ID, "fire", false)).success).toBe(false);
            expect(JSON.stringify(stored())).toBe(before);
        });
    }

    test("an admin who was removed loses it", async () => {
        fakeDb.col("Members").docs.find((m) => m.userDid === ADMIN)!.userGroups = ["members"];
        expect((await replyToTrackCommentAction(FAN_COMMENT_ID, "hi")).success).toBe(false);
    });

    test("the comments list tells only the artist's admins to show the buttons", async () => {
        expect((await getTrackCommentsAction(TRACK_ID)).canRespondAsArtist).toBe(true);
        for (const did of [FAN, MODERATOR, MEMBER, OTHER_ARTIST_ADMIN, UNVERIFIED_ADMIN]) {
            sessionDid = did;
            expect((await getTrackCommentsAction(TRACK_ID)).canRespondAsArtist).toBe(false);
        }
    });

    test("not on the artist's own comments, and not on Noticeboard comments", async () => {
        expect((await replyToTrackCommentAction(ARTIST_OWN_COMMENT_ID, "self")).success).toBe(false);
        expect((await setArtistReactionAction(ARTIST_OWN_COMMENT_ID, "heart", true)).success).toBe(false);
        expect(stored(ARTIST_OWN_COMMENT_ID).artistReply).toBeUndefined();
        expect((await replyToTrackCommentAction(NOTICEBOARD_COMMENT_ID, "x")).success).toBe(false);
        expect(stored(NOTICEBOARD_COMMENT_ID).artistReply).toBeUndefined();
    });

    test("an admin of another artist can't answer this artist's comments", async () => {
        sessionDid = OTHER_ARTIST_ADMIN;
        expect((await replyToTrackCommentAction(FAN_COMMENT_ID, "x")).success).toBe(false);
    });
});

describe("one plain-text reply per comment", () => {
    test("a second reply is refused and the first stays", async () => {
        expect((await replyToTrackCommentAction(FAN_COMMENT_ID, "first")).success).toBe(true);
        sessionDid = SECOND_ADMIN;
        const second = await replyToTrackCommentAction(FAN_COMMENT_ID, "second");
        expect(second.success).toBe(false);
        expect(stored().artistReply.content).toBe("first");
    });

    test("empty and over-long replies are refused", async () => {
        expect((await replyToTrackCommentAction(FAN_COMMENT_ID, "   ")).success).toBe(false);
        expect((await replyToTrackCommentAction(FAN_COMMENT_ID, "x".repeat(1001))).success).toBe(false);
        expect(stored().artistReply).toBeUndefined();
    });

    test("editing a reply that doesn't exist does nothing", async () => {
        expect((await editArtistReplyAction(FAN_COMMENT_ID, "hi")).success).toBe(false);
        expect(stored().artistReply).toBeUndefined();
    });

    test("mention markup stays plain text: no mentions are stored", async () => {
        await replyToTrackCommentAction(FAN_COMMENT_ID, "hi [Fan](/circles/64c400000000000000000009)");
        expect(stored().artistReply.content).toBe("hi [Fan](/circles/64c400000000000000000009)");
        expect(Object.keys(stored().artistReply).sort()).toEqual(["content", "createdAt"]);
        expect(stored().mentions).toBeUndefined();
    });
});

describe("reactions: the four, several at once, nothing else", () => {
    test("several can be on at once, and switched off again", async () => {
        await setArtistReactionAction(FAN_COMMENT_ID, "heart", true);
        await setArtistReactionAction(FAN_COMMENT_ID, "fire", true);
        await setArtistReactionAction(FAN_COMMENT_ID, "fire", true); // twice is still once
        expect(stored().artistReactions).toEqual(["heart", "fire"]);
        const off = await setArtistReactionAction(FAN_COMMENT_ID, "heart", false);
        expect(off.artistReactions).toEqual(["fire"]);
    });

    test("anything else is refused and nothing is stored", async () => {
        for (const bad of ["like", "ovation", "favorite", "__proto__", "♥", "", "HEART"]) {
            const result = await setArtistReactionAction(FAN_COMMENT_ID, bad as any, true);
            expect(result.success).toBe(false);
        }
        const notBoolean = await setArtistReactionAction(FAN_COMMENT_ID, "heart", "yes" as any);
        expect(notBoolean.success).toBe(false);
        expect(stored().artistReactions).toBeUndefined();
    });
});

describe("leaks: nothing says which admin, ovations stay private", () => {
    test("the stored comment holds no trace of the admin who replied or reacted", async () => {
        await replyToTrackCommentAction(FAN_COMMENT_ID, "thanks");
        sessionDid = SECOND_ADMIN;
        await setArtistReactionAction(FAN_COMMENT_ID, "pray", true);
        const json = JSON.stringify(stored());
        for (const text of [...PERSONAL, SECOND_ADMIN, "Second Admin"]) {
            expect(json).not.toContain(text);
        }
    });

    test("artist reactions write nothing to `reactions`: ovations, favourites and likes are untouched", async () => {
        const before = reactionRows();
        await setArtistReactionAction(FAN_COMMENT_ID, "heart", true);
        await setArtistReactionAction(FAN_COMMENT_ID, "laugh", true);
        await setArtistReactionAction(FAN_COMMENT_ID, "laugh", false);
        await replyToTrackCommentAction(FAN_COMMENT_ID, "thanks");
        expect(reactionRows()).toBe(before);
        expect(stored().reactions).toEqual({}); // the like counter isn't used
    });

    test("the comments list returns the stored reply and reactions as they are, with no lookup", async () => {
        let pipeline: any[] = [];
        const comments = (fakeDb.module as any).Comments;
        const realAggregate = comments.aggregate;
        comments.aggregate = (p: any[]) => {
            pipeline = p;
            return { toArray: async () => [] };
        };
        try {
            sessionDid = FAN;
            const result = await getTrackCommentsAction(TRACK_ID);
            expect(result.success).toBe(true);
            expect(Object.keys(result).sort()).toEqual(["canRespondAsArtist", "comments", "success"]);
        } finally {
            comments.aggregate = realAggregate;
        }
        const project = pipeline.find((stage) => stage.$project)?.$project;
        expect(project.artistReply).toBe(1);
        expect(project.artistReactions).toBe(1);
        // Nothing joins anything onto the reply or the reactions (that is where a person could slip in).
        const lookups = JSON.stringify(pipeline.filter((stage) => stage.$lookup));
        expect(lookups).not.toContain("artistRe");
        // No ovation, favourite or count of either in what fans get.
        expect(/ovation|favorite/i.test(JSON.stringify(pipeline))).toBe(false);
    });

    test("deleting the fan's comment removes the reply and reactions with it", async () => {
        await replyToTrackCommentAction(FAN_COMMENT_ID, "thanks");
        await setArtistReactionAction(FAN_COMMENT_ID, "heart", true);
        sessionDid = FAN;
        expect((await deleteTrackCommentAction(FAN_COMMENT_ID)).success).toBe(true);
        expect(stored()).toBeUndefined();
        expect(JSON.stringify(fakeDb.col("Comments").docs)).not.toContain("thanks");
    });
});

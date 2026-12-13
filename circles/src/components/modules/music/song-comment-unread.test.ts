// Run: IS_BUILD=true bun test src/components/modules/music/song-comment-unread.test.ts
// "<Person> commented on your song" (2026-12-13): the bell opens that song with its comments open and
// the comment highlighted, and the artist's admins see an unread count on each song on the Music tab,
// cleared when they open that song's comments.
//  - The count is each admin's own unread bells for the song, for comments still there.
//  - Opening the comments clears only the opener's count, only for that song.
//  - The admin who wrote a comment (as themselves or as the artist) gets no bell for it.
//  - Fans and members never get a count.
// The notification code is the real one, on the in-memory database; the session is stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { readFileSync } from "fs";
import { join } from "path";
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
// Who may @mention whom (connections) is tested with chat; here every mention is allowed.
const realChat = await import("@/lib/data/chat");
mock.module("@/lib/data/chat", () => ({ ...realChat, validateMentionPermissions: async () => undefined }));

const { createTrackCommentAction, deleteTrackCommentAction, editTrackCommentAction, markSongCommentsSeenAction } =
    await import("./comment-actions");
const { getUnreadSongCommentCounts } = await import("@/lib/data/notifications");
const { getSongCommentPath, readSongCommentTarget } = await import("@/lib/utils/song-comment-link");

const ARTIST_ID = "64c500000000000000000001";
const TRACK_ID = "64c5000000000000000000a1";
const SECOND_TRACK_ID = "64c5000000000000000000a2";
const ARTIST_DID = "did:test:artist";
const ADMIN = "did:test:admin";
const SECOND_ADMIN = "did:test:second-admin";
const MEMBER = "did:test:member";
const FAN = "did:test:fan";
const OTHER_FAN = "did:test:other-fan";
const TRACKS = [TRACK_ID, SECOND_TRACK_ID];

const person = (did: string, name: string) => ({
    _id: new ObjectId(),
    did,
    name,
    handle: did.split(":").pop(),
    circleType: "user",
    verificationStatus: "verified",
});

beforeEach(() => {
    sessionDid = FAN;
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
            person(ADMIN, "Admin Person"),
            person(SECOND_ADMIN, "Second Admin"),
            person(MEMBER, "Member"),
            person(FAN, "Fan Person"),
            person(OTHER_FAN, "Other Fan"),
        ],
        Members: [
            { userDid: ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: SECOND_ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: MEMBER, circleId: ARTIST_ID, userGroups: ["members"] },
        ],
        Tracks: [
            { _id: new ObjectId(TRACK_ID), artistProfileId: ARTIST_ID, title: "Song", createdBy: "did:test:uploader" },
            {
                _id: new ObjectId(SECOND_TRACK_ID),
                artistProfileId: ARTIST_ID,
                title: "Second",
                createdBy: "did:test:uploader",
            },
        ],
        Comments: [],
    });
    // getMembers is an aggregation, which the in-memory database doesn't run: its result, by circle.
    fakeDb.setAggregateResult("Members", fakeDb.col("Members").docs, { applyLeadingMatch: true });
});

const comment = async (who: string, trackId = TRACK_ID, text = "lovely", asCircleId?: string) => {
    sessionDid = who;
    const result = await createTrackCommentAction(trackId, text, asCircleId);
    expect(result.success).toBe(true);
    return String(result.comment!._id);
};
const bells = (userDid: string) =>
    fakeDb.col("Notifications").docs.filter((n) => n.userId === userDid && n.type === "track_comment");

describe("the bell for a new comment", () => {
    test("goes to each of the artist's admins, with the song and the comment", async () => {
        const id = await comment(FAN);
        for (const admin of [ADMIN, SECOND_ADMIN]) {
            const [bell] = bells(admin);
            expect(bell.content.trackId).toBe(TRACK_ID);
            expect(bell.content.commentId).toBe(id);
            expect(bell.content.circle.handle).toBe("the-artist");
        }
        expect(bells(MEMBER)).toEqual([]);
        expect(bells(FAN)).toEqual([]);
    });

    test("not to the admin who wrote the comment, as themselves or as the artist", async () => {
        await comment(ADMIN);
        await comment(ADMIN, TRACK_ID, "as the artist", ARTIST_ID);
        expect(bells(ADMIN)).toEqual([]);
        expect(bells(SECOND_ADMIN).length).toBe(2);
    });

    test("opens the song with its comments open and the comment highlighted", async () => {
        const id = await comment(FAN);
        const [bell] = bells(ADMIN);
        const path = getSongCommentPath(bell.content.circle.handle, bell.content.trackId, bell.content.commentId);
        expect(path).toBe(`/circles/the-artist/music?track=${TRACK_ID}&comment=${id}`);
        const query = Object.fromEntries(new URL(path, "https://x.test").searchParams);
        expect(readSongCommentTarget(query)).toEqual({ trackId: TRACK_ID, commentId: id });

        // The bell uses that link for "commented on your song", as for the artist's replies and reactions.
        const bellSource = readFileSync(join(process.cwd(), "src/components/layout/notifications.tsx"), "utf8");
        const linkCase =
            /case "track_comment":\s*case "track_comment_artist_reply":\s*case "track_comment_artist_reaction":\s*return notification\.trackId && notification\.circle\?\.handle\s*\?\s*getSongCommentPath\(notification\.circle\.handle, notification\.trackId, notification\.commentId\)/;
        expect(linkCase.test(bellSource)).toBe(true);
        expect(bellSource).not.toContain("`/circles/${circleHandle}/music` : null");
    });
});

describe("unread counts on the Music tab", () => {
    test("each admin's own count, per song", async () => {
        await comment(FAN);
        await comment(OTHER_FAN);
        await comment(FAN, SECOND_TRACK_ID);
        expect(await getUnreadSongCommentCounts(ADMIN, TRACKS)).toEqual({ [TRACK_ID]: 2, [SECOND_TRACK_ID]: 1 });
        expect(await getUnreadSongCommentCounts(SECOND_ADMIN, TRACKS)).toEqual({
            [TRACK_ID]: 2,
            [SECOND_TRACK_ID]: 1,
        });
    });

    test("fans and members have none", async () => {
        await comment(FAN);
        expect(await getUnreadSongCommentCounts(MEMBER, TRACKS)).toEqual({});
        expect(await getUnreadSongCommentCounts(FAN, TRACKS)).toEqual({});
    });

    test("a deleted comment no longer counts", async () => {
        const id = await comment(FAN);
        await comment(OTHER_FAN);
        sessionDid = FAN;
        expect((await deleteTrackCommentAction(id)).success).toBe(true);
        expect(await getUnreadSongCommentCounts(ADMIN, TRACKS)).toEqual({ [TRACK_ID]: 1 });
    });

    test("opening a song's comments clears the opener's count for that song only", async () => {
        await comment(FAN);
        await comment(FAN, SECOND_TRACK_ID);
        sessionDid = ADMIN;
        expect((await markSongCommentsSeenAction(TRACK_ID)).success).toBe(true);
        expect(await getUnreadSongCommentCounts(ADMIN, TRACKS)).toEqual({ [SECOND_TRACK_ID]: 1 });
        expect(await getUnreadSongCommentCounts(SECOND_ADMIN, TRACKS)).toEqual({
            [TRACK_ID]: 1,
            [SECOND_TRACK_ID]: 1,
        });
        // The bells for that song are read too.
        expect(
            bells(ADMIN)
                .filter((b) => !b.isRead)
                .map((b) => b.content.trackId),
        ).toEqual([SECOND_TRACK_ID]);
    });

    test("a new comment after opening counts again", async () => {
        await comment(FAN);
        sessionDid = ADMIN;
        await markSongCommentsSeenAction(TRACK_ID);
        await comment(OTHER_FAN);
        expect(await getUnreadSongCommentCounts(ADMIN, TRACKS)).toEqual({ [TRACK_ID]: 1 });
    });

    test("signed out, or a bad id: nothing is marked read", async () => {
        await comment(FAN);
        sessionDid = undefined;
        expect((await markSongCommentsSeenAction(TRACK_ID)).success).toBe(false);
        sessionDid = ADMIN;
        expect((await markSongCommentsSeenAction({ $ne: null } as any)).success).toBe(false);
        expect(await getUnreadSongCommentCounts(ADMIN, TRACKS)).toEqual({ [TRACK_ID]: 1 });
    });

    test("other bells are left alone", async () => {
        await comment(FAN);
        fakeDb.col("Notifications").docs.push({
            _id: new ObjectId(),
            userId: ADMIN,
            type: "track_comment_artist_reply",
            content: { trackId: TRACK_ID },
            isRead: false,
            createdAt: new Date(),
        });
        sessionDid = ADMIN;
        await markSongCommentsSeenAction(TRACK_ID);
        expect(fakeDb.col("Notifications").docs.filter((n) => n.userId === ADMIN && !n.isRead).length).toBe(1);
    });

    test("only the artist's admins get a count on the page, and only the count", () => {
        const music = readFileSync(join(process.cwd(), "src/components/modules/music/Music.tsx"), "utf8");
        expect(music).toContain("canManageMusic && userDid\n            ? await getUnreadSongCommentCounts(");
        expect(music).toContain(
            "unreadCommentCount: canManageMusic ? (unreadCommentCounts[track._id!.toString()] ?? 0) : undefined,",
        );
    });
});

// @mention in a song comment (2026-12-13): the bell opens the song with the comment in view, like the
// "commented on your song" bell. The artist is stored reduced, as every identity in a notification.
describe("the @mention bell on a song comment", () => {
    const mentionOf = (did: string) => {
        const circle = fakeDb.col("Circles").docs.find((c) => c.did === did)!;
        return `[${circle.name}](/circles/${String(circle._id)})`;
    };
    const mentionBells = (userDid: string) =>
        fakeDb.col("Notifications").docs.filter((n) => n.userId === userDid && n.type === "comment_mention");

    test("carries the song, the comment and the song's artist", async () => {
        const id = await comment(FAN, TRACK_ID, `hey ${mentionOf(OTHER_FAN)} listen`);
        const [bell] = mentionBells(OTHER_FAN);
        expect(bell.content.trackId).toBe(TRACK_ID);
        expect(bell.content.commentId).toBe(id);
        expect(bell.content.artistCircle.handle).toBe("the-artist");
        expect(getSongCommentPath(bell.content.artistCircle.handle, bell.content.trackId, bell.content.commentId)).toBe(
            `/circles/the-artist/music?track=${TRACK_ID}&comment=${id}`,
        );
    });

    test("the artist is only name, handle and picture: nothing else of the circle", async () => {
        Object.assign(fakeDb.col("Circles").docs[0], {
            email: "artist@example.test",
            accessRules: { music: { manage: ["admins"] } },
            location: { lngLat: { lng: 18.4, lat: -33.9 } },
        });
        await comment(FAN, TRACK_ID, `hey ${mentionOf(OTHER_FAN)}`);
        const stored = JSON.stringify(mentionBells(OTHER_FAN)[0].content.artistCircle);
        for (const text of ["artist@example.test", "accessRules", "lngLat"]) expect(stored).not.toContain(text);
    });

    test("a mention added by editing gets the same link", async () => {
        const id = await comment(FAN, TRACK_ID, "plain");
        sessionDid = FAN;
        expect((await editTrackCommentAction(id, `now with ${mentionOf(OTHER_FAN)}`)).success).toBe(true);
        const [bell] = mentionBells(OTHER_FAN);
        expect(bell.content.artistCircle.handle).toBe("the-artist");
        expect(bell.content.commentId).toBe(id);
    });

    // Only people who can see the song (Tim, 2026-12-13).
    test("not to someone who can't see the artist's music", async () => {
        fakeDb.col("Circles").docs[0].accessRules = { music: { view: ["admins", "members"] } };
        fakeDb.col("Members").docs.push({ userDid: FAN, circleId: ARTIST_ID, userGroups: ["members"] });
        fakeDb.setAggregateResult("Members", fakeDb.col("Members").docs, { applyLeadingMatch: true });
        await comment(FAN, TRACK_ID, `hey ${mentionOf(OTHER_FAN)} and ${mentionOf(MEMBER)}`);
        expect(mentionBells(OTHER_FAN)).toEqual([]);
        expect(mentionBells(MEMBER).length).toBe(1);
    });

    test("not while the artist's profile is a draft, except to those who may see it", async () => {
        Object.assign(fakeDb.col("Circles").docs[0], { publishStatus: "draft", createdBy: "did:test:uploader" });
        await comment(ADMIN, TRACK_ID, `hey ${mentionOf(OTHER_FAN)} and ${mentionOf(SECOND_ADMIN)}`);
        expect(mentionBells(OTHER_FAN)).toEqual([]);
        expect(mentionBells(SECOND_ADMIN).length).toBe(1);
    });

    test("the bell opens it", () => {
        const bellSource = readFileSync(join(process.cwd(), "src/components/layout/notifications.tsx"), "utf8");
        const mentionCase =
            /notification\.notificationType === "comment_mention" &&\s*notification\.trackId &&\s*notification\.artistCircle\?\.handle\s*\)\s*\{\s*return getSongCommentPath\(\s*notification\.artistCircle\.handle,\s*notification\.trackId,\s*notification\.commentId,?\s*\)/;
        expect(mentionCase.test(bellSource)).toBe(true);
        expect(bellSource).toContain("artistCircle: content.artistCircle,");
    });
});

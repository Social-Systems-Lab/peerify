// Run: IS_BUILD=true bun test src/components/modules/music/track-favorite.test.ts
// Song favourites (item 73, the Playlist; Tim, 2026-12-11). Any signed-in account may favourite a song
// it can play: a published artist circle with its Music module on, whose music this person may view.
// Removing is always allowed. An artist's admins can't add their own songs. One row per favourite with
// its createdAt (for later counts and trending); no notification, no count, ovations untouched.
// The database is in-memory fakes; the session is stubbed, permissions are the real isAuthorized.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

// Song previews sign stream tokens; set before any module reads it.
process.env.CIRCLES_JWT_SECRET = "test-only-secret-for-track-favorites-0123456789";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { setTrackFavoriteAction } = await import("./favorite-actions");
const { hasUserOvatedTrack } = await import("@/lib/data/track");
const { getTrackFavoriteState } = await import("@/lib/data/track-favorites");
const { getTracksForCirclePreviewAction } = await import("@/components/modules/circles/map-explorer-actions");

const FAN = "did:test:fan";
const UNVERIFIED_FAN = "did:test:unverified-fan";
const ARTIST_ADMIN = "did:test:artist-admin";
const ARTIST_CREATOR = "did:test:artist-creator";
const ARTIST_MOD = "did:test:artist-moderator";

const ARTIST_ID = "64e200000000000000000001";
const DRAFT_ID = "64e200000000000000000002";
const NO_MUSIC_ID = "64e200000000000000000003";
const MEMBERS_ONLY_ID = "64e200000000000000000004";
const PLAIN_CIRCLE_ID = "64e200000000000000000005";

const TRACK = "64e2000000000000000000a1";
const DRAFT_TRACK = "64e2000000000000000000a2";
const NO_MUSIC_TRACK = "64e2000000000000000000a3";
const MEMBERS_ONLY_TRACK = "64e2000000000000000000a4";
const PLAIN_TRACK = "64e2000000000000000000a5";
const MISSING_TRACK = "64e2000000000000000000af";

const ARTIST_META = { peerify: { managedIdentity: true, identityType: "artist" } };
const MODULES = ["home", "feed", "music", "settings"];

const artist = (id: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(id),
    did: `did:test:circle-${id}`,
    handle: `artist-${id.slice(-2)}`,
    name: `Artist ${id.slice(-2)}`,
    circleType: "circle",
    createdBy: ARTIST_CREATOR,
    publishStatus: "published",
    enabledModules: MODULES,
    metadata: ARTIST_META,
    ...extra,
});
const track = (id: string, circleId: string) => ({
    _id: new ObjectId(id),
    artistProfileId: circleId,
    title: `Song ${id.slice(-2)}`,
    previewKey: `audio/${circleId}/${id}/preview.mp3`,
    originalKey: `audio/${circleId}/${id}/original.mp3`,
    createdAt: new Date("2026-12-01"),
    createdBy: ARTIST_CREATOR,
});
const person = (did: string, verified = true) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":").pop(),
    circleType: "user",
    verificationStatus: verified ? "verified" : "unverified",
});

const favorites = () => fakeDb.col("Reactions").docs.filter((r) => r.reactionType === "favorite");

beforeEach(() => {
    sessionDid = undefined;
    fakeDb.reset({
        Circles: [
            person(FAN),
            person(UNVERIFIED_FAN, false),
            person(ARTIST_ADMIN),
            person(ARTIST_CREATOR),
            person(ARTIST_MOD),
            artist(ARTIST_ID),
            artist(DRAFT_ID, { publishStatus: "draft" }),
            artist(NO_MUSIC_ID, { enabledModules: ["home", "feed", "settings"] }),
            artist(MEMBERS_ONLY_ID, { accessRules: { music: { view: ["admins", "members"] } } }),
            { ...artist(PLAIN_CIRCLE_ID), metadata: {} },
        ],
        Members: [
            { _id: new ObjectId(), userDid: ARTIST_ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { _id: new ObjectId(), userDid: ARTIST_MOD, circleId: ARTIST_ID, userGroups: ["moderators", "members"] },
        ],
        Tracks: [
            track(TRACK, ARTIST_ID),
            track(DRAFT_TRACK, DRAFT_ID),
            track(NO_MUSIC_TRACK, NO_MUSIC_ID),
            track(MEMBERS_ONLY_TRACK, MEMBERS_ONLY_ID),
            track(PLAIN_TRACK, PLAIN_CIRCLE_ID),
        ],
        Reactions: [
            {
                _id: new ObjectId(),
                contentType: "track",
                contentId: TRACK,
                userDid: ARTIST_MOD,
                reactionType: "ovation",
                count: 3,
                createdAt: new Date(),
            },
        ],
    });
});

describe("favouriting", () => {
    test("signed out: refused, nothing written", async () => {
        const result = await setTrackFavoriteAction(TRACK, true);
        expect(result.success).toBe(false);
        expect(favorites()).toEqual([]);
    });

    test("a signed-in fan: one row with its createdAt", async () => {
        sessionDid = FAN;
        const result = await setTrackFavoriteAction(TRACK, true);
        expect(result).toEqual({ success: true, isFavorite: true, hasFavoriteTracks: true });
        const rows = favorites();
        expect(rows.length).toBe(1);
        const { contentType, contentId, userDid, reactionType, count, createdAt } = rows[0];
        expect({ contentType, contentId, userDid, reactionType, count }).toEqual({
            contentType: "track",
            contentId: TRACK,
            userDid: FAN,
            reactionType: "favorite",
            count: 1,
        });
        expect(createdAt instanceof Date).toBe(true);
    });

    test("an unverified account may favourite too (Tim, 2026-12-11)", async () => {
        sessionDid = UNVERIFIED_FAN;
        expect((await setTrackFavoriteAction(TRACK, true)).success).toBe(true);
    });

    test("favouriting twice keeps one row and the first createdAt", async () => {
        sessionDid = FAN;
        await setTrackFavoriteAction(TRACK, true);
        const first = favorites()[0].createdAt;
        await new Promise((resolve) => setTimeout(resolve, 5));
        await setTrackFavoriteAction(TRACK, true);
        expect(favorites().length).toBe(1);
        expect(favorites()[0].createdAt).toEqual(first);
    });

    for (const [what, trackId] of [
        ["a song on a draft artist circle", DRAFT_TRACK],
        ["a song whose circle has Music switched off", NO_MUSIC_TRACK],
        ["a song whose music only members may view", MEMBERS_ONLY_TRACK],
        ["a song on a circle that isn't an artist", PLAIN_TRACK],
        ["a song that doesn't exist", MISSING_TRACK],
        ["a malformed id", "not-an-id"],
    ] as const) {
        test(`refused: ${what}`, async () => {
            sessionDid = FAN;
            const result = await setTrackFavoriteAction(trackId, true);
            expect(result.success).toBe(false);
            expect(favorites()).toEqual([]);
        });
    }

    test("refused for wrong value types (a direct call)", async () => {
        sessionDid = FAN;
        expect((await setTrackFavoriteAction({ $ne: null } as any, true)).success).toBe(false);
        expect((await setTrackFavoriteAction(TRACK, "yes" as any)).success).toBe(false);
        expect(favorites()).toEqual([]);
    });

    for (const [who, did] of [
        ["an admin of the artist", ARTIST_ADMIN],
        ["the artist circle's creator", ARTIST_CREATOR],
    ] as const) {
        test(`${who} can't add their own song`, async () => {
            sessionDid = did;
            const result = await setTrackFavoriteAction(TRACK, true);
            expect(result.success).toBe(false);
            expect(favorites()).toEqual([]);
        });
    }

    test("a moderator (not an admin) of the artist may", async () => {
        sessionDid = ARTIST_MOD;
        expect((await setTrackFavoriteAction(TRACK, true)).success).toBe(true);
    });

    test("no notification, and ovations are untouched", async () => {
        sessionDid = FAN;
        await setTrackFavoriteAction(TRACK, true);
        await setTrackFavoriteAction(TRACK, false);
        await setTrackFavoriteAction(TRACK, true);
        expect(fakeDb.col("Notifications").docs).toEqual([]);
        // getTrackOvationCount is an aggregate (not run by the fake): check the ovation row itself.
        const ovations = fakeDb.col("Reactions").docs.filter((r) => r.reactionType === "ovation");
        expect(ovations.map((r) => [r.userDid, r.count])).toEqual([[ARTIST_MOD, 3]]);
        expect(await hasUserOvatedTrack(TRACK, FAN)).toBe(false);
    });
});

describe("unfavouriting", () => {
    test("removes only this person's row", async () => {
        sessionDid = ARTIST_MOD;
        await setTrackFavoriteAction(TRACK, true);
        sessionDid = FAN;
        await setTrackFavoriteAction(TRACK, true);
        const result = await setTrackFavoriteAction(TRACK, false);
        expect(result).toEqual({ success: true, isFavorite: false, hasFavoriteTracks: false });
        expect(favorites().map((r) => r.userDid)).toEqual([ARTIST_MOD]);
    });

    test("always allowed, even once the song can't be played any more", async () => {
        sessionDid = FAN;
        await setTrackFavoriteAction(TRACK, true);
        fakeDb.col("Circles").docs.find((c) => String(c._id) === ARTIST_ID)!.publishStatus = "draft";
        const result = await setTrackFavoriteAction(TRACK, false);
        expect(result.success).toBe(true);
        expect(favorites()).toEqual([]);
    });

    test("hasFavoriteTracks stays true while another favourite is left", async () => {
        sessionDid = FAN;
        fakeDb.col("Tracks").docs.push(track("64e2000000000000000000b1", ARTIST_ID));
        await setTrackFavoriteAction(TRACK, true);
        await setTrackFavoriteAction("64e2000000000000000000b1", true);
        const result = await setTrackFavoriteAction(TRACK, false);
        expect(result).toEqual({ success: true, isFavorite: false, hasFavoriteTracks: true });
    });

    test("signed out: refused", async () => {
        sessionDid = FAN;
        await setTrackFavoriteAction(TRACK, true);
        sessionDid = undefined;
        expect((await setTrackFavoriteAction(TRACK, false)).success).toBe(false);
        expect(favorites().length).toBe(1);
    });
});

describe("who gets the star (getTrackFavoriteState, the song lists)", () => {
    test("signed out: no star", async () => {
        expect(await getTrackFavoriteState(undefined, ARTIST_ID, [TRACK])).toEqual({ canFavorite: false, favoriteIds: [] });
    });

    for (const [who, did] of [
        ["an admin of the artist", ARTIST_ADMIN],
        ["the artist circle's creator", ARTIST_CREATOR],
    ] as const) {
        test(`${who}: no star on their own songs`, async () => {
            expect((await getTrackFavoriteState(did, ARTIST_ID, [TRACK])).canFavorite).toBe(false);
        });
    }

    for (const [what, circleId, trackId] of [
        ["a draft artist circle", DRAFT_ID, DRAFT_TRACK],
        ["Music switched off", NO_MUSIC_ID, NO_MUSIC_TRACK],
        ["members-only music", MEMBERS_ONLY_ID, MEMBERS_ONLY_TRACK],
    ] as const) {
        test(`no star on ${what}`, async () => {
            expect((await getTrackFavoriteState(FAN, circleId, [trackId])).canFavorite).toBe(false);
        });
    }

    test("a fan gets the star, and only their own favourites show as starred", async () => {
        sessionDid = ARTIST_MOD;
        await setTrackFavoriteAction(TRACK, true);
        expect(await getTrackFavoriteState(FAN, ARTIST_ID, [TRACK])).toEqual({ canFavorite: true, favoriteIds: [] });
        sessionDid = FAN;
        await setTrackFavoriteAction(TRACK, true);
        expect(await getTrackFavoriteState(FAN, ARTIST_ID, [TRACK])).toEqual({ canFavorite: true, favoriteIds: [TRACK] });
    });

    test("song previews: the viewer's own star state, nothing about other fans", async () => {
        sessionDid = ARTIST_MOD;
        await setTrackFavoriteAction(TRACK, true);
        sessionDid = FAN;
        let [preview] = await getTracksForCirclePreviewAction(ARTIST_ID);
        expect([preview.canFavorite, preview.isFavorite]).toEqual([true, false]);
        await setTrackFavoriteAction(TRACK, true);
        [preview] = await getTracksForCirclePreviewAction(ARTIST_ID);
        expect([preview.canFavorite, preview.isFavorite]).toEqual([true, true]);
        sessionDid = ARTIST_ADMIN;
        [preview] = await getTracksForCirclePreviewAction(ARTIST_ID);
        expect([preview.canFavorite, preview.isFavorite]).toEqual([false, false]);
        sessionDid = undefined;
        [preview] = await getTracksForCirclePreviewAction(ARTIST_ID);
        expect([preview.canFavorite, preview.isFavorite]).toEqual([false, false]);
    });
});

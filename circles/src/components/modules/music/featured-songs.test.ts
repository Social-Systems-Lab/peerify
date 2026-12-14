// Run: IS_BUILD=true bun test src/components/modules/music/featured-songs.test.ts
// Item 72 (2026-12-14): "Choose featured songs". setFeaturedSongsAction saves 1 to 3 Featured songs
// and the Main song together; only the circle's admins (settings.edit_about), only this circle's own
// songs, Main among the Featured ones. A new upload joins an artist's chosen Featured songs while
// there are fewer than 3, and never starts a list for an artist who hasn't chosen. In-memory DB and
// bucket; session, permission check and ffmpeg stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const ARTIST = "aaaaaaaaaaaaaaaaaaaaaaa1";
const OTHER_ARTIST = "aaaaaaaaaaaaaaaaaaaaaaa2";
const ADMIN = "did:test:admin";
const OTHER_ADMIN = "did:test:other-admin";
const MODERATOR = "did:test:moderator";
let sessionDid: string | undefined;

const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async (did: string, circleId: string, feature: { handle: string; module: string }) => {
        if (feature.module !== "settings" || feature.handle !== "edit_about") return did === MODERATOR;
        return (did === ADMIN && circleId === ARTIST) || (did === OTHER_ADMIN && circleId === OTHER_ARTIST);
    },
}));
const realStorage = await import("@/lib/data/storage");
mock.module("@/lib/data/storage", () => ({
    ...realStorage,
    putPrivateObject: async () => undefined,
    removePrivateObject: async () => undefined,
}));
mock.module("@/lib/audio/ffmpeg", () => ({
    generateMp3Preview: async () => ({ buffer: Buffer.from("preview"), durationSec: 3 }),
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { setFeaturedSongsAction, uploadTrackAction } = await import("./actions");
const { CURRENT_TRACK_RIGHTS_VERSION } = await import("@/lib/peerify/track-rights");
const { toPublicCircle, toPublicCircleListItem } = await import("@/lib/utils/public-circle");

const own = Array.from({ length: 5 }, () => new ObjectId());
const foreign = new ObjectId();
const ids = (...n: number[]) => n.map((i) => String(own[i]));
const artist = () => fakeDb.col("Circles").docs.find((c: any) => String(c._id) === ARTIST)!;

const seed = (circleFields: Record<string, unknown> = {}) => {
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(ARTIST), handle: "artist", ...circleFields },
            { _id: new ObjectId(OTHER_ARTIST), handle: "other" },
        ],
        Tracks: [
            ...own.map((t, i) => ({
                _id: t,
                artistProfileId: ARTIST,
                title: `Song ${i + 1}`,
                createdAt: new Date(Date.UTC(2026, 9, 1 + i)),
                originalKey: `audio/${ARTIST}/k${i}/original.mp3`,
                previewKey: `audio/${ARTIST}/k${i}/preview.mp3`,
            })),
            { _id: foreign, artistProfileId: OTHER_ARTIST, title: "Not yours", createdAt: new Date() },
        ],
    });
};

beforeEach(() => {
    sessionDid = ADMIN;
    seed();
});

describe("setFeaturedSongsAction", () => {
    test("the admin saves 3 Featured songs and a Main song, together", async () => {
        expect(await setFeaturedSongsAction(ARTIST, ids(4, 0, 2), String(own[0]))).toEqual({ success: true });
        expect(artist().featuredTrackIds).toEqual(ids(4, 0, 2));
        expect(artist().featuredTrackId).toBe(String(own[0]));
    });

    test("one or two Featured songs are fine", async () => {
        expect((await setFeaturedSongsAction(ARTIST, ids(3), String(own[3]))).success).toBe(true);
        expect(artist().featuredTrackIds).toEqual(ids(3));
    });

    test("refused: none, more than 3, a song twice, Main not among them", async () => {
        seed({ featuredTrackIds: ids(0), featuredTrackId: String(own[0]) });
        for (const [featured, main] of [
            [[], String(own[0])],
            [ids(0, 1, 2, 3), String(own[0])],
            [ids(0, 0, 1), String(own[0])],
            [ids(0, 1), String(own[2])],
            [ids(0, 1), ""],
        ] as [string[], string][]) {
            expect((await setFeaturedSongsAction(ARTIST, featured, main)).success).toBe(false);
        }
        expect(artist().featuredTrackIds).toEqual(ids(0));
        expect(artist().featuredTrackId).toBe(String(own[0]));
    });

    test("another artist's song, or a made-up id, is refused", async () => {
        for (const bad of [String(foreign), new ObjectId().toString(), "not-an-id"]) {
            const result = await setFeaturedSongsAction(ARTIST, [String(own[0]), bad], String(own[0]));
            expect(result).toEqual({ success: false, message: "Song not found on this profile" });
        }
        expect("featuredTrackIds" in artist()).toBe(false);
    });

    test("an admin of another artist, a moderator, or nobody signed in is refused", async () => {
        for (const did of [OTHER_ADMIN, MODERATOR, undefined]) {
            sessionDid = did;
            expect((await setFeaturedSongsAction(ARTIST, ids(0), String(own[0]))).success).toBe(false);
        }
        expect("featuredTrackIds" in artist()).toBe(false);
        expect("featuredTrackId" in artist()).toBe(false);
    });
});

describe("a new upload and the chosen Featured songs", () => {
    const upload = async () => {
        const data = new FormData();
        data.append("title", "Brand new");
        data.append("circleId", ARTIST);
        data.append("rightsConfirmed", "true");
        data.append("rightsVersion", CURRENT_TRACK_RIGHTS_VERSION);
        data.append("audio", new File([new Uint8Array(100)], "song.mp3", { type: "audio/mpeg" }));
        const result = await uploadTrackAction(data);
        expect(result.success).toBe(true);
        return result.trackId!;
    };

    test("joins while fewer than 3 are chosen", async () => {
        seed({ featuredTrackIds: ids(0, 1), featuredTrackId: String(own[1]) });
        const id = await upload();
        expect(artist().featuredTrackIds).toEqual([...ids(0, 1), id]);
        expect(artist().featuredTrackId).toBe(String(own[1]));
    });

    test("doesn't join when 3 are chosen", async () => {
        seed({ featuredTrackIds: ids(0, 1, 2) });
        await upload();
        expect(artist().featuredTrackIds).toEqual(ids(0, 1, 2));
    });

    test("never starts a list: not for an artist who never chose, not for an empty list", async () => {
        await upload();
        expect("featuredTrackIds" in artist()).toBe(false);
        seed({ featuredTrackIds: [] });
        await upload();
        expect(artist().featuredTrackIds).toEqual([]);
    });
});

describe("the stored choice stays on the server", () => {
    test("a visitor's shaped circle carries neither featuredTrackIds nor featuredTrackId", () => {
        const stored = {
            _id: ARTIST,
            did: "did:test:artist",
            handle: "artist",
            name: "Artist",
            featuredTrackIds: ids(0, 1),
            featuredTrackId: String(own[0]),
        } as any;
        for (const shaped of [
            toPublicCircle(stored, { viewerDid: "did:test:fan", viewerIsPlatformAdmin: false, viewerCanManage: false }),
            toPublicCircleListItem(stored, { viewerDid: undefined, viewerIsPlatformAdmin: false }),
        ]) {
            expect("featuredTrackIds" in shaped).toBe(false);
            expect("featuredTrackId" in shaped).toBe(false);
            expect(shaped.name).toBe("Artist");
        }
    });
});

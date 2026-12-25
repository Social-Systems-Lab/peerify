// Run: IS_BUILD=true bun test src/components/modules/music/song-limit.test.ts
// Item 72 (2026-12-14): an artist can have up to 12 songs (lib/peerify/music-limits.ts), enforced by
// uploadTrackAction. Two uploads can pass the early count at the same moment, so the action checks
// again once its song is stored: a song that lands past the limit is deleted again, its two audio
// files (original and preview) included. In-memory DB and bucket; session, permission, ffmpeg stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const OWNER = "did:test:owner";
const CIRCLE_ID = "aaaaaaaaaaaaaaaaaaaaaaa1";
let bucket: Set<string>;
// Runs once while this upload's files are being stored: stands for a second upload landing then.
let duringStore: (() => Promise<void>) | null = null;

const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => OWNER,
    isAuthorized: async (did: string | undefined) => did === OWNER,
}));
const realCircle = await import("@/lib/data/circle");
mock.module("@/lib/data/circle", () => ({
    ...realCircle,
    getCircleById: async (id: string) => ({ _id: id, handle: "artist-1" }),
}));
const realStorage = await import("@/lib/data/storage");
mock.module("@/lib/data/storage", () => ({
    ...realStorage,
    putPrivateObject: async (key: string) => {
        bucket.add(key);
        if (duringStore) {
            const run = duringStore;
            duringStore = null;
            await run();
        }
    },
    removePrivateObject: async (key: string) => {
        bucket.delete(key);
    },
    // deleteTrack removes the files through audio-deletion.ts (2026-12-25).
    removeObjectKeys: async (_bucket: string, keys: string[]) => {
        for (const key of keys) bucket.delete(key);
        return keys.length;
    },
}));
mock.module("@/lib/audio/ffmpeg", () => ({
    generateMp3Preview: async () => ({ buffer: Buffer.from("preview"), durationSec: 3 }),
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { uploadTrackAction } = await import("./actions");
const { CURRENT_TRACK_RIGHTS_VERSION } = await import("@/lib/peerify/track-rights");
const { MAX_SONGS_PER_ARTIST } = await import("@/lib/peerify/music-limits");

const form = (title = "New song") => {
    const data = new FormData();
    data.append("title", title);
    data.append("circleId", CIRCLE_ID);
    data.append("rightsConfirmed", "true");
    data.append("rightsVersion", CURRENT_TRACK_RIGHTS_VERSION);
    data.append("audio", new File([new Uint8Array(100)], "song.mp3", { type: "audio/mpeg" }));
    return data;
};

const song = (n: number, circleId = CIRCLE_ID) => ({
    _id: new ObjectId(),
    artistProfileId: circleId,
    title: `Song ${n}`,
    originalKey: `audio/${circleId}/k${n}/original.mp3`,
    previewKey: `audio/${circleId}/k${n}/preview.mp3`,
    createdAt: new Date(Date.UTC(2026, 10, 1, 0, n)),
});

const seed = (count: number) => {
    const songs = Array.from({ length: count }, (_, i) => song(i + 1));
    // Another artist's songs never count towards this one's limit.
    const other = Array.from({ length: 12 }, (_, i) => song(100 + i, "bbbbbbbbbbbbbbbbbbbbbbb2"));
    fakeDb.reset({ Circles: [], Tracks: [...songs, ...other] });
    bucket = new Set(songs.flatMap((s) => [s.originalKey, s.previewKey]));
};
const songsOfArtist = () => fakeDb.col("Tracks").docs.filter((t: any) => t.artistProfileId === CIRCLE_ID);

beforeEach(() => {
    duringStore = null;
});

describe("the song limit", () => {
    test("is 12", () => {
        expect(MAX_SONGS_PER_ARTIST).toBe(12);
    });

    test("an artist with 3 songs (the old limit) can upload a 4th", async () => {
        seed(3);
        const result = await uploadTrackAction(form());
        expect(result.success).toBe(true);
        expect(songsOfArtist()).toHaveLength(4);
    });

    test("the 12th song is accepted, the 13th refused before anything is stored", async () => {
        seed(11);
        expect((await uploadTrackAction(form("Twelfth"))).success).toBe(true);
        const filesBefore = bucket.size;
        const result = await uploadTrackAction(form("Thirteenth"));
        expect(result).toEqual({
            success: false,
            message: "You can have up to 12 songs. Delete one to upload another.",
        });
        expect(songsOfArtist()).toHaveLength(12);
        expect(bucket.size).toBe(filesBefore);
    });
});

describe("the late re-check (two uploads at the same moment)", () => {
    test("the song that lands 13th is deleted again, with its original and preview files", async () => {
        seed(11);
        // While this upload stores its files, another upload's song (the 12th) is saved first.
        const racer = song(50);
        racer.createdAt = new Date(Date.now() - 1000);
        duringStore = async () => {
            await fakeDb.col("Tracks").insertOne(racer);
            bucket.add(racer.originalKey);
            bucket.add(racer.previewKey);
        };
        const result = await uploadTrackAction(form("Late"));

        expect(result).toEqual({
            success: false,
            message: "You can have up to 12 songs. Delete one to upload another.",
        });
        const titles = songsOfArtist().map((t: any) => t.title);
        expect(titles).toHaveLength(12);
        expect(titles).not.toContain("Late");
        expect(titles).toContain("Song 50");
        // None of the late song's files are left; every kept song still has both of its files.
        const lateFiles = [...bucket].filter(
            (key) => !songsOfArtist().some((t: any) => t.originalKey === key || t.previewKey === key),
        );
        expect(lateFiles).toEqual([]);
        for (const t of songsOfArtist() as any[]) {
            expect(bucket.has(t.originalKey)).toBe(true);
            expect(bucket.has(t.previewKey)).toBe(true);
        }
    });

    test("under the limit, a concurrent upload changes nothing: both songs stay", async () => {
        seed(5);
        duringStore = async () => {
            await fakeDb.col("Tracks").insertOne(song(60));
        };
        const result = await uploadTrackAction(form("Also kept"));
        expect(result.success).toBe(true);
        expect(songsOfArtist()).toHaveLength(7);
    });
});

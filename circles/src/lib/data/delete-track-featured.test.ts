// Run: IS_BUILD=true bun test src/lib/data/delete-track-featured.test.ts
// Item 72 (2026-12-14): deleting a song removes it from the artist's chosen Featured songs
// (Circle.featuredTrackIds) and, if it was the Main song, clears featuredTrackId. The other Featured
// songs stay and nothing is filled in. Both audio files go. In-memory DB and bucket.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
let bucket: Set<string>;
const realStorage = await import("@/lib/data/storage");
mock.module("@/lib/data/storage", () => ({
    ...realStorage,
    removePrivateObject: async (key: string) => {
        bucket.delete(key);
    },
    // deleteTrack removes the files through audio-deletion.ts (2026-12-25).
    removeObjectKeys: async (_bucket: string, keys: string[]) => {
        for (const key of keys) bucket.delete(key);
        return keys.length;
    },
}));

const { deleteTrack } = await import("./track");

const ARTIST = new ObjectId();
const OTHER = new ObjectId();
const [T1, T2, T3, T4] = [new ObjectId(), new ObjectId(), new ObjectId(), new ObjectId()];
const keys = (t: ObjectId) => [`audio/${ARTIST}/${t}/original.mp3`, `audio/${ARTIST}/${t}/preview.mp3`];
const circle = (id: ObjectId) => fakeDb.col("Circles").docs.find((c: any) => String(c._id) === String(id))!;

beforeEach(() => {
    bucket = new Set([T1, T2, T3, T4].flatMap(keys));
    fakeDb.reset({
        Circles: [
            {
                _id: ARTIST,
                featuredTrackId: String(T1),
                featuredTrackIds: [String(T1), String(T2), String(T3)],
            },
            // Another artist whose list happens to hold the same id must not change.
            { _id: OTHER, featuredTrackId: String(T1), featuredTrackIds: [String(T1)] },
        ],
        Tracks: [T1, T2, T3, T4].map((t) => ({
            _id: t,
            artistProfileId: String(ARTIST),
            originalKey: keys(t)[0],
            previewKey: keys(t)[1],
        })),
    });
});

describe("deleting a song and the Featured songs", () => {
    test("deleting the Main song clears Main and drops it from Featured; the others stay", async () => {
        await deleteTrack(String(T1));
        expect(circle(ARTIST).featuredTrackId).toBeNull();
        expect(circle(ARTIST).featuredTrackIds).toEqual([String(T2), String(T3)]);
        expect(keys(T1).some((k) => bucket.has(k))).toBe(false);
        expect(circle(OTHER).featuredTrackIds).toEqual([String(T1)]);
        expect(circle(OTHER).featuredTrackId).toBe(String(T1));
    });

    test("deleting another Featured song keeps Main; no song is filled in", async () => {
        await deleteTrack(String(T3));
        expect(circle(ARTIST).featuredTrackId).toBe(String(T1));
        expect(circle(ARTIST).featuredTrackIds).toEqual([String(T1), String(T2)]);
    });

    test("deleting a song under More songs leaves the Featured songs alone", async () => {
        await deleteTrack(String(T4));
        expect(circle(ARTIST).featuredTrackIds).toEqual([String(T1), String(T2), String(T3)]);
        expect(circle(ARTIST).featuredTrackId).toBe(String(T1));
        expect(keys(T4).some((k) => bucket.has(k))).toBe(false);
    });

    test("an artist who never chose keeps no list (featuredTrackIds is not created)", async () => {
        delete circle(ARTIST).featuredTrackIds;
        await deleteTrack(String(T2));
        expect("featuredTrackIds" in circle(ARTIST)).toBe(false);
    });
});

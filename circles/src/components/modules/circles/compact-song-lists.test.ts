// Run: IS_BUILD=true bun test src/components/modules/circles/compact-song-lists.test.ts
// Item 72 (2026-12-14): the compact song lists (map popup, slider panel, Discover's expanded card) show
// the artist's Featured songs, up to 3, Main first, as before; Discover's play button plays the first,
// the Main song (Tim's answer 2). Songs under More songs never reach them, and the fields sent are the
// same as before item 72. In-memory DB; session and signing stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => undefined,
    isAuthorized: async () => true,
}));
const realAudio = await import("@/lib/audio/audio-token");
mock.module("@/lib/audio/audio-token", () => ({ ...realAudio, signAudioToken: async () => "signed" }));

const { getTracksForCirclePreviewAction } = await import("./map-explorer-actions");

const ARTIST = "64a000000000000000000a01";
const ids = new Map<string, string>();
const seed = (count: number, circleFields: Record<string, unknown> = {}) => {
    ids.clear();
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(ARTIST),
                did: "did:test:artist",
                handle: "artist",
                name: "Artist",
                circleType: "circle",
                publishStatus: "published",
                metadata: { peerify: { managedIdentity: true, identityType: "band" } },
                ...circleFields,
            },
        ],
        Tracks: Array.from({ length: count }, (_, i) => {
            const _id = new ObjectId();
            ids.set(`S${i + 1}`, String(_id));
            return {
                _id,
                artistProfileId: ARTIST,
                title: `S${i + 1}`,
                album: "An album",
                createdAt: new Date(Date.UTC(2026, 9, i + 1)),
                previewKey: "p",
                originalKey: "o",
                commentCount: 1,
            };
        }),
    });
};
const titles = async () => (await getTracksForCirclePreviewAction(ARTIST)).map((t) => t.title);

beforeEach(() => seed(0));

describe("compact song lists", () => {
    test("an artist with 3 songs and a featured one: the same 3 in the same order as before", async () => {
        seed(3);
        fakeDb.col("Circles").docs[0].featuredTrackId = ids.get("S1");
        expect(await titles()).toEqual(["S1", "S3", "S2"]);
    });

    test("more songs: still only the Featured 3 (the oldest, never chosen), never More songs", async () => {
        seed(8);
        expect(await titles()).toEqual(["S3", "S2", "S1"]);
    });

    test("the artist's choice: their Featured songs, the Main song first (Discover's play button)", async () => {
        seed(8, {});
        Object.assign(fakeDb.col("Circles").docs[0], {
            featuredTrackIds: [ids.get("S8"), ids.get("S5")],
            featuredTrackId: ids.get("S5"),
        });
        expect(await titles()).toEqual(["S5", "S8"]);
    });

    test("the same fields as before item 72 (no album, no storage keys)", async () => {
        seed(2);
        const [first] = await getTracksForCirclePreviewAction(ARTIST);
        expect(Object.keys(first).sort()).toEqual(
            ["canFavorite", "commentCount", "durationSec", "id", "isFavorite", "streamUrl", "title"].sort(),
        );
        expect(first.streamUrl).toBe("/api/peerify/audio?t=signed");
    });

    test("no songs: an empty list", async () => {
        expect(await getTracksForCirclePreviewAction(ARTIST)).toEqual([]);
    });
});

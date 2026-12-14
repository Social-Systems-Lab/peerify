// Run: IS_BUILD=true bun test src/lib/peerify/song-sections.test.ts
// Item 72 (2026-12-14): resolveSongSections decides Featured (up to 3), Main and More songs. The most
// important promise: an artist from before item 72 (up to 3 songs, maybe a featuredTrackId, never a
// featuredTrackIds) gets exactly the songs and order the pages showed before, which were
// getTracksByCircleId(circleId, featuredTrackId).slice(0, 3). That old code is called here as the
// reference, on an in-memory DB.

import { describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const { getTracksByCircleId } = await import("@/lib/data/track");
const { resolveSongSections } = await import("./song-sections");

const CIRCLE = "aaaaaaaaaaaaaaaaaaaaaaa1";
type Song = { _id: string; title: string; createdAt: Date; artistProfileId: string };
const songs = (count: number): Song[] =>
    Array.from({ length: count }, (_, i) => ({
        _id: new ObjectId().toString(),
        title: `Song ${i + 1}`,
        createdAt: new Date(Date.UTC(2026, 9, 1 + i)), // Song 1 oldest
        artistProfileId: CIRCLE,
    }));
const titles = (list: { title: string }[]) => list.map((s) => s.title);

// What the About page, map popup and Discover used before item 72.
const before = async (list: Song[], featuredTrackId?: string | null) => {
    fakeDb.reset({ Tracks: list.map((s) => ({ ...s, _id: new ObjectId(s._id) })) });
    return titles((await getTracksByCircleId(CIRCLE, featuredTrackId)).slice(0, 3));
};

describe("artists from before item 72 look exactly the same", () => {
    for (const count of [1, 2, 3]) {
        test(`${count} song(s), no featured song`, async () => {
            const list = songs(count);
            const now = resolveSongSections(list, {});
            expect(titles(now.featured)).toEqual(await before(list));
            expect(now.main?.title).toBe((await before(list))[0]);
            expect(now.more).toEqual([]);
        });
        for (let pick = 0; pick < count; pick++) {
            test(`${count} song(s), Song ${pick + 1} featured (plays first)`, async () => {
                const list = songs(count);
                const now = resolveSongSections(list, { featuredTrackId: list[pick]._id });
                expect(titles(now.featured)).toEqual(await before(list, list[pick]._id));
                expect(now.main?.title).toBe(`Song ${pick + 1}`);
                expect(now.more).toEqual([]);
            });
        }
    }

    test("a featured song that was deleted (stale id, or null) falls back as before", async () => {
        const list = songs(3);
        for (const stale of [new ObjectId().toString(), null]) {
            const now = resolveSongSections(list, { featuredTrackId: stale });
            expect(titles(now.featured)).toEqual(await before(list, stale));
        }
    });

    test("no songs: nothing, no Main", () => {
        expect(resolveSongSections([], { featuredTrackId: "x" })).toEqual({ main: null, featured: [], more: [] });
    });
});

describe("never chosen: the 3 oldest songs are Featured", () => {
    test("uploading a 4th song keeps the current three Featured; the new one goes to More songs", () => {
        const list = songs(4);
        const now = resolveSongSections(list, { featuredTrackId: list[1]._id });
        expect(titles(now.featured)).toEqual(["Song 2", "Song 3", "Song 1"]);
        expect(now.main?.title).toBe("Song 2");
        expect(titles(now.more)).toEqual(["Song 4"]);
    });

    test("More songs are newest first", () => {
        const now = resolveSongSections(songs(7), {});
        expect(titles(now.featured)).toEqual(["Song 3", "Song 2", "Song 1"]);
        expect(titles(now.more)).toEqual(["Song 7", "Song 6", "Song 5", "Song 4"]);
    });

    test("a Main song outside the Featured ones is ignored; the newest Featured song is Main", () => {
        const list = songs(5);
        const now = resolveSongSections(list, { featuredTrackId: list[4]._id });
        expect(now.main?.title).toBe("Song 3");
        expect(titles(now.more)).toEqual(["Song 5", "Song 4"]);
    });
});

describe("chosen by the artist (featuredTrackIds)", () => {
    test("the chosen songs, Main first, then newest first; the rest under More songs", () => {
        const list = songs(6);
        const now = resolveSongSections(list, {
            featuredTrackIds: [list[0]._id, list[5]._id, list[3]._id],
            featuredTrackId: list[0]._id,
        });
        expect(titles(now.featured)).toEqual(["Song 1", "Song 6", "Song 4"]);
        expect(now.main?.title).toBe("Song 1");
        expect(titles(now.more)).toEqual(["Song 5", "Song 3", "Song 2"]);
    });

    test("fewer than 3 chosen: only those are Featured (no automatic fill)", () => {
        const list = songs(5);
        const now = resolveSongSections(list, { featuredTrackIds: [list[2]._id], featuredTrackId: list[2]._id });
        expect(titles(now.featured)).toEqual(["Song 3"]);
        expect(now.more).toHaveLength(4);
    });

    test("a deleted chosen song simply drops out; Main falls back to the newest Featured song", () => {
        const list = songs(5);
        const gone = new ObjectId().toString();
        const now = resolveSongSections(list, {
            featuredTrackIds: [gone, list[1]._id, list[3]._id],
            featuredTrackId: gone,
        });
        expect(titles(now.featured)).toEqual(["Song 4", "Song 2"]);
        expect(now.main?.title).toBe("Song 4");
    });

    test("none of the chosen songs is left: the never-chosen rule applies, so Featured is never empty", () => {
        const list = songs(5);
        for (const chosen of [[new ObjectId().toString()], []]) {
            const now = resolveSongSections(list, { featuredTrackIds: chosen });
            expect(titles(now.featured)).toEqual(["Song 3", "Song 2", "Song 1"]);
            expect(now.main?.title).toBe("Song 3");
        }
    });

    test("never more than 3, and duplicates or another artist's ids count for nothing", () => {
        const list = songs(6);
        const now = resolveSongSections(list, {
            featuredTrackIds: [list[0]._id, list[0]._id, "someone-elses-song", list[1]._id, list[2]._id, list[3]._id],
        });
        expect(titles(now.featured).sort()).toEqual(["Song 1", "Song 2", "Song 3"]);
        expect(now.featured.length + now.more.length).toBe(6);
    });

    test("every song appears exactly once", () => {
        const list = songs(12);
        const now = resolveSongSections(list, {
            featuredTrackIds: [list[7]._id, list[2]._id],
            featuredTrackId: list[2]._id,
        });
        const all = [...now.featured, ...now.more].map((s) => s._id).sort();
        expect(all).toEqual(list.map((s) => s._id).sort());
    });
});

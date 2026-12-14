// Run: IS_BUILD=true bun test src/lib/peerify/song-albums.test.ts
// Item 72 (2026-12-14): album names per song. Stored trimmed; grouped ignoring case and extra
// spaces; newest album first; songs in upload order inside an album; songs with no album last
// ("Other songs", newest first). Tim's answers 4 and 5 (2026-12-14).

import { describe, expect, test } from "bun:test";
import { albumSuggestions, groupSongsByAlbum, normalizeAlbum } from "./song-albums";

let n = 0;
const song = (title: string, day: number, album?: string) => ({
    _id: `id-${++n}`,
    title,
    album,
    createdAt: new Date(Date.UTC(2026, 10, day)),
});
const shape = (groups: ReturnType<typeof groupSongsByAlbum<ReturnType<typeof song>>>) =>
    groups.map((g) => [g.album, g.songs.map((s) => s.title)]);

describe("normalizeAlbum", () => {
    test("trims and collapses spaces; empty or not text is no album", () => {
        expect(normalizeAlbum("  Live   at  Home ")).toBe("Live at Home");
        for (const empty of ["", "   ", undefined, null, 5]) expect(normalizeAlbum(empty)).toBeUndefined();
    });
});

describe("groupSongsByAlbum", () => {
    test("no song has an album: one group without a heading, newest first (as before)", () => {
        const groups = groupSongsByAlbum([song("A", 1), song("B", 3), song("C", 2)]);
        expect(shape(groups)).toEqual([[null, ["B", "C", "A"]]]);
    });

    test("newest album first, upload order inside, songs without album last and newest first", () => {
        const groups = groupSongsByAlbum([
            song("EP 1", 1, "First EP"),
            song("Single old", 2),
            song("EP 2", 3, "First EP"),
            song("LP 1", 4, "The Album"),
            song("Single new", 5),
            song("LP 2", 6, "The Album"),
        ]);
        expect(shape(groups)).toEqual([
            ["The Album", ["LP 1", "LP 2"]],
            ["First EP", ["EP 1", "EP 2"]],
            [null, ["Single new", "Single old"]],
        ]);
    });

    test("case and spaces don't split an album; the heading is the newest song's spelling", () => {
        const groups = groupSongsByAlbum([song("One", 1, "live at home"), song("Two", 2, " Live  at Home")]);
        expect(shape(groups)).toEqual([["Live at Home", ["One", "Two"]]]);
    });

    test("an album whose songs were uploaded apart sorts by its newest song", () => {
        const groups = groupSongsByAlbum([
            song("Old album song", 1, "Old"),
            song("Mid album song", 2, "Mid"),
            song("Old album, late addition", 9, "Old"),
        ]);
        expect(groups.map((g) => g.album)).toEqual(["Old", "Mid"]);
    });

    test("no songs: no groups", () => {
        expect(groupSongsByAlbum([])).toEqual([]);
    });
});

describe("albumSuggestions", () => {
    test("one spelling per album, newest album first", () => {
        expect(
            albumSuggestions([
                song("a", 1, "First EP"),
                song("b", 2, "first ep "),
                song("c", 3, "Second"),
                song("d", 4),
            ]),
        ).toEqual(["Second", "first ep"]);
    });
});

// Run: IS_BUILD=true bun test src/lib/data/profile-songs.test.tsx
// Item 72 (2026-12-14): the About page's songs. getProfileSongs returns the Featured songs (Main first)
// and the other songs grouped by album, shaped field by field (no storage keys, uploader or rights
// text). AboutPage shows the Featured card as before and a "More songs" card only when there are
// other songs, so an artist with up to 3 songs looks exactly as before. In-memory DB; signing stubbed.

import { describe, expect, mock, test } from "bun:test";
import React from "react";
import { ObjectId } from "mongodb";
import { renderToStaticMarkup } from "react-dom/server";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
const realAudio = await import("@/lib/audio/audio-token");
mock.module("@/lib/audio/audio-token", () => ({
    ...realAudio,
    signAudioToken: async ({ trackId }: { trackId: string }) => `signed-${trackId}`,
}));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    useRouter: () => ({ push: () => undefined, refresh: () => undefined, replace: () => undefined }),
    usePathname: () => "/circles/artist-1/home",
    useSearchParams: () => new URLSearchParams(),
}));

const { getProfileSongs } = await import("./profile-songs");
const { default: AboutPage } = await import("@/components/modules/home/AboutPage");

const ARTIST = "aaaaaaaaaaaaaaaaaaaaaaa1";
const ids = new Map<string, string>();
const seed = (songs: { title: string; day: number; album?: string }[]) => {
    ids.clear();
    fakeDb.reset({
        Tracks: songs.map((s) => {
            const _id = new ObjectId();
            ids.set(s.title, String(_id));
            return {
                _id,
                artistProfileId: ARTIST,
                title: s.title,
                ...(s.album ? { album: s.album } : {}),
                createdAt: new Date(Date.UTC(2026, 9, s.day)),
                originalKey: `audio/${ARTIST}/${s.title}/original.mp3`,
                previewKey: `audio/${ARTIST}/${s.title}/preview.mp3`,
                createdBy: "did:test:uploader",
                rightsAttestationText: "I own the rights",
                commentCount: 2,
            };
        }),
    });
};
const titles = (list: { title: string }[]) => list.map((s) => s.title);

const artistCircle = {
    _id: ARTIST,
    did: "did:test:artist-1",
    handle: "artist-1",
    name: "Artist One",
    circleType: "circle",
    publishStatus: "published",
    metadata: { peerify: { managedIdentity: true, identityType: "band", artistProfile: {} } },
} as any;

describe("getProfileSongs", () => {
    test("an artist with 3 songs and a featured one: the old card, nothing under More songs", async () => {
        seed([
            { title: "One", day: 1 },
            { title: "Two", day: 2 },
            { title: "Three", day: 3 },
        ]);
        const songs = await getProfileSongs({ _id: ARTIST, featuredTrackId: ids.get("Two") }, undefined);
        expect(titles(songs.featured)).toEqual(["Two", "Three", "One"]);
        expect(songs.more).toEqual([]);
    });

    test("more songs, grouped by album; only display fields leave the server", async () => {
        seed([
            { title: "A", day: 1 },
            { title: "B", day: 2 },
            { title: "C", day: 3 },
            { title: "EP 1", day: 4, album: "EP" },
            { title: "Single", day: 5 },
            { title: "EP 2", day: 6, album: "EP" },
        ]);
        const songs = await getProfileSongs({ _id: ARTIST }, undefined);
        expect(titles(songs.featured)).toEqual(["C", "B", "A"]);
        expect(songs.more.map((g) => [g.album, titles(g.songs)])).toEqual([
            ["EP", ["EP 1", "EP 2"]],
            [null, ["Single"]],
        ]);
        const first = songs.more[0].songs[0];
        expect(Object.keys(first).sort()).toEqual(
            ["album", "canFavorite", "commentCount", "durationSec", "id", "isFavorite", "streamUrl", "title"].sort(),
        );
        const json = JSON.stringify(songs);
        for (const secret of ["original.mp3", "preview.mp3", "did:test:uploader", "I own the rights"]) {
            expect(json).not.toContain(secret);
        }
        expect(first.streamUrl).toBe(`/api/peerify/audio?t=signed-${ids.get("EP 1")}`);
    });

    test("featuredOnly: the Featured songs only; the others aren't signed or returned", async () => {
        seed(Array.from({ length: 6 }, (_, i) => ({ title: `S${i + 1}`, day: i + 1 })));
        const songs = await getProfileSongs({ _id: ARTIST }, undefined, { featuredOnly: true });
        expect(titles(songs.featured)).toEqual(["S3", "S2", "S1"]);
        expect(songs.more).toEqual([]);
        expect(JSON.stringify(songs)).not.toContain(ids.get("S4")!);
    });
});

describe("the About page", () => {
    const render = async () => {
        const songs = await getProfileSongs({ _id: ARTIST }, undefined);
        return renderToStaticMarkup(
            <AboutPage circle={artistCircle} featuredTracks={songs.featured} moreSongGroups={songs.more} />,
        );
    };

    test("up to 3 songs: the Featured card only, no More songs card", async () => {
        seed([
            { title: "One", day: 1 },
            { title: "Two", day: 2 },
        ]);
        const html = await render();
        expect(html).toContain(">Two<");
        expect(html).toContain(">One<");
        expect(html).not.toContain("More songs");
    });

    test("more songs: a More songs card with album headings, Other songs last", async () => {
        seed([
            { title: "A", day: 1 },
            { title: "B", day: 2 },
            { title: "C", day: 3 },
            { title: "EP 1", day: 4, album: "First EP" },
            { title: "Single", day: 5 },
        ]);
        const html = await render();
        const more = html.slice(html.indexOf("More songs"));
        expect(html.indexOf(">C<") < html.indexOf("More songs")).toBe(true);
        expect(more.indexOf("First EP") < more.indexOf("EP 1")).toBe(true);
        expect(more.indexOf("EP 1") < more.indexOf("Other songs")).toBe(true);
        expect(more.indexOf("Other songs") < more.indexOf("Single")).toBe(true);
    });

    test("no album anywhere: More songs without sub-headings", async () => {
        seed(Array.from({ length: 5 }, (_, i) => ({ title: `S${i + 1}`, day: i + 1 })));
        const html = await render();
        expect(html).toContain("More songs");
        expect(html).not.toContain("Other songs");
    });
});

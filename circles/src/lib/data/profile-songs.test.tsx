// Run: IS_BUILD=true bun test src/lib/data/profile-songs.test.tsx
// Item 72 (2026-12-14): the About page's songs. getProfileSongs returns the Featured songs (Main first)
// and the other songs grouped by album, shaped field by field (no storage keys, uploader or rights
// text). AboutPage shows only the Featured card, plus an "All songs (N) →" link to the Music tab when
// there are more songs (Tim, 2026-12-14). In-memory DB; signing stubbed.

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

describe("the About page (Tim, 2026-12-14: the Featured card only)", () => {
    const render = async () => {
        const songs = await getProfileSongs({ _id: ARTIST }, undefined, { featuredOnly: true });
        return renderToStaticMarkup(
            <AboutPage circle={artistCircle} featuredTracks={songs.featured} songCount={songs.songCount} />,
        );
    };
    const visible = (html: string) => html.replace(/<!-- -->/g, "");

    test("up to 3 songs: the Featured card only, no link", async () => {
        seed([
            { title: "One", day: 1 },
            { title: "Two", day: 2 },
        ]);
        const html = await render();
        expect(html).toContain(">Two<");
        expect(html).toContain(">One<");
        expect(html).not.toContain("More songs");
        expect(html).not.toContain("All songs");
    });

    test("more songs: the 3 Featured ones, no More songs card, and an All songs (N) link to the Music tab", async () => {
        seed([
            { title: "A", day: 1 },
            { title: "B", day: 2 },
            { title: "C", day: 3 },
            { title: "EP 1", day: 4, album: "First EP" },
            { title: "Single", day: 5 },
        ]);
        const html = visible(await render());
        expect(html).toContain(">C<");
        expect(html).not.toContain(">EP 1<");
        expect(html).not.toContain(">Single<");
        expect(html).not.toContain("More songs");
        expect(html).not.toContain("Other songs");
        expect(/<a [^>]*href="\/circles\/artist-1\/music"[^>]*>All songs \(5\) →<\/a>/.test(html)).toBe(true);
        expect(html.indexOf(">C<") < html.indexOf("All songs")).toBe(true);
    });

    test("the song count comes with featuredOnly too", async () => {
        seed(Array.from({ length: 7 }, (_, i) => ({ title: `S${i + 1}`, day: i + 1 })));
        const songs = await getProfileSongs({ _id: ARTIST }, undefined, { featuredOnly: true });
        expect(songs.featured).toHaveLength(3);
        expect(songs.songCount).toBe(7);
    });
});

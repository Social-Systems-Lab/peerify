// Run: IS_BUILD=true bun test src/lib/data/song-stream.test.ts
// Item 82 (2026-12-15): Play in a compact song list asks for a fresh play link (getSongStreamUrl), with
// the same rule as the lists that hand out links: an artist profile the viewer may open (published,
// or a draft they may see) and music open to them (signed out: a Peerify-managed identity; signed in:
// music.view). Everything else, a made-up id included, gets nothing. In-memory DB; the token signer
// and permissions stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const FAN = "did:test:fan";
const BLOCKED = "did:test:no-music-view";
const OWNER = "did:test:owner";
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    isAuthorized: async (did: string, _circleId: string, feature: { handle: string; module: string }) =>
        did !== BLOCKED && `${feature.module}.${feature.handle}` === "music.view",
}));
let signedAt = 0;
const realToken = await import("@/lib/audio/audio-token");
mock.module("@/lib/audio/audio-token", () => ({
    ...realToken,
    signAudioToken: async (p: { trackId: string; previewKey: string }) =>
        `signed:${p.trackId}:${p.previewKey}:${++signedAt}`,
}));

const { getSongStreamUrl } = await import("./song-stream");

const BAND = "64fa000000000000000000b1";
const VENUE = "64fa000000000000000000b2";
const SONG = "64fa000000000000000000a1";
const VENUE_SONG = "64fa000000000000000000a2";
const NO_FILE = "64fa000000000000000000a3";

const seed = (band: Record<string, unknown> = {}) =>
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(BAND),
                handle: "band",
                name: "Band",
                circleType: "circle",
                createdBy: OWNER,
                publishStatus: "published",
                enabledModules: ["home", "music"],
                metadata: { peerify: { managedIdentity: true, identityType: "band" } },
                ...band,
            },
            {
                _id: new ObjectId(VENUE),
                handle: "venue",
                name: "Venue",
                circleType: "circle",
                publishStatus: "published",
                metadata: { peerify: { managedIdentity: true, identityType: "venue" } },
            },
        ],
        Tracks: [
            { _id: new ObjectId(SONG), artistProfileId: BAND, title: "Song", previewKey: "audio/song.mp3" },
            { _id: new ObjectId(VENUE_SONG), artistProfileId: VENUE, title: "Odd", previewKey: "audio/odd.mp3" },
            { _id: new ObjectId(NO_FILE), artistProfileId: BAND, title: "No file" },
        ],
        Members: [],
    });

const decode = (url: string | null) => decodeURIComponent((url ?? "").replace("/api/peerify/audio?t=", ""));

beforeEach(() => seed());

describe("a fresh play link", () => {
    test("signed out, a published artist: a new signed link for that song, every time", async () => {
        const first = await getSongStreamUrl(undefined, SONG);
        const second = await getSongStreamUrl(undefined, SONG);
        expect(first?.startsWith("/api/peerify/audio?t=")).toBe(true);
        expect(decode(first).startsWith(`signed:${SONG}:audio/song.mp3:`)).toBe(true);
        expect(first === second).toBe(false);
    });

    test("a signed-in fan with music.view: a link", async () => {
        expect(decode(await getSongStreamUrl(FAN, SONG)).startsWith(`signed:${SONG}:`)).toBe(true);
    });

    test("signed in without music.view: nothing", async () => {
        expect(await getSongStreamUrl(BLOCKED, SONG)).toBe(null);
    });

    test("a draft: nothing for visitors and fans; its owner still gets one", async () => {
        seed({ publishStatus: "draft" });
        expect(await getSongStreamUrl(undefined, SONG)).toBe(null);
        expect(await getSongStreamUrl(FAN, SONG)).toBe(null);
        expect(decode(await getSongStreamUrl(OWNER, SONG)).startsWith(`signed:${SONG}:`)).toBe(true);
    });

    test("signed out, a circle that isn't a Peerify-managed artist: nothing", async () => {
        seed({ metadata: { peerify: { intent: "artist", identityType: "band" } } });
        expect(await getSongStreamUrl(undefined, SONG)).toBe(null);
    });

    test("a song on a venue, a song with no audio file, a made-up or invalid id: nothing", async () => {
        expect(await getSongStreamUrl(FAN, VENUE_SONG)).toBe(null);
        expect(await getSongStreamUrl(FAN, NO_FILE)).toBe(null);
        expect(await getSongStreamUrl(FAN, "64fa00000000000000000fff")).toBe(null);
        expect(await getSongStreamUrl(FAN, "../etc")).toBe(null);
        expect(await getSongStreamUrl(FAN, 42 as unknown as string)).toBe(null);
    });
});

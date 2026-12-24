// Run: IS_BUILD=true bun test src/lib/peerify/song-availability.test.ts
// 2026-12-14 (Tim's staging test): songs with no audio file showed "Error" (iPhone) or a dead
// 0:00 / 0:00 player (desktop) on the Music tab. Now every place says what the Playlist says.
// 2026-12-24: "not available" only when the audio server answers 404 (checkSongLink); any other answer,
// or none, is "try again".

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import { checkSongLink, SONG_UNAVAILABLE_LABEL, SONG_UNAVAILABLE_TOAST } from "./song-availability";

// When a song isn't available, and the fresh play link (item 82): use-fresh-song-play.test.tsx.

describe("the same words everywhere", () => {
    test("the Playlist's wording", () => {
        expect(SONG_UNAVAILABLE_LABEL).toBe("not available");
        expect(SONG_UNAVAILABLE_TOAST).toEqual({
            title: "Can't play this song",
            description: "This song isn't available right now.",
        });
    });

    const read = (file: string) => readFileSync(join(process.cwd(), "src/components/modules/music", file), "utf8");

    // The large player (audio-player.tsx) is gone since 2026-12-14: every list uses compact rows.
    test("the Playlist, the Music tab and About page rows, and the compact lists all use it", () => {
        for (const file of ["playlist-row.tsx", "track-row.tsx", "track-preview-row.tsx"]) {
            expect(read(file)).toContain("SONG_UNAVAILABLE_LABEL");
            expect(read(file).includes("not available</span>")).toBe(false);
        }
        expect(read("playlist-row.tsx")).toContain("SONG_UNAVAILABLE_TOAST");
        expect(read("use-fresh-song-play.ts")).toContain("SONG_UNAVAILABLE_TOAST");
        for (const file of ["track-row.tsx", "track-preview-row.tsx"]) {
            expect(read(file)).toContain("useFreshSongPlay(trackId, audioRef)");
        }
    });

    test("the Music tab rows watch it too, and the About page's Featured card uses those rows", () => {
        expect(read("track-row.tsx")).toContain("useFreshSongPlay(trackId, audioRef)");
        expect(read("track-row.tsx")).toContain("SONG_UNAVAILABLE_LABEL");
        const about = readFileSync(join(process.cwd(), "src/components/modules/home/AboutPage.tsx"), "utf8");
        expect(about).toContain("<TrackRow");
    });
});

describe("checkSongLink", () => {
    const server = (status: number | null) => {
        const asked: { url: string; range?: string; cache?: string }[] = [];
        const fetchImpl = (async (url: string, init?: RequestInit) => {
            asked.push({ url, range: (init?.headers as Record<string, string>)?.Range, cache: init?.cache });
            if (status === null) throw new TypeError("Failed to fetch");
            return new Response(status < 300 ? "x" : "{}", { status });
        }) as unknown as typeof fetch;
        return { asked, fetchImpl };
    };

    test("asks for the first byte only, never from the cache", async () => {
        const { asked, fetchImpl } = server(206);
        expect(await checkSongLink("/api/peerify/audio?t=a", fetchImpl)).toBe("playable");
        expect(asked).toEqual([{ url: "/api/peerify/audio?t=a", range: "bytes=0-0", cache: "no-store" }]);
    });

    test("200 and 206: playable; 404: missing", async () => {
        expect(await checkSongLink("x", server(200).fetchImpl)).toBe("playable");
        expect(await checkSongLink("x", server(404).fetchImpl)).toBe("missing");
    });

    test("anything else, or no answer: failed (try again)", async () => {
        for (const status of [401, 429, 500, 502, 503, 504]) {
            expect(await checkSongLink("x", server(status).fetchImpl)).toBe("failed");
        }
        expect(await checkSongLink("x", server(null).fetchImpl)).toBe("failed");
    });
});

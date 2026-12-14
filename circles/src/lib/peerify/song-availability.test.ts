// Run: IS_BUILD=true bun test src/lib/peerify/song-availability.test.ts
// 2026-12-14 (Tim's staging test): songs with no audio file showed "Error" (iPhone) or a dead
// 0:00 / 0:00 player (desktop) on the Music tab. Now every place says what the Playlist says.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import { SONG_UNAVAILABLE_LABEL, SONG_UNAVAILABLE_TOAST, watchSongAvailability } from "./song-availability";

const audio = (error: unknown = null) => Object.assign(new EventTarget(), { error });

describe("watchSongAvailability", () => {
    test("fails while the page loads (desktop preloads): shown in the row, no toast", () => {
        const el = audio();
        const calls: boolean[] = [];
        watchSongAvailability(el, (afterPlay) => calls.push(afterPlay));
        el.dispatchEvent(new Event("error"));
        expect(calls).toEqual([false]);
    });

    test("fails after a tap on play (iPhone loads only then): also a toast", () => {
        const el = audio();
        const calls: boolean[] = [];
        watchSongAvailability(el, (afterPlay) => calls.push(afterPlay));
        el.dispatchEvent(new Event("play"));
        el.dispatchEvent(new Event("error"));
        expect(calls).toEqual([true]);
    });

    test("had already failed before the page was ready: reported at once", () => {
        const calls: boolean[] = [];
        watchSongAvailability(audio({ code: 4 }), (afterPlay) => calls.push(afterPlay));
        expect(calls).toEqual([false]);
    });

    test("reported once; nothing after cleanup", () => {
        const el = audio();
        const calls: boolean[] = [];
        const stop = watchSongAvailability(el, (afterPlay) => calls.push(afterPlay));
        el.dispatchEvent(new Event("error"));
        el.dispatchEvent(new Event("error"));
        stop();
        const el2 = audio();
        const stop2 = watchSongAvailability(el2, (afterPlay) => calls.push(afterPlay));
        stop2();
        el2.dispatchEvent(new Event("error"));
        expect(calls).toEqual([false]);
    });

    test("a playable song: nothing", () => {
        const el = audio();
        const calls: boolean[] = [];
        watchSongAvailability(el, (afterPlay) => calls.push(afterPlay));
        el.dispatchEvent(new Event("play"));
        el.dispatchEvent(new Event("pause"));
        expect(calls).toEqual([]);
    });
});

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
        expect(read("use-song-availability.ts")).toContain("SONG_UNAVAILABLE_TOAST");
        for (const file of ["track-row.tsx", "track-preview-row.tsx"]) {
            expect(read(file)).toContain("useSongAvailability(audioRef)");
        }
    });

    test("the Music tab rows watch it too, and the About page's Featured card uses those rows", () => {
        expect(read("track-row.tsx")).toContain("useSongAvailability(audioRef)");
        expect(read("track-row.tsx")).toContain("SONG_UNAVAILABLE_LABEL");
        const about = readFileSync(join(process.cwd(), "src/components/modules/home/AboutPage.tsx"), "utf8");
        expect(about).toContain("<TrackRow");
    });
});

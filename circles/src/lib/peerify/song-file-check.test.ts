// Run: IS_BUILD=true bun test src/lib/peerify/song-file-check.test.ts
// 2026-12-14: the upload form checks a chosen song file at once (and the server again): up to 20 MB,
// MP3 only, with a message that says what to do. Tim's wording for a file that's too big.

import { describe, expect, test } from "bun:test";
import { formatMegabytes, songFileProblem } from "./song-file-check";

const MB = 1024 * 1024;
const mp3 = (size: number, name = "song.mp3", type = "audio/mpeg") => ({ name, size, type });

describe("songFileProblem", () => {
    test("an MP3 up to 20 MB is fine (13 MB, exactly 20 MB, upper-case .MP3, no type from the browser)", () => {
        for (const file of [mp3(13 * MB), mp3(20 * MB), mp3(3 * MB, "SONG.MP3"), mp3(3 * MB, "a.mp3", "")]) {
            expect(songFileProblem(file)).toBeNull();
        }
    });

    test("over 20 MB: says how big it is, the limit, and what to do", () => {
        expect(songFileProblem(mp3(25 * MB))).toBe(
            "This file is 25 MB. Songs can be up to 20 MB. Try exporting it as a 192 or 256 kbps MP3.",
        );
        expect(songFileProblem(mp3(20.5 * MB))).toContain("This file is 20.5 MB.");
    });

    test("anything that isn't an MP3 is refused the same way", () => {
        const message =
            "This file isn't an MP3. Songs need to be MP3 files. Try exporting it as a 192 or 256 kbps MP3.";
        for (const file of [
            mp3(3 * MB, "song.wav", "audio/wav"),
            mp3(3 * MB, "song.m4a", "audio/mp4"),
            mp3(3 * MB, "song.mp3", "audio/wav"), // renamed
            mp3(3 * MB, "song.mp3.zip", "application/zip"),
        ]) {
            expect(songFileProblem(file)).toBe(message);
        }
    });

    test("an empty file", () => {
        expect(songFileProblem(mp3(0))).toBe("This file is empty. Please choose another one.");
    });
});

describe("formatMegabytes", () => {
    test("one decimal, no trailing .0", () => {
        expect(formatMegabytes(13.44 * MB)).toBe("13.4");
        expect(formatMegabytes(25 * MB)).toBe("25");
        expect(formatMegabytes(20 * MB)).toBe("20");
    });
});

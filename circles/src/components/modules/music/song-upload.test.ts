// Run: IS_BUILD=true bun test src/components/modules/music/song-upload.test.ts
// 2026-12-14: a 13 MB upload crashed the Music page ("Application error", digest 2290465910): the
// server couldn't read the cut-off request, the action call threw inside the form, and the error
// reached the page's error boundary. runSongUpload, which the form uses, turns every failure into a
// message the form shows; it never throws.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { runSongUpload, UPLOAD_FAILED_MESSAGE } from "./song-upload";

const form = new FormData();

describe("runSongUpload", () => {
    test("the action throws (e.g. 'Unexpected end of form'): a friendly failure, no throw", async () => {
        const result = await runSongUpload(async () => {
            throw new Error("Unexpected end of form");
        }, form);
        expect(result).toEqual({ success: false, message: UPLOAD_FAILED_MESSAGE });
        expect(UPLOAD_FAILED_MESSAGE).toBe(
            "The upload didn't go through. Check that the file is an MP3 of up to 20 MB and try again.",
        );
    });

    test("a rejected network request, or no answer at all: the same", async () => {
        expect(await runSongUpload(() => Promise.reject(new TypeError("Failed to fetch")), form)).toEqual({
            success: false,
            message: UPLOAD_FAILED_MESSAGE,
        });
        expect(await runSongUpload(async () => undefined as any, form)).toEqual({
            success: false,
            message: UPLOAD_FAILED_MESSAGE,
        });
    });

    test("the server's own refusal keeps its message (e.g. the size message)", async () => {
        const message = "This file is 25 MB. Songs can be up to 20 MB. Try exporting it as a 192 or 256 kbps MP3.";
        expect(await runSongUpload(async () => ({ success: false, message }), form)).toEqual({
            success: false,
            message,
        });
        expect(await runSongUpload(async () => ({ success: false }), form)).toEqual({
            success: false,
            message: UPLOAD_FAILED_MESSAGE,
        });
    });

    test("success passes through", async () => {
        const ok = { success: true, message: "Track uploaded", trackId: "t1" };
        expect(await runSongUpload(async () => ok, form)).toEqual(ok);
    });
});

describe("the form uses it", () => {
    test("track-upload-form calls the action only through runSongUpload", () => {
        const source = readFileSync(new URL("./track-upload-form.tsx", import.meta.url), "utf8");
        expect(source).toContain("runSongUpload(uploadTrackAction, formData)");
        expect(source.includes("await uploadTrackAction(")).toBe(false);
    });
});

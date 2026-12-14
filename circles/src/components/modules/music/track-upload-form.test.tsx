// Run: IS_BUILD=true bun test src/components/modules/music/track-upload-form.test.tsx
// The song upload form (2026-12-14): it states the file rules (MP3, up to 20 MB) under the file field,
// and checks a chosen file at once with songFileProblem (song-file-check.test.ts covers the messages).

import { describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({ ...realNavigation, useRouter: () => ({ refresh: () => undefined }) }));

const { TrackUploadForm } = await import("./track-upload-form");

describe("the song upload form", () => {
    test("says MP3 only, up to 20 MB, and accepts only MP3 in the file picker", () => {
        const html = renderToStaticMarkup(<TrackUploadForm circleId="c1" />);
        expect(html).toContain("MP3 only, up to 20 MB");
        expect(html).toContain('accept=".mp3,audio/mpeg"');
        expect(html).not.toContain('role="alert"');
    });

    test("speaks of songs, not tracks", () => {
        const html = renderToStaticMarkup(<TrackUploadForm circleId="c1" />);
        for (const text of ["Upload a song", 'placeholder="Song title"', "Upload song"]) expect(html).toContain(text);
        const visibleText = html.replace(/<[^>]*>/g, " ").toLowerCase();
        expect(visibleText).not.toContain("track");
    });
});

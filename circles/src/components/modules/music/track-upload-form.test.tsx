// Run: IS_BUILD=true bun test src/components/modules/music/track-upload-form.test.tsx
// The song upload form (2026-12-14): it states the file rules (MP3, up to 20 MB) under the file field,
// and checks a chosen file at once with songFileProblem (song-file-check.test.ts covers the messages).
// The rights box wording and its "What can I upload?" link (BACKLOG 101 Part 4, 2026-12-24).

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

    // BACKLOG 101 Part 4 (2026-12-24). The onboarding Songs step renders this same form.
    test("shows the rights box, the help text and a 'What can I upload?' link that opens in a new tab", () => {
        const html = renderToStaticMarkup(<TrackUploadForm circleId="c1" />);
        expect(html).toContain("I made this music, or I have permission from everyone who owns the rights to it.");
        expect(html).toContain("Covers and samples need written permission, unless the original is out of copyright.");
        const link = html.match(/<a [^>]*>What can I upload\?/)?.[0] ?? "";
        expect(link).toContain('href="/music-rights#what-you-can-upload"');
        expect(link).toContain('target="_blank"');
        expect(link).toContain('rel="noopener noreferrer"');
        expect(html).toContain('aria-describedby="track-rights-help"');
        expect(html).toContain('id="track-rights-help"');
    });
});

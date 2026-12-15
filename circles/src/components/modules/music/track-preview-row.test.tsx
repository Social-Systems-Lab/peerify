// Run: IS_BUILD=true bun test src/components/modules/music/track-preview-row.test.tsx
// The play button in compact song lists (Discover's expanded card, the map popup, previews). Tim,
// 2026-12-11: grey read as "not available". Now pale orange with an orange icon, solid orange on hover
// and while playing, grey only when the song can't be played. Same on phones and desktops.

import { describe, expect, test } from "bun:test";
import React from "react";
import { readFileSync } from "fs";
import { join } from "path";
import { renderToStaticMarkup } from "react-dom/server";

const { TrackPreviewRow } = await import("./track-preview-row");

const circle = { _id: "6520000000000000000000c1", handle: "an-artist", name: "An Artist" } as any;
const html = renderToStaticMarkup(
    <TrackPreviewRow
        trackId="6520000000000000000000a1"
        title="A Song"
        streamUrl="/api/peerify/audio?t=x"
        commentCount={0}
        circle={circle}
        user={null}
    />,
);
const playButton = /<button[^>]*aria-label="Play A Song"[^>]*>/.exec(html)?.[0] ?? "";

describe("the compact play button", () => {
    test("pale orange with an orange icon, solid orange on hover", () => {
        expect(playButton).toContain("bg-orange-100");
        expect(playButton).toContain("text-orange-700");
        expect(playButton).toContain("hover:bg-[#FE801B]");
    });

    test("not grey and not disabled for a playable song", () => {
        expect(playButton).not.toContain("bg-gray");
        expect(playButton).not.toContain("disabled");
    });

    test("grey only when the audio failed; solid orange while playing", () => {
        const source = readFileSync(join(process.cwd(), "src/components/modules/music/track-preview-row.tsx"), "utf8");
        const classes = source.slice(
            source.indexOf("isUnavailable\n"),
            source.indexOf(")}", source.indexOf("isUnavailable\n")),
        );
        expect(classes).toContain('? "cursor-not-allowed bg-gray-300 text-gray-500"');
        expect(classes).toContain('? "bg-[#FE801B] text-white"');
        expect(source.split("bg-gray-300").length - 1).toBe(1);
        // Play and the load failure: useFreshSongPlay (item 82; "not available" in the row, 2026-12-14).
        expect(source).toContain("useFreshSongPlay(trackId, audioRef)");
    });
});

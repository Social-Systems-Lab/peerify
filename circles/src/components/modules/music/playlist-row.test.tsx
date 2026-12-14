// Run: IS_BUILD=true bun test src/components/modules/music/playlist-row.test.tsx
// The Playlist's rows and the song star (item 73, Tim 2026-12-11). Songs start one at a time, only
// when Play is tapped: no autoplay, no next song, and no stream URL in the page. The audio element is
// play-only like the artist pages' (no download, no playback-rate menu). The star shows only where
// the server allowed it.

import { describe, expect, test } from "bun:test";
import React from "react";
import { readFileSync } from "fs";
import { join } from "path";
import { renderToStaticMarkup } from "react-dom/server";

const { PlaylistRow, isInterrupted, isUnplayableSource } = await import("./playlist-row");
const { Playlist } = await import("./playlist");
const { TrackRow } = await import("./track-row");

const ITEM = {
    trackId: "6520000000000000000000a1",
    title: "A Song",
    durationSec: 125,
    artistName: "An Artist",
    artistHandle: "an-artist",
    canShare: true,
};
const noop = () => undefined;

describe("a Playlist row", () => {
    const html = renderToStaticMarkup(<PlaylistRow item={ITEM} onRemoved={noop} onRestored={noop} />);

    test("an audio element with no source until Play is tapped, never autoplaying", () => {
        expect(html).toContain("<audio");
        expect(html).toContain('preload="none"');
        expect(/autoplay/i.test(html)).toBe(false);
        expect(html).not.toContain(" src=");
        expect(html).not.toContain("/api/peerify/audio");
    });

    test("play-only: no download and no playback-rate menu, no visible native controls", () => {
        expect(/controlsList="nodownload noplaybackrate"/i.test(html)).toBe(true);
        expect(/<audio[^>]*\scontrols[\s=>]/i.test(html)).toBe(false);
    });

    test("title, artist link and duration; the star starts filled; no seek bar until playing", () => {
        expect(html).toContain("A Song");
        expect(html).toContain('href="/circles/an-artist"');
        expect(html).toContain("2:05");
        expect(html).toContain('aria-pressed="true"');
        expect(html).not.toContain('type="range"');
    });

    test("nothing starts another song: play() only in the Play tap, never on ended", () => {
        const source = readFileSync(join(process.cwd(), "src/components/modules/music/playlist-row.tsx"), "utf8");
        const onEnded = source.slice(source.indexOf("const onEnded"), source.indexOf("const onTime"));
        expect(onEnded).not.toContain("play(");
        // The tap path: startFresh (only called from onPlayTap) and onPlayTap itself.
        const tap = source.slice(source.indexOf("const startFresh"), source.indexOf("const onSeek"));
        const freshCalls = source.split("startFresh(").length - 1;
        const tapOnly = source.slice(source.indexOf("const onPlayTap"), source.indexOf("const onSeek"));
        expect(tapOnly.split("startFresh(").length - 1).toBe(freshCalls);
        const playCalls = source.split(".play()").length - 1;
        expect(tap.split(".play()").length - 1).toBe(playCalls);
        expect(/autoPlay/.test(source)).toBe(false);
    });
});

describe("why a song didn't start (Tim's phone, 2026-12-11)", () => {
    const named = (name: string) => Object.assign(new Error(name), { name });

    test("cut short by another song or a pause: not an error, no toast", () => {
        expect(isInterrupted(named("AbortError"))).toBe(true);
        expect(isInterrupted(named("NotSupportedError"))).toBe(false);
        expect(isInterrupted("AbortError")).toBe(false);
    });

    test("the audio wouldn't load (e.g. its file is missing): the song is shown as not available", () => {
        expect(isUnplayableSource(named("NotSupportedError"))).toBe(true);
        expect(isUnplayableSource(named("NotAllowedError"))).toBe(false);
        expect(isUnplayableSource(named("TypeError"), { error: { code: 4 } } as any)).toBe(true);
        expect(isUnplayableSource(named("TypeError"), { error: null } as any)).toBe(false);
    });
});

describe("the Playlist", () => {
    test("says only you can see it", () => {
        expect(renderToStaticMarkup(<Playlist items={[ITEM]} />)).toContain("Only you can see this.");
    });

    test("empty: how to add songs", () => {
        expect(renderToStaticMarkup(<Playlist items={[]} />)).toContain("No songs yet.");
    });
});

describe("the star on the artist's Music tab", () => {
    const circle = { _id: "6520000000000000000000c1", handle: "an-artist", name: "An Artist" } as any;
    const row = (extra: Record<string, unknown>) =>
        renderToStaticMarkup(
            <TrackRow
                trackId={ITEM.trackId}
                title={ITEM.title}
                streamUrl="/api/peerify/audio?t=x"
                initialCommentCount={0}
                circle={circle}
                user={null}
                canManage={false}
                {...extra}
            />,
        );

    test("hidden unless the server allowed it (signed out, the artist's admins)", () => {
        expect(row({})).not.toContain("Favorite");
        expect(row({ canFavorite: false, isFavorite: true })).not.toContain("Favorite");
    });

    // The Music tab's rows are compact since 2026-12-14: the star alone, its name for screen readers.
    test('shown as a star, "Favorite" or "Favorited" when starred', () => {
        expect(row({ canFavorite: true, isFavorite: false })).toContain(`aria-label="Favorite: ${ITEM.title}"`);
        expect(row({ canFavorite: true, isFavorite: true })).toContain(`aria-label="Favorited: ${ITEM.title}"`);
    });
});

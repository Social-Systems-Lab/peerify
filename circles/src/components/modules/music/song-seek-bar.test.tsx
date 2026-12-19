// Run: IS_BUILD=true bun test src/components/modules/music/song-seek-bar.test.tsx
// BACKLOG 84 (Tim, 19 December 2026): the playing song in a compact song row (the Music tab and About
// page's TrackRow, Discover's and the map popup's TrackPreviewRow) gets a seek bar like the Playlist's:
// hidden until the song starts, kept while it's paused part-way, gone when it ends; dragging it moves
// the song. Mounted in jsdom with a real <audio> element.

import { readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React, { useRef } from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/circles/band/music",
    pretendToBeVisual: true,
});
const g = globalThis as any;
for (const key of Object.getOwnPropertyNames(dom.window)) {
    if (!(key in g)) {
        try {
            g[key] = (dom.window as any)[key];
        } catch {
            // not needed here
        }
    }
}
g.window = dom.window;
g.document = dom.window.document;
g.navigator = dom.window.navigator;
g.IS_REACT_ACT_ENVIRONMENT = true;

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { SongSeekBar, formatSeekTime } = await import("./song-seek-bar");

let audio: HTMLAudioElement | null = null;
function Row() {
    const ref = useRef<HTMLAudioElement | null>(null);
    return (
        <li>
            <SongSeekBar audioRef={ref} title="A Song" durationSec={125} />
            <audio
                ref={(el) => {
                    ref.current = el;
                    audio = el;
                }}
            />
        </li>
    );
}

const mount = async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<Row />));
    const fire = async (type: string) => {
        await act(async () => {
            audio!.dispatchEvent(new window.Event(type));
        });
    };
    const bar = () => container.querySelector("input[type=range]") as HTMLInputElement | null;
    return { container, root, fire, bar };
};

const setTime = (el: HTMLAudioElement, t: number) =>
    Object.defineProperty(el, "currentTime", { value: t, writable: true, configurable: true });

describe("the compact rows' seek bar", () => {
    test("hidden until the song starts, then shown with the song's length", async () => {
        const { fire, bar, root } = await mount();
        expect(bar()).toBeNull();
        await fire("play");
        expect(bar() === null).toBe(false);
        expect(bar()!.max).toBe("125");
        expect(bar()!.getAttribute("aria-label")).toBe("Seek in A Song");
        await act(async () => root.unmount());
    });

    test("follows the song, stays while paused part-way, goes when it ends", async () => {
        const { fire, bar, container, root } = await mount();
        await fire("play");
        setTime(audio!, 61);
        await fire("timeupdate");
        expect(bar()!.value).toBe("61");
        expect(container.textContent).toContain("1:01");
        await fire("pause");
        expect(bar() === null).toBe(false);
        await fire("ended");
        expect(bar()).toBeNull();
        await act(async () => root.unmount());
    });

    test("dragging it moves the song", async () => {
        const { fire, bar, root } = await mount();
        await fire("play");
        setTime(audio!, 0);
        const input = bar()!;
        await act(async () => {
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!;
            setter.call(input, "90");
            input.dispatchEvent(new window.Event("input", { bubbles: true }));
        });
        expect(audio!.currentTime).toBe(90);
        await act(async () => root.unmount());
    });

    test("times read like the Playlist's", () => {
        expect(formatSeekTime(0)).toBe("0:00");
        expect(formatSeekTime(125)).toBe("2:05");
        expect(formatSeekTime(undefined)).toBe("0:00");
        expect(formatSeekTime(Number.NaN)).toBe("0:00");
    });

    test("both compact rows show it on the row's own audio element", () => {
        for (const file of ["track-row.tsx", "track-preview-row.tsx"]) {
            const source = readFileSync(`src/components/modules/music/${file}`, "utf8");
            expect(source).toContain("<SongSeekBar audioRef={audioRef} title={title} durationSec={durationSec}");
        }
    });
});

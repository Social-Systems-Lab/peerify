// Run: IS_BUILD=true bun test src/components/modules/music/use-fresh-song-play.test.tsx
// Item 82 (2026-12-15): compact song rows (the Music tab and About page's TrackRow, Discover's and the
// map popup's TrackPreviewRow) ask for a fresh play link when Play is tapped, as the Playlist does, so
// a page left open for more than an hour still plays. A song paused part-way carries on from its own
// link, and asks again (from the same place) only if that link failed. Mounted in jsdom with a stub
// player; the server action is stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/",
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
g.IS_REACT_ACT_ENVIRONMENT = true;

const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({ ...realNavigation, useRouter: () => ({ refresh: () => undefined }) }));
const toasts: { title?: string }[] = [];
mock.module("@/components/ui/use-toast", () => ({
    useToast: () => ({ toast: (t: { title?: string }) => void toasts.push(t) }),
    toast: (t: { title?: string }) => void toasts.push(t),
}));
let asked: string[] = [];
let answer: { success: true; streamUrl: string } | { success: false; message: string };
mock.module("./song-stream-actions", () => ({
    getSongStreamUrlAction: async (trackId: string) => {
        asked.push(trackId);
        return answer;
    },
}));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { TrackRow } = await import("./track-row");
const { TrackPreviewRow } = await import("./track-preview-row");

const TRACK = "6520000000000000000000a1";
const PAGE_LINK = "/api/peerify/audio?t=page-link-from-an-hour-ago";
const circle = { _id: "6520000000000000000000c1", handle: "the-band", name: "The Band" } as any;

// A stand-in for the browser's player: plays what it's given, remembers what with.
type StubAudio = Omit<HTMLAudioElement, "error"> & { played: string[]; error: unknown };
const stub = (el: HTMLAudioElement): StubAudio => {
    const state = {
        paused: true,
        currentTime: 0,
        ended: false,
        error: null as unknown,
        src: el.getAttribute("src") ?? "",
    };
    const played: string[] = [];
    Object.defineProperties(el, {
        paused: { get: () => state.paused },
        ended: { get: () => state.ended },
        error: { get: () => state.error, set: (v) => (state.error = v) },
        currentTime: { get: () => state.currentTime, set: (v) => (state.currentTime = v) },
        src: {
            get: () => state.src,
            set: (v: string) => {
                state.src = v;
                state.currentTime = 0;
                state.error = null;
            },
        },
        played: { get: () => played },
        play: {
            value: async () => {
                if (state.error) throw Object.assign(new Error("failed"), { name: "NotSupportedError" });
                played.push(state.src);
                state.paused = false;
                el.dispatchEvent(new window.Event("play"));
            },
        },
        pause: {
            value: () => {
                state.paused = true;
                el.dispatchEvent(new window.Event("pause"));
            },
        },
    });
    return el as unknown as StubAudio;
};

let container: HTMLDivElement;
let root: any;
const mount = async (element: React.ReactElement) => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root.render(element));
    return stub(container.querySelector("audio")!);
};
const playButton = () => container.querySelector("button[aria-label]") as HTMLButtonElement;
const tap = async () => {
    await act(async () => void playButton().click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
};
const fresh = (n: number) => `/api/peerify/audio?t=fresh-${n}`;

beforeEach(async () => {
    if (root) await act(async () => root.unmount());
    container?.remove();
    root = undefined;
    asked = [];
    toasts.length = 0;
    answer = { success: true, streamUrl: fresh(1) };
});

const rows: [string, () => React.ReactElement][] = [
    [
        "Music tab / About page",
        () => (
            <TrackRow
                trackId={TRACK}
                title="Gravity"
                streamUrl={PAGE_LINK}
                initialCommentCount={0}
                circle={circle}
                user={null}
                canManage={false}
            />
        ),
    ],
    [
        "Discover / map popup",
        () => (
            <TrackPreviewRow
                trackId={TRACK}
                title="Gravity"
                streamUrl={PAGE_LINK}
                commentCount={0}
                circle={circle}
                user={null}
            />
        ),
    ],
];

for (const [where, row] of rows) {
    describe(`Play in a compact row (${where})`, () => {
        test("asks for a fresh link and plays that, never the page's own", async () => {
            const el = await mount(row());
            await tap();
            expect(asked).toEqual([TRACK]);
            expect(el.played).toEqual([fresh(1)]);
            expect(playButton().getAttribute("aria-label")).toBe("Pause Gravity");
        });

        test("paused part-way: carries on from the same link, without asking again", async () => {
            const el = await mount(row());
            await tap();
            el.currentTime = 95;
            await tap(); // pause
            await tap(); // play again
            expect(asked).toEqual([TRACK]);
            expect(el.played).toEqual([fresh(1), fresh(1)]);
            expect(el.currentTime).toBe(95);
        });

        test("paused for over an hour (its link failed): a new link, from the same place", async () => {
            const el = await mount(row());
            await tap();
            el.currentTime = 95;
            await tap(); // pause
            el.error = { code: 2 };
            await act(async () => void el.dispatchEvent(new window.Event("error")));
            answer = { success: true, streamUrl: fresh(2) };
            await tap();
            expect(asked).toEqual([TRACK, TRACK]);
            expect(el.played).toEqual([fresh(1), fresh(2)]);
            expect(el.currentTime).toBe(95);
            expect(toasts).toEqual([]);
            expect(container.textContent?.includes("not available")).toBe(false);
        });

        test("played to the end and tapped again: a fresh link", async () => {
            const el = await mount(row());
            await tap();
            await tap(); // pause at 0:00 counts as not started
            answer = { success: true, streamUrl: fresh(2) };
            await tap();
            expect(asked).toEqual([TRACK, TRACK]);
            expect(el.played).toEqual([fresh(1), fresh(2)]);
        });

        test("the server says no (unpublished or deleted since): 'not available' and a toast", async () => {
            answer = { success: false, message: "This song isn't available right now." };
            const el = await mount(row());
            await tap();
            expect(el.played).toEqual([]);
            expect(toasts.map((t) => t.title)).toEqual(["Can't play this song"]);
            expect(container.textContent?.includes("not available")).toBe(true);
            expect(playButton().disabled).toBe(true);
        });

        test("the page's link failed before any tap (a missing file): 'not available', no toast", async () => {
            const el = await mount(row());
            el.error = { code: 4 };
            await act(async () => void el.dispatchEvent(new window.Event("error")));
            expect(container.textContent?.includes("not available")).toBe(true);
            expect(toasts).toEqual([]);
            await tap();
            expect(asked).toEqual([]);
        });
    });
}

describe("Discover's play button", () => {
    test("starting again asks for a fresh link (source)", async () => {
        const { readFileSync } = await import("fs");
        const { join } = await import("path");
        const source = readFileSync(join(process.cwd(), "src/components/modules/discover/artist-card.tsx"), "utf8");
        expect(source).toContain("await getSongStreamUrlAction(track.id)");
        expect(source).toContain("el.src = result.streamUrl;");
    });
});

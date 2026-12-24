// Run: IS_BUILD=true bun test src/components/modules/music/just-hidden-songs.test.tsx
// "Hide song" (BACKLOG 101) fix, 2026-12-24: after a superadmin hides a song, it leaves every song list on
// the page at once: the Music tab and About page (TrackRow), Discover's open card and the map popup
// (TrackPreviewList / TrackPreviewRow, loaded once and never refreshed), and the Playlist. Restore in
// Admin puts it back. Mounted in jsdom with the app's jotai store; server actions stubbed.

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
// Radix's dialog dispatches events made with the global constructors: they must be jsdom's.
for (const key of ["Event", "CustomEvent", "FocusEvent", "KeyboardEvent", "MouseEvent", "PointerEvent"]) {
    if ((dom.window as any)[key]) g[key] = (dom.window as any)[key];
}
g.document = dom.window.document;
g.IS_REACT_ACT_ENVIRONMENT = true;

let refreshed = 0;
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    useRouter: () => ({ refresh: () => void refreshed++ }),
}));
mock.module("@/components/ui/use-toast", () => ({
    useToast: () => ({ toast: () => undefined }),
    toast: () => undefined,
}));
let hideAnswer = { success: true, message: "Hidden." };
mock.module("./song-takedown-actions", () => ({
    hideSongAction: async () => hideAnswer,
    restoreSongAction: async () => ({ success: true }),
    getHiddenSongsAction: async () => [],
}));
mock.module("./song-stream-actions", () => ({
    getSongStreamUrlAction: async () => ({ success: true, streamUrl: "/api/peerify/audio?t=x" }),
}));
const A = "6520000000000000000000a1";
const B = "6520000000000000000000a2";
const preview = (id: string, title: string) => ({
    id,
    title,
    streamUrl: `/api/peerify/audio?t=${id}`,
    commentCount: 0,
    canFavorite: false,
    isFavorite: false,
});
let previewTracks = [preview(A, "Alpha"), preview(B, "Bravo")];
const realMapActions = await import("@/components/modules/circles/map-explorer-actions");
mock.module("@/components/modules/circles/map-explorer-actions", () => ({
    ...realMapActions,
    getTracksForCirclePreviewAction: async () => previewTracks,
}));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { createStore, Provider } = await import("jotai");
const { justHiddenSongsAtom } = await import("./just-hidden-songs");
const { TrackRow } = await import("./track-row");
const { TrackPreviewList } = await import("./track-preview-list");
const { Playlist } = await import("./playlist");
const { SongHideDialog } = await import("./song-hide-dialog");

const circle = { _id: "6520000000000000000000c1", handle: "the-band", name: "The Band" } as any;

let store: ReturnType<typeof createStore>;
let container: HTMLDivElement;
let root: any;
const mount = async (element: React.ReactElement) => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root.render(<Provider store={store}>{element}</Provider>));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
};
const hide = async (id: string) => act(async () => void store.set(justHiddenSongsAtom, new Set([id])));
const text = () => document.body.textContent ?? "";

beforeEach(async () => {
    if (root) await act(async () => root.unmount());
    document.body.innerHTML = "";
    store = createStore();
    refreshed = 0;
    hideAnswer = { success: true, message: "Hidden." };
    previewTracks = [preview(A, "Alpha"), preview(B, "Bravo")];
});

const trackRow = (id: string, title: string) => (
    <TrackRow
        key={id}
        trackId={id}
        title={title}
        streamUrl={`/api/peerify/audio?t=${id}`}
        initialCommentCount={0}
        circle={circle}
        user={null}
        canManage={false}
    />
);

describe("a song just hidden leaves the page's lists at once", () => {
    test("Music tab and About page (TrackRow)", async () => {
        await mount(
            <ul>
                {trackRow(A, "Alpha")}
                {trackRow(B, "Bravo")}
            </ul>,
        );
        await hide(A);
        expect(text().includes("Alpha")).toBe(false);
        expect(text().includes("Bravo")).toBe(true);
        expect(document.querySelectorAll("audio")).toHaveLength(1);
    });

    test("Discover's open card and the map popup (loaded once, never refreshed)", async () => {
        await mount(<TrackPreviewList circle={circle} user={null} />);
        expect(text().includes("Alpha")).toBe(true);
        await hide(A);
        expect(text().includes("Alpha")).toBe(false);
        expect(text().includes("Bravo")).toBe(true);
    });

    test("the list's heading goes with its last song", async () => {
        previewTracks = [preview(A, "Alpha")];
        await mount(<TrackPreviewList circle={circle} user={null} />);
        expect(text().includes("Songs")).toBe(true);
        await hide(A);
        expect(text()).toBe("");
    });

    test("Playlist, down to 'No songs yet'", async () => {
        const item = (id: string, title: string) => ({
            trackId: id,
            title,
            artistName: "The Band",
            artistHandle: "the-band",
            canShare: false,
        });
        await mount(<Playlist items={[item(A, "Alpha")]} />);
        expect(text().includes("Alpha")).toBe(true);
        await hide(A);
        expect(text().includes("Alpha")).toBe(false);
        expect(text().includes("No songs yet")).toBe(true);
    });
});

describe("the Hide dialog", () => {
    const fillAndHide = async () => {
        const reason = document.querySelector("textarea") as HTMLTextAreaElement;
        const setValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")!.set!;
        await act(async () => {
            setValue.call(reason, "Rights holder complaint.");
            reason.dispatchEvent(new window.Event("input", { bubbles: true }));
        });
        const button = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Hide song")!;
        await act(async () => void button.click());
        await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    };

    test("hidden: the song is marked at once, and the page refreshes too", async () => {
        await mount(<SongHideDialog trackId={A} title="Alpha" open={true} onOpenChange={() => undefined} />);
        await fillAndHide();
        expect([...store.get(justHiddenSongsAtom)]).toEqual([A]);
        expect(refreshed).toBe(1);
    });

    test("refused: nothing is marked", async () => {
        hideAnswer = { success: false, message: "No." };
        await mount(<SongHideDialog trackId={A} title="Alpha" open={true} onOpenChange={() => undefined} />);
        await fillAndHide();
        expect([...store.get(justHiddenSongsAtom)]).toEqual([]);
    });
});

describe("Restore and Discover's play button (source)", () => {
    test("Restore takes the song out of the set; the play button forgets a hidden song", async () => {
        const { readFileSync } = await import("fs");
        const { join } = await import("path");
        const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
        expect(read("src/components/modules/admin/tabs/hidden-songs-tab.tsx")).toContain(
            "setJustHidden(trackId, false);",
        );
        const card = read("src/components/modules/discover/artist-card.tsx");
        expect(card).toContain("if (!track || !justHidden.has(track.id)) return;");
        expect(card).toContain("setTrack(null);");
    });
});

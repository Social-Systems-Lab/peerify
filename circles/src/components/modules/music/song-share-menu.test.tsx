// Run: IS_BUILD=true bun test src/components/modules/music/song-share-menu.test.tsx
// Share a song (2026-12-15): the ⋯ menu on every song row has "Share song" first, for everyone, with
// Edit and Delete under it for the artist's admins on the Music tab. On a phone or tablet Share opens
// the system share menu where there is one; on a laptop or desktop (and a phone without one) it
// copies the link and says "Link copied"; a closed share menu says nothing. No Share on a draft profile, in any of the rows. The dropdown is replaced by plain
// elements so its items can be seen and tapped in jsdom.

import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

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
const toasts: { title?: string; description?: string }[] = [];
mock.module("@/components/ui/use-toast", () => ({
    useToast: () => ({ toast: (t: { title?: string; description?: string }) => void toasts.push(t) }),
    toast: (t: { title?: string }) => void toasts.push(t),
}));
type Props = { children?: React.ReactNode; onSelect?: () => void; className?: string };
const realDropdown = await import("@/components/ui/dropdown-menu");
mock.module("@/components/ui/dropdown-menu", () => ({
    ...realDropdown,
    DropdownMenu: ({ children }: Props) => <>{children}</>,
    DropdownMenuTrigger: ({ children }: Props) => <>{children}</>,
    DropdownMenuContent: ({ children }: Props) => <div data-menu>{children}</div>,
    DropdownMenuItem: ({ children, onSelect }: Props) => (
        <button type="button" data-menu-item onClick={onSelect}>
            {children}
        </button>
    ),
}));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { SongActionsMenu } = await import("./song-actions-menu");
const { TrackRow } = await import("./track-row");
const { TrackPreviewRow } = await import("./track-preview-row");
const { PlaylistRow } = await import("./playlist-row");

const TRACK = "6520000000000000000000a1";
const band = (publishStatus: string) =>
    ({
        _id: "6520000000000000000000c1",
        handle: "the-band",
        name: "The Band",
        publishStatus,
        enabledModules: ["home", "music"],
        metadata: { peerify: { managedIdentity: true, identityType: "band" } },
    }) as any;

// A phone (pointer: coarse) or a laptop, for one test.
let coarsePointer = true;
(window as any).matchMedia = (query: string) => ({ matches: query === "(pointer: coarse)" && coarsePointer });

// navigator.share / navigator.clipboard for one test.
const setNavigator = (fields: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(fields)) {
        Object.defineProperty(globalThis.navigator, key, { value, configurable: true, writable: true });
    }
};

let container: HTMLDivElement;
let root: any;
const mount = async (element: React.ReactElement) => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root.render(element));
};
const items = () => Array.from(container.querySelectorAll("[data-menu-item]")).map((el) => el.textContent);
const tap = async (label: string) => {
    const item = Array.from(container.querySelectorAll("[data-menu-item]")).find((el) => el.textContent === label);
    expect(!!item).toBe(true);
    await act(async () => (item as HTMLButtonElement).click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
};

// Each test starts clean: the last one's tree unmounted, no toasts, no share or clipboard.
beforeEach(async () => {
    if (root) await act(async () => root.unmount());
    container?.remove();
    root = undefined;
    toasts.length = 0;
    coarsePointer = true;
    setNavigator({ share: undefined, clipboard: undefined });
});

describe("the ⋯ menu", () => {
    test("Share song first; Edit and Delete under it for an admin", async () => {
        await mount(
            <SongActionsMenu
                trackId={TRACK}
                title="Gravity"
                share={{ artistHandle: "the-band", artistName: "The Band" }}
                manage={{ albums: [] }}
            />,
        );
        expect(items()).toEqual(["Share song", "Edit", "Delete"]);
    });

    test("a fan: Share song only", async () => {
        await mount(
            <SongActionsMenu
                trackId={TRACK}
                title="Gravity"
                share={{ artistHandle: "the-band", artistName: "The Band" }}
            />,
        );
        expect(items()).toEqual(["Share song"]);
    });

    test("nothing to offer: no ⋯ at all", async () => {
        await mount(<SongActionsMenu trackId={TRACK} title="Gravity" />);
        expect(container.innerHTML).toBe("");
    });
});

describe("Share song", () => {
    const share = { artistHandle: "the-band", artistName: "The Band" };

    test("a phone with no share menu: the link is copied and 'Link copied' shows", async () => {
        const copied: string[] = [];
        setNavigator({ clipboard: { writeText: async (t: string) => void copied.push(t) } });
        await mount(<SongActionsMenu trackId={TRACK} title="Gravity" share={share} />);
        await tap("Share song");
        expect(copied).toHaveLength(1);
        expect(copied[0].endsWith(`/circles/the-band/music?track=${TRACK}`)).toBe(true);
        expect(new URL(copied[0]).search).toBe(`?track=${TRACK}`);
        expect(toasts).toEqual([{ title: "Link copied" }]);
    });

    test("a phone: the share menu opens with '<song> · <artist>' and the link; nothing else shows", async () => {
        const shared: { title?: string; url?: string }[] = [];
        setNavigator({ share: async (d: { title?: string; url?: string }) => void shared.push(d) });
        await mount(<SongActionsMenu trackId={TRACK} title="Gravity" share={share} />);
        await tap("Share song");
        expect(shared).toHaveLength(1);
        expect(shared[0].title).toBe("Gravity · The Band");
        expect(shared[0].url!.endsWith(`/circles/the-band/music?track=${TRACK}`)).toBe(true);
        expect(toasts).toEqual([]);
    });

    test("a laptop whose browser has a share menu: the link is copied and 'Link copied' shows", async () => {
        coarsePointer = false;
        const shared: unknown[] = [];
        const copied: string[] = [];
        setNavigator({
            share: async (d: unknown) => void shared.push(d),
            clipboard: { writeText: async (t: string) => void copied.push(t) },
        });
        await mount(<SongActionsMenu trackId={TRACK} title="Gravity" share={share} />);
        await tap("Share song");
        expect(shared).toEqual([]);
        expect(copied).toHaveLength(1);
        expect(copied[0].endsWith(`/circles/the-band/music?track=${TRACK}`)).toBe(true);
        expect(toasts).toEqual([{ title: "Link copied" }]);
    });

    test("the share menu closed without sharing: nothing shows", async () => {
        setNavigator({
            share: async () => {
                throw Object.assign(new Error("AbortError"), { name: "AbortError" });
            },
            clipboard: { writeText: async () => undefined },
        });
        await mount(<SongActionsMenu trackId={TRACK} title="Gravity" share={share} />);
        await tap("Share song");
        expect(toasts).toEqual([]);
    });

    test("can't copy either: says so, with the link to copy by hand", async () => {
        await mount(<SongActionsMenu trackId={TRACK} title="Gravity" share={share} />);
        await tap("Share song");
        expect(toasts).toHaveLength(1);
        expect(toasts[0].title).toBe("Couldn't copy the link");
        expect(toasts[0].description!.endsWith(`/circles/the-band/music?track=${TRACK}`)).toBe(true);
    });
});

// Every row with songs: the Music tab and About page (TrackRow), the map popup and Discover card
// (TrackPreviewRow), and the Playlist (PlaylistRow).
describe("Share song is never offered on a draft profile", () => {
    const rows = (circle: any, canShare: boolean) => ({
        "Music tab / About page": renderToStaticMarkup(
            <TrackRow
                trackId={TRACK}
                title="Gravity"
                streamUrl="/x"
                initialCommentCount={0}
                circle={circle}
                user={null}
                canManage={false}
            />,
        ),
        "map popup / Discover": renderToStaticMarkup(
            <TrackPreviewRow
                trackId={TRACK}
                title="Gravity"
                streamUrl="/x"
                commentCount={0}
                circle={circle}
                user={null}
            />,
        ),
        Playlist: renderToStaticMarkup(
            <PlaylistRow
                item={{ trackId: TRACK, title: "Gravity", artistName: "The Band", artistHandle: "the-band", canShare }}
                onRemoved={() => undefined}
                onRestored={() => undefined}
            />,
        ),
    });

    test("published: every row has the ⋯ with Share song", () => {
        for (const [where, html] of Object.entries(rows(band("published"), true))) {
            expect(`${where}: ${html.includes("Share song")}`).toBe(`${where}: true`);
            expect(html).toContain('aria-label="Song options: Gravity"');
        }
    });

    test("draft or pending: no Share song, and no ⋯ for a fan", () => {
        for (const status of ["draft", "pending"]) {
            for (const [where, html] of Object.entries(rows(band(status), false))) {
                expect(`${where}: ${html.includes("Share song")}`).toBe(`${where}: false`);
                expect(html).not.toContain("Song options");
            }
        }
    });

    test("an admin of a draft keeps Edit and Delete on the Music tab, without Share", () => {
        const html = renderToStaticMarkup(
            <TrackRow
                trackId={TRACK}
                title="Gravity"
                streamUrl="/x"
                initialCommentCount={0}
                circle={band("draft")}
                user={null}
                canManage
            />,
        );
        expect(html).toContain(">Edit<");
        expect(html).toContain(">Delete<");
        expect(html).not.toContain("Share song");
    });
});

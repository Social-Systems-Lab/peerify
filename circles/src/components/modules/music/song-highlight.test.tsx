// Run: IS_BUILD=true bun test src/components/modules/music/song-highlight.test.tsx
// Tim, 2026-12-15: a shared song's link (?track=<id>, no comment) highlights that song on the Music tab
// until the visitor first taps, clicks or scrolls anywhere, instead of fading after 2.5 seconds.
// Bringing the row into view (a "scroll" event) doesn't end it. Mounted in jsdom.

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
let scrolledIntoView = 0;
(dom.window as any).HTMLElement.prototype.scrollIntoView = () => void scrolledIntoView++;

const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({ ...realNavigation, useRouter: () => ({ refresh: () => undefined }) }));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { TrackRow } = await import("./track-row");

const TRACK = "6520000000000000000000a1";
const circle = { _id: "6520000000000000000000c1", handle: "the-band", name: "The Band" } as any;

let container: HTMLDivElement;
let root: any;
const mount = async (highlight: boolean) => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () =>
        root.render(
            <TrackRow
                trackId={TRACK}
                title="Gravity"
                streamUrl="/x"
                initialCommentCount={0}
                circle={circle}
                user={null}
                canManage={false}
                highlight={highlight}
            />,
        ),
    );
};
const highlighted = () => container.querySelector("li")?.getAttribute("data-highlighted") === "true";
const fire = async (event: Event) => {
    await act(async () => void window.dispatchEvent(event));
};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

beforeEach(async () => {
    if (root) await act(async () => root.unmount());
    container?.remove();
    root = undefined;
    scrolledIntoView = 0;
});

describe("a shared song's highlight", () => {
    test("scrolls into view and is still on well after 2.5 seconds, and after the page itself scrolls", async () => {
        await mount(true);
        expect(scrolledIntoView).toBe(1);
        expect(highlighted()).toBe(true);
        await fire(new window.Event("scroll"));
        await act(async () => wait(2700));
        expect(highlighted()).toBe(true);
    });

    const ends: [string, () => Event][] = [
        ["a tap or click", () => new window.Event("pointerdown", { bubbles: true })],
        ["a mouse wheel or trackpad scroll", () => new window.Event("wheel", { bubbles: true })],
        ["a finger scroll", () => new window.Event("touchmove", { bubbles: true })],
        ["a key (arrows, space, page down)", () => new window.KeyboardEvent("keydown", { key: "ArrowDown" })],
    ];
    for (const [what, make] of ends) {
        test(`ends at the first ${what}, and stays off`, async () => {
            await mount(true);
            await fire(make());
            expect(highlighted()).toBe(false);
            await fire(make());
            expect(highlighted()).toBe(false);
        });
    }

    test("a tap on another part of the page ends it too", async () => {
        await mount(true);
        const elsewhere = document.createElement("button");
        document.body.appendChild(elsewhere);
        await act(async () => void elsewhere.dispatchEvent(new window.Event("pointerdown", { bubbles: true })));
        expect(highlighted()).toBe(false);
        elsewhere.remove();
    });

    test("no link: no highlight, no scrolling", async () => {
        await mount(false);
        expect(highlighted()).toBe(false);
        expect(scrolledIntoView).toBe(0);
    });
});

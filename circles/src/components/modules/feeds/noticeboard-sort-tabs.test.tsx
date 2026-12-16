// Run: IS_BUILD=true bun test src/components/modules/feeds/noticeboard-sort-tabs.test.tsx
// Pre-launch (Tim, 2026-12-16): a profile's Noticeboard shows no Top / Near / New / Activity /
// Resonates tabs and always asks for "new" posts, even when a link still carries ?sort=. "new" on the
// Noticeboard is strictly newest by date posted (server side: noticeboard-order.test.ts). Hidden
// behind SHOW_NOTICEBOARD_SORT_TABS (feed.tsx), not deleted. Events, the Circles list and Followers
// keep their tabs. Mounted in jsdom with the server actions stubbed.
// Note: with the switch set to true, "the switch is off" fails and the mount tests then hang in
// jsdom (a busy loop once the tab bar and the grid render together; browsers showed the tabs fine
// until now). Use a timeout when checking that.

import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/circles/tim-solo/feed",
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
const matchMedia = (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
});
g.matchMedia = matchMedia;
dom.window.matchMedia = matchMedia;

const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined }),
    usePathname: () => "/circles/tim-solo/feed",
    useSearchParams: () => new URLSearchParams(),
}));

// The server: the Noticeboard's feed, and every sort the page asks for.
const sortsAsked: (string | undefined)[] = [];
const FEED = { _id: "feed-1", handle: "default", circleId: "test-circle", name: "Noticeboard" };
const POST = {
    _id: "post-1",
    feedId: FEED._id,
    circleId: "test-circle",
    createdBy: "did:test:tim",
    author: { _id: "user-tim", did: "did:test:tim", handle: "tim", name: "Tim", circleType: "user" },
    title: "Gig tonight",
    content: "See you there",
    createdAt: new Date(),
    reactions: {},
    comments: 0,
    media: [],
    userGroups: ["everyone"],
};
const realActions = await import("./actions");
const stubbedActions = {
    ...realActions,
    getFeedByHandleAction: async () => FEED,
    getPostsAction: async (_feedId: string, _circleId: string, _limit: number, _skip: number, sort?: string) => {
        sortsAsked.push(sort);
        return [POST];
    },
};
mock.module("./actions", () => stubbedActions);
mock.module("@/components/modules/feeds/actions", () => stubbedActions);

const { createStore, Provider } = await import("jotai");
const { default: FeedsModule } = await import("./feeds");
const { SHOW_NOTICEBOARD_SORT_TABS } = await import("./feed");
const { createRoot } = await import("react-dom/client");
const { act } = await import("react");

const BAND = { _id: "test-circle", did: "did:test:band", handle: "tim-solo", name: "Tim Solo", circleType: "circle" };
const TAB_NAMES = ["Top", "Near", "New", "Activity", "Resonates"];

const mountNoticeboard = async (sort?: string) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
        root.render(
            <Provider store={createStore()}>
                <FeedsModule circle={BAND as any} searchParams={Promise.resolve(sort ? { sort } : {})} />
            </Provider>,
        );
    });
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
    });
    return host;
};

const tabsShown = (host: Element) =>
    Array.from(host.querySelectorAll("label")).filter((label) => TAB_NAMES.includes(label.textContent?.trim() ?? ""));

beforeEach(() => {
    sortsAsked.length = 0;
    document.body.innerHTML = "";
});

describe("Noticeboard sort tabs: hidden, newest first", () => {
    test("the switch is off", () => {
        expect(SHOW_NOTICEBOARD_SORT_TABS).toBe(false);
    });

    test("no tab bar; the posts are there, asked for as 'new'", async () => {
        const host = await mountNoticeboard();

        expect(tabsShown(host)).toEqual([]);
        expect(host.querySelector("[role=radiogroup]")).toBeNull();
        expect(host.textContent).toContain("Gig tonight");
        expect(sortsAsked.length).toBeGreaterThan(0);
        expect(new Set(sortsAsked)).toEqual(new Set(["new"]));
    });

    test("a leftover ?sort=top in the link is ignored: still 'new', still no tabs", async () => {
        const host = await mountNoticeboard("top");

        expect(tabsShown(host)).toEqual([]);
        expect(host.textContent).toContain("Gig tonight");
        expect(new Set(sortsAsked)).toEqual(new Set(["new"]));
    });
});

describe("the other lists keep their tabs", () => {
    // Only the Noticeboard's tabs are hidden; the shared tab bar stays for these.
    const { readFileSync } = require("node:fs") as typeof import("node:fs");
    const keepers = [
        "src/components/modules/members/members-table.tsx", // Followers (until item 67)
        "src/components/modules/circles/circles-list.tsx", // Circles list
        "src/components/layout/events-panel.tsx", // Events, laptop
        "src/components/modules/events/mobile-events-panel.tsx", // Events, phone
    ];

    test("Followers, the Circles list and Events still render <ListFilter>, unswitched", () => {
        for (const file of keepers) {
            const source = readFileSync(file, "utf8");
            expect({ file, renders: source.includes("<ListFilter") }).toEqual({ file, renders: true });
            expect({ file, switched: source.includes("SHOW_NOTICEBOARD_SORT_TABS") }).toEqual({
                file,
                switched: false,
            });
        }
    });
});

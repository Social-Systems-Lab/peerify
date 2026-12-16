// Run: IS_BUILD=true bun test src/components/modules/feeds/post-open-on-phone.test.tsx
// Tim's iPhone, staging (2026-12-16): tapping a post on a band's Noticeboard went back to the top of
// the Noticeboard, so the post and its Edit were out of reach on a phone. The grid sent a phone to
// /circles/<handle>/feed#post-<id>, and the grid has no #post-<id> anchor (only the old list had).
// Now a phone opens the post's own page; a laptop keeps the popup. Mounted in jsdom at phone and
// laptop widths. (The side preview's Edit link got the same fix, but no tap reaches it: the side
// preview has shown no ⋯ menu since July 2026, so it has no test here.)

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

// The screen: a phone matches useIsMobile's and useIsCompact's max-width queries, a laptop none.
let phone = false;
const matchMedia = (query: string) => ({
    matches: phone && query.includes("max-width"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
});
g.matchMedia = matchMedia;
dom.window.matchMedia = matchMedia;

const pushed: string[] = [];
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    useRouter: () => ({ push: (url: string) => void pushed.push(url), refresh: () => undefined }),
    usePathname: () => "/circles/tim-solo/feed",
    useSearchParams: () => new URLSearchParams(),
}));

// The popup and the ⋯ menu render inline; the popup shows whether it is open.
const Pass = ({ children }: any) => <>{children}</>;
mock.module("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: any) => <div data-dialog-open={String(!!open)}>{open ? children : null}</div>,
    DialogPortal: Pass,
    DialogOverlay: () => null,
    DialogClose: Pass,
    DialogTrigger: Pass,
    DialogContent: ({ children }: any) => <div data-testid="popup">{children}</div>,
    DialogHeader: Pass,
    DialogFooter: Pass,
    DialogTitle: Pass,
    DialogDescription: Pass,
}));
mock.module("@/components/ui/dropdown-menu", () => ({
    DropdownMenu: Pass,
    DropdownMenuTrigger: Pass,
    DropdownMenuContent: Pass,
    DropdownMenuItem: ({ children, onSelect, onClick }: any) => (
        <div
            role="menuitem"
            onClick={(e) => {
                onSelect?.({ ...e, preventDefault() {}, stopPropagation() {} });
                onClick?.(e);
            }}
        >
            {children}
        </div>
    ),
    DropdownMenuCheckboxItem: Pass,
    DropdownMenuRadioItem: Pass,
    DropdownMenuLabel: Pass,
    DropdownMenuSeparator: () => null,
    DropdownMenuShortcut: Pass,
    DropdownMenuGroup: Pass,
    DropdownMenuPortal: Pass,
    DropdownMenuSub: Pass,
    DropdownMenuSubContent: Pass,
    DropdownMenuSubTrigger: Pass,
    DropdownMenuRadioGroup: Pass,
}));

const { createStore, Provider } = await import("jotai");
const { userAtom } = await import("@/lib/data/atoms");
const { PostGrid } = await import("./post-grid");
const { defaultUserGroups } = await import("@/lib/data/constants");
const { createRoot } = await import("react-dom/client");
const { act } = await import("react");

const TIM = { _id: "user-tim", did: "did:test:tim", handle: "tim", name: "Tim", circleType: "user" };
const BAND = {
    _id: "test-circle",
    did: "did:test:band",
    handle: "tim-solo",
    name: "Tim Solo",
    circleType: "circle",
    userGroups: defaultUserGroups,
};
const FEED = { _id: "feed-1", handle: "default", circleId: BAND._id, name: "Noticeboard" };
const makePost = (id: string, title: string) => ({
    _id: id,
    feedId: FEED._id,
    circleId: BAND._id,
    createdBy: TIM.did,
    author: TIM,
    title,
    content: `${title}, see you there`,
    createdAt: new Date(),
    reactions: {},
    comments: 0,
    media: [],
    userGroups: ["everyone"],
});
const POSTS = [makePost("post-1", "Gig tonight"), makePost("post-2", "New single")];

const settle = async () => {
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
    });
};

const mount = async (element: React.ReactElement) => {
    const store = createStore();
    store.set(userAtom, { ...TIM, memberships: [{ circleId: BAND._id, userGroups: ["admins", "members"] }] } as any);
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
        root.render(<Provider store={store}>{element}</Provider>);
    });
    await settle(); // useIsMobile reads the screen in an effect
    return { store, host };
};

const click = async (el: Element | null | undefined) => {
    expect(el).not.toBeNull();
    await act(async () => {
        (el as HTMLElement).click();
    });
    await settle();
};

// A grid card: the clickable box holding the post's title.
const card = (host: Element, title: string) =>
    Array.from(host.querySelectorAll("div.cursor-pointer")).find(
        (el) => el.className.includes("rounded-[15px]") && el.textContent?.includes(title),
    );

beforeEach(() => {
    pushed.length = 0;
    phone = false;
    document.body.innerHTML = "";
});

describe("Noticeboard grid: tapping a post", () => {
    const mountGrid = () =>
        mount(<PostGrid posts={POSTS as any} circle={BAND as any} feed={FEED as any} isLoading={false} />);

    test("phone: opens the post's own page, not the Noticeboard with #post-", async () => {
        phone = true;
        const { host } = await mountGrid();
        await click(card(host, "New single"));

        expect(pushed).toEqual(["/circles/tim-solo/post/post-2"]);
        expect(pushed.some((url) => url.includes("#post-") || url.endsWith("/feed"))).toBe(false);
        expect(host.querySelector("[data-testid=popup]")).toBeNull();
    });

    test("phone: a post shown without the grid's circle uses the post's own circle handle", async () => {
        phone = true;
        const elsewhere = { ...makePost("post-9", "Shared gig"), circleHandle: "other-band" };
        const { host } = await mount(<PostGrid posts={[elsewhere] as any} isLoading={false} />);
        await click(card(host, "Shared gig"));

        expect(pushed).toEqual(["/circles/other-band/post/post-9"]);
    });

    test("laptop: opens the popup with the post, and goes nowhere", async () => {
        const { host } = await mountGrid();
        expect(host.querySelector("[data-testid=popup]")).toBeNull();

        await click(card(host, "Gig tonight"));

        expect(pushed).toEqual([]);
        const popup = host.querySelector("[data-testid=popup]");
        expect(popup).not.toBeNull();
        expect(popup!.textContent).toContain("Gig tonight");
    });
});

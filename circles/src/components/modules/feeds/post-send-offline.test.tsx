// Run: IS_BUILD=true bun test src/components/modules/feeds/post-send-offline.test.tsx
// Offline crash on the Noticeboard (Tim's iPhone, 2026-12-15): tapping Post with the network gone
// white-screened the page ("Application error"). The post window (FeedPostDialog) sent the post in
// its own transition and returned at once, so PostForm's item 83 guard had already finished when the
// send failed, and nothing caught it. PostItem's edit and delete sent the same way. Here the server
// call fails exactly as Safari's does offline (TypeError "Load failed"): no crash, a message, and
// the post window or edit window stays open with the post. Mounted in jsdom inside an error
// boundary; PostForm is a stub that guards onSubmit the way the real one does; the dialog and menu
// chrome render inline.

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
// jsdom has no matchMedia (useIsMobile, useIsCompact): a wide screen.
const matchMedia = () => ({
    matches: false,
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
    useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
    usePathname: () => "/circles/tim-solo/feed",
    useSearchParams: () => new URLSearchParams(),
}));
const toasts: { title?: string; description?: string }[] = [];
mock.module("@/components/ui/use-toast", () => ({
    useToast: () => ({ toast: (t: { title?: string }) => void toasts.push(t) }),
    toast: (t: { title?: string }) => void toasts.push(t),
}));

// The server, as the phone sees it.
type Network = "offline" | "refused" | "ok";
let network: Network = "offline";
const send = async <T,>(ok: T) => {
    if (network === "offline") throw new TypeError("Load failed"); // Safari's fetch, offline
    if (network === "refused") return { success: false, message: "Not allowed here" };
    return ok;
};
const realActions = await import("./actions");
mock.module("./actions", () => ({
    ...realActions,
    createPostAction: async () => send({ success: true, post: { _id: "new-post" } }),
    updatePostAction: async () => send({ success: true }),
    deletePostAction: async () => send({ success: true }),
}));
mock.module("@/components/modules/feeds/actions", () => ({
    ...realActions,
    createPostAction: async () => send({ success: true, post: { _id: "new-post" } }),
    updatePostAction: async () => send({ success: true }),
    deletePostAction: async () => send({ success: true }),
}));

// PostForm: a Post button whose submit is guarded exactly like post-form.tsx's handleSubmit.
let formGuardCaught = 0;
const PostFormStub = (props: any) => {
    const [, startTransition] = React.useTransition();
    const submit = () =>
        startTransition(async () => {
            try {
                await props.onSubmit(new FormData(), "test-circle", "tim-solo");
            } catch {
                formGuardCaught++;
            }
        });
    return (
        <button data-testid="post" onClick={submit}>
            Post
        </button>
    );
};
mock.module("./post-form", () => ({ PostForm: PostFormStub }));
mock.module("@/components/modules/feeds/post-form", () => ({ PostForm: PostFormStub }));

// Dialogs and the ⋯ menu render inline; a dialog shows whether it is open.
const Pass = ({ children }: any) => <>{children}</>;
mock.module("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: any) => <div data-dialog-open={String(!!open)}>{children}</div>,
    DialogPortal: Pass,
    DialogOverlay: () => null,
    DialogClose: Pass,
    DialogTrigger: Pass,
    DialogContent: ({ children }: any) => <div>{children}</div>,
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
const { userAtom, createPostDialogAtom } = await import("@/lib/data/atoms");
const { FeedPostDialog } = await import("@/components/global-create/feed-post-dialog");
const { PostItem } = await import("./post-list");
const { POST_DELETE_FAILED_MESSAGE, POST_SAVE_FAILED_TITLE } = await import("./post-send");
const { UPLOAD_FAILED_MESSAGE } = await import("@/lib/utils/run-upload");
const { defaultUserGroups } = await import("@/lib/data/constants");
const { createRoot } = await import("react-dom/client");
const { act } = await import("react");

let boundaryError: unknown = null;
class Boundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch(error: unknown) {
        boundaryError = error;
    }
    render() {
        return this.state.failed ? <p data-testid="crashed">Application error</p> : this.props.children;
    }
}

const TIM = { _id: "user-tim", did: "did:test:tim", handle: "tim", name: "Tim", circleType: "user" };
const BAND = {
    _id: "test-circle",
    did: "did:test:band",
    handle: "tim-solo",
    name: "Tim Solo",
    circleType: "circle",
    userGroups: defaultUserGroups,
};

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
        root.render(
            <Provider store={store}>
                <Boundary>{element}</Boundary>
            </Provider>,
        );
    });
    return { store, host };
};

const click = async (el: Element | null | undefined) => {
    expect(el).not.toBeNull();
    await act(async () => {
        (el as HTMLElement).click();
    });
    await settle();
};

const byText = (host: Element, selector: string, text: string) =>
    Array.from(host.querySelectorAll(selector)).find((el) => el.textContent?.trim() === text);

beforeEach(() => {
    toasts.length = 0;
    formGuardCaught = 0;
    boundaryError = null;
    network = "offline";
    document.body.innerHTML = "";
});

describe("Noticeboard: Post (FeedPostDialog)", () => {
    const openDialog = async () => {
        const mounted = await mount(<FeedPostDialog />);
        await act(async () => {
            mounted.store.set(createPostDialogAtom, {
                isOpen: true,
                circle: BAND,
                feed: { _id: "feed-1", handle: "default" },
            } as any);
        });
        return mounted;
    };

    test("offline: no crash, 'Couldn't save the post', the window stays open with the post", async () => {
        const { store, host } = await openDialog();
        await click(host.querySelector("[data-testid=post]"));

        expect(boundaryError).toBeNull();
        expect(host.querySelector("[data-testid=crashed]")).toBeNull();
        expect(toasts).toEqual([
            { title: POST_SAVE_FAILED_TITLE, description: UPLOAD_FAILED_MESSAGE, variant: "destructive" } as any,
        ]);
        expect(store.get(createPostDialogAtom).isOpen).toBe(true);
        expect(host.querySelector("[data-testid=post]")).not.toBeNull();
    });

    test("back online: posted, and the window closes", async () => {
        const { store, host } = await openDialog();
        network = "ok";
        await click(host.querySelector("[data-testid=post]"));

        expect(boundaryError).toBeNull();
        expect(toasts.map((t) => t.title)).toEqual(["Post created successfully"]);
        expect(store.get(createPostDialogAtom).isOpen).toBe(false);
    });

    test("the server says no: its message, the window stays open", async () => {
        const { store, host } = await openDialog();
        network = "refused";
        await click(host.querySelector("[data-testid=post]"));

        expect(toasts.map((t) => t.title)).toEqual(["Not allowed here"]);
        expect(store.get(createPostDialogAtom).isOpen).toBe(true);
    });
});

describe("Noticeboard: editing and deleting a post (PostItem)", () => {
    const post = {
        _id: "post-1",
        feedId: "feed-1",
        circleId: BAND._id,
        createdBy: TIM.did,
        author: TIM,
        title: "Gig tonight",
        content: "See you there",
        createdAt: new Date(),
        reactions: {},
        comments: 0,
        media: [],
        userGroups: ["everyone"],
    };
    const mountPost = () =>
        mount(<PostItem post={post as any} circle={BAND as any} feed={{ _id: "feed-1", handle: "default" } as any} />);
    // The edit window is the dialog holding the PostForm stub.
    const editWindowOpen = (host: Element) =>
        Array.from(host.querySelectorAll("[data-testid=post]")).map(
            (button) => button.closest("[data-dialog-open]")?.getAttribute("data-dialog-open") === "true",
        );

    test("edit, offline: no crash, 'Couldn't save the post', the edit window stays open with the edits", async () => {
        const { host } = await mountPost();
        await click(byText(host, "[role=menuitem]", "Edit"));
        expect(editWindowOpen(host)).toContain(true);

        await click(host.querySelector("[data-testid=post]"));

        expect(boundaryError).toBeNull();
        expect(formGuardCaught).toBe(0);
        expect(toasts).toEqual([
            { title: POST_SAVE_FAILED_TITLE, description: UPLOAD_FAILED_MESSAGE, variant: "destructive" } as any,
        ]);
        expect(editWindowOpen(host)).toContain(true);
    });

    test("edit, online: saved, and the edit window closes only then", async () => {
        const { host } = await mountPost();
        network = "ok";
        await click(byText(host, "[role=menuitem]", "Edit"));
        await click(host.querySelector("[data-testid=post]"));

        expect(toasts.map((t) => t.title)).toEqual(["Post updated successfully"]);
        expect(editWindowOpen(host)).not.toContain(true);
    });

    test("delete, offline: no crash, 'Couldn't delete the post…', the post stays", async () => {
        const { host } = await mountPost();
        await click(byText(host, "[role=menuitem]", "Delete"));
        await click(byText(host, "button", "Delete"));

        expect(boundaryError).toBeNull();
        expect(host.querySelector("[data-testid=crashed]")).toBeNull();
        expect(toasts).toEqual([{ title: POST_DELETE_FAILED_MESSAGE, variant: "destructive" } as any]);
    });
});

describe("every caller of the post form waits for or catches its send", () => {
    // How this crash got past item 83: the form's guard was there, but the post window sent the post
    // in a transition of its own, unguarded. A send started that way must sit inside a try.
    const { readFileSync } = require("node:fs") as typeof import("node:fs");
    const { execSync } = require("node:child_process") as typeof import("node:child_process");
    const callers = execSync("grep -rl --include=*.tsx '<PostForm' src", { encoding: "utf8" })
        .trim()
        .split("\n")
        .filter((file) => !file.endsWith(".test.tsx"))
        .sort();

    test("the callers are the ones checked here", () => {
        expect(callers).toEqual([
            "src/components/global-create/create-post-dialog.tsx",
            "src/components/global-create/feed-post-dialog.tsx",
            "src/components/modules/feeds/post-list.tsx",
        ]);
    });

    test("no caller starts a post action in a transition without a try", () => {
        for (const file of callers) {
            const source = readFileSync(file, "utf8");
            const unguarded = source.match(/startTransition\(async \(\) => \{\s*const \w+ = await \w*Post\w*Action\(/g);
            expect({ file, unguarded }).toEqual({ file, unguarded: null });
        }
    });
});

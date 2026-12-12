// Run: IS_BUILD=true bun test src/components/modules/chat/chat-list-empty-states.test.tsx
// Signup polish (2026-12-12), item 8: on a phone the chat list said "No Messages Yet" while
// still loading (side-panel Messages tab passed no loading flag) and when a search matched
// nothing (/chat). On desktop, a loaded empty list said "Messages loading..." forever.
// useIsMobile is mocked; each describe block sets phone or desktop.
import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://staging.test/", pretendToBeVisual: true });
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

mock.module("next/navigation", () => ({
    useRouter: () => ({ push: () => {}, replace: () => {} }),
    useParams: () => ({}),
}));
let isMobile = true;
mock.module("@/components/utils/use-is-mobile", () => ({ useIsMobile: () => isMobile }));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { ChatList } = await import("./chat-list");

const renderText = async (element: React.ReactElement) => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(element));
    const text = container.textContent || "";
    const hasEmptyState = !!container.querySelector("[data-chat-empty-state]");
    await act(async () => root.unmount());
    container.remove();
    return { text, hasEmptyState };
};

describe("chat list on a phone", () => {
    beforeEach(() => {
        isMobile = true;
    });

    test("while loading it says so, not No Messages Yet", async () => {
        const { text, hasEmptyState } = await renderText(<ChatList chats={[]} isLoading />);
        expect(text).toContain("Messages loading");
        expect(hasEmptyState).toBe(false);
    });

    test("a search that matches nothing says No messages found", async () => {
        const { text, hasEmptyState } = await renderText(
            <ChatList chats={[]} searchTerm="zzz" totalChatsCount={2} />,
        );
        expect(text).toContain("No messages found");
        expect(hasEmptyState).toBe(false);
    });

    test("an empty inbox, loaded, shows No Messages Yet", async () => {
        const { text, hasEmptyState } = await renderText(<ChatList chats={[]} />);
        expect(text).toContain("No Messages Yet");
        expect(hasEmptyState).toBe(true);
    });
});

describe("chat list on desktop", () => {
    beforeEach(() => {
        isMobile = false;
    });

    test("an empty inbox, loaded, says No messages yet, not Messages loading", async () => {
        const { text, hasEmptyState } = await renderText(<ChatList chats={[]} />);
        expect(text).toContain("No messages yet.");
        expect(text).not.toContain("Messages loading");
        expect(hasEmptyState).toBe(false); // the big card is the /chat main area's job on desktop
    });

    test("while loading it still says Messages loading", async () => {
        const { text } = await renderText(<ChatList chats={[]} isLoading />);
        expect(text).toContain("Messages loading");
    });

    test("a search that matches nothing says No messages found", async () => {
        const { text } = await renderText(<ChatList chats={[]} searchTerm="zzz" totalChatsCount={2} />);
        expect(text).toContain("No messages found");
    });
});

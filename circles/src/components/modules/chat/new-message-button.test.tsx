// Run: IS_BUILD=true bun test src/components/modules/chat/new-message-button.test.tsx
// Signup polish 2 (2026-12-12): a labelled "New message" button opens the new-message flow; with no
// connections the flow explains how messaging works instead of showing an empty picker.
import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://staging.test/chat", pretendToBeVisual: true });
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
(dom.window as any).matchMedia = g.matchMedia = () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
});
// Radix's dialog dispatches events on jsdom nodes: they must be jsdom's own, not Bun's.
for (const name of ["Event", "CustomEvent", "FocusEvent", "KeyboardEvent", "MouseEvent", "PointerEvent"]) {
    if ((dom.window as any)[name]) g[name] = (dom.window as any)[name];
}

let contacts: any[] = [];
mock.module("next/navigation", () => ({
    useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }),
    useParams: () => ({}),
    usePathname: () => "/chat",
}));
mock.module("@/components/modules/chat/actions", () => ({
    getChatContactsAction: async () => contacts,
    createMongoGroupChatAction: async () => ({ success: false }),
    findOrCreateDMConversationAction: async () => ({ success: false }),
}));
mock.module("@/components/modules/home/actions", () => ({ getUserPrivateAction: async () => null }));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { NewMessageButton } = await import("./new-message-button");

const openFlow = async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<NewMessageButton />));
    const button = container.querySelector("button[data-new-message-button]") as HTMLButtonElement;
    expect(button.textContent).toContain("New message");
    await act(async () => button.click());
    await act(async () => new Promise((r) => setTimeout(r, 30)));
    const text = document.body.textContent || "";
    const noConnections = !!document.body.querySelector("[data-no-connections]");
    await act(async () => root.unmount());
    container.remove();
    return { text, noConnections };
};

describe("New message button", () => {
    beforeEach(() => {
        contacts = [];
    });

    test("with no connections it explains instead of showing an empty picker", async () => {
        const { text, noConnections } = await openFlow();
        expect(noConnections).toBe(true);
        expect(text).toContain("You can message people you're connected with. Connect from someone's profile.");
        expect(text).not.toContain("Search people");
        expect(text).not.toContain("New Group");
    });

    test("with connections it opens the usual picker", async () => {
        contacts = [{ _id: "c1", did: "did:test:ana", handle: "ana", name: "Ana Connected", circleType: "user" }];
        const { text, noConnections } = await openFlow();
        expect(noConnections).toBe(false);
        expect(text).toContain("New Message");
        expect(text).toContain("Ana Connected");
        expect(text).toContain("New Group");
    });
});

// Run: IS_BUILD=true bun test src/components/modules/chat/announcements-icon.test.tsx
// 2026-12-15: the Peerify Announcements conversation shows a megaphone instead of a picture, in the
// Messages list and in the side panel's Messages tab (both use ChatList). Other chats keep their
// pictures.
import { describe, expect, mock, test } from "bun:test";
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

mock.module("next/navigation", () => ({
    useRouter: () => ({ push: () => {}, replace: () => {} }),
    useParams: () => ({}),
}));
mock.module("@/components/utils/use-is-mobile", () => ({ useIsMobile: () => true }));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { ChatList, isAnnouncementChat } = await import("./chat-list");

const chat = (name: string, extra: Record<string, unknown>) =>
    ({ _id: `id-${name}`, name, handle: name.toLowerCase(), createdAt: new Date(), userGroups: [], ...extra }) as any;
const announcements = chat("Peerify Announcements", {
    conversationType: "announcement",
    picture: { url: "/peerify/sender.png" },
});
const friend = chat("A Friend", { conversationType: "dm", isDirect: true, picture: { url: "/storage/friend.png" } });

describe("the Announcements conversation", () => {
    test("is the conversation of type announcement only", () => {
        expect(isAnnouncementChat(announcements)).toBe(true);
        expect(isAnnouncementChat(friend)).toBe(false);
        expect(isAnnouncementChat(chat("Group", { conversationType: "group" }))).toBe(false);
    });

    test("shows a megaphone, not its picture; other chats keep theirs", async () => {
        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () => root.render(<ChatList chats={[announcements, friend]} />));
        const rows = Array.from(container.querySelectorAll(".group")) as HTMLElement[];
        const row = (name: string) => rows.find((r) => r.textContent?.includes(name))!;

        const announcementRow = row("Peerify Announcements");
        expect(!!announcementRow.querySelector("[data-announcement-icon] svg.lucide-megaphone")).toBe(true);
        expect(announcementRow.innerHTML).not.toContain("/peerify/sender.png");

        const friendRow = row("A Friend");
        expect(!!friendRow.querySelector("[data-announcement-icon]")).toBe(false);

        await act(async () => root.unmount());
        container.remove();
    });

    test("the side panel's Messages tab uses the same list", async () => {
        const { readFileSync } = await import("fs");
        const { join } = await import("path");
        const toolbox = readFileSync(join(process.cwd(), "src/components/layout/user-toolbox.tsx"), "utf8");
        expect(toolbox).toContain('import { ChatList } from "../modules/chat/chat-list";');
        expect(toolbox).toContain("<ChatList");
    });
});

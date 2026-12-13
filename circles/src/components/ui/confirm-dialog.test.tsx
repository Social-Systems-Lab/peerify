// Run: IS_BUILD=true bun test src/components/ui/confirm-dialog.test.tsx
// The Peerify confirm dialog that replaces the browser's own window.confirm pop-up (Tim, 2026-12-13):
// a title, plain wording, Cancel and a (red) confirm button. confirm() answers true only for the
// confirm button; Cancel and Escape answer false. Its layer (above other dialogs, below menus and
// toasts) is checked in dropdown-layer.test.ts.
// Rendered in a real DOM: jsdom (it comes with isomorphic-dompurify).

import { afterAll, describe, expect, test } from "bun:test";
// @ts-expect-error -- jsdom ships no types here; only JSDOM and its window are used.
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { pretendToBeVisual: true });
const g = globalThis as any;
const previous: Record<string, unknown> = { window: g.window, document: g.document, navigator: g.navigator };
g.window = dom.window;
g.document = dom.window.document;
g.navigator = dom.window.navigator;
// jsdom's own DOM classes: its dispatchEvent only takes its own events (Radix makes CustomEvents).
const DOM_KEYS = ["HTMLElement", "Element", "Node", "DocumentFragment", "MutationObserver", "getComputedStyle"];
const EVENT_KEYS = ["Event", "CustomEvent", "UIEvent", "FocusEvent", "KeyboardEvent", "MouseEvent"];
for (const key of [...DOM_KEYS, ...EVENT_KEYS]) {
    previous[key] = g[key];
    g[key] = (dom.window as any)[key];
}
previous.PointerEvent = g.PointerEvent;
g.PointerEvent = (dom.window as any).PointerEvent ?? (dom.window as any).MouseEvent;
g.IS_REACT_ACT_ENVIRONMENT = true;
g.requestAnimationFrame ??= (cb: (t: number) => void) => setTimeout(() => cb(Date.now()), 0);
g.cancelAnimationFrame ??= (id: number) => clearTimeout(id);

const React = await import("react");
const { act } = React as any;
const { createRoot } = await import("react-dom/client");
const { useConfirmDialog } = await import("./confirm-dialog");

afterAll(() => {
    for (const [key, value] of Object.entries(previous)) g[key] = value;
});

let answer: Promise<boolean> | null = null;
const Harness = () => {
    const { confirm, confirmDialog } = useConfirmDialog();
    return (
        <>
            <button
                id="ask"
                onClick={() => {
                    answer = confirm({
                        title: "Delete your comment?",
                        description: "This can't be undone.",
                        confirmLabel: "Delete",
                    });
                }}
            >
                ask
            </button>
            {confirmDialog}
        </>
    );
};

const container = document.createElement("div");
document.body.appendChild(container);
const root = createRoot(container);
await act(async () => root.render(<Harness />));

const ask = async () => {
    await act(async () => (document.getElementById("ask") as HTMLButtonElement).click());
    return document.querySelector('[role="alertdialog"]') as HTMLElement | null;
};
const buttonNamed = (dialog: HTMLElement, name: string) =>
    Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent === name) as HTMLButtonElement;

describe("the confirm dialog", () => {
    test("shows a title, the wording, Cancel and a red Delete button", async () => {
        const dialog = (await ask())!;
        expect(dialog).not.toBeNull();
        expect(dialog.textContent).toContain("Delete your comment?");
        expect(dialog.textContent).toContain("This can't be undone.");
        expect(buttonNamed(dialog, "Cancel")).not.toBeUndefined();
        expect(buttonNamed(dialog, "Delete").className).toContain("bg-destructive");
        expect(dialog.className).toContain("z-[11210]");
        await act(async () => buttonNamed(dialog, "Cancel").click());
    });

    test("Delete answers yes, and closes it", async () => {
        const dialog = (await ask())!;
        await act(async () => buttonNamed(dialog, "Delete").click());
        expect(await answer).toBe(true);
        expect(document.querySelector('[role="alertdialog"]')).toBeNull();
    });

    test("Cancel answers no", async () => {
        const dialog = (await ask())!;
        await act(async () => buttonNamed(dialog, "Cancel").click());
        expect(await answer).toBe(false);
    });

    test("Escape answers no", async () => {
        const dialog = (await ask())!;
        await act(async () => {
            dialog.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        });
        expect(await answer).toBe(false);
        expect(document.querySelector('[role="alertdialog"]')).toBeNull();
    });
});

// Where people meet a confirm often, the browser's pop-up is gone (Tim, 2026-12-13). The rest are
// listed in the report (comment-replies-1213.tar.gz).
describe("no browser confirm pop-ups in comments, replies and chat", () => {
    const { readFileSync } = require("fs") as typeof import("fs");
    const { join } = require("path") as typeof import("path");
    const FILES = [
        "components/modules/music/song-comments-panel.tsx",
        "components/modules/music/artist-comment-response.tsx",
        "components/modules/chat/chat-room.tsx",
        "components/modules/chat/group-settings-modal.tsx",
    ];
    for (const file of FILES) {
        test(file, () => {
            const source = readFileSync(join(process.cwd(), "src", file), "utf8");
            expect(/(^|[^\w.])(window\.)?(confirm|prompt)\(\s*["'`]/m.test(source)).toBe(false);
            expect(/window\.(confirm|prompt)\(/.test(source)).toBe(false);
            expect(source).toContain("{confirmDialog}");
        });
    }
});

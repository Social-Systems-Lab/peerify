// The show/hide button on password fields: starts hidden, the button says what it will do,
// one tap shows the password and a second hides it again; id and other props reach the <input>.
import { describe, expect, test } from "bun:test";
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

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { PasswordInput } = await import("@/components/ui/password-input");

describe("PasswordInput", () => {
    test("toggles between hidden and shown, with a spoken label", async () => {
        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () =>
            root.render(<PasswordInput id="pw" autoComplete="new-password" defaultValue="secret123" />),
        );
        const input = container.querySelector("input") as HTMLInputElement;
        const button = container.querySelector("button[data-password-toggle]") as HTMLButtonElement;
        expect(input.id).toBe("pw");
        expect(input.getAttribute("autocomplete")).toBe("new-password");
        expect(input.type).toBe("password");
        expect(button.type).toBe("button"); // never submits the form
        expect(button.getAttribute("aria-label")).toBe("Show password");
        expect(button.getAttribute("aria-pressed")).toBe("false");

        await act(async () => button.click());
        expect(input.type).toBe("text");
        expect(input.value).toBe("secret123");
        expect(button.getAttribute("aria-label")).toBe("Hide password");
        expect(button.getAttribute("aria-pressed")).toBe("true");

        await act(async () => button.click());
        expect(input.type).toBe("password");
        await act(async () => root.unmount());
    });
});

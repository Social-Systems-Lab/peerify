// Run: IS_BUILD=true bun test src/components/layout/app-error-screen.test.tsx
// The app-wide error page (2026-12-15): a crash shows the Peerify screen ("You seem to be offline,
// or something went wrong. Try again.") with Try again and Reload page, instead of Next.js's white
// "Application error" page. It never shows the error's text or stack (Tim: console only). When the
// browser says it's offline, it says so. app/error.tsx covers a page; app/global-error.tsx the
// shared layout, with its own <html> and <body>.

import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM, VirtualConsole } from "jsdom";
import React from "react";

// jsdom can't navigate: a reload shows up as its "Not implemented: navigation" report.
const jsdomReports: string[] = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on("jsdomError", (error: Error) => void jsdomReports.push(String(error.message)));
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/circles/tim-solo/feed",
    pretendToBeVisual: true,
    virtualConsole,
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

let online = true;
Object.defineProperty(dom.window.navigator, "onLine", { configurable: true, get: () => online });
g.navigator = dom.window.navigator;

mock.module("@app/globals.css", () => ({}));

const { AppErrorScreen, APP_ERROR_MESSAGE, APP_ERROR_OFFLINE_MESSAGE, APP_ERROR_OFFLINE_TITLE, APP_ERROR_TITLE } =
    await import("./app-error-screen");
const AppError = (await import("@/app/error")).default;
const GlobalError = (await import("@/app/global-error")).default;
const { renderToStaticMarkup } = await import("react-dom/server");
const { createRoot } = await import("react-dom/client");
const { act } = await import("react");

const SECRET = "TypeError: Load failed at createPostAction (feed-post-dialog.tsx:47)";
const crash = Object.assign(new Error(SECRET), { digest: "1234" });

const errors: unknown[][] = [];
const realConsoleError = console.error;

beforeEach(() => {
    online = true;
    jsdomReports.length = 0;
    errors.length = 0;
    console.error = (...args: unknown[]) => void errors.push(args);
    document.body.innerHTML = "";
});

const mount = async (element: React.ReactElement) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    await act(async () => {
        createRoot(host).render(element);
    });
    return host;
};
const button = (host: Element, text: string) =>
    Array.from(host.querySelectorAll("button")).find((b) => b.textContent?.trim() === text) as HTMLButtonElement;

describe("the error screen", () => {
    test("shows the message and both buttons, and no error details", async () => {
        const host = await mount(<AppErrorScreen error={crash} reset={() => undefined} />);
        console.error = realConsoleError;

        const text = host.textContent ?? "";
        expect(text).toContain(APP_ERROR_TITLE);
        expect(text).toContain(APP_ERROR_MESSAGE);
        expect(APP_ERROR_MESSAGE).toBe("You seem to be offline, or something went wrong. Try again.");
        expect(button(host, "Try again") === undefined).toBe(false);
        expect(button(host, "Reload page") === undefined).toBe(false);
        expect(text.includes("Load failed")).toBe(false);
        expect(text.includes("createPostAction")).toBe(false);
        expect(text.includes("1234")).toBe(false);
        expect(host.innerHTML.includes("Load failed")).toBe(false);
    });

    test("the error goes to the console", async () => {
        await mount(<AppErrorScreen error={crash} reset={() => undefined} />);
        console.error = realConsoleError;
        expect(errors.some((args) => args.includes(crash))).toBe(true);
    });

    test("Try again calls reset", async () => {
        let resets = 0;
        const host = await mount(<AppErrorScreen error={crash} reset={() => void resets++} />);
        await act(async () => button(host, "Try again").click());
        console.error = realConsoleError;
        expect(resets).toBe(1);
    });

    test("Reload page reloads", async () => {
        const host = await mount(<AppErrorScreen error={crash} reset={() => undefined} />);
        await act(async () => button(host, "Reload page").click());
        console.error = realConsoleError;
        expect(jsdomReports.some((m) => m.includes("navigation"))).toBe(true);
    });

    test("offline: says so; back online: the general wording", async () => {
        online = false;
        const host = await mount(<AppErrorScreen error={crash} reset={() => undefined} />);
        expect(host.textContent).toContain(APP_ERROR_OFFLINE_TITLE);
        expect(host.textContent).toContain(APP_ERROR_OFFLINE_MESSAGE);

        online = true;
        await act(async () => {
            window.dispatchEvent(new dom.window.Event("online"));
        });
        console.error = realConsoleError;
        expect(host.textContent).toContain(APP_ERROR_TITLE);
        expect(host.textContent).toContain(APP_ERROR_MESSAGE);
    });
});

describe("the error pages", () => {
    test("app/error.tsx shows the screen, without details", () => {
        const html = renderToStaticMarkup(<AppError error={crash} reset={() => undefined} />);
        expect(html).toContain(APP_ERROR_MESSAGE);
        expect(html).toContain("Try again");
        expect(html.includes("Load failed")).toBe(false);
    });

    test("app/global-error.tsx draws its own page (html and body) with the screen, without details", () => {
        const html = renderToStaticMarkup(<GlobalError error={crash} reset={() => undefined} />);
        expect(html.startsWith('<html lang="en">')).toBe(true);
        expect(html).toContain("<body>");
        expect(html).toContain(APP_ERROR_MESSAGE);
        expect(html).toContain("Reload page");
        expect(html.includes("Load failed")).toBe(false);
    });
});

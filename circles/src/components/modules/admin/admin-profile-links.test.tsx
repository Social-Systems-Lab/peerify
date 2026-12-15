// Run: IS_BUILD=true bun test src/components/modules/admin/admin-profile-links.test.tsx
// Tim, 2026-12-15: in Admin → Circles and Admin → Users each name is a normal link to the profile
// in a new tab (so Cmd-click and middle-click work too); Preview still opens the side panel, and
// the panel's Open button, used inside /admin, opens the profile in a new tab as well. Elsewhere Open
// closes the panel and goes to the profile, as before. The panel is mounted in jsdom.

import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";
import { readFileSync } from "fs";
import { join } from "path";
import { renderToStaticMarkup } from "react-dom/server";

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

let pathname = "/admin";
const pushed: string[] = [];
const opened: unknown[][] = [];
(window as any).open = (...args: unknown[]) => void opened.push(args);
(window as any).matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });

const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    useRouter: () => ({ push: (p: string) => void pushed.push(p), refresh: () => undefined, replace: () => undefined }),
    usePathname: () => pathname,
    useSearchParams: () => new URLSearchParams(),
}));
const realHomeActions = await import("@/components/modules/home/actions");
const realCrewActions = await import("@/components/modules/crew/actions");
mock.module("@/components/modules/home/actions", () => ({
    ...realHomeActions,
    getPersonalProfilePreviewAction: async () => ({ kind: "limited" }),
    getViewerIsCircleAdminAction: async () => ({ isAdmin: false }),
}));
mock.module("@/components/modules/crew/actions", () => ({
    ...realCrewActions,
    getCrewMembershipStatusAction: async () => null,
}));

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { CirclePreview, isAdminPath } = await import("@/components/layout/content-preview");
const { UserNameCell } = await import("./tabs/user-name-cell");

const band = () =>
    ({
        _id: "650000000000000000000022",
        did: "did:test:band",
        handle: "band",
        name: "The Band",
        circleType: "circle",
        enabledModules: ["home", "music"],
        description: "Public band text",
    }) as any;

const clickOpen = async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<CirclePreview circle={band()} circleType="circle" />));
    const open = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Open");
    expect(!!open).toBe(true);
    await act(async () => void open!.click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 600)));
    await act(async () => root.unmount());
    container.remove();
};

beforeEach(() => {
    pushed.length = 0;
    opened.length = 0;
});

describe("the panel's Open button", () => {
    test("inside /admin: the profile in a new tab, nothing else", async () => {
        pathname = "/admin";
        await clickOpen();
        expect(opened).toEqual([["/circles/band/home", "_blank", "noopener,noreferrer"]]);
        expect(pushed).toEqual([]);
    });

    test("elsewhere: the same tab, as before", async () => {
        pathname = "/explore";
        await clickOpen();
        expect(opened).toEqual([]);
        expect(pushed).toEqual(["/circles/band/home"]);
    });

    test("which pages count as admin", () => {
        for (const p of ["/admin", "/admin/spaces", "/admin/emails"]) expect(isAdminPath(p)).toBe(true);
        for (const p of ["/administrators", "/circles/admin", "/", "", null, undefined])
            expect(isAdminPath(p)).toBe(false);
    });
});

describe("names as links", () => {
    test("Admin → Users: the name links to the profile in a new tab; Preview stays a button", () => {
        const html = renderToStaticMarkup(<UserNameCell name="Ann" handle="ann" href="/circles/ann/home" />);
        expect(html).toContain(
            '<a href="/circles/ann/home" target="_blank" rel="noopener noreferrer" class="hover:underline">Ann</a>',
        );
        expect(renderToStaticMarkup(<UserNameCell name="Ann" />)).not.toContain("<a");
        const tab = readFileSync(join(process.cwd(), "src/components/modules/admin/tabs/users-tab.tsx"), "utf8");
        expect(tab).toContain("href={user.handle ? getCircleDefaultPath(user) : undefined}");
        expect(tab).toContain("onClick={() => handlePreview(user.did!)}");
    });

    test("Admin → Circles: the name links to the profile in a new tab; Preview stays a button", () => {
        const tab = readFileSync(join(process.cwd(), "src/components/modules/admin/tabs/circles-tab.tsx"), "utf8");
        const cell = tab.slice(tab.indexOf("{circle.handle ? ("), tab.indexOf("Preview\n"));
        expect(cell).toContain("href={getCircleDefaultPath(circle)}");
        expect(cell).toContain('target="_blank"');
        expect(cell).toContain('rel="noopener noreferrer"');
        expect(cell).toContain("onClick={() => handlePreview(circle._id!)}");
    });
});

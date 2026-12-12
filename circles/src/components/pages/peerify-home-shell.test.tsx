// Run: IS_BUILD=true bun test src/components/pages/peerify-home-shell.test.tsx
// The landing and /hosts pages cover the app at layer 9999. Messages, tasks and the bell open the side
// panel at layer 50, so from these pages it opened out of sight, and on a phone the header avatar
// hides while the panel is open: nothing left to tap until a reload (Tim's iPhone test, 2026-12-12).
// While the panel is open the page now drops just below it.

import { describe, expect, test } from "bun:test";
import React from "react";
import { readFileSync } from "fs";
import { join } from "path";
import { renderToStaticMarkup } from "react-dom/server";
import { createStore, Provider } from "jotai";
import { sidePanelContentVisibleAtom } from "@/lib/data/atoms";
import PeerifyHomeShell, { PEERIFY_HOME_UNDER_PANEL_Z } from "./peerify-home-shell";

const render = (visible: "content" | "toolbox" | undefined) => {
    const store = createStore();
    store.set(sidePanelContentVisibleAtom, visible);
    return renderToStaticMarkup(
        <Provider store={store}>
            <PeerifyHomeShell>
                <p>Landing</p>
            </PeerifyHomeShell>
        </Provider>,
    );
};

const source = (path: string) => readFileSync(join(process.cwd(), "src", path), "utf8");

describe("landing and /hosts pages vs the side panel", () => {
    test("no panel open: the page keeps its own layer (9999 from the CSS)", () => {
        const html = render(undefined);
        expect(html).toContain('class="peerify-home page"');
        expect(html).not.toContain("z-index");
        expect(/\.peerify-home \{[^}]*z-index: 9999;/.test(source("components/pages/peerify-landing-page.css"))).toBe(true);
    });

    test("a content preview open: unchanged", () => {
        expect(render("content")).not.toContain("z-index");
    });

    test("messages, tasks or notifications open: the page drops just below the panel", () => {
        expect(render("toolbox")).toContain(`z-index:${PEERIFY_HOME_UNDER_PANEL_Z}`);
        const panelZ = Number(/zIndex: sidePanelContentVisible === "toolbox" \? (\d+)/.exec(
            source("components/layout/side-panel.tsx"),
        )?.[1]);
        expect(panelZ).toBeGreaterThan(PEERIFY_HOME_UNDER_PANEL_Z);
    });

    test("both pages use the shell", () => {
        for (const page of ["components/pages/peerify-landing-page.tsx", "components/pages/peerify-hosts-page.tsx"]) {
            expect(source(page)).toContain("<PeerifyHomeShell>");
            expect(source(page)).not.toContain('className="peerify-home page"');
        }
    });
});

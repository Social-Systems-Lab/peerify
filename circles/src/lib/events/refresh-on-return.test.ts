// Run: IS_BUILD=true bun test src/lib/events/refresh-on-return.test.ts
// Event host (2026-12-26): while an invitation is pending, the manager's event page refreshes its data
// when they come back to the tab or window (event-host-section.tsx). listenForReturn: on focus or the
// tab becoming visible, never while hidden, at most once per gap, not while an action is running, no
// timers, and nothing after cleanup.

import { describe, expect, test } from "bun:test";
import { listenForReturn } from "./refresh-on-return";

const setup = (options: { busy?: boolean } = {}) => {
    const win = new EventTarget();
    const doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
    let clock = 0;
    let calls = 0;
    let busy = options.busy ?? false;
    const stop = listenForReturn(win, doc, () => calls++, { gapMs: 3000, now: () => clock, isBusy: () => busy });
    return {
        focus: () => win.dispatchEvent(new Event("focus")),
        show: () => {
            doc.visibilityState = "visible";
            doc.dispatchEvent(new Event("visibilitychange"));
        },
        hide: () => {
            doc.visibilityState = "hidden";
            doc.dispatchEvent(new Event("visibilitychange"));
        },
        wait: (ms: number) => (clock += ms),
        setBusy: (value: boolean) => (busy = value),
        calls: () => calls,
        stop,
    };
};

describe("listenForReturn", () => {
    test("coming back to the window or the tab refreshes", () => {
        const page = setup();
        page.focus();
        expect(page.calls()).toBe(1);
        page.wait(5000);
        page.hide();
        page.show();
        expect(page.calls()).toBe(2);
    });

    test("nothing while away, and nothing by itself (no polling)", () => {
        const page = setup();
        page.hide();
        page.wait(60_000);
        expect(page.calls()).toBe(0);
    });

    test("focus and visibility together refresh once", () => {
        const page = setup();
        page.show();
        page.focus();
        expect(page.calls()).toBe(1);
    });

    test("not while their own action is still running", () => {
        const page = setup({ busy: true });
        page.focus();
        expect(page.calls()).toBe(0);
        page.setBusy(false);
        page.focus();
        expect(page.calls()).toBe(1);
    });

    test("nothing after cleanup (the invitation was answered)", () => {
        const page = setup();
        page.stop();
        page.focus();
        page.show();
        expect(page.calls()).toBe(0);
    });
});

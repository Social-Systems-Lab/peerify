// Run: IS_BUILD=true bun test src/components/ui/toast-layer.test.ts
// Toasts sit on top of everything (Tim, 2026-12-11): the header avatar, dialogs, menus, the bottom
// nav. They were z-100, so on a phone the close button was behind the avatar and error messages were
// behind open dialogs (backlog item 45). This fails if any layer anywhere is put above the toasts.

import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";

const SRC = join(process.cwd(), "src");
const TOAST_FILE = join(SRC, "components/ui/toast.tsx");

const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return files(path);
        return /\.(tsx?|css)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
    });

const zValues = (text: string): number[] => [
    ...Array.from(text.matchAll(/\bz-\[(\d+)\]/g), (m) => Number(m[1])),
    ...Array.from(text.matchAll(/\bz-(\d+)\b/g), (m) => Number(m[1])),
    ...Array.from(text.matchAll(/z-index:\s*(\d+)/g), (m) => Number(m[1])),
];

describe("toasts are the top layer", () => {
    const toastSource = readFileSync(TOAST_FILE, "utf8");
    const viewportZ = Number(/fixed top-0 z-\[(\d+)\]/.exec(toastSource)?.[1]);

    test("the toast viewport has a z-index", () => {
        expect(viewportZ).toBeGreaterThan(0);
    });

    test("above every other layer in the app (avatar, dialogs, menus, bottom nav, hover cards)", () => {
        const higher = files(SRC)
            .filter((path) => path !== TOAST_FILE)
            .flatMap((path) => zValues(readFileSync(path, "utf8")).map((z) => ({ path, z })))
            .filter(({ z }) => z >= viewportZ);
        expect(higher).toEqual([]);
    });

    test("the close button is a 44px target, clear of the text", () => {
        expect(toastSource).toContain("h-11 w-11");
        expect(toastSource).toContain("pr-12");
    });

    test("on a phone it starts below the status bar", () => {
        expect(toastSource).toContain("pt-[calc(env(safe-area-inset-top,0px)+1rem)]");
    });
});

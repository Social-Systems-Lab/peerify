// Run: IS_BUILD=true bun test src/components/ui/dropdown-layer.test.ts
// Menus open on top of dialogs (Tim, 2026-12-13). Menus were z-9999 and dialogs z-10000, so the ⋯ menu
// on your own comment in a song's Comments dialog opened behind the dialog: the ⋯ faded and nothing
// appeared. This fails if any dialog anywhere is put at or above the menus, if the song comment menu
// lowers its own layer, or if the menus go above the toasts.

import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";

const SRC = join(process.cwd(), "src");
const read = (path: string) => readFileSync(join(SRC, path), "utf8");

const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return files(path);
        return /\.tsx$/.test(name) && !/\.test\.tsx$/.test(name) ? [path] : [];
    });

const zOf = (className: string): number[] =>
    Array.from(className.matchAll(/\bz-\[(\d+)\]|\bz-(\d+)\b/g), (m) => Number(m[1] ?? m[2]));

const menuSource = read("components/ui/dropdown-menu.tsx");
const menuZ = Array.from(menuSource.matchAll(/"relative z-\[(\d+)\] min-w-\[8rem\]/g), (m) => Number(m[1]));

describe("menus sit above dialogs", () => {
    test("both menu layers (menu and submenu) have a z-index", () => {
        expect(menuZ.length).toBe(2);
        expect(menuZ.every((z) => z > 0)).toBe(true);
    });

    test("above the dialog and its backdrop", () => {
        const dialogSource = read("components/ui/dialog.tsx");
        const dialogZ = zOf(dialogSource);
        expect(dialogZ.length).toBeGreaterThan(0);
        for (const z of menuZ) expect(z).toBeGreaterThan(Math.max(...dialogZ));
    });

    test("above every dialog raised with its own z-index, anywhere in the app", () => {
        const raised = files(SRC).flatMap((path) => {
            const text = readFileSync(path, "utf8");
            return Array.from(
                text.matchAll(/<(?:Dialog|AlertDialog)(?:Content|Overlay)\b[^>]*?className="([^"]*)"/g),
                (m) => zOf(m[1]).map((z) => ({ path: path.slice(SRC.length + 1), z })),
            ).flat();
        });
        const atOrAbove = raised.filter(({ z }) => menuZ.some((menu) => z >= menu));
        expect(atOrAbove).toEqual([]);
    });

    test("the song comment menu doesn't lower its own layer", () => {
        const panel = read("components/modules/music/song-comments-panel.tsx");
        const menus = Array.from(panel.matchAll(/<DropdownMenuContent\b[^>]*>/g), (m) => m[0]);
        expect(menus.length).toBeGreaterThan(0);
        for (const tag of menus) expect(zOf(tag)).toEqual([]);
    });

    test("the song Comments dialog keeps the standard dialog layer", () => {
        const row = read("components/modules/music/track-row.tsx");
        const tag = /<DialogContent\b[^>]*>/.exec(row)?.[0] ?? "";
        expect(tag).not.toBe("");
        expect(zOf(tag)).toEqual([]);
    });

    test("still below the toasts", () => {
        const toastZ = Number(/fixed top-0 z-\[(\d+)\]/.exec(read("components/ui/toast.tsx"))?.[1]);
        expect(toastZ > 0 && menuZ.every((z) => z < toastZ)).toBe(true);
    });
});

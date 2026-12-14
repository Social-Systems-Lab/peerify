// Run: IS_BUILD=true bun test src/components/modules/admin/admin-links.test.ts
// Tim, 2026-12-15: links from the admin pages to user-facing pages (profiles, reviews, the photos of a
// space, links in captured emails, a claimed organisation's website) open in a new tab, so the admin
// page stays where it was, with rel="noopener noreferrer". Links to other admin pages stay in the
// same tab. This reads every <Link> and <a> in the admin pages and fails on any that doesn't.

import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";

const ROOTS = ["src/app/admin", "src/components/modules/admin"].map((dir) => join(process.cwd(), dir));
const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return files(path);
        return /\.tsx$/.test(name) && !/\.test\.tsx$/.test(name) ? [path] : [];
    });

type Anchor = { file: string; tag: string; href: string };
const anchors: Anchor[] = ROOTS.flatMap(files).flatMap((file) => {
    const source = readFileSync(file, "utf8");
    return Array.from(source.matchAll(/<(?:Link|a)\s[\s\S]*?>/g), (m) => {
        const tag = m[0];
        const href = /href=\{?[`"']?([^`"'}\s]*)/.exec(tag)?.[1] ?? "";
        return { file: relative(process.cwd(), file), tag, href };
    }).filter((a) => /\bhref=/.test(a.tag));
});

describe("admin links", () => {
    test("the admin pages have links at all (the scan works)", () => {
        expect(anchors.length > 10).toBe(true);
        expect(anchors.some((a) => a.href.startsWith("/circles/"))).toBe(true);
    });

    test("every link out of /admin opens in a new tab with rel=noopener noreferrer", () => {
        const leaving = anchors.filter((a) => !a.href.startsWith("/admin"));
        const wrong = leaving
            .filter((a) => !a.tag.includes('target="_blank"') || !a.tag.includes('rel="noopener noreferrer"'))
            .map((a) => `${a.file}: ${a.href || a.tag.slice(0, 60)}`);
        expect(wrong).toEqual([]);
    });

    test("links to other admin pages stay in the same tab", () => {
        const inside = anchors.filter((a) => a.href.startsWith("/admin"));
        expect(inside.length > 0).toBe(true);
        for (const a of inside) expect(`${a.file}: ${a.tag.includes('target="_blank"')}`).toBe(`${a.file}: false`);
    });
});

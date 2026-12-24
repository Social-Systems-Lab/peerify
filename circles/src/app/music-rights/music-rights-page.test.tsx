// Run: IS_BUILD=true bun test src/app/music-rights/music-rights-page.test.tsx
// BACKLOG 101 Part 4 (2026-12-24): the public /music-rights page, read from src/content/music-rights.md,
// and the links to it (upload form, /terms, /privacy, the site footers).

import { describe, expect, test } from "bun:test";
import fs from "fs";
import path from "path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const { default: MusicRightsPage } = await import("./page");
const { default: TermsPage } = await import("../terms/page");
const { default: PrivacyPage } = await import("../privacy/page");
const { MUSIC_RIGHTS_UPLOAD_HREF } = await import("@/lib/peerify/track-rights");

const html = renderToStaticMarkup(<MusicRightsPage />);
const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");

describe("/music-rights", () => {
    test("has the title, a Last updated date and every section", () => {
        expect(html).toContain("<h1>Your music and your rights</h1>");
        expect(text).toContain("Last updated: 24 December 2026");
        for (const heading of [
            "Your music stays yours.",
            "What you allow us to do.",
            "What we won't do.",
            "When you remove a song.",
            "If we hide a song.",
            "When sales, downloads and the tip jar open.",
            "Do you belong to a collecting society?",
            "Under 18?",
            "Is someone using your music without permission?",
        ]) {
            expect(text).toContain(heading);
        }
        expect(text).toContain("Copies in our backups are deleted within 30 days.");
    });

    test("the upload form's link lands on the 'What you can upload' heading", () => {
        const anchor = MUSIC_RIGHTS_UPLOAD_HREF.split("#")[1];
        expect(anchor).toBe("what-you-can-upload");
        expect(html).toContain(`<h2 id="${anchor}"`);
    });

    test("the table has all seven rows, and turns into one card per row on a phone", () => {
        const rows = html.match(/<tbody[^>]*>[\s\S]*<\/tbody>/)?.[0].match(/<tr /g) ?? [];
        expect(rows).toHaveLength(7);
        for (const cell of [
            "You wrote it and recorded it yourself",
            "Yes, once everyone involved has agreed",
            "Only if your contract allows it, or they agree",
            "If your covers are on YouTube, you can link to them in your profile text",
            "Only if you have permission or a licence that covers it",
            "In 2027, that means they died in 1956 or earlier and it was published in 1931 or earlier.",
            "It's AI-generated",
        ]) {
            expect(text).toContain(cell);
        }
        expect(html).toContain('<thead class="hidden sm:table-header-group">');
        expect(/<td class="block [^"]*sm:table-cell/.test(html)).toBe(true);
    });

    test("the email address is a mailto link", () => {
        expect(html).toContain('href="mailto:hello@peerify.net"');
    });

    test("every line of the markdown is on the page (nothing dropped by the renderer)", () => {
        const markdown = fs.readFileSync(path.join(process.cwd(), "src/content/music-rights.md"), "utf8");
        const plain = (s: string) =>
            s
                .replace(/\*\*/g, "")
                .replace(/^#+ |^- |^\| ?/gm, "")
                .replace(/ ?\| ?/g, " ")
                .replace(/\s+/g, " ")
                .trim();
        const lines = markdown.split("\n").filter((line) => line.trim() && !/^\| ?---/.test(line));
        for (const line of lines) expect(text).toContain(plain(line));
    });
});

describe("links to /music-rights", () => {
    test("under /terms and /privacy, without changing their texts", () => {
        for (const page of [<TermsPage key="t" />, <PrivacyPage key="p" />]) {
            expect(renderToStaticMarkup(page)).toContain('href="/music-rights"');
        }
        expect(renderToStaticMarkup(<TermsPage />)).toContain("Peerify Terms of Service");
        expect(html).toContain('href="/terms"');
        expect(html).toContain('href="/privacy"');
        expect(/<nav[\s\S]*href="\/music-rights"/.test(html)).toBe(false);
    });

    test("in the site footers next to Privacy and Terms", () => {
        for (const file of [
            "src/components/pages/peerify-footer.tsx",
            "src/components/pages/public-donations-page.tsx",
        ]) {
            const source = fs.readFileSync(path.join(process.cwd(), file), "utf8");
            expect(
                /href="\/terms">Terms<\/(Link|a)>\s*<(Link|a) href="\/music-rights">Music rights</.test(source),
            ).toBe(true);
        }
    });

    test("standalone builds ship the page's markdown", () => {
        const config = fs.readFileSync(path.join(process.cwd(), "next.config.mjs"), "utf8");
        expect(config).toContain('"/music-rights": ["./src/content/music-rights.md"]');
    });
});

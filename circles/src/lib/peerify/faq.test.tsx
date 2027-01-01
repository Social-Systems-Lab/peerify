// Run: IS_BUILD=true bun test src/lib/peerify/faq.test.tsx
// Peerify questions and answers (2026-12-30): one data file (faq.ts) for /faq and the landing page.
// The wording must match Tim's approved text word for word: __fixtures__/peerify-faq.md is a copy of it.

import { describe, expect, test } from "bun:test";
import fs from "fs";
import path from "path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FAQ_GROUPS, FAQ_ITEMS, LANDING_FAQ, getLandingFaq } from "./faq";
import FaqAnswer from "@/components/pages/faq-answer";
import { CONTACT_DIALOG_HASH } from "@/components/pages/contact/peerify-contact-dialog";

const { default: FaqPage, metadata } = await import("@/app/faq/page");

const fixture = fs.readFileSync(path.join(process.cwd(), "src/lib/peerify/__fixtures__/peerify-faq.md"), "utf8");
const source = (file: string) => fs.readFileSync(path.join(process.cwd(), "src", file), "utf8");

// The data written back out as the approved markdown: a blank line between blocks, and each answer on
// the line straight under its question.
const rebuilt = [
    fixture.split("\n")[0],
    ...FAQ_GROUPS.flatMap((group) => [
        `## ${group.title}`,
        ...group.items.map((item) => `### ${item.question}\n${item.answer}`),
    ]),
].join("\n\n");

describe("FAQ data", () => {
    test("matches the approved text word for word (headings, questions, answers, links, curly quotes)", () => {
        expect(fixture.split("\n")[0]).toBe("# Questions and answers");
        expect(rebuilt).toBe(fixture.trimEnd());
        expect(fixture).toContain("What does “for humans only” mean?");
        expect(fixture).toContain("[hello@peerify.net](mailto:hello@peerify.net)");
        expect(fixture).toContain("[makes no claim on the music you upload](/music-rights)");
        expect(fixture).toContain("[get in touch](/#get-in-touch)");
    });

    test("4 groups, 24 questions, unique anchor-safe ids", () => {
        expect(FAQ_GROUPS.map((group) => group.title)).toEqual([
            "The basics",
            "For fans and hosts",
            "For artists",
            "Who runs Peerify, and where the money goes",
        ]);
        expect(FAQ_ITEMS).toHaveLength(24);
        // "How can I help?" (2027-01-01) is the last of the basics.
        expect(FAQ_GROUPS[0].items.at(-1)?.question).toBe("How can I help?");
        const ids = [...FAQ_GROUPS.map((group) => group.id), ...FAQ_ITEMS.map((item) => item.id)];
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)).toBe(true);
    });

    test("the landing page's six exist, in order, with the artist wording on the fifth", () => {
        expect(LANDING_FAQ).toHaveLength(6);
        expect(getLandingFaq().map((item) => item.question)).toEqual([
            "What is Peerify?",
            "If joining is free, how is Peerify funded?",
            "What happens when I pledge?",
            "How do you protect my privacy and safety?",
            "I’m an artist. How much do I keep?",
            "How can I help?",
        ]);
        // The override is for the landing page only: /faq keeps the original question.
        expect(FAQ_ITEMS.find((item) => item.id === "how-much-do-i-keep")?.question).toBe("How much do I keep?");
        // "How do I buy a ticket?" left the landing page (2027-01-01) but stays on /faq.
        expect(LANDING_FAQ.some((entry) => entry.id === "how-do-i-buy-a-ticket")).toBe(false);
        expect(FAQ_ITEMS.some((item) => item.id === "how-do-i-buy-a-ticket")).toBe(true);
        // "What does it cost?" left it too (2027-01-01), and also stays on /faq.
        expect(LANDING_FAQ.some((entry) => entry.id === "what-does-it-cost")).toBe(false);
        expect(FAQ_ITEMS.some((item) => item.id === "what-does-it-cost")).toBe(true);
        for (const item of getLandingFaq()) {
            expect(item.answer).toBe(FAQ_ITEMS.find((entry) => entry.id === item.id)!.answer);
        }
    });
});

describe("FaqAnswer", () => {
    test("a blank line splits an answer into paragraphs", () => {
        const html = renderToStaticMarkup(<FaqAnswer text={"One.\n\nTwo."} />);
        expect(html).toBe("<p>One.</p><p>Two.</p>");
    });

    test("a link with a #hash is a plain <a> (hashchange on the landing page, a page load from /faq)", () => {
        const html = renderToStaticMarkup(<FaqAnswer text="Or [get in touch](/#get-in-touch)." linkClassName="x" />);
        expect(html).toBe('<p>Or <a href="/#get-in-touch" class="x">get in touch</a>.</p>');
    });

    test("an email in <…> becomes a mailto link, shown as written; the rest stays text", () => {
        const html = renderToStaticMarkup(<FaqAnswer text="Write to us at <hello@peerify.net>." linkClassName="x" />);
        expect(html).toBe('<p>Write to us at <a href="mailto:hello@peerify.net" class="x">hello@peerify.net</a>.</p>');
    });

    test("[text](/path) becomes a link; HTML in the text is never HTML", () => {
        const html = renderToStaticMarkup(<FaqAnswer text="See [your rights](/music-rights). <b>no</b>" />);
        expect(html).toContain('<a href="/music-rights">your rights</a>');
        expect(html).not.toContain("<b>");
    });
});

describe("/faq", () => {
    const html = renderToStaticMarkup(<FaqPage />);

    test("title and description", () => {
        expect(metadata.title).toBe("Questions and answers");
        expect(typeof metadata.description).toBe("string");
    });

    test("heading, four group subheadings, all 24 questions with anchors, every answer visible", () => {
        expect(html).toContain("<h1>Questions and answers</h1>");
        for (const group of FAQ_GROUPS) expect(html).toContain(`<h2 id="${group.id}"`);
        expect(html.match(/<h3 /g)).toHaveLength(24);
        for (const item of FAQ_ITEMS) expect(html).toContain(`<h3 id="${item.id}"`);
        expect(html).not.toContain("<details");
        expect(html.match(/href="mailto:hello@peerify.net"/g)).toHaveLength(2);
        expect(html).toContain('href="/music-rights"');
        expect(html).toContain('href="/#get-in-touch"');
    });
});

describe("landing page and footer", () => {
    test("Questions and answers section before the join section, closed <details>, See all questions", () => {
        const page = source("components/pages/peerify-landing-page.tsx");
        const faq = page.indexOf('className={"faqSection reveal"}');
        const cta = page.indexOf('className={"cta-section reveal"}');
        expect(faq).toBeGreaterThan(-1);
        expect(cta).toBeGreaterThan(faq);
        expect(page).toContain("Questions and answers</h2>");
        expect(page).toContain('<details key={item.id} className={"faqItem"}>');
        expect(/<details[^>]*\sopen/.test(page)).toBe(false);
        expect(page).toContain('<Link href="/faq" className={"faqAllLink"}>See all questions</Link>');
    });

    test("rows at least 44px, a focus ring, and a marker that changes shape", () => {
        const css = source("components/pages/peerify-landing-page.css");
        const minHeight = Number(/\.peerify-home \.faqQuestion \{[^}]*min-height: (\d+)px/.exec(css)?.[1]);
        expect(minHeight).toBeGreaterThan(43);
        expect(css).toContain(".peerify-home .faqQuestion:focus-visible { outline:");
        expect(/\.faqQuestion::after \{[^}]*content: "\+"/.test(css)).toBe(true);
        expect(css).toContain('.peerify-home .faqItem[open] > .faqQuestion::after { content: "\\2212"; }');
    });

    test("\"get in touch\" opens the landing page's Get in touch form: the link's #hash is the one it opens on", () => {
        expect(CONTACT_DIALOG_HASH).toBe("get-in-touch");
        const help = FAQ_ITEMS.find((item) => item.id === "how-can-i-help")!;
        expect(help.answer).toContain(`[get in touch](/#${CONTACT_DIALOG_HASH})`);
        expect(source("components/pages/peerify-landing-page.tsx")).toContain("openOnHash={CONTACT_DIALOG_HASH}");
    });

    test("the footer year is worked out when the page is shown, not written in", () => {
        const footer = source("components/pages/peerify-footer.tsx");
        expect(footer).toContain("&copy; {new Date().getFullYear()} Peerify");
        expect(/&copy;\s*20\d\d/.test(footer)).toBe(false);
    });

    test("the footer links to /faq", () => {
        expect(source("components/pages/peerify-footer.tsx")).toContain('<Link href="/faq">FAQ</Link>');
    });
});

// Run: IS_BUILD=true bun test src/components/modules/music/artist-comment-response.test.tsx
// What the artist's answer under a song comment looks like (2026-12-13). Everyone sees the reactions
// ("❤️ 🔥 from <Artist>") and the reply with the artist's name and picture. Only the artist's admins get
// the reaction buttons, "Reply as <Artist>", and Edit / Delete on the reply. Song comments have no
// "Quote & reply" any more.

import { describe, expect, test } from "bun:test";
import React from "react";
import { readFileSync } from "fs";
import { join } from "path";
import { renderToStaticMarkup } from "react-dom/server";

const { ArtistCommentResponse } = await import("./artist-comment-response");

const artist = { _id: "6520000000000000000000c1", handle: "an-artist", name: "An Artist" } as any;
const base = {
    _id: "6520000000000000000000d1",
    trackId: "6520000000000000000000a1",
    parentCommentId: null,
    content: "great song",
    createdBy: "did:test:fan",
    createdAt: new Date("2026-12-13T10:00:00Z"),
    reactions: {},
    replies: 0,
    author: { name: "Fan", handle: "fan" },
} as any;
const answered = {
    ...base,
    artistReply: { content: "thank you <b>so</b> much", createdAt: new Date("2026-12-13T11:00:00Z") },
    artistReactions: ["fire", "heart"],
};

const render = (comment: any, canRespond: boolean) =>
    renderToStaticMarkup(
        <ArtistCommentResponse comment={comment} artist={artist} canRespond={canRespond} onChange={() => undefined} />,
    );

describe("what fans see", () => {
    const html = render(answered, false);

    test("the reactions, in a fixed order, from the artist", () => {
        expect(html).toContain("❤️ 🔥");
        expect(html).toContain('from <span class="font-medium">An Artist</span>');
    });

    test("the reply as plain text, with the artist's name", () => {
        expect(html).toContain("An Artist");
        expect(html).toContain("thank you &lt;b&gt;so&lt;/b&gt; much");
    });

    test("no buttons", () => {
        expect(html).not.toContain("<button");
        expect(html).not.toContain("Reply as");
    });

    test("nothing at all under an unanswered comment", () => {
        expect(render(base, false)).toBe("");
    });
});

describe("what the artist's admins see", () => {
    test("four reaction buttons, pressed for the ones on, and Reply as <Artist>", () => {
        const html = render({ ...base, artistReactions: ["pray"] }, true);
        expect((html.match(/aria-pressed/g) ?? []).length).toBe(4);
        expect(html).toContain('aria-pressed="true" aria-label="Thanks as An Artist"');
        expect(html).toContain('aria-pressed="false" aria-label="Love as An Artist"');
        expect(html).toContain(">Reply as An Artist</button>");
    });

    test("Reply as <Artist> is an outlined button, as tall as the reaction buttons", () => {
        const html = render(base, true);
        const reply = /<button[^>]*>Reply as An Artist<\/button>/.exec(html)?.[0] ?? "";
        const reaction = /<button[^>]*aria-label="Love as An Artist"[^>]*>/.exec(html)?.[0] ?? "";
        // Brand green (the Post button's), at full strength: not grey, not the faded disabled look.
        expect(reply).toContain("border-[hsl(var(--button-primary))]");
        expect(reply).toContain("text-[hsl(var(--button-primary))]");
        expect(reply).not.toContain("gray");
        expect(reply).not.toContain("opacity");
        expect(reply).toContain("rounded-full");
        expect(reply).not.toContain("hover:underline");
        expect(reply.includes(" h-9 ") && reaction.includes(" h-9 ")).toBe(true);
    });

    test("with a reply: Edit and Delete, no second Reply", () => {
        const html = render(answered, true);
        expect(html).toContain(">Edit<");
        expect(html).toContain(">Delete<");
        expect(html).not.toContain("Reply as");
        for (const button of html.match(/<button[^>]*>/g) ?? []) expect(button).toContain("h-9");
    });

    test("tap targets are at least 36px high (h-9)", () => {
        const html = render(base, true);
        const buttons = html.match(/<button[^>]*>/g) ?? [];
        expect(buttons.length).toBe(5);
        for (const button of buttons) expect(button).toContain("h-9");
    });
});

test("song comments have no Quote & reply", () => {
    const source = readFileSync(join(process.cwd(), "src/components/modules/music/song-comments-panel.tsx"), "utf8");
    expect(source).not.toContain("Quote");
    expect(source).not.toContain("quotedCommentId");
});

// Run: IS_BUILD=true bun test src/components/onboarding/pilot/songs-step.test.tsx
// Item 72 (2026-12-14): the onboarding songs step keeps its "up to three" nudge, but the hard cap is
// the shared song limit, 12 (Tim's answer 9): the upload form stays after 3 songs and goes at 12.

import { describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({ ...realNavigation, useRouter: () => ({ refresh: () => undefined }) }));

const { SongsStep } = await import("./frames/artist/songs-step");

const songs = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `id-${i}`, title: `Song ${i + 1}` }));
const render = (count: number) =>
    renderToStaticMarkup(
        <SongsStep circleId="c1" tracks={songs(count)} onContinue={() => undefined} onSkip={() => undefined} />,
    );

describe("onboarding songs step", () => {
    test("after 3 songs the upload form is still there", () => {
        const html = render(3);
        expect(html).toContain("Upload track");
        expect(html).toContain("3 songs added. Your first three are featured on");
        expect(html).toContain("you can have up to 12");
        expect(html).not.toContain("max of");
    });

    test("one song: singular", () => {
        expect(render(1)).toContain("1 song added.");
    });

    test("at 12 songs: the limit, no upload form", () => {
        const html = render(12);
        expect(html).toContain("You&#x27;ve added the max of 12");
        expect(html).not.toContain("Upload track");
    });

    test("the titles are listed", () => {
        expect(render(2)).toContain("Song 2");
    });
});

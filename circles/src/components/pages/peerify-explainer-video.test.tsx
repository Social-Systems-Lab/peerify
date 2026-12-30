// Run: IS_BUILD=true bun test src/components/pages/peerify-explainer-video.test.tsx
// Landing page explainer video: self-hosted, nothing downloaded before play, no autoplay or loop,
// and a real, labelled play button over the poster until the first play.

import { describe, expect, test } from "bun:test";
import React from "react";
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { renderToStaticMarkup } from "react-dom/server";
import PeerifyExplainerVideo, { EXPLAINER_POSTER_SRC, EXPLAINER_VIDEO_SRC } from "./peerify-explainer-video";

const html = renderToStaticMarkup(<PeerifyExplainerVideo />);
const videoTag = /<video[^>]*>/.exec(html)?.[0] ?? "";
const source = (path: string) => readFileSync(join(process.cwd(), "src", path), "utf8");

describe("landing page explainer video", () => {
    test("native player: inline, preload none, poster, label", () => {
        expect(videoTag).toContain(`src="${EXPLAINER_VIDEO_SRC}"`);
        expect(videoTag).toContain(`poster="${EXPLAINER_POSTER_SRC}"`);
        expect(videoTag).toContain('preload="none"');
        expect(videoTag).toContain("playsInline");
        expect(videoTag).toContain('aria-label="Peerify explainer video, 1 minute 43 seconds, with captions"');
    });

    test("no autoplay, no loop", () => {
        expect(videoTag).not.toContain("autoPlay");
        expect(videoTag).not.toContain("autoplay");
        expect(videoTag).not.toContain("loop");
    });

    test("before the first play: no native controls, so our button is the only play button", () => {
        expect(videoTag).not.toContain("controls");
        // ...and they come in once our button has been pressed.
        expect(source("components/pages/peerify-explainer-video.tsx")).toContain("controls={started}");
    });

    test("before the first play: a real, labelled play button", () => {
        expect(html).toContain('<button type="button" class="videoPlay" aria-label="Play the Peerify video">');
    });

    test("versioned files exist in public/peerify", () => {
        for (const src of [EXPLAINER_VIDEO_SRC, EXPLAINER_POSTER_SRC]) {
            expect(src).toContain("-v1.");
            expect(existsSync(join(process.cwd(), "public", src))).toBe(true);
        }
    });

    test("sits directly below the hero, before the idea section", () => {
        const page = source("components/pages/peerify-landing-page.tsx");
        const hero = page.indexOf('className={"hero"}');
        const video = page.indexOf("<PeerifyExplainerVideo />");
        const idea = page.indexOf('className={"ideaSection reveal"}');
        expect(hero).toBeGreaterThan(-1);
        expect(video).toBeGreaterThan(hero);
        expect(idea).toBeGreaterThan(video);
    });

    test("space is reserved with aspect-ratio", () => {
        expect(
            /\.peerify-home \.videoFrame \{[^}]*aspect-ratio: 16 \/ 9;/.test(
                source("components/pages/peerify-landing-page.css"),
            ),
        ).toBe(true);
    });
});

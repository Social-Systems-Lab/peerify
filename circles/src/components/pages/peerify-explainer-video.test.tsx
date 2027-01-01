// Run: IS_BUILD=true bun test src/components/pages/peerify-explainer-video.test.tsx
// Landing page explainer video: self-hosted, nothing downloaded before play, no autoplay or loop,
// a real, labelled play button over the poster until the first play, and "Join for free" /
// "Watch again" when it ends.

import { describe, expect, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { renderToStaticMarkup } from "react-dom/server";
import PeerifyExplainerVideo, { EXPLAINER_POSTER_SRC, EXPLAINER_VIDEO_SRC } from "./peerify-explainer-video";

const html = renderToStaticMarkup(<PeerifyExplainerVideo signUpHref="/signup/pilot" />);
const videoTag = /<video[^>]*>/.exec(html)?.[0] ?? "";
const source = (path: string) => readFileSync(join(process.cwd(), "src", path), "utf8");

// A DOM for the end-of-video tests (same set-up as password-input.test.tsx).
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/",
    pretendToBeVisual: true,
});
const g = globalThis as any;
for (const key of Object.getOwnPropertyNames(dom.window)) {
    if (!(key in g)) {
        try {
            g[key] = (dom.window as any)[key];
        } catch {
            // not needed here
        }
    }
}
g.window = dom.window;
g.document = dom.window.document;
g.IS_REACT_ACT_ENVIRONMENT = true;

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");

// jsdom has no media playback: play/load/currentTime are stubbed and counted, and media events are
// fired by hand. currentTime starts at the end (1:44).
async function mount(props: { signUpHref?: string }) {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<PeerifyExplainerVideo {...props} />));
    const video = container.querySelector("video") as HTMLVideoElement & Record<string, unknown>;
    const calls = { play: 0, load: 0 };
    let time = 104.55;
    video.play = () => {
        calls.play++;
        return Promise.resolve();
    };
    video.load = () => {
        calls.load++;
    };
    Object.defineProperty(video, "currentTime", {
        configurable: true,
        get: () => time,
        set: (value: number) => {
            time = value;
        },
    });
    const fire = (type: string) => act(async () => void video.dispatchEvent(new dom.window.Event(type)));
    const endBox = () => container.querySelector(".videoEnd");
    const join = () => container.querySelector("a.videoEndJoin") as HTMLAnchorElement | null;
    const replay = () => container.querySelector("button.videoEndReplay") as HTMLButtonElement | null;
    // Our play button, then the browser's own play and ended events.
    const playToEnd = async () => {
        const playButton = container.querySelector("button.videoPlay") as HTMLButtonElement | null;
        if (playButton) await act(async () => playButton.click());
        await fire("play");
        await fire("ended");
    };
    const unmount = () => act(async () => root.unmount());
    return { container, video, calls, fire, endBox, join, replay, playToEnd, getTime: () => time, unmount };
}

describe("landing page explainer video", () => {
    test("native player: inline, preload none, poster, label", () => {
        expect(videoTag).toContain(`src="${EXPLAINER_VIDEO_SRC}"`);
        expect(videoTag).toContain(`poster="${EXPLAINER_POSTER_SRC}"`);
        expect(videoTag).toContain('preload="none"');
        expect(videoTag).toContain("playsInline");
        expect(videoTag).toContain('aria-label="Peerify explainer video, 1 minute 45 seconds, with captions"');
    });

    test("no autoplay, no loop", () => {
        expect(videoTag).not.toContain("autoPlay");
        expect(videoTag).not.toContain("autoplay");
        expect(videoTag).not.toContain("loop");
    });

    test("before the first play: no native controls, so our button is the only play button", () => {
        expect(videoTag).not.toContain("controls");
    });

    test("before the first play: a real, labelled play button", () => {
        expect(html).toContain('<button type="button" class="videoPlay" aria-label="Play the Peerify video">');
    });

    test("v5 files exist in public/peerify, and the v4 files are kept for cached pages", () => {
        for (const src of [EXPLAINER_VIDEO_SRC, EXPLAINER_POSTER_SRC]) {
            expect(src).toContain("-v5.");
            expect(existsSync(join(process.cwd(), "public", src))).toBe(true);
        }
        for (const file of ["peerify-explainer-v4.mp4", "peerify-explainer-poster-v4.jpg"]) {
            expect(existsSync(join(process.cwd(), "public", "peerify", file))).toBe(true);
        }
    });

    test("sits directly below the hero, before the idea section", () => {
        const page = source("components/pages/peerify-landing-page.tsx");
        const hero = page.indexOf('className={"hero"}');
        const video = page.indexOf("<PeerifyExplainerVideo");
        const idea = page.indexOf('className={"ideaSection reveal"}');
        expect(hero).toBeGreaterThan(-1);
        expect(video).toBeGreaterThan(hero);
        expect(idea).toBeGreaterThan(video);
    });

    test('heading "How it works"; the steps section below is labelled "Step by step", so the words appear once', () => {
        const page = source("components/pages/peerify-landing-page.tsx");
        expect(page).toContain('<h2 className={"serif videoHeading"}>How it works</h2>');
        expect(page).toContain('<p className={"sLabel"}>Step by step</p>');
        expect(page).not.toContain("See how it works");
        expect(page.match(/>How it works</g)).toHaveLength(1);
    });

    test("space is reserved with aspect-ratio", () => {
        expect(
            /\.peerify-home \.videoFrame \{[^}]*aspect-ratio: 16 \/ 9;/.test(
                source("components/pages/peerify-landing-page.css"),
            ),
        ).toBe(true);
    });
});

describe("explainer video: end buttons", () => {
    test("absent before the end, also while playing", async () => {
        const v = await mount({ signUpHref: "/signup/pilot" });
        expect(html).not.toContain("videoEnd");
        expect(v.endBox()).toBe(null);
        await act(async () => (v.container.querySelector("button.videoPlay") as HTMLButtonElement).click());
        await v.fire("play");
        expect(v.endBox()).toBe(null);
        expect(v.video.hasAttribute("controls")).toBe(true);
        await v.unmount();
    });

    test("on ended: Join for free (a real link to sign-up) and Watch again; native controls hidden", async () => {
        const v = await mount({ signUpHref: "/signup/pilot" });
        await v.playToEnd();
        expect(v.endBox()).not.toBe(null);
        expect(v.join()?.tagName).toBe("A");
        expect(v.join()?.getAttribute("href")).toBe("/signup/pilot");
        expect(v.join()?.textContent).toBe("Join for free");
        expect(v.replay()?.textContent).toBe("Watch again");
        expect(v.replay()?.type).toBe("button");
        expect(v.video.hasAttribute("controls")).toBe(false);
        // The last picture stays: same src, no load() (which would bring the poster back).
        expect(v.video.getAttribute("src")).toBe(EXPLAINER_VIDEO_SRC);
        expect(v.calls.load).toBe(0);
        // Focus is not moved to the end buttons.
        expect(document.activeElement === v.join() || document.activeElement === v.replay()).toBe(false);
        await v.unmount();
    });

    test("Join for free uses the page's sign-up route (the hero's Join Peerify), not a new one", () => {
        const page = source("components/pages/peerify-landing-page.tsx");
        expect(page).toContain('const SIGN_UP_HREF = "/signup/pilot"');
        expect(page).toContain('<Link href={SIGN_UP_HREF} className={"btnGhost"}>Join Peerify</Link>');
        expect(page).toContain("<PeerifyExplainerVideo signUpHref={user ? undefined : SIGN_UP_HREF} />");
    });

    test("logged in (no sign-up link passed): only Watch again", async () => {
        const v = await mount({});
        await v.playToEnd();
        expect(v.join()).toBe(null);
        expect(v.container.querySelectorAll(".videoEnd a").length).toBe(0);
        expect(v.replay()?.textContent).toBe("Watch again");
        await v.unmount();
    });

    test("Watch again: restarts from the beginning, hides the end buttons, brings the controls back", async () => {
        const v = await mount({ signUpHref: "/signup/pilot" });
        await v.playToEnd();
        const playsBefore = v.calls.play;
        await act(async () => v.replay()!.click());
        expect(v.getTime()).toBe(0);
        expect(v.calls.play).toBe(playsBefore + 1);
        expect(v.endBox()).toBe(null);
        expect(v.video.hasAttribute("controls")).toBe(true);
        expect(v.calls.load).toBe(0);
        await v.unmount();
    });

    test("hidden again when the video plays (a media key, say)", async () => {
        const v = await mount({ signUpHref: "/signup/pilot" });
        await v.playToEnd();
        await v.fire("play");
        expect(v.endBox()).toBe(null);
        expect(v.video.hasAttribute("controls")).toBe(true);
        await v.unmount();
    });

    test("hidden again when the video is moved back", async () => {
        const v = await mount({ signUpHref: "/signup/pilot" });
        await v.playToEnd();
        v.video.currentTime = 60;
        await v.fire("seeking");
        expect(v.endBox()).toBe(null);
        expect(v.video.hasAttribute("controls")).toBe(true);
        await v.unmount();
    });

    test("fullscreen at the end: leaves it (standard and iPhone Safari), quietly when refused", async () => {
        const v = await mount({ signUpHref: "/signup/pilot" });
        const doc = document as any;
        let exits = 0;
        let webkitExits = 0;
        Object.defineProperty(doc, "fullscreenElement", { configurable: true, get: () => v.video });
        doc.exitFullscreen = () => {
            exits++;
            return Promise.reject(new Error("refused"));
        };
        v.video.webkitDisplayingFullscreen = true;
        v.video.webkitExitFullscreen = () => {
            webkitExits++;
            throw new Error("not allowed");
        };
        const errors: unknown[] = [];
        const consoleError = console.error;
        console.error = (...args: unknown[]) => void errors.push(args);
        try {
            await v.playToEnd();
            await act(async () => await new Promise((resolve) => setTimeout(resolve, 0)));
        } finally {
            console.error = consoleError;
            delete doc.fullscreenElement;
            delete doc.exitFullscreen;
        }
        expect(exits).toBe(1);
        expect(webkitExits).toBe(1);
        expect(errors.length).toBe(0);
        expect(v.endBox()).not.toBe(null);
        await v.unmount();
    });

    test("no fullscreen API at all: ends normally", async () => {
        const v = await mount({ signUpHref: "/signup/pilot" });
        await v.playToEnd();
        expect(v.endBox()).not.toBe(null);
        await v.unmount();
    });

    test("styles: over the band under the address on wide screens, under the video on narrow, focus ring", () => {
        const css = source("components/pages/peerify-landing-page.css");
        expect(/\.peerify-home \.videoEnd \{[^}]*position: absolute;[^}]*top: 78%;[^}]*bottom: 0;/.test(css)).toBe(
            true,
        );
        expect(/\.peerify-home \.videoEnd \{ position: static;/.test(css)).toBe(true);
        expect(/\.peerify-home \.videoEndJoin \{[^}]*background: #FF811C;[^}]*color: #111;/.test(css)).toBe(true);
        expect(css).toContain(".peerify-home .videoEndReplay:focus-visible {");
        expect(
            /\.peerify-home \.videoEndJoin,\n\.peerify-home \.videoEndReplay \{[^}]*min-height: 44px;/.test(css),
        ).toBe(true);
    });
});

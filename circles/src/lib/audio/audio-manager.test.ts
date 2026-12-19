// Run: IS_BUILD=true bun test src/lib/audio/audio-manager.test.ts
// BACKLOG 76 (docs/AUDIO_FADE_PLAN.md, Tim's decisions of 11 December 2026): when a song replaces
// another, the old one fades out over 1.5 s and pauses, then the new one (silent until then) goes back
// to where it started and fades in over 0.5 s. Strict order, no overlap. A pause from the person is
// instant; a third tap during a fade drops the waiting song; a suspended AudioContext means no
// connection, an instant switch and never a silent song; the scroll-away and close fades still work;
// nothing ever calls play() on a song the person didn't start. Fake <audio> elements, a fake
// AudioContext and a fake clock.

import { beforeEach, describe, expect, test } from "bun:test";

// ---- fake clock (setTimeout and Date.now) ----
let clock = 0;
let timers: { at: number; fn: () => void; id: number }[] = [];
let nextId = 1;
const advance = (ms: number) => {
    const end = clock + ms;
    for (;;) {
        timers.sort((a, b) => a.at - b.at);
        const next = timers[0];
        if (!next || next.at > end) break;
        timers.shift();
        clock = next.at;
        context.currentTime = clock / 1000;
        next.fn();
    }
    clock = end;
    context.currentTime = clock / 1000;
};

// ---- fake Web Audio ----
class FakeParam {
    value = 1;
    ramps: { to: number; at: number; from: number }[] = [];
    setValueAtTime(v: number) {
        this.value = v;
    }
    linearRampToValueAtTime(to: number, at: number) {
        this.ramps.push({ to, at, from: this.value });
    }
    cancelScheduledValues() {}
}
class FakeGain {
    gain = new FakeParam();
    constructor(public context: FakeContext) {}
    connect() {}
}
class FakeContext {
    state: "running" | "suspended" = "running";
    currentTime = 0;
    destination = {};
    connected: FakeAudio[] = [];
    createMediaElementSource(el: FakeAudio) {
        if (el.connected) throw new Error("already connected");
        el.connected = true;
        this.connected.push(el);
        return { connect() {} };
    }
    createGain() {
        return new FakeGain(this);
    }
    resume() {
        return Promise.resolve();
    }
}
let context = new FakeContext();

// ---- fake <audio> ----
let playCalls: string[] = [];
class FakeAudio extends EventTarget {
    paused = true;
    ended = false;
    currentTime = 0;
    readyState = 4;
    volume = 1;
    connected = false;
    src: string;
    currentSrc: string;
    constructor(
        public name: string,
        src = "/api/peerify/audio?t=abc",
    ) {
        super();
        this.src = src;
        this.currentSrc = src;
    }
    // The person's tap (the player calls play()): recorded so tests can check nobody else calls it.
    tap() {
        playCalls.push(this.name);
        this.paused = false;
        this.dispatchEvent(new Event("play"));
    }
    play() {
        throw new Error(`play() called on ${this.name} by the manager`);
    }
    pause() {
        if (this.paused) return;
        this.paused = true;
        this.dispatchEvent(new Event("pause"));
    }
}

(globalThis as any).location = { href: "https://peerify.test/circles/x", origin: "https://peerify.test" };
(globalThis as any).navigator = { userAgent: "Mozilla/5.0 (X11; Linux x86_64)", platform: "Linux", maxTouchPoints: 0 };
(globalThis as any).window = globalThis;
(globalThis as any).AudioContext = function () {
    return context;
};
(globalThis as any).document = { addEventListener() {} };

const graph = await import("./audio-graph");
const manager = await import("./audio-manager");
const fade = await import("./fade");
const { SONG_FADE_IN_MS, SONG_FADE_OUT_MS, existingGainFor, getSharedAudioContext, resetAudioGraphForTests } = graph;
const { registerAudioElement, resetAudioManagerForTests, isWaitingForFade, SONG_FADE_WAIT_EVENT } = manager;

const gainOf = (el: FakeAudio) => existingGainFor(el as any) as unknown as FakeGain;
const lastRamp = (el: FakeAudio) => gainOf(el).gain.ramps.at(-1);
const register = (el: FakeAudio, id = el.name) => registerAudioElement(id, el as any);

beforeEach(() => {
    clock = 0;
    timers = [];
    playCalls = [];
    (globalThis as any).setTimeout = (fn: () => void, ms = 0) => {
        const id = nextId++;
        timers.push({ at: clock + ms, fn, id });
        return id;
    };
    (globalThis as any).clearTimeout = (id: number) => {
        timers = timers.filter((t) => t.id !== id);
    };
    Date.now = () => clock;
    context = new FakeContext();
    resetAudioGraphForTests(null);
    resetAudioManagerForTests();
    getSharedAudioContext(); // the document-level unlock in the first tap
});

describe("the plan's numbers (Tim's decision 1)", () => {
    test("1.5 s out, 0.5 s in", () => {
        expect(SONG_FADE_OUT_MS).toBe(1500);
        expect(SONG_FADE_IN_MS).toBe(500);
        expect(graph.SONG_FADES_ENABLED).toBe(true);
    });
});

describe("song A → song B", () => {
    test("the first song plays at full level, through the graph", () => {
        const a = new FakeAudio("a");
        register(a);
        a.tap();
        expect(a.connected).toBe(true);
        expect(gainOf(a).gain.value).toBe(1);
    });

    test("A fades out over 1.5 s and pauses; B is silent until then, then fades in over 0.5 s", () => {
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        register(a);
        register(b);
        a.tap();
        b.tap();
        expect(a.paused).toBe(false);
        expect(lastRamp(a)).toEqual({ to: 0, at: 1.5, from: 1 });
        expect(gainOf(b).gain.value).toBe(0);
        expect(isWaitingForFade(b as any)).toBe(true);
        b.currentTime = 1.4; // it played on silently meanwhile
        advance(1499);
        expect(a.paused).toBe(false);
        expect(gainOf(b).gain.ramps.length).toBe(0);
        advance(1);
        expect(a.paused).toBe(true);
        advance(30);
        expect(b.currentTime).toBe(0); // back to 0:00
        const ramp = lastRamp(b)!;
        expect(ramp.to).toBe(1);
        expect(ramp.from).toBe(0);
        // Starts the moment A's fade ends (1.5 s) and lasts 0.5 s.
        expect(Math.round(ramp.at * 1000)).toBe(SONG_FADE_OUT_MS + SONG_FADE_IN_MS);
        expect(isWaitingForFade(b as any)).toBe(false);
        expect(playCalls).toEqual(["a", "b"]);
    });

    test("a resumed song goes back to where it was resumed, not 0:00", () => {
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        register(a);
        register(b);
        a.tap();
        b.currentTime = 42;
        b.tap();
        b.currentTime = 43.5;
        advance(1600);
        expect(b.currentTime).toBe(42);
    });

    test("a slow load: B fades in as soon as it can play", () => {
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        register(a);
        register(b);
        a.tap();
        b.readyState = 1;
        b.tap();
        advance(3000);
        expect(a.paused).toBe(true);
        expect(gainOf(b).gain.ramps.length).toBe(0);
        expect(gainOf(b).gain.value).toBe(0);
        b.readyState = 4;
        b.dispatchEvent(new Event("canplay"));
        expect(lastRamp(b)?.to).toBe(1);
    });

    test("the waiting song tells its player (loading, then not)", () => {
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        register(a);
        register(b);
        const seen: boolean[] = [];
        b.addEventListener(SONG_FADE_WAIT_EVENT, (e) => seen.push((e as CustomEvent).detail.waiting));
        a.tap();
        b.tap();
        advance(1600);
        expect(seen).toEqual([true, false]);
    });
});

describe("pauses and third taps", () => {
    test("the person pausing the fading song: instant, and B starts at once", () => {
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        register(a);
        register(b);
        a.tap();
        b.tap();
        advance(300);
        a.pause();
        expect(a.paused).toBe(true);
        expect(lastRamp(b)?.to).toBe(1);
    });

    test("the person pausing the waiting song: instant, and it's no longer queued", () => {
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        register(a);
        register(b);
        a.tap();
        b.tap();
        b.pause();
        expect(b.paused).toBe(true);
        expect(isWaitingForFade(b as any)).toBe(false);
        advance(2000);
        expect(a.paused).toBe(true); // the replaced song still finishes its fade
        expect(gainOf(b).gain.ramps.length).toBe(0);
    });

    test("a pause on a playing song with nothing else going on: straight through", () => {
        const a = new FakeAudio("a");
        register(a);
        a.tap();
        a.pause();
        expect(a.paused).toBe(true);
        expect(gainOf(a).gain.ramps.length).toBe(0);
    });

    test("a third tap during a fade: A carries on fading, B is dropped, C waits for A", () => {
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        const c = new FakeAudio("c");
        register(a);
        register(b);
        register(c);
        a.tap();
        b.tap();
        advance(500);
        c.tap();
        expect(b.paused).toBe(true);
        expect(isWaitingForFade(c as any)).toBe(true);
        expect(gainOf(a).gain.ramps.length).toBe(1); // not restarted
        advance(999);
        expect(a.paused).toBe(false);
        expect(gainOf(c).gain.ramps.length).toBe(0);
        advance(60);
        expect(a.paused).toBe(true);
        expect(lastRamp(c)?.to).toBe(1);
        expect(gainOf(b).gain.ramps.length).toBe(0);
        expect(playCalls).toEqual(["a", "b", "c"]);
    });

    test("playing a song again after a fade: full level at once", () => {
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        register(a);
        register(b);
        a.tap();
        b.tap();
        advance(2100);
        b.pause();
        a.tap();
        expect(gainOf(a).gain.value).toBe(1);
    });
});

describe("fallbacks: never a silent song", () => {
    test("a suspended context: nothing is connected and the switch is instant, as before", () => {
        context.state = "suspended";
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        register(a);
        register(b);
        a.tap();
        b.tap();
        expect(a.connected).toBe(false);
        expect(b.connected).toBe(false);
        expect(a.paused).toBe(true);
        expect(b.volume).toBe(1);
    });

    test("no Web Audio at all: instant switch", () => {
        resetAudioGraphForTests(null);
        const saved = (globalThis as any).AudioContext;
        (globalThis as any).AudioContext = undefined;
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        register(a);
        register(b);
        a.tap();
        b.tap();
        expect(a.paused).toBe(true);
        expect(a.connected).toBe(false);
        (globalThis as any).AudioContext = saved;
    });

    test("a song from another origin is never connected (it would play as silence)", () => {
        const a = new FakeAudio("a", "https://elsewhere.test/song.mp3");
        register(a);
        a.tap();
        expect(a.connected).toBe(false);
    });

    test("a song connected earlier keeps its gain even if the context is suspended later", () => {
        const a = new FakeAudio("a");
        register(a);
        a.tap();
        context.state = "suspended";
        expect(graph.gainFor(a as any)).toBe(existingGainFor(a as any));
    });

    test("each element is connected once only", () => {
        const a = new FakeAudio("a");
        register(a);
        a.tap();
        a.pause();
        a.tap();
        expect(context.connected.filter((el) => el === a).length).toBe(1);
    });
});

describe("Discover's scroll-away and close fades (Tim's decision 4: unchanged durations)", () => {
    test("a gain ramp over the given time, then a pause", () => {
        const a = new FakeAudio("a");
        register(a);
        a.tap();
        fade.fadeOutPlayingAudio([a as any], 450);
        expect(lastRamp(a)?.to).toBe(0);
        advance(449);
        expect(a.paused).toBe(false);
        advance(1);
        expect(a.paused).toBe(true);
    });

    test("a waiting (silent) song is just paused", () => {
        const a = new FakeAudio("a");
        const b = new FakeAudio("b");
        register(a);
        register(b);
        a.tap();
        b.tap();
        fade.fadeOutPlayingAudio([a as any, b as any], 250);
        expect(b.paused).toBe(true);
        advance(250);
        expect(a.paused).toBe(true);
        advance(2000);
        expect(gainOf(b).gain.ramps.length).toBe(0);
    });

    test("cancelFade leaves the song playing where it is", () => {
        const a = new FakeAudio("a");
        register(a);
        a.tap();
        fade.fadeOutAndPause(a as any, 450);
        fade.cancelFade(a as any);
        advance(1000);
        expect(a.paused).toBe(false);
    });

    test("the next play after a fade is at full level", () => {
        const a = new FakeAudio("a");
        register(a);
        a.tap();
        fade.fadeOutAndPause(a as any, 450);
        advance(450);
        a.tap();
        expect(gainOf(a).gain.value).toBe(1);
    });
});

describe("the ovation tick shares the one context", () => {
    test("ovation-tick.ts has no AudioContext of its own", async () => {
        const { readFileSync } = await import("fs");
        const tick = readFileSync("src/lib/audio/ovation-tick.ts", "utf8");
        expect(tick).toContain("getSharedAudioContext()");
        expect(tick).not.toContain("new AudioContextCtor");
    });
});

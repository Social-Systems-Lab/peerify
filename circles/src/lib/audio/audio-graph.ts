"use client";

// BACKLOG 76 (docs/AUDIO_FADE_PLAN.md, Tim's decisions of 11 December 2026): one shared Web Audio
// graph, so songs can fade on every browser, iPhone included (iOS Safari ignores audio.volume).
//
// - One AudioContext for the site, created and resumed inside a tap: a document-level listener
//   unlocks it on the first tap anywhere and resumes it on every later tap (iOS can suspend or
//   "interrupt" it). The ovation tick uses the same context (iOS allows only a few per page).
// - gainFor(el) routes an <audio> element through a GainNode, once (an element can only ever be
//   connected once). It only connects while the context is "running": a connected element plays
//   only through the context, so connecting it to a suspended context would play the song silently.
//   Not running, or Web Audio missing or throwing: the element stays as it is (today's instant
//   change, no fade).
// - The <audio> element still loads and plays the song (same signed same-origin link, same Range
//   requests, same controlsList). Web Audio only changes the volume on the way out.
// - Fades are scheduled on the audio clock (linearRampToValueAtTime), not requestAnimationFrame, so
//   they keep going in a background tab and end on time.

// Decision 2 (Web Audio everywhere) with the fallback switch: false = today's instant change.
export const SONG_FADES_ENABLED = true;
// Decision 3: if the iPhone lock-screen test fails, set this to false: iPhones and iPads then keep
// lock-screen playback and change songs instantly, as before. Decided after Tim's device test.
export const SONG_FADES_ON_IOS = true;

// Decision 1: strict order. The old song fades out over 1.5 s, then the new one fades in over 0.5 s.
export const SONG_FADE_OUT_MS = 1500;
export const SONG_FADE_IN_MS = 500;

type AudioContextCtor = typeof AudioContext;

let sharedContext: AudioContext | null = null;
let unlockInstalled = false;
const gains = new WeakMap<HTMLAudioElement, GainNode>();

const contextCtor = (): AudioContextCtor | undefined => {
    if (typeof window === "undefined") return undefined;
    return window.AudioContext || (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
};

export const isIOSDevice = (): boolean => {
    if (typeof navigator === "undefined") return false;
    return (
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && (navigator.maxTouchPoints ?? 0) > 1)
    );
};

// Whether songs may be routed through Web Audio on this device at all.
export const songFadesAllowed = (): boolean => SONG_FADES_ENABLED && (SONG_FADES_ON_IOS || !isIOSDevice());

/**
 * The site's one AudioContext, created on first use. Call it from inside a tap (or after the
 * document-level unlock has run): a context created outside a user gesture starts suspended.
 * Resumes it when it isn't running. Undefined when Web Audio is missing or throws.
 */
export function getSharedAudioContext(): AudioContext | undefined {
    const Ctor = contextCtor();
    if (!Ctor) return undefined;
    try {
        if (!sharedContext) sharedContext = new Ctor();
        if (sharedContext.state !== "running") sharedContext.resume().catch(() => {});
        return sharedContext;
    } catch {
        return undefined;
    }
}

/**
 * Creates and resumes the context inside the first tap anywhere on the page, and resumes it on
 * every later tap: the Playlist and Discover only call play() after a server round trip, outside
 * the tap, so the context has to be unlocked in the tap itself. Installed once.
 */
export function installAudioUnlock(): void {
    if (unlockInstalled || typeof document === "undefined" || !songFadesAllowed()) return;
    unlockInstalled = true;
    const unlock = () => {
        getSharedAudioContext();
    };
    for (const type of ["pointerdown", "touchend", "keydown"]) {
        document.addEventListener(type, unlock, { capture: true, passive: true });
    }
}

const sameOrigin = (el: HTMLAudioElement): boolean => {
    const src = el.currentSrc || el.src;
    if (!src || typeof location === "undefined") return false;
    try {
        return new URL(src, location.href).origin === location.origin;
    } catch {
        return false;
    }
};

/** The element's GainNode if it is already routed through the context. */
export function existingGainFor(el: HTMLAudioElement): GainNode | undefined {
    return gains.get(el);
}

/**
 * Routes the element through a GainNode (once) and returns it, or undefined when it can't be faded:
 * fades switched off, Web Audio missing, the context not running, or a song from another origin
 * (Web Audio would play a cross-origin song without CORS headers as silence). An element that was
 * connected before always gets its GainNode back, since it now only plays through it.
 */
export function gainFor(el: HTMLAudioElement): GainNode | undefined {
    const existing = gains.get(el);
    if (existing) return existing;
    if (!songFadesAllowed() || !sameOrigin(el)) return undefined;
    const context = sharedContext;
    if (!context || context.state !== "running") return undefined;
    try {
        const source = context.createMediaElementSource(el);
        const gain = context.createGain();
        gain.gain.value = 1;
        source.connect(gain);
        gain.connect(context.destination);
        gains.set(el, gain);
        // Risk 3 in the plan: music routed through Web Audio might follow the iPhone's silent switch.
        // "playback" asks Safari (16.4+) to treat it as music, as the plain <audio> element was.
        const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
        if (session && session.type !== "playback") {
            try {
                session.type = "playback";
            } catch {
                // Not supported: nothing else to do.
            }
        }
        return gain;
    } catch {
        return undefined;
    }
}

/** Ramps the gain from its current value to `to` over `ms` on the audio clock. */
export function rampGain(gain: GainNode, to: number, ms: number): void {
    const context = gain.context;
    const now = context.currentTime;
    const param = gain.gain;
    const from = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(from, now);
    if (ms <= 0) {
        param.setValueAtTime(to, now);
        return;
    }
    param.linearRampToValueAtTime(to, now + ms / 1000);
}

/** Sets the gain at once, dropping anything scheduled. */
export function setGainNow(gain: GainNode, value: number): void {
    const now = gain.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(value, now);
    gain.gain.value = value;
}

// Tests only.
export function resetAudioGraphForTests(context: AudioContext | null = null): void {
    sharedContext = context;
    unlockInstalled = false;
}

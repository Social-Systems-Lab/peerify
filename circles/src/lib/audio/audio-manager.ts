// Module-level singleton so playing one <audio> element site-wide pauses all others.
//
// BACKLOG 76 (docs/AUDIO_FADE_PLAN.md, Tim's decisions of 11 December 2026): when a song replaces
// another, the old one fades out over 1.5 s and pauses, then the new one fades in over 0.5 s, in
// strict order (no overlap). The new song starts in the tap (iOS only allows that), silent; once
// the old fade is over and it can play, it goes back to where it started (0:00, or where a paused
// song was resumed) and fades in. A pause from the person always stops at once; only the
// manager's own "replaced" pause is faded. Nothing here ever calls play(). Without a running
// AudioContext (audio-graph.ts), or with fades switched off, songs change instantly, as before.
import { SONG_FADE_IN_MS, SONG_FADE_OUT_MS, gainFor, installAudioUnlock, rampGain, setGainNow } from "./audio-graph";
import { cancelFade } from "./fade";

const registry = new Map<string, HTMLAudioElement>();

// Fired on the waiting song's own element while it waits for the old one to fade out (detail:
// { waiting: boolean }), so its player can show "loading" instead of "playing" (useSongFadeWait).
export const SONG_FADE_WAIT_EVENT = "peerify:song-fade-wait";

type Fading = { endsAt: number; timer: ReturnType<typeof setTimeout> };
type Pending = {
    el: HTMLAudioElement;
    gain: GainNode;
    startAt: number;
    fadeOver: boolean;
    timer?: ReturnType<typeof setTimeout>;
    onReady?: () => void;
};

// Songs fading out because another replaced them.
const fading = new Map<HTMLAudioElement, Fading>();
// The new song, playing silently until the old one has faded out.
let pending: Pending | null = null;
// Pauses the manager makes itself, so its own pause listener doesn't take them for the person's.
const managerPauses = new WeakSet<HTMLAudioElement>();

const now = () => Date.now();

const managerPause = (el: HTMLAudioElement) => {
    if (el.paused) return;
    managerPauses.add(el);
    el.pause();
};

const emitWait = (el: HTMLAudioElement, waiting: boolean) => {
    try {
        el.dispatchEvent(new CustomEvent(SONG_FADE_WAIT_EVENT, { detail: { waiting } }));
    } catch {
        // No CustomEvent (very old browsers): the player just shows "playing".
    }
};

export function isWaitingForFade(el: HTMLAudioElement): boolean {
    return pending?.el === el;
}

const clearPending = (p: Pending) => {
    if (p.timer) clearTimeout(p.timer);
    if (p.onReady) {
        p.el.removeEventListener("canplay", p.onReady);
        p.el.removeEventListener("playing", p.onReady);
    }
    if (pending === p) pending = null;
    emitWait(p.el, false);
};

// The new song: back to where it started, then a 0.5 s fade-in. Only once the old fade is over and
// the song can play; a slow load starts as soon as it can.
const tryStartPending = () => {
    const p = pending;
    if (!p || !p.fadeOver) return;
    if (p.el.paused) {
        clearPending(p);
        return;
    }
    if (p.el.readyState < 3) {
        if (!p.onReady) {
            p.onReady = () => {
                if (pending === p) tryStartPending();
            };
            p.el.addEventListener("canplay", p.onReady);
            p.el.addEventListener("playing", p.onReady);
        }
        return;
    }
    clearPending(p);
    try {
        if (Math.abs(p.el.currentTime - p.startAt) > 0.05) p.el.currentTime = p.startAt;
    } catch {
        // Not seekable yet: it plays on from where it is.
    }
    rampGain(p.gain, 1, SONG_FADE_IN_MS);
};

const markFadeOver = () => {
    if (!pending || fading.size > 0) return;
    pending.fadeOver = true;
    tryStartPending();
};

const endFade = (el: HTMLAudioElement) => {
    const entry = fading.get(el);
    if (entry) clearTimeout(entry.timer);
    fading.delete(el);
};

const fadeOutReplaced = (el: HTMLAudioElement) => {
    if (fading.has(el)) return; // already fading: it carries on
    cancelFade(el);
    const gain = gainFor(el);
    if (!gain) {
        managerPause(el);
        return;
    }
    rampGain(gain, 0, SONG_FADE_OUT_MS);
    const timer = setTimeout(() => {
        fading.delete(el);
        managerPause(el);
        markFadeOver();
    }, SONG_FADE_OUT_MS);
    fading.set(el, { endsAt: now() + SONG_FADE_OUT_MS, timer });
};

export function registerAudioElement(id: string, el: HTMLAudioElement): () => void {
    registry.set(id, el);
    installAudioUnlock();

    const handlePlay = () => {
        // .volume is a persistent property that never resets on its own — without this, a track
        // faded to 0 by the volume fallback in fade.ts would silently resume at 0 volume the next
        // time it plays. Any track starting should always be audible.
        el.volume = 1;
        cancelFade(el);
        endFade(el);

        // A third song during a fade: the one waiting is dropped (it was silent), the newest takes
        // its place, and the fading one carries on.
        if (pending && pending.el !== el) {
            const dropped = pending;
            clearPending(dropped);
            managerPause(dropped.el);
        } else if (pending && pending.el === el) {
            clearPending(pending);
        }

        const others: HTMLAudioElement[] = [];
        registry.forEach((otherEl, otherId) => {
            if (otherId !== id && otherEl !== el && !otherEl.paused) others.push(otherEl);
        });

        const gain = gainFor(el);
        if (others.length === 0) {
            if (gain) setGainNow(gain, 1);
            return;
        }
        if (!gain) {
            // No running AudioContext (or fades off): today's instant change.
            others.forEach((otherEl) => {
                endFade(otherEl);
                managerPause(otherEl);
            });
            return;
        }

        others.forEach(fadeOutReplaced);
        setGainNow(gain, 0);
        const p: Pending = { el, gain, startAt: el.currentTime || 0, fadeOver: false };
        pending = p;
        emitWait(el, true);
        if (fading.size === 0) {
            markFadeOver();
            return;
        }
        // Waits for the longest fade still running (a third tap waits for the first song's fade).
        const waitMs = Math.max(0, ...Array.from(fading.values()).map((f) => f.endsAt - now()));
        p.timer = setTimeout(() => {
            if (pending !== p) return;
            p.fadeOver = true;
            tryStartPending();
        }, waitMs + 20);
    };

    // A pause from the person (or the song ending): straight through. It drops the song's place in
    // the queue, and a song no longer fading lets the waiting one start.
    const handlePause = () => {
        if (managerPauses.has(el)) {
            managerPauses.delete(el);
            return;
        }
        if (pending?.el === el) {
            const gain = pending.gain;
            clearPending(pending);
            setGainNow(gain, 1);
        }
        if (fading.has(el)) {
            endFade(el);
            markFadeOver();
        }
    };

    el.addEventListener("play", handlePlay);
    el.addEventListener("pause", handlePause);
    el.addEventListener("ended", handlePause);

    return () => {
        el.removeEventListener("play", handlePlay);
        el.removeEventListener("pause", handlePause);
        el.removeEventListener("ended", handlePause);
        if (pending?.el === el) clearPending(pending);
        if (fading.has(el)) {
            endFade(el);
            markFadeOver();
        }
        if (registry.get(id) === el) {
            registry.delete(id);
        }
    };
}

/**
 * Every <audio> element currently registered for exclusive playback, in no particular order.
 * Since this registry enforces site-wide exclusivity (at most one entry is ever audible), this is
 * the reliable way to find "whichever track is currently playing" without needing to know which
 * component rendered it — a DOM-subtree sweep only works if the caller happens to contain the
 * right element, which isn't guaranteed (e.g. CirclePreview's close-and-navigate fade needs this:
 * playback started from ArtistCard's own compact play button, a sibling of the expanded
 * CirclePreview it renders, not a descendant of it).
 */
export function getRegisteredAudioElements(): HTMLAudioElement[] {
    return Array.from(registry.values());
}

// Tests only.
export function resetAudioManagerForTests(): void {
    fading.forEach((f) => clearTimeout(f.timer));
    fading.clear();
    if (pending?.timer) clearTimeout(pending.timer);
    pending = null;
    registry.clear();
}

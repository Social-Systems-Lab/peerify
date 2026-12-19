// Fade-out-and-pause for one <audio> element: Discover's scroll-away fade (450 ms) and the preview's
// close-and-navigate fade (250 ms). Durations unchanged (Tim's decision 4, docs/AUDIO_FADE_PLAN.md).
//
// BACKLOG 76: where the element can go through the shared Web Audio graph (audio-graph.ts), the fade
// is a gain ramp on the audio clock and the pause runs on a timer, so it also works on an iPhone
// (iOS ignores audio.volume) and keeps going in a background tab. Otherwise the old audio.volume
// ramp on requestAnimationFrame, as before.
//
// One entry per element currently mid-fade, module-level (not owned per caller) so two call sites
// targeting the same element (ArtistCard's scroll-away fade and CirclePreview's close fade) compose:
// a second fadeOutAndPause() for an element already fading cancels the first.
import { gainFor } from "./audio-graph";

type ActiveFade =
    | { kind: "raf"; frame: number }
    | { kind: "gain"; timer: ReturnType<typeof setTimeout>; gain: GainNode };
const activeFades = new Map<HTMLAudioElement, ActiveFade>();

/** Cancels any in-flight fade for this element, leaving its level where it is. Safe with none. */
export function cancelFade(audio: HTMLAudioElement): void {
    const fade = activeFades.get(audio);
    if (!fade) return;
    activeFades.delete(audio);
    if (fade.kind === "raf") {
        cancelAnimationFrame(fade.frame);
        return;
    }
    clearTimeout(fade.timer);
    const param = fade.gain.gain;
    const at = fade.gain.context.currentTime;
    const level = param.value;
    param.cancelScheduledValues(at);
    param.setValueAtTime(level, at);
}

/**
 * Fades the element down to silence over `durationMs`, then pauses it.
 *
 * Self-terminating by elapsed time, not by the element's paused/attached state, so a caller that
 * unmounts the element mid-fade never leaves a timer running past `durationMs`. If something else
 * paused the element in between (audio-manager, or the person), the pause at the end is skipped.
 */
export function fadeOutAndPause(audio: HTMLAudioElement, durationMs: number): void {
    cancelFade(audio);

    const gain = gainFor(audio);
    if (gain) {
        // Already silent (a song waiting for another to fade out): nothing to fade.
        if (gain.gain.value === 0) {
            audio.pause();
            return;
        }
        const at = gain.context.currentTime;
        gain.gain.cancelScheduledValues(at);
        gain.gain.setValueAtTime(gain.gain.value, at);
        gain.gain.linearRampToValueAtTime(0, at + durationMs / 1000);
        const timer = setTimeout(() => {
            if (activeFades.get(audio)?.kind !== "gain") return;
            activeFades.delete(audio);
            if (!audio.paused) audio.pause();
        }, durationMs);
        activeFades.set(audio, { kind: "gain", timer, gain });
        return;
    }

    const startVolume = audio.volume;
    const startTime = performance.now();

    const step = (now: number) => {
        if (audio.paused) {
            activeFades.delete(audio);
            return;
        }

        const t = Math.min((now - startTime) / durationMs, 1);
        audio.volume = startVolume * (1 - t);

        if (t < 1) {
            activeFades.set(audio, { kind: "raf", frame: requestAnimationFrame(step) });
        } else {
            activeFades.delete(audio);
            audio.pause();
        }
    };

    activeFades.set(audio, { kind: "raf", frame: requestAnimationFrame(step) });
}

/**
 * Fades every currently-playing <audio> element in `target`: a single <audio> element, a
 * container to sweep with querySelectorAll, or an already-resolved list of elements (e.g. from
 * audio-manager.ts's exclusivity registry, for a caller that needs "whichever track is playing
 * anywhere" rather than only within its own DOM subtree). Only elements that are actually playing
 * are touched; anything already paused is left alone.
 */
export function fadeOutPlayingAudio(target: HTMLAudioElement | Element | HTMLAudioElement[], durationMs: number): void {
    const elements = Array.isArray(target)
        ? target
        : target instanceof HTMLAudioElement
          ? [target]
          : Array.from(target.querySelectorAll("audio"));
    elements.forEach((audio) => {
        if (!audio.paused) fadeOutAndPause(audio, durationMs);
    });
}

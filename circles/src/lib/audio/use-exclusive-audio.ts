"use client";

import { RefObject, useEffect, useId, useRef, useState } from "react";
import { SONG_FADE_WAIT_EVENT, isWaitingForFade, registerAudioElement } from "./audio-manager";

// Attach the returned ref to an <audio> element to make it stop all other
// registered <audio> elements site-wide when it starts playing.
export function useExclusiveAudio() {
    const id = useId();
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        const unregister = registerAudioElement(id, el);
        return unregister;
    }, [id]);

    return audioRef;
}

// BACKLOG 76: true while this song waits (silently) for the song it replaced to fade out, so the
// player shows "loading" rather than "playing" for that moment.
export function useSongFadeWait(audioRef: RefObject<HTMLAudioElement | null>): boolean {
    const [waiting, setWaiting] = useState(false);
    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        const onWait = (event: Event) =>
            setWaiting(Boolean((event as CustomEvent<{ waiting: boolean }>).detail?.waiting));
        el.addEventListener(SONG_FADE_WAIT_EVENT, onWait);
        setWaiting(isWaitingForFade(el));
        return () => el.removeEventListener(SONG_FADE_WAIT_EVENT, onWait);
    }, [audioRef]);
    return waiting;
}

"use client";

// Item 82 (2026-12-15): Play in a compact song row (the Music tab, the About page, Discover's expanded
// card and the map popup) asks the server for a fresh play link, as the Playlist does: the link that
// came with the page expires after an hour, so a page left open stopped playing. A song paused
// part-way resumes from its own link and asks again only if that fails, from the same place.
//
// "Not available" only when the audio really is missing (2026-12-24). The page's link loads the song's
// details where the row preloads them (the Music tab and the About page on desktop). On a slow
// connection that load can fail for a song that works, so a failed load no longer greys the song out
// by itself: the row shows a spinner while it asks the server for a fresh link and checks it
// (checkSongLink). Only a refusal, or a 404 from the audio server, means "not available". Anything else
// (offline, server busy) leaves the song playable. After a tap, the same rule applies, with a toast:
// "not available" for a missing song, "try again" for a failed load.

import { RefObject, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { checkSongLink, SONG_LOAD_FAILED_TOAST, SONG_UNAVAILABLE_TOAST } from "@/lib/peerify/song-availability";
import { getSongStreamUrlAction, SongStreamUrlResult } from "./song-stream-actions";

// Cut short by another song starting, or by a pause: nothing wrong.
const isInterrupted = (error: unknown): boolean => error instanceof Error && error.name === "AbortError";

// Asks for a fresh link and checks it. null: asking failed (offline, server error).
const askForLink = (trackId: string): Promise<SongStreamUrlResult | null> =>
    getSongStreamUrlAction(trackId).catch(() => null);

export const useFreshSongPlay = (trackId: string, audioRef: RefObject<HTMLAudioElement | null>) => {
    const { toast } = useToast();
    const [isUnavailable, setIsUnavailable] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    // Checking whether a song whose details didn't load is really missing.
    const [isChecking, setIsChecking] = useState(false);
    // Whether a link from the server (not the page's) is in the player, and whether it failed.
    const freshRef = useRef(false);
    const linkFailedRef = useRef(false);
    const checkingRef = useRef(false);

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        let cancelled = false;
        // The page's own link failed before any tap: ask the server whether the song is really missing.
        const confirmMissing = async () => {
            if (checkingRef.current) return;
            checkingRef.current = true;
            setIsChecking(true);
            try {
                const result = await askForLink(trackId);
                const missing =
                    result !== null &&
                    (result.success ? (await checkSongLink(result.streamUrl)) === "missing" : result.unavailable);
                if (missing && !cancelled) setIsUnavailable(true);
            } finally {
                checkingRef.current = false;
                if (!cancelled) setIsChecking(false);
            }
        };
        const onError = () => {
            if (freshRef.current) {
                // An expired or refused link (e.g. paused for over an hour): the next tap asks again.
                linkFailedRef.current = true;
                return;
            }
            void confirmMissing();
        };
        el.addEventListener("error", onError);
        if (el.error && !freshRef.current) void confirmMissing();
        return () => {
            cancelled = true;
            el.removeEventListener("error", onError);
        };
    }, [audioRef, trackId]);

    const unavailable = () => {
        setIsUnavailable(true);
        toast({ ...SONG_UNAVAILABLE_TOAST, variant: "destructive" });
    };
    const loadFailed = () => {
        linkFailedRef.current = true;
        toast({ ...SONG_LOAD_FAILED_TOAST, variant: "destructive" });
    };

    const startFresh = async (el: HTMLAudioElement, resumeAt?: number) => {
        const result = await askForLink(trackId);
        if (!result) {
            loadFailed();
            return;
        }
        if (!result.success) {
            if (result.unavailable) unavailable();
            else loadFailed();
            return;
        }
        freshRef.current = true;
        linkFailedRef.current = false;
        el.src = result.streamUrl;
        if (resumeAt) el.currentTime = resumeAt;
        try {
            await el.play();
        } catch (error) {
            if (isInterrupted(error)) return;
            // The link wouldn't play: missing only if the audio server says so.
            if ((await checkSongLink(result.streamUrl)) === "missing") unavailable();
            else loadFailed();
        }
    };

    const togglePlay = async () => {
        const el = audioRef.current;
        if (!el || isUnavailable || isLoading || isChecking) return;
        if (!el.paused) {
            el.pause();
            return;
        }
        setIsLoading(true);
        try {
            // Part-way through a song that started from a fresh link: carry on from its own link.
            const partWay = freshRef.current && el.currentTime > 0 && !el.ended;
            if (partWay && !linkFailedRef.current) {
                try {
                    await el.play();
                    return;
                } catch (error) {
                    if (isInterrupted(error)) return;
                }
            }
            await startFresh(el, partWay ? el.currentTime : undefined);
        } catch (error) {
            if (isInterrupted(error)) return;
            console.error("Song play failed", error);
            loadFailed();
        } finally {
            setIsLoading(false);
        }
    };

    return { isUnavailable, isLoading, isChecking, togglePlay };
};

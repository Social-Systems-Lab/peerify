"use client";

// Item 82 (2026-12-15): Play in a compact song row (the Music tab, the About page, Discover's expanded
// card and the map popup) asks the server for a fresh play link, as the Playlist does: the link that
// came with the page expires after an hour, so a page left open stopped playing. A song paused
// part-way resumes from its own link and asks again only if that fails, from the same place.
//
// The page's link still loads the song's details where the row preloads them (the Music tab and the
// About page on desktop): if that fails before any tap, the song's file is missing and the row says
// "not available" straight away, as before. After a tap, a song the server refuses, or whose fresh
// link won't load, says so in a toast and the row.

import { RefObject, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { SONG_UNAVAILABLE_TOAST } from "@/lib/peerify/song-availability";
import { getSongStreamUrlAction } from "./song-stream-actions";

// Cut short by another song starting, or by a pause: nothing wrong.
const isInterrupted = (error: unknown): boolean => error instanceof Error && error.name === "AbortError";
// The browser couldn't load the audio at all (missing file, refused or expired link).
const isUnplayableSource = (error: unknown, el?: HTMLAudioElement | null): boolean =>
    (error instanceof Error && error.name === "NotSupportedError") || !!el?.error;

export const useFreshSongPlay = (trackId: string, audioRef: RefObject<HTMLAudioElement | null>) => {
    const { toast } = useToast();
    const [isUnavailable, setIsUnavailable] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    // Whether a link from the server (not the page's) is in the player, and whether it failed.
    const freshRef = useRef(false);
    const linkFailedRef = useRef(false);

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        const onError = () => {
            if (freshRef.current) {
                // An expired or refused link (e.g. paused for over an hour): the next tap asks again.
                linkFailedRef.current = true;
                return;
            }
            // The page's own link failed before any tap: the song's file is missing.
            setIsUnavailable(true);
        };
        el.addEventListener("error", onError);
        if (el.error && !freshRef.current) setIsUnavailable(true);
        return () => el.removeEventListener("error", onError);
    }, [audioRef]);

    const unavailable = () => {
        setIsUnavailable(true);
        toast({ ...SONG_UNAVAILABLE_TOAST, variant: "destructive" });
    };

    const startFresh = async (el: HTMLAudioElement, resumeAt?: number) => {
        const result = await getSongStreamUrlAction(trackId);
        if (!result.success) {
            unavailable();
            return;
        }
        freshRef.current = true;
        linkFailedRef.current = false;
        el.src = result.streamUrl;
        if (resumeAt) el.currentTime = resumeAt;
        await el.play();
    };

    const togglePlay = async () => {
        const el = audioRef.current;
        if (!el || isUnavailable || isLoading) return;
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
            if (isUnplayableSource(error, el)) {
                unavailable();
                return;
            }
            console.error("Song play failed", error);
            toast({ title: "Can't play this song", description: "Please try again.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    return { isUnavailable, isLoading, togglePlay };
};

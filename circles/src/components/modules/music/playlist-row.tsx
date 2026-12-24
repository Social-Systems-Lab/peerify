"use client";

// One song in the Playlist (item 73). Phone first: a big play button, the title, the artist (linked to
// their page) with the duration underneath, and the star on the right. Only the row that is playing
// shows a seek bar. Playback is the artist pages' own: the signed /api/peerify/audio stream,
// play-only (no download, no playback-rate menu, no context menu), one song site-wide
// (useExclusiveAudio). The stream URL is asked for when Play is tapped, after the server checked the
// song is still in this person's favourites and still playable. Nothing starts another song.

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { useExclusiveAudio, useSongFadeWait } from "@/lib/audio/use-exclusive-audio";
import { useToast } from "@/components/ui/use-toast";
import {
    checkSongLink,
    SONG_LOAD_FAILED_TOAST,
    SONG_UNAVAILABLE_LABEL,
    SONG_UNAVAILABLE_TOAST,
} from "@/lib/peerify/song-availability";
import type { PlaylistItem } from "@/lib/data/track-favorites";
import { TrackFavoriteButton } from "./track-favorite-button";
import { getPlaylistStreamUrlAction } from "./favorite-actions";
import { SongActionsMenu } from "./song-actions-menu";

type PlaylistRowProps = {
    item: PlaylistItem;
    onRemoved: () => void;
    onRestored: () => void;
};

export const formatTime = (seconds?: number): string | null => {
    if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return null;
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
};

// play() was cut short by a pause or a new source (e.g. another song was tapped): not an error.
export const isInterrupted = (error: unknown): boolean => error instanceof Error && error.name === "AbortError";

// The browser couldn't load the audio at all: a missing file, a refused or expired link, or a slow or
// dropped connection. Only a check with the audio server (checkSongLink) tells a missing song apart.
export const isUnplayableSource = (error: unknown, el?: HTMLAudioElement | null): boolean =>
    (error instanceof Error && error.name === "NotSupportedError") || !!el?.error;

export const PlaylistRow: React.FC<PlaylistRowProps> = ({ item, onRemoved, onRestored }) => {
    const audioRef = useExclusiveAudio();
    // BACKLOG 76: "loading" while the song it replaced fades out.
    const fadeWait = useSongFadeWait(audioRef);
    const { toast } = useToast();
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isActive, setIsActive] = useState(false); // started and not ended: shows the seek bar
    const [isUnavailable, setIsUnavailable] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState<number | undefined>(item.durationSec);
    // Set when the current link failed (expired or refused): the next tap asks the server again.
    const linkFailedRef = useRef(false);

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        const onPlay = () => {
            setIsPlaying(true);
            setIsActive(true);
        };
        const onPause = () => setIsPlaying(false);
        // The end of the song: stop here. No next song.
        const onEnded = () => {
            setIsPlaying(false);
            setIsActive(false);
            setCurrentTime(0);
        };
        const onTime = () => setCurrentTime(el.currentTime);
        const onMeta = () => {
            if (Number.isFinite(el.duration) && el.duration > 0) setDuration(el.duration);
        };
        // An expired or refused stream: the next tap asks the server again (from the same place).
        const onError = () => {
            linkFailedRef.current = true;
            setIsPlaying(false);
            setIsLoading(false);
        };
        el.addEventListener("play", onPlay);
        el.addEventListener("pause", onPause);
        el.addEventListener("ended", onEnded);
        el.addEventListener("timeupdate", onTime);
        el.addEventListener("loadedmetadata", onMeta);
        el.addEventListener("error", onError);
        return () => {
            el.removeEventListener("play", onPlay);
            el.removeEventListener("pause", onPause);
            el.removeEventListener("ended", onEnded);
            el.removeEventListener("timeupdate", onTime);
            el.removeEventListener("loadedmetadata", onMeta);
            el.removeEventListener("error", onError);
            // The row is going away (removed from the Playlist, or the page left): stop the song.
            el.pause();
        };
    }, [audioRef]);

    // Couldn't load (connection, server busy): the next tap asks for a fresh link.
    const loadFailed = () => {
        linkFailedRef.current = true;
        toast({ ...SONG_LOAD_FAILED_TOAST, variant: "destructive" });
    };

    // Ask the server for a fresh, checked stream URL and start it. `resumeAt` keeps the place when a
    // paused song's old link has expired.
    const startFresh = async (el: HTMLAudioElement, resumeAt?: number) => {
        // Asking failed (offline, server error): try again, the song may well be there (2026-12-24).
        const result = await getPlaylistStreamUrlAction(item.trackId).catch(() => null);
        if (!result || (!result.success && !result.unavailable)) {
            loadFailed();
            return;
        }
        if (!result.success) {
            setIsUnavailable(true);
            toast({ title: "Can't play this song", description: result.message, variant: "destructive" });
            return;
        }
        linkFailedRef.current = false;
        el.src = result.streamUrl;
        if (resumeAt) el.currentTime = resumeAt;
        await el.play();
    };

    const onPlayTap = async (e: React.MouseEvent) => {
        e.stopPropagation();
        const el = audioRef.current;
        if (!el || isLoading || isUnavailable) return;
        if (!el.paused) {
            el.pause();
            return;
        }
        setIsLoading(true);
        try {
            // Resume a song that is part-way through. If its link has expired (paused over an hour),
            // fetch a fresh one and carry on from the same place.
            if (isActive && el.getAttribute("src")) {
                const resumeAt = el.currentTime;
                if (linkFailedRef.current) {
                    await startFresh(el, resumeAt);
                    return;
                }
                try {
                    await el.play();
                    return;
                } catch (error) {
                    if (isInterrupted(error)) return;
                    await startFresh(el, resumeAt);
                    return;
                }
            }
            await startFresh(el);
        } catch (error) {
            // Another song started (or this one was paused) before this one got going: nothing wrong.
            if (isInterrupted(error)) return;
            console.error("Playlist play failed", error);
            // The server said yes but the audio wouldn't load: "not available" only if the audio server
            // says it's missing (a 404); a slow or dropped connection gets "try again".
            const link = el.src;
            if (isUnplayableSource(error, el) && link && (await checkSongLink(link)) === "missing") {
                setIsUnavailable(true);
                toast({ ...SONG_UNAVAILABLE_TOAST, variant: "destructive" });
                return;
            }
            loadFailed();
        } finally {
            setIsLoading(false);
        }
    };

    const onSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const el = audioRef.current;
        if (!el) return;
        const next = Number(e.target.value);
        el.currentTime = next;
        setCurrentTime(next);
    };

    const durationLabel = formatTime(duration);
    return (
        <li className={cn("flex flex-col gap-1 px-3 py-3", isUnavailable && "opacity-60")} data-track-id={item.trackId}>
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={onPlayTap}
                    disabled={isUnavailable}
                    aria-label={isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
                    className={cn(
                        "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-white transition-colors",
                        isPlaying ? "bg-[#FE801B]" : "bg-orange-500 hover:bg-orange-600",
                        isUnavailable && "cursor-not-allowed bg-gray-400 hover:bg-gray-400",
                    )}
                >
                    {isLoading || fadeWait ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isPlaying ? (
                        <Pause className="h-4 w-4" />
                    ) : (
                        <Play className="h-4 w-4 pl-0.5" />
                    )}
                </button>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium text-foreground">{item.title}</p>
                    <p className="truncate text-sm text-gray-500">
                        <Link href={`/circles/${item.artistHandle}`} className="hover:text-gray-900 hover:underline">
                            {item.artistName}
                        </Link>
                        {durationLabel && <span> · {durationLabel}</span>}
                        {isUnavailable && <span> · {SONG_UNAVAILABLE_LABEL}</span>}
                    </p>
                </div>
                <TrackFavoriteButton
                    trackId={item.trackId}
                    title={item.title}
                    initialIsFavorite
                    undoable
                    className="h-11 w-11"
                    onChange={(isFavorite) => (isFavorite ? onRestored() : onRemoved())}
                />
                {item.canShare && (
                    <SongActionsMenu
                        trackId={item.trackId}
                        title={item.title}
                        share={{ artistHandle: item.artistHandle, artistName: item.artistName }}
                    />
                )}
            </div>
            {isActive && (
                <div className="flex items-center gap-2 pl-[52px] pr-1">
                    <input
                        type="range"
                        min={0}
                        max={duration && duration > 0 ? duration : 0}
                        step={1}
                        value={Math.min(currentTime, duration ?? currentTime)}
                        onChange={onSeek}
                        aria-label={`Seek in ${item.title}`}
                        className="h-1 flex-1 cursor-pointer accent-[#FE801B]"
                    />
                    <span className="w-10 flex-shrink-0 text-right text-xs tabular-nums text-gray-500">
                        {formatTime(currentTime) ?? "0:00"}
                    </span>
                </div>
            )}
            <audio
                ref={audioRef}
                preload="none"
                className="hidden"
                controlsList="nodownload noplaybackrate"
                onContextMenu={(e) => e.preventDefault()}
            >
                Your browser does not support the audio element.
            </audio>
        </li>
    );
};

export default PlaylistRow;

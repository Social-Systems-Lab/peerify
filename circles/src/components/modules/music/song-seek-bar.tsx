"use client";

// BACKLOG 84 (Tim, 19 December 2026): the playing song in a compact song row (the Music tab, the About
// page, Discover's expanded card and the map popup) gets a seek bar like the Playlist's. It shows once
// the song has started and stays while it's paused part-way; it goes when the song ends. It reads and
// moves the row's own <audio> element, so it needs nothing from the server.

import { RefObject, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export const formatSeekTime = (seconds?: number): string => {
    if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
};

type SongSeekBarProps = {
    audioRef: RefObject<HTMLAudioElement | null>;
    title: string;
    // The song's known length, until the audio reports its own.
    durationSec?: number;
    className?: string;
};

export function SongSeekBar({ audioRef, title, durationSec, className }: SongSeekBarProps) {
    const [isActive, setIsActive] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState<number | undefined>(durationSec);

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        const onPlay = () => setIsActive(true);
        const onEnded = () => {
            setIsActive(false);
            setCurrentTime(0);
        };
        const onTime = () => setCurrentTime(el.currentTime);
        const onMeta = () => {
            if (Number.isFinite(el.duration) && el.duration > 0) setDuration(el.duration);
        };
        el.addEventListener("play", onPlay);
        el.addEventListener("ended", onEnded);
        el.addEventListener("error", onEnded);
        el.addEventListener("timeupdate", onTime);
        el.addEventListener("loadedmetadata", onMeta);
        el.addEventListener("durationchange", onMeta);
        return () => {
            el.removeEventListener("play", onPlay);
            el.removeEventListener("ended", onEnded);
            el.removeEventListener("error", onEnded);
            el.removeEventListener("timeupdate", onTime);
            el.removeEventListener("loadedmetadata", onMeta);
            el.removeEventListener("durationchange", onMeta);
        };
    }, [audioRef]);

    if (!isActive) return null;
    const max = duration && duration > 0 ? duration : 0;

    const onSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const el = audioRef.current;
        if (!el) return;
        const next = Number(e.target.value);
        el.currentTime = next;
        setCurrentTime(next);
    };

    return (
        <div
            data-song-seek-bar
            className={cn("flex basis-full items-center gap-2 pr-1", className)}
            // Inside Discover's card and the map popup the row itself reacts to clicks and keys.
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
        >
            <input
                type="range"
                min={0}
                max={max}
                step={1}
                value={Math.min(currentTime, max || currentTime)}
                onChange={onSeek}
                aria-label={`Seek in ${title}`}
                className="h-1 flex-1 cursor-pointer accent-[#FE801B]"
            />
            <span className="w-10 flex-shrink-0 text-right text-xs tabular-nums text-gray-500">
                {formatSeekTime(currentTime)}
            </span>
        </div>
    );
}

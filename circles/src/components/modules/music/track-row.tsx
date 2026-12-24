"use client";

// One song on the artist's Music tab (Tim, 2026-12-14): the compact row design of the song lists (play
// button, title, duration, comment count, clap, star) instead of the large player cards. The Featured
// songs also show their album, and Main is marked. The artist's admins also see the ovation count
// (never shown to anyone else) and a ⋯ menu with Edit and Delete. On a phone the buttons go on a second
// line under the title, each with a 40px tap area; from the sm breakpoint everything is on one line.

import React, { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { Circle, UserPrivate } from "@/models/models";
import { useExclusiveAudio, useSongFadeWait } from "@/lib/audio/use-exclusive-audio";
import { SongSeekBar } from "./song-seek-bar";
import { SONG_UNAVAILABLE_LABEL } from "@/lib/peerify/song-availability";
import { useIsJustHidden } from "./just-hidden-songs";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { SongCommentsPanel } from "./song-comments-panel";
import { markSongCommentsSeenAction } from "./comment-actions";
import { OvateButton } from "./ovate-button";
import { TrackFavoriteButton } from "./track-favorite-button";
import { SongActionsMenu } from "./song-actions-menu";
import { useFreshSongPlay } from "./use-fresh-song-play";
import { isSongShareable } from "@/lib/peerify/song-share";

type TrackRowProps = {
    trackId: string;
    title: string;
    // Item 72: the song's album, and the artist's album names (for the Edit dialog's suggestions).
    album?: string;
    albums?: string[];
    // Item 72: show the album under the title (Featured songs; More songs have album headings), and
    // mark the Main song (callers pass it for the artist's admins only, 2026-12-15).
    showAlbum?: boolean;
    isMain?: boolean;
    durationSec?: number;
    streamUrl: string;
    initialCommentCount: number;
    // Comments the viewer hasn't read: only for the artist's admins (Music.tsx decides), else absent.
    unreadCommentCount?: number;
    // Total ovation count, present only when the viewer is an owner/admin of the
    // artist circle — Music.tsx computes and gates this server-side before the
    // prop ever reaches this client component. Never shown to the tapping fan.
    ovationCount?: number;
    circle: Circle;
    user: UserPrivate | null;
    canManage: boolean;
    // Server-decided (Music.tsx): the viewer may favourite this artist's songs, and whether this one is.
    canFavorite?: boolean;
    isFavorite?: boolean;
    // From a song-comment link: open the comments on arrival, with this comment in view.
    openComments?: boolean;
    highlightCommentId?: string;
    // From a song link without a comment (?track=<id>, e.g. a shared song): bring the row into view
    // and highlight it until the visitor first taps, clicks or scrolls; the comments stay closed.
    highlight?: boolean;
};

// What ends a linked song's highlight (Tim, 2026-12-15: it stays until the visitor first does
// something, rather than fading after 2.5 s): a tap or click anywhere, or scrolling by wheel,
// trackpad, touch or keyboard. Not the "scroll" event itself: bringing the row into view, and the
// page settling as pictures load, fire that too, which would end the highlight before anyone saw it.
export const SONG_HIGHLIGHT_END_EVENTS = ["pointerdown", "wheel", "touchmove", "keydown"] as const;

const formatDuration = (durationSec?: number): string | null => {
    if (!durationSec || durationSec <= 0) return null;
    const mins = Math.floor(durationSec / 60);
    const secs = Math.floor(durationSec % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
};

// The row's element id, so a song-comment link can bring it into view.
export const songRowId = (trackId: string) => `song-${trackId}`;

export const TrackRow: React.FC<TrackRowProps> = ({
    trackId,
    title,
    album,
    albums = [],
    showAlbum,
    isMain,
    durationSec,
    streamUrl,
    initialCommentCount,
    unreadCommentCount,
    ovationCount,
    circle,
    user,
    canManage,
    canFavorite,
    isFavorite,
    openComments,
    highlightCommentId,
    highlight,
}) => {
    const audioRef = useExclusiveAudio();
    // BACKLOG 76: "loading" while the song it replaced fades out.
    const fadeWait = useSongFadeWait(audioRef);
    const rowRef = useRef<HTMLLIElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    // Play asks for a fresh link (item 82, use-fresh-song-play.ts). The audio won't load (e.g. its file
    // is missing): grey button and "not available", as everywhere.
    // While it loads, or checks a song whose details didn't load: a spinner, never "not available".
    const { isUnavailable, isLoading, isChecking, togglePlay } = useFreshSongPlay(trackId, audioRef);
    const [showComments, setShowComments] = useState(!!openComments);
    const [commentCount, setCommentCount] = useState(initialCommentCount);
    const [unread, setUnread] = useState(unreadCommentCount ?? 0);
    const duration = formatDuration(durationSec);

    // From a song-comment link (also when following another link while already on the page): bring
    // this song into view and open its comments; the panel scrolls to the comment.
    useEffect(() => {
        if (!openComments) return;
        setShowComments(true);
        rowRef.current?.scrollIntoView({ block: "center" });
    }, [openComments, highlightCommentId]);

    const [isHighlighted, setIsHighlighted] = useState(!!highlight);
    useEffect(() => {
        if (!highlight) return;
        setIsHighlighted(true);
        rowRef.current?.scrollIntoView({ block: "center" });
        const end = () => {
            setIsHighlighted(false);
            stop();
        };
        const stop = () => {
            for (const type of SONG_HIGHLIGHT_END_EVENTS) window.removeEventListener(type, end, true);
        };
        for (const type of SONG_HIGHLIGHT_END_EVENTS) {
            window.addEventListener(type, end, { capture: true, passive: true });
        }
        return stop;
    }, [highlight]);

    // Opening the comments clears the unread count (and marks those bells read).
    useEffect(() => {
        if (!showComments || unread === 0) return;
        setUnread(0);
        void markSongCommentsSeenAction(trackId);
    }, [showComments, unread, trackId]);

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        const onPlay = () => setIsPlaying(true);
        const onStop = () => setIsPlaying(false);
        el.addEventListener("play", onPlay);
        el.addEventListener("pause", onStop);
        el.addEventListener("ended", onStop);
        el.addEventListener("error", onStop);
        return () => {
            el.removeEventListener("play", onPlay);
            el.removeEventListener("pause", onStop);
            el.removeEventListener("ended", onStop);
            el.removeEventListener("error", onStop);
        };
    }, [audioRef]);

    const details = [duration, isUnavailable ? SONG_UNAVAILABLE_LABEL : null].filter(Boolean).join(" · ");

    // Just hidden by a superadmin on this page (just-hidden-songs.ts): gone at once, and its audio stops.
    const isJustHidden = useIsJustHidden(trackId);
    if (isJustHidden) return null;

    return (
        <li
            ref={rowRef}
            id={songRowId(trackId)}
            data-comments-open={showComments ? "true" : undefined}
            data-highlight-comment={openComments && highlightCommentId ? highlightCommentId : undefined}
            data-highlighted={isHighlighted ? "true" : undefined}
            className={cn(
                "group flex scroll-mt-24 flex-col gap-0.5 rounded-md px-1.5 py-1.5 transition-colors duration-700 hover:bg-gray-50 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2",
                isHighlighted && "bg-orange-50 ring-2 ring-orange-300",
            )}
        >
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <button
                    type="button"
                    onClick={() => void togglePlay()}
                    disabled={isUnavailable}
                    aria-label={
                        isUnavailable
                            ? `${title} isn't available`
                            : isChecking
                              ? `Loading ${title}`
                              : isPlaying
                                ? `Pause ${title}`
                                : `Play ${title}`
                    }
                    aria-busy={isLoading || isChecking || undefined}
                    // The compact rows' colours: pale orange, solid orange on hover and while playing, grey
                    // only when the song can't be played. 40px here, for a thumb.
                    className={cn(
                        "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full transition-colors",
                        isUnavailable
                            ? "cursor-not-allowed bg-gray-300 text-gray-500"
                            : isPlaying
                              ? "bg-[#FE801B] text-white"
                              : "bg-orange-100 text-orange-700 hover:bg-[#FE801B] hover:text-white group-hover:bg-[#FE801B] group-hover:text-white",
                    )}
                >
                    {fadeWait || isLoading || isChecking ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isPlaying ? (
                        <Pause className="h-4 w-4" />
                    ) : (
                        <Play className="h-4 w-4 pl-0.5" />
                    )}
                </button>
                <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-medium text-gray-800">{title}</span>
                        {isMain && (
                            <span className="shrink-0 rounded bg-orange-100 px-1.5 py-0.5 text-[11px] font-semibold text-orange-700">
                                Main
                            </span>
                        )}
                    </div>
                    {showAlbum && album && <div className="truncate text-xs text-gray-500">{album}</div>}
                </div>
                {details && <span className="flex-shrink-0 text-xs text-gray-500">{details}</span>}
            </div>
            <div className="flex flex-wrap items-center gap-x-1 pl-[52px] sm:flex-nowrap sm:pl-0">
                <button
                    type="button"
                    onClick={() => setShowComments(true)}
                    aria-label={`Comments on ${title}: ${commentCount}`}
                    className="flex h-10 min-w-[40px] flex-shrink-0 items-center justify-center gap-1 rounded-full px-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                >
                    <MessageCircle className="h-4 w-4" />
                    <span className="text-xs">{commentCount}</span>
                    {unread > 0 && (
                        <span className="ml-0.5 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                            {unread} new<span className="sr-only"> unread {unread === 1 ? "comment" : "comments"}</span>
                        </span>
                    )}
                </button>
                <OvateButton trackId={trackId} circle={circle} user={user} className="h-10 w-10" />
                {canFavorite && (
                    <TrackFavoriteButton
                        trackId={trackId}
                        title={title}
                        initialIsFavorite={!!isFavorite}
                        className="h-10 w-10"
                    />
                )}
                {typeof ovationCount === "number" && (
                    <span className="px-1 text-xs text-gray-400" title="Total ovations — visible only to you">
                        {ovationCount} {ovationCount === 1 ? "ovation" : "ovations"}
                    </span>
                )}
                <SongActionsMenu
                    trackId={trackId}
                    title={title}
                    share={
                        isSongShareable(circle)
                            ? { artistHandle: circle.handle!, artistName: circle.name ?? circle.handle! }
                            : undefined
                    }
                    manage={canManage ? { album, albums } : undefined}
                />
            </div>
            {/* BACKLOG 84: on its own line under the row, lined up with the title. */}
            <SongSeekBar audioRef={audioRef} title={title} durationSec={durationSec} className="pl-[52px]" />
            <audio
                ref={audioRef}
                src={streamUrl}
                // Song details load with the page, so a missing file says "not available" straight away
                // on desktop (as the Music tab did before). iPhones load nothing until a tap.
                preload="metadata"
                className="hidden"
                controlsList="nodownload noplaybackrate"
                onContextMenu={(e) => e.preventDefault()}
            >
                Your browser does not support the audio element.
            </audio>
            <Dialog open={showComments} onOpenChange={setShowComments}>
                <DialogContent className="max-h-[90vh] w-full max-w-lg overflow-y-auto">
                    <div className="hidden">
                        <DialogTitle>Comments on {title}</DialogTitle>
                    </div>
                    <SongCommentsPanel
                        trackId={trackId}
                        circle={circle}
                        user={user}
                        onCommentCountChange={setCommentCount}
                        highlightCommentId={highlightCommentId}
                    />
                </DialogContent>
            </Dialog>
        </li>
    );
};

export default TrackRow;

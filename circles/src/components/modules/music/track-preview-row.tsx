"use client";

import React, { useEffect, useState } from "react";
import { Loader2, MessageCircle, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { useExclusiveAudio, useSongFadeWait } from "@/lib/audio/use-exclusive-audio";
import { SongSeekBar } from "./song-seek-bar";
import { Circle, UserPrivate } from "@/models/models";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SongCommentsPanel } from "./song-comments-panel";
import { OvateButton } from "./ovate-button";
import { TrackFavoriteButton } from "./track-favorite-button";
import { SONG_UNAVAILABLE_LABEL } from "@/lib/peerify/song-availability";
import { useFreshSongPlay } from "./use-fresh-song-play";
import { SongActionsMenu } from "./song-actions-menu";
import { isSongShareable } from "@/lib/peerify/song-share";

type TrackPreviewRowProps = {
    trackId: string;
    title: string;
    durationSec?: number;
    streamUrl: string;
    commentCount: number;
    circle: Circle;
    user: UserPrivate | null;
    // Server-decided (getTracksForCirclePreviewAction): the viewer may favourite, and whether this one is.
    canFavorite?: boolean;
    isFavorite?: boolean;
};

const formatDuration = (durationSec?: number): string | null => {
    if (!durationSec || durationSec <= 0) return null;
    const mins = Math.floor(durationSec / 60);
    const secs = Math.floor(durationSec % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export const TrackPreviewRow: React.FC<TrackPreviewRowProps> = ({
    trackId,
    title,
    durationSec,
    streamUrl,
    commentCount,
    circle,
    user,
    canFavorite,
    isFavorite,
}) => {
    const audioRef = useExclusiveAudio();
    // BACKLOG 76: "loading" while the song it replaced fades out.
    const fadeWait = useSongFadeWait(audioRef);
    const [isPlaying, setIsPlaying] = useState(false);
    // Play asks for a fresh link (item 82, use-fresh-song-play.ts). The song can't be played: the only
    // time the button is grey, and the row says "not available" as the Playlist does (with a toast).
    // While it loads, or checks a song whose details didn't load: a spinner, never "not available".
    const { isUnavailable, isLoading, isChecking, togglePlay: playOrPause } = useFreshSongPlay(trackId, audioRef);
    const [showComments, setShowComments] = useState(false);
    const [liveCommentCount, setLiveCommentCount] = useState(commentCount);
    const duration = formatDuration(durationSec);

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        const onPlay = () => setIsPlaying(true);
        const onPauseOrEnd = () => setIsPlaying(false);
        el.addEventListener("play", onPlay);
        el.addEventListener("pause", onPauseOrEnd);
        el.addEventListener("ended", onPauseOrEnd);
        el.addEventListener("error", onPauseOrEnd);
        return () => {
            el.removeEventListener("play", onPlay);
            el.removeEventListener("pause", onPauseOrEnd);
            el.removeEventListener("ended", onPauseOrEnd);
            el.removeEventListener("error", onPauseOrEnd);
        };
    }, [audioRef]);

    const togglePlay = (e: React.MouseEvent) => {
        e.stopPropagation();
        void playOrPause();
    };

    return (
        <li className="group flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-1.5 py-1.5 hover:bg-gray-50">
            <button
                type="button"
                onClick={togglePlay}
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
                // Pale orange with an orange icon; solid orange on hover and while playing. Grey only
                // when the song can't be played (Tim, 2026-12-11: grey read as "not available").
                className={cn(
                    "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full transition-colors",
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
            <span className="flex-1 truncate text-sm text-gray-700">
                {title}
                {isUnavailable && <span className="text-gray-500"> · {SONG_UNAVAILABLE_LABEL}</span>}
            </span>
            {duration && <span className="flex-shrink-0 text-xs text-gray-500">{duration}</span>}
            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={(e) => {
                    e.stopPropagation();
                    setShowComments(true);
                }}
                className="flex h-auto flex-shrink-0 items-center gap-1 px-1.5 py-1 text-gray-500 hover:text-gray-900"
            >
                <MessageCircle className="h-3.5 w-3.5" />
                <span className="text-xs">{liveCommentCount}</span>
            </Button>
            <OvateButton trackId={trackId} circle={circle} user={user} />
            {canFavorite && <TrackFavoriteButton trackId={trackId} title={title} initialIsFavorite={!!isFavorite} />}
            {isSongShareable(circle) && (
                <SongActionsMenu
                    trackId={trackId}
                    title={title}
                    share={{ artistHandle: circle.handle!, artistName: circle.name ?? circle.handle! }}
                    triggerClassName="h-8 w-8"
                />
            )}
            {/* BACKLOG 84: on its own line under the row, lined up with the title. */}
            <SongSeekBar audioRef={audioRef} title={title} durationSec={durationSec} className="pl-11" />
            <audio
                ref={audioRef}
                src={streamUrl}
                preload="none"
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
                        onCommentCountChange={setLiveCommentCount}
                    />
                </DialogContent>
            </Dialog>
        </li>
    );
};

export default TrackPreviewRow;

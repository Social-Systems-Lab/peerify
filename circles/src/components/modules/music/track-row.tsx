"use client";

import React, { useEffect, useState } from "react";
import { Circle, UserPrivate } from "@/models/models";
import AudioPlayer from "./audio-player";
import TrackDeleteButton from "./track-delete-button";
import TrackEditButton from "./track-edit-button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { SongCommentsPanel } from "./song-comments-panel";
import { markSongCommentsSeenAction } from "./comment-actions";
import { OvateButton } from "./ovate-button";
import { TrackFavoriteButton } from "./track-favorite-button";

type TrackRowProps = {
    trackId: string;
    title: string;
    // Item 72: the song's album, and the artist's album names (for the Edit dialog's suggestions).
    album?: string;
    albums?: string[];
    // Item 72: show the album under the title (Featured songs; More songs have album headings), and
    // mark the Main song.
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
};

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
}) => {
    const [showComments, setShowComments] = useState(!!openComments);

    // Following another link to this song while already on the page.
    useEffect(() => {
        if (openComments) setShowComments(true);
    }, [openComments, highlightCommentId]);
    const [commentCount, setCommentCount] = useState(initialCommentCount);
    const [unread, setUnread] = useState(unreadCommentCount ?? 0);

    // Opening the comments clears the unread count (and marks those bells read).
    useEffect(() => {
        if (!showComments || unread === 0) return;
        setUnread(0);
        void markSongCommentsSeenAction(trackId);
    }, [showComments, unread, trackId]);

    return (
        <li className="flex flex-col gap-2 rounded-lg border p-4">
            <div className="flex min-w-0 flex-col">
                <span className="flex items-center gap-2 font-medium">
                    <span className="min-w-0 break-words">{title}</span>
                    {isMain && (
                        <span className="shrink-0 rounded bg-orange-100 px-1.5 py-0.5 text-[11px] font-semibold text-orange-700">
                            Main
                        </span>
                    )}
                </span>
                {showAlbum && album && <span className="text-xs text-gray-500">{album}</span>}
            </div>
            <AudioPlayer src={streamUrl} durationSec={durationSec} />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowComments(true)}
                    className="flex items-center gap-1 px-2 text-gray-600 hover:text-gray-900"
                >
                    <MessageCircle className="h-4 w-4" />
                    <span className="text-xs">{commentCount}</span>
                    {unread > 0 && (
                        <span className="ml-1 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                            {unread} new<span className="sr-only"> unread {unread === 1 ? "comment" : "comments"}</span>
                        </span>
                    )}
                </Button>
                <OvateButton trackId={trackId} circle={circle} user={user} />
                {canFavorite && (
                    <TrackFavoriteButton trackId={trackId} title={title} initialIsFavorite={!!isFavorite} showLabel />
                )}
                {typeof ovationCount === "number" && (
                    <span className="text-xs text-gray-400" title="Total ovations — visible only to you">
                        {ovationCount} {ovationCount === 1 ? "ovation" : "ovations"}
                    </span>
                )}
                {canManage && <TrackEditButton trackId={trackId} title={title} album={album} albums={albums} />}
                {canManage && <TrackDeleteButton trackId={trackId} title={title} />}
            </div>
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

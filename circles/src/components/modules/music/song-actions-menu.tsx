"use client";

import React, { useState } from "react";
import { useAtomValue } from "jotai";
import { EyeOff, MoreHorizontal, Pencil, Share2, Trash2 } from "lucide-react";
import { userAtom } from "@/lib/data/atoms";
import { cn } from "@/lib/utils";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/use-toast";
import { getSongShareTitle, getSongShareUrl, shareSong } from "@/lib/peerify/song-share";
import { TrackEditDialog } from "./track-edit-button";
import { TrackDeleteDialog } from "./track-delete-button";
import { SongHideDialog } from "./song-hide-dialog";

type SongActionsMenuProps = {
    trackId: string;
    title: string;
    // "Share song": the artist's handle and name, only for a song that may be shared
    // (isSongShareable: published, public artist profile). Absent: no Share.
    share?: { artistHandle: string; artistName: string };
    // Edit and Delete: the artist's admins on the Music tab only (Music.tsx decides; the server
    // checks again).
    manage?: { album?: string; albums: string[] };
    // The trigger's size: 40px on the Music tab, About page and Playlist; smaller in the compact
    // lists of the map popup and Discover card.
    triggerClassName?: string;
};

// The ⋯ on a song row (Tim, 2026-12-14 and 2026-12-15): "Share song" for everyone, first; Edit and
// Delete under it for the artist's admins where they had them. A menu keeps the row short on a phone.
// Nothing is shown when there's nothing to offer (e.g. a draft profile, seen by a fan).
// "Hide song" (BACKLOG 101, part 1): superadmins only, last, wherever this menu shows; the server checks
// again, and the artist's own admins never get it.
export const SongActionsMenu: React.FC<SongActionsMenuProps> = ({
    trackId,
    title,
    share,
    manage,
    triggerClassName,
}) => {
    const { toast } = useToast();
    const [editing, setEditing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [hiding, setHiding] = useState(false);
    const isSuperadmin = useAtomValue(userAtom)?.isAdmin === true;

    if (!share && !manage && !isSuperadmin) return null;

    // Straight from the tap: browsers open the share menu only in response to one.
    const onShare = async () => {
        if (!share) return;
        const outcome = await shareSong({
            title: getSongShareTitle(title, share.artistName),
            url: getSongShareUrl(share.artistHandle, trackId),
        });
        if (outcome === "copied") toast({ title: "Link copied" });
        if (outcome === "failed") {
            toast({
                title: "Couldn't copy the link",
                description: getSongShareUrl(share.artistHandle, trackId),
                variant: "destructive",
            });
        }
    };

    return (
        // The rows sit inside clickable cards (map popup, Discover): taps on the menu stay here.
        <span className="contents" onClick={(e) => e.stopPropagation()}>
            <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        aria-label={`Song options: ${title}`}
                        className={cn(
                            "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900",
                            triggerClassName,
                        )}
                    >
                        <MoreHorizontal className="h-5 w-5" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                    {share && (
                        <DropdownMenuItem className="min-h-[40px]" onSelect={() => void onShare()}>
                            <Share2 className="mr-2 h-4 w-4" />
                            <span>Share song</span>
                        </DropdownMenuItem>
                    )}
                    {manage && (
                        <>
                            <DropdownMenuItem className="min-h-[40px]" onSelect={() => setEditing(true)}>
                                <Pencil className="mr-2 h-4 w-4" />
                                <span>Edit</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem className="min-h-[40px] text-red-600" onSelect={() => setDeleting(true)}>
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete</span>
                            </DropdownMenuItem>
                        </>
                    )}
                    {isSuperadmin && (
                        <DropdownMenuItem className="min-h-[40px] text-red-600" onSelect={() => setHiding(true)}>
                            <EyeOff className="mr-2 h-4 w-4" />
                            <span>Hide song</span>
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
            {manage && (
                <>
                    <TrackEditDialog
                        trackId={trackId}
                        title={title}
                        album={manage.album}
                        albums={manage.albums}
                        open={editing}
                        onOpenChange={setEditing}
                    />
                    <TrackDeleteDialog trackId={trackId} title={title} open={deleting} onOpenChange={setDeleting} />
                </>
            )}
            {isSuperadmin && <SongHideDialog trackId={trackId} title={title} open={hiding} onOpenChange={setHiding} />}
        </span>
    );
};

export default SongActionsMenu;

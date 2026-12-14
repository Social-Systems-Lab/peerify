"use client";

import React, { useState } from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TrackEditDialog } from "./track-edit-button";
import { TrackDeleteDialog } from "./track-delete-button";

type SongActionsMenuProps = {
    trackId: string;
    title: string;
    album?: string;
    albums: string[];
};

// The ⋯ on a song row on the Music tab (Tim, 2026-12-14): Edit and Delete, for the artist's admins only
// (Music.tsx decides; the server checks again). A menu keeps the row short enough for a phone.
export const SongActionsMenu: React.FC<SongActionsMenuProps> = ({ trackId, title, album, albums }) => {
    const [editing, setEditing] = useState(false);
    const [deleting, setDeleting] = useState(false);

    return (
        <>
            <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        aria-label={`Song options: ${title}`}
                        className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                    >
                        <MoreHorizontal className="h-5 w-5" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem className="min-h-[40px]" onSelect={() => setEditing(true)}>
                        <Pencil className="mr-2 h-4 w-4" />
                        <span>Edit</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="min-h-[40px] text-red-600" onSelect={() => setDeleting(true)}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        <span>Delete</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <TrackEditDialog
                trackId={trackId}
                title={title}
                album={album}
                albums={albums}
                open={editing}
                onOpenChange={setEditing}
            />
            <TrackDeleteDialog trackId={trackId} title={title} open={deleting} onOpenChange={setDeleting} />
        </>
    );
};

export default SongActionsMenu;

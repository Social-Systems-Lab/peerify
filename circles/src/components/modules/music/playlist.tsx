"use client";

// The Playlist (item 73, Tim 2026-12-11): the songs the signed-in person favourited, on their own
// profile. One song at a time: no play-all, no autoplay, no next song. Only the owner ever gets here
// (route guard and page check). The name stays "Playlist" on purpose, for later paid-member playlists.

import React, { useState } from "react";
import type { PlaylistItem } from "@/lib/data/track-favorites";
import PlaylistRow from "./playlist-row";
import { useJustHiddenSongs } from "./just-hidden-songs";

type PlaylistProps = {
    items: PlaylistItem[];
};

export const Playlist: React.FC<PlaylistProps> = ({ items }) => {
    // Rows taken out stay known here, so Undo can put them back in place.
    const [removed, setRemoved] = useState<Set<string>>(new Set());
    // Also leaves out a song a superadmin just hid here (just-hidden-songs.ts).
    const justHidden = useJustHiddenSongs();
    const visible = items.filter((item) => !removed.has(item.trackId) && !justHidden.has(item.trackId));

    const setRowRemoved = (trackId: string, isRemoved: boolean) =>
        setRemoved((prev) => {
            const next = new Set(prev);
            if (isRemoved) next.add(trackId);
            else next.delete(trackId);
            return next;
        });

    return (
        <div className="p-2 md:p-4">
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-1">
                <h2 className="text-xl font-semibold">Playlist</h2>
                <p className="mb-3 text-sm text-gray-500">Only you can see this.</p>
                {visible.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-4 text-sm text-gray-600">
                        No songs yet. Tap ☆ on a song to add it here.
                    </p>
                ) : (
                    <ul className="flex flex-col divide-y rounded-lg border bg-white">
                        {visible.map((item) => (
                            <PlaylistRow
                                key={item.trackId}
                                item={item}
                                onRemoved={() => setRowRemoved(item.trackId, true)}
                                onRestored={() => setRowRemoved(item.trackId, false)}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default Playlist;

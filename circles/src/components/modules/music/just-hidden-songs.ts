"use client";

// Songs a superadmin hid in this browser tab (BACKLOG 101, 2026-12-24 fix). "Hide song" refreshes the
// page's server data, but that takes a moment, and the song lists of Discover's open card and the map
// popup are loaded once into the browser and never refreshed. Every song row (TrackRow on the Music tab
// and About page, TrackPreviewList in Discover and the map popup, the Playlist) and Discover's play button
// leave out a song in this set at once. Restore in Admin → Hidden songs takes it out again.

import { atom, useAtomValue, useSetAtom } from "jotai";

export const justHiddenSongsAtom = atom<ReadonlySet<string>>(new Set<string>());

export const useIsJustHidden = (trackId: string | undefined): boolean => {
    const hidden = useAtomValue(justHiddenSongsAtom);
    return !!trackId && hidden.has(trackId);
};

export const useJustHiddenSongs = (): ReadonlySet<string> => useAtomValue(justHiddenSongsAtom);

export const useSetSongJustHidden = () => {
    const set = useSetAtom(justHiddenSongsAtom);
    return (trackId: string, hidden: boolean) =>
        set((prev) => {
            if (prev.has(trackId) === hidden) return prev;
            const next = new Set(prev);
            if (hidden) next.add(trackId);
            else next.delete(trackId);
            return next;
        });
};

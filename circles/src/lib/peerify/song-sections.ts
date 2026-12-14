// Which of an artist's songs are Featured, which one is Main, and which go under "More songs" (item
// 72, 2026-12-14). Every place that shows an artist's songs uses this one function, so the rules live
// here only: the About page, the Music tab, the map popup and slider panel, Discover.
//
// Stored on the artist circle (both optional, nothing else is stored):
// - featuredTrackIds: the artist's own choice of Featured songs (1 to 3). Missing = never chosen.
// - featuredTrackId: the Main song (the field predates item 72 and always meant "plays first").
//
// Never chosen (every artist before item 72): Featured = the 3 OLDEST songs. For an artist with up to
// 3 songs that is all of them, so nothing looks different; when they upload a 4th, their current songs
// stay Featured and the new one goes under More songs, without anything being written.
// Chosen: Featured = the chosen songs that still exist. If none of them is left but the artist still
// has songs, the never-chosen rule applies again, so Featured is never empty while there are songs.
//
// Main = featuredTrackId when it is one of the Featured songs, otherwise the newest Featured song.
// Order: Featured = Main first, then newest first (exactly the order before item 72); More songs =
// newest first (groupSongsByAlbum groups them for display).

import { MAX_FEATURED_SONGS } from "./music-limits";

export type SongLike = { _id?: unknown; createdAt: Date | string };

export type SongCircleFields = {
    featuredTrackId?: string | null;
    featuredTrackIds?: string[] | null;
};

export type SongSections<T> = {
    main: T | null;
    featured: T[]; // Main first
    more: T[]; // newest first
};

const idOf = (song: SongLike) => String(song._id);
const timeOf = (song: SongLike) => new Date(song.createdAt).getTime();

// Oldest first; ties broken by id so every caller gets the same order.
const oldestFirst = <T extends SongLike>(a: T, b: T) =>
    timeOf(a) - timeOf(b) || (idOf(a) < idOf(b) ? -1 : idOf(a) > idOf(b) ? 1 : 0);
const newestFirst = <T extends SongLike>(a: T, b: T) => -oldestFirst(a, b);

/** The ids the never-chosen rule features: the artist's 3 oldest songs. */
const defaultFeatured = <T extends SongLike>(songs: T[]): T[] =>
    [...songs].sort(oldestFirst).slice(0, MAX_FEATURED_SONGS);

export const resolveSongSections = <T extends SongLike>(
    songs: T[],
    circle: SongCircleFields | null | undefined,
): SongSections<T> => {
    if (songs.length === 0) return { main: null, featured: [], more: [] };

    const byId = new Map(songs.map((song) => [idOf(song), song]));
    let featured: T[] = [];
    if (Array.isArray(circle?.featuredTrackIds)) {
        const seen = new Set<string>();
        for (const id of circle!.featuredTrackIds) {
            const song = byId.get(String(id));
            if (!song || seen.has(idOf(song))) continue;
            seen.add(idOf(song));
            featured.push(song);
            if (featured.length === MAX_FEATURED_SONGS) break;
        }
    }
    if (featured.length === 0) featured = defaultFeatured(songs);

    featured.sort(newestFirst);
    const stored = circle?.featuredTrackId ? String(circle.featuredTrackId) : null;
    const main = featured.find((song) => idOf(song) === stored) ?? featured[0];
    featured = [main, ...featured.filter((song) => song !== main)];

    const featuredIds = new Set(featured.map(idOf));
    const more = songs.filter((song) => !featuredIds.has(idOf(song))).sort(newestFirst);
    return { main, featured, more };
};

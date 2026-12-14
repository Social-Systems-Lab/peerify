// Album names on songs (item 72, 2026-12-14): an optional plain-text field per song (Track.album).
// Songs are grouped on the name with surrounding and repeated spaces removed and upper/lower case
// ignored, so "Live at Home" and "live at home " are one album. A group's heading is the spelling
// of its newest song. Pure functions, used by the server pages and the upload/edit forms.

export type AlbumSong = { _id?: unknown; createdAt: Date | string; album?: string | null };

export type AlbumGroup<T> = {
    album: string | null; // null = songs with no album ("Other songs")
    songs: T[];
};

/** What gets stored: trimmed, inner runs of spaces made single; empty = no album (undefined). */
export const normalizeAlbum = (raw: unknown): string | undefined => {
    if (typeof raw !== "string") return undefined;
    const name = raw.replace(/\s+/g, " ").trim();
    return name ? name : undefined;
};

const albumKey = (album: string | null | undefined) => normalizeAlbum(album)?.toLowerCase() ?? null;
const timeOf = (song: AlbumSong) => new Date(song.createdAt).getTime();
const idOf = (song: AlbumSong) => String(song._id);
const oldestFirst = (a: AlbumSong, b: AlbumSong) =>
    timeOf(a) - timeOf(b) || (idOf(a) < idOf(b) ? -1 : idOf(a) > idOf(b) ? 1 : 0);

/**
 * Groups songs for "More songs": albums first, the album with the newest song first; inside an
 * album, songs in upload order (oldest first). Songs with no album come last, newest first, in one
 * group with album null. When no song has an album there is just that one group.
 */
export const groupSongsByAlbum = <T extends AlbumSong>(songs: T[]): AlbumGroup<T>[] => {
    const byKey = new Map<string, T[]>();
    const loose: T[] = [];
    for (const song of songs) {
        const key = albumKey(song.album);
        if (key === null) loose.push(song);
        else byKey.set(key, [...(byKey.get(key) ?? []), song]);
    }
    const albums = [...byKey.values()].map((group) => {
        const ordered = [...group].sort(oldestFirst);
        const newest = ordered[ordered.length - 1];
        return { album: normalizeAlbum(newest.album)!, songs: ordered, newest };
    });
    albums.sort((a, b) => -oldestFirst(a.newest, b.newest));
    const groups: AlbumGroup<T>[] = albums.map(({ album, songs }) => ({ album, songs }));
    if (loose.length > 0) groups.push({ album: null, songs: [...loose].sort((a, b) => -oldestFirst(a, b)) });
    return groups;
};

/** The artist's album names for the form's suggestions: one spelling each, newest album first. */
export const albumSuggestions = (songs: AlbumSong[]): string[] =>
    groupSongsByAlbum(songs)
        .map((group) => group.album)
        .filter((album): album is string => album !== null);

// A song whose audio won't load (its file is missing, or the link was refused or has expired), said
// the same way everywhere (2026-12-14): the Playlist, the Music tab, the About page and the compact
// rows. Before, the Music tab and the About page showed the browser's own player error ("Error" on an
// iPhone, a dead 0:00 player on desktop) and the compact rows only greyed out.

// After the song's other details in its row: "3:41 · not available".
export const SONG_UNAVAILABLE_LABEL = "not available";

// When someone tapped play and the song couldn't start.
export const SONG_UNAVAILABLE_TOAST = {
    title: "Can't play this song",
    description: "This song isn't available right now.",
} as const;

// 2026-12-24: "not available" only when the audio really is missing. Before, any load error of the song
// (a slow or dropped connection, a busy server) greyed it out for good while the page loaded.

// When the song couldn't be loaded but may well be there (connection, server busy): try again.
export const SONG_LOAD_FAILED_TOAST = {
    title: "Couldn't load this song",
    description: "Check your connection and tap play to try again.",
} as const;

// A play link checked against the audio server: the first byte only.
// "playable": it answers with audio. "missing": 404, the server's answer for a missing file and for a
// song that was deleted or hidden. "failed": no answer, or any other error (expired link, server busy,
// offline): it may well play on another try.
export type SongLinkCheck = "playable" | "missing" | "failed";

export const checkSongLink = async (url: string, fetchImpl: typeof fetch = fetch): Promise<SongLinkCheck> => {
    try {
        const response = await fetchImpl(url, { headers: { Range: "bytes=0-0" }, cache: "no-store" });
        void response.body?.cancel().catch(() => undefined);
        if (response.ok) return "playable";
        return response.status === 404 ? "missing" : "failed";
    } catch {
        return "failed";
    }
};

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

type AudioLike = Pick<EventTarget, "addEventListener" | "removeEventListener"> & { error?: unknown };

/**
 * Calls onUnavailable once when the audio can't load, with whether play had been asked for (a tap:
 * say so in a toast) or not (it failed while loading the page: just show it in the row). Also when it
 * had already failed before this was attached. Returns the cleanup.
 */
export const watchSongAvailability = (el: AudioLike, onUnavailable: (afterPlay: boolean) => void) => {
    let afterPlay = false;
    let reported = false;
    const report = () => {
        if (reported) return;
        reported = true;
        onUnavailable(afterPlay);
    };
    const onPlay = () => {
        afterPlay = true;
    };
    el.addEventListener("play", onPlay);
    el.addEventListener("error", report);
    if (el.error) report();
    return () => {
        el.removeEventListener("play", onPlay);
        el.removeEventListener("error", report);
    };
};

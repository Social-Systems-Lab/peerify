// What's wrong with a chosen song file, if anything (2026-12-14). The upload form runs this as soon
// as a file is chosen, so a file that would be refused is never sent; uploadTrackAction runs the same
// check on the server. Returns the message to show, or null when the file is fine.

import { MAX_SONG_FILE_BYTES } from "./music-limits";

export type SongFileInfo = { name: string; size: number; type?: string };

const EXPORT_HINT = "Try exporting it as a 192 or 256 kbps MP3.";
const MP3_TYPES = new Set(["", "audio/mpeg", "audio/mp3"]);

/** Megabytes with one decimal, without a trailing ".0" (13.4, 25). */
export const formatMegabytes = (size: number) => {
    const mb = Math.round((size / (1024 * 1024)) * 10) / 10;
    return Number.isInteger(mb) ? String(mb) : mb.toFixed(1);
};

const isMp3 = (file: SongFileInfo) =>
    file.name.toLowerCase().endsWith(".mp3") && MP3_TYPES.has((file.type ?? "").toLowerCase());

export const songFileProblem = (file: SongFileInfo): string | null => {
    if (!isMp3(file)) return `This file isn't an MP3. Songs need to be MP3 files. ${EXPORT_HINT}`;
    if (file.size <= 0) return "This file is empty. Please choose another one.";
    if (file.size > MAX_SONG_FILE_BYTES) {
        return `This file is ${formatMegabytes(file.size)} MB. Songs can be up to ${formatMegabytes(
            MAX_SONG_FILE_BYTES,
        )} MB. ${EXPORT_HINT}`;
    }
    return null;
};

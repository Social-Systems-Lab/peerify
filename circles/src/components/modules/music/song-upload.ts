// Runs the song upload from the form and always comes back with an answer (2026-12-14). A server
// action can throw instead of answering: a request the server couldn't read (a 13 MB upload cut off
// at 10 MB crashed the whole Music page on staging), a lost connection, a deploy in between. Thrown
// inside the form's transition, that reached the page's error boundary ("Application error"). Here it
// becomes a normal failed result that the form shows.

import type { UploadTrackResult } from "./actions";

export const UPLOAD_FAILED_MESSAGE =
    "The upload didn't go through. Check that the file is an MP3 of up to 20 MB and try again.";

export const runSongUpload = async (
    upload: (formData: FormData) => Promise<UploadTrackResult>,
    formData: FormData,
): Promise<UploadTrackResult> => {
    try {
        const result = await upload(formData);
        if (result?.success) return result;
        return { success: false, message: result?.message || UPLOAD_FAILED_MESSAGE };
    } catch (error) {
        console.error("Song upload failed:", error);
        return { success: false, message: UPLOAD_FAILED_MESSAGE };
    }
};

// Item 83 (2026-12-15): photo and attachment uploads always come back with an answer, like the song
// upload (runSongUpload, 2026-12-14). A server action can throw instead of answering: a request the
// server couldn't read, a lost connection, a deploy in between. Thrown inside a form's transition,
// that reached the page's error boundary ("Application error"); elsewhere it left the form stuck.
// Here it becomes a normal failed result, which each form already knows how to show.

export const UPLOAD_FAILED_MESSAGE =
    "The upload didn't go through. Check your connection and try again. A very large photo or file may need to be made smaller first.";

type Answer = { success: boolean; message?: string };

/**
 * Runs the upload and returns its answer, or { success: false, message } if it threw or answered
 * nothing. The failure is returned as the upload's own result type: every caller reads `success`
 * first and `message` on failure.
 */
export const runUpload = async <T extends Answer>(upload: () => Promise<T>): Promise<T> => {
    try {
        const result = await upload();
        if (result && typeof result === "object" && typeof result.success === "boolean") return result;
        return { success: false, message: UPLOAD_FAILED_MESSAGE } as T;
    } catch (error) {
        console.error("Upload failed:", error);
        return { success: false, message: UPLOAD_FAILED_MESSAGE } as T;
    }
};

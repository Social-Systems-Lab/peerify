// Item 82 (2026-12-15): Play in a compact song list asks for a fresh play link (lib/data/song-stream.ts).
"use server";

import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getSongStreamUrl } from "@/lib/data/song-stream";

export type SongStreamUrlResult = { success: true; streamUrl: string } | { success: false; message: string };

export async function getSongStreamUrlAction(trackId: string): Promise<SongStreamUrlResult> {
    // Checked at run time: a server action can be called directly with any values.
    if (typeof trackId !== "string") return { success: false, message: "This song isn't available right now." };
    try {
        const viewerDid = (await getAuthenticatedUserDid()) || undefined;
        const streamUrl = await getSongStreamUrl(viewerDid, trackId);
        if (!streamUrl) return { success: false, message: "This song isn't available right now." };
        return { success: true, streamUrl };
    } catch (error) {
        console.error("getSongStreamUrlAction failed", error);
        return { success: false, message: "Couldn't start the song. Please try again." };
    }
}

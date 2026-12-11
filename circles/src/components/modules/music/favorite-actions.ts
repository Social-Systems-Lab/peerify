// Peerify: favourite or unfavourite a song (item 73, the Playlist). The person is always the session's
// own; nothing here takes a DID from the caller. No notification and no count, for anyone.
"use server";

import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { setTrackFavorite, type SetTrackFavoriteResult } from "@/lib/data/track-favorites";

export async function setTrackFavoriteAction(trackId: string, favorite: boolean): Promise<SetTrackFavoriteResult> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "Sign in to add songs to your Playlist" };
    }
    // Checked at run time: a server action can be called directly with any values.
    if (typeof trackId !== "string" || typeof favorite !== "boolean") {
        return { success: false, message: "Song not found" };
    }
    try {
        return await setTrackFavorite(userDid, trackId, favorite);
    } catch (error) {
        console.error("setTrackFavoriteAction failed", error);
        return { success: false, message: "Couldn't update your Playlist. Please try again." };
    }
}

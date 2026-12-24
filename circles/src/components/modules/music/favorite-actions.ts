// Peerify: favourite or unfavourite a song (item 73, the Playlist). The person is always the session's
// own; nothing here takes a DID from the caller. No notification and no count, for anyone.
"use server";

import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import {
    getPlaylistStreamUrl,
    hasAnyTrackFavorite,
    setTrackFavorite,
    type SetTrackFavoriteResult,
} from "@/lib/data/track-favorites";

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

// Play from the Playlist: a fresh signed stream URL, only for a song in the caller's own favourites
// that is still playable for them. Checked at tap time, so a song unpublished or deleted while the
// Playlist is open can't be started from it.
export async function getPlaylistStreamUrlAction(
    trackId: string,
): Promise<{ success: true; streamUrl: string } | { success: false; unavailable: boolean; message: string }> {
    // unavailable: false when asking failed (try again), as getSongStreamUrlAction.
    const userDid = await getAuthenticatedUserDid();
    if (!userDid || typeof trackId !== "string") {
        return { success: false, unavailable: true, message: "This song isn't available" };
    }
    try {
        const streamUrl = await getPlaylistStreamUrl(userDid, trackId);
        if (!streamUrl) return { success: false, unavailable: true, message: "This song isn't available right now." };
        return { success: true, streamUrl };
    } catch (error) {
        console.error("getPlaylistStreamUrlAction failed", error);
        return { success: false, unavailable: false, message: "Couldn't start the song. Please try again." };
    }
}

// The caller's own "has any favourite" flag, for their Playlist tab (when the client doesn't know it
// yet, e.g. after signing in without a page load).
export async function getMyPlaylistStatusAction(): Promise<{ did: string; hasFavoriteTracks: boolean } | null> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) return null;
    return { did: userDid, hasFavoriteTracks: await hasAnyTrackFavorite(userDid) };
}

"use server";

// Superadmin takedown (BACKLOG 101, part 1): Hide song (the ⋯ menu), and Admin → Hidden songs (list and
// Restore). Superadmins only (isAdmin), checked here on every call: no role in the song's circle is
// needed, and the artist's own admins can't use these. Rules in lib/data/track-takedown.ts.

import { revalidatePath } from "next/cache";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getUserPrivate } from "@/lib/data/user";
import { hideTrack, listHiddenTracks, restoreTrack, type HiddenSongItem } from "@/lib/data/track-takedown";
import { TAKEDOWN_UNAUTHORIZED } from "@/lib/peerify/song-takedown";

type ActionResult = { success: boolean; message?: string };

const getSuperadminDid = async (): Promise<string | null> => {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) return null;
    const user = await getUserPrivate(userDid).catch(() => null);
    return user?.isAdmin === true ? userDid : null;
};

const refresh = (circleHandle?: string) => {
    if (circleHandle) revalidatePath(`/circles/${circleHandle}`, "layout");
    revalidatePath("/admin");
};

export async function hideSongAction(trackId: string, reason: string, note?: string): Promise<ActionResult> {
    try {
        const adminDid = await getSuperadminDid();
        if (!adminDid) return { success: false, message: TAKEDOWN_UNAUTHORIZED };
        const result = await hideTrack(String(trackId), adminDid, { reason, note });
        if (!result.ok) return { success: false, message: result.message };
        refresh(result.circleHandle);
        return { success: true, message: "Song hidden. The artist's admins have been told." };
    } catch (error) {
        console.error("hideSongAction failed:", error);
        return { success: false, message: "Couldn't hide the song. Please try again." };
    }
}

export async function restoreSongAction(trackId: string, note: string): Promise<ActionResult> {
    try {
        const adminDid = await getSuperadminDid();
        if (!adminDid) return { success: false, message: TAKEDOWN_UNAUTHORIZED };
        const result = await restoreTrack(String(trackId), adminDid, { note });
        if (!result.ok) return { success: false, message: result.message };
        refresh(result.circleHandle);
        return { success: true, message: "Song restored. The artist's admins have been told." };
    } catch (error) {
        console.error("restoreSongAction failed:", error);
        return { success: false, message: "Couldn't restore the song. Please try again." };
    }
}

export async function getHiddenSongsAction(): Promise<HiddenSongItem[]> {
    if (!(await getSuperadminDid())) return [];
    return await listHiddenTracks();
}

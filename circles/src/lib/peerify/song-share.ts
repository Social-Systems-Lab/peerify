// Share a song (2026-12-15): a plain link to the song on the artist's Music tab,
// <site>/circles/<handle>/music?track=<song id>, which scrolls to the song and highlights it. The link
// carries nothing about who shared it. Offered only for songs anyone can open from the link: a
// published artist profile whose Music tab signed-out visitors can see (a managed artist identity
// with the Music module on). Drafts never. Used by the browser (the ⋯ menus) and the server (the
// Playlist, the Music page's preview tags), so nothing here may touch the database.

import { appConfig } from "@/config/app";
import { Circle } from "@/models/models";
import { isModuleEnabled } from "@/lib/auth/client-auth";
import { getSongCommentPath } from "@/lib/utils/song-comment-link";
import { isPeerifyArtistIdentity, isPeerifyManagedIdentity } from "./artist-profile";

/** Whether this artist's songs may be shared. */
export const isSongShareable = (circle?: Partial<Circle> | null): boolean =>
    !!circle?.handle &&
    (circle.publishStatus ?? "published") === "published" &&
    isPeerifyManagedIdentity(circle) &&
    isPeerifyArtistIdentity(circle) &&
    isModuleEnabled(circle as Circle, "music");

/** The link to a song: this site (peerify.one, or the staging host on staging), no other parameters. */
export const getSongShareUrl = (artistHandle: string, trackId: string, siteUrl: string = appConfig.publicUrl) =>
    `${siteUrl.replace(/\/+$/, "")}${getSongCommentPath(artistHandle, trackId)}`;

/** "<song> · <artist>": the share menu's title and the link preview's title. */
export const getSongShareTitle = (songTitle: string, artistName: string) => `${songTitle} · ${artistName}`;

/** The link preview's description for a shared song (the Music page's preview tags). */
export const SONG_PREVIEW_DESCRIPTION = "Listen on Peerify";

export type ShareOutcome = "shared" | "cancelled" | "copied" | "failed";

type NavigatorLike = {
    share?: (data: { title?: string; url?: string }) => Promise<void>;
    clipboard?: { writeText: (text: string) => Promise<void> };
};

/**
 * Phones and tablets: a finger is the main pointer. Laptops and desktops (mouse or trackpad, a
 * touchscreen laptop too) are not, even where the browser has a share menu.
 */
export const isTouchDevice = (): boolean =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(pointer: coarse)").matches
        : false;

/**
 * On a phone or tablet, the system share menu (Tim, 2026-12-15); on a laptop or desktop the link is
 * always copied, even where the browser has a share menu. "cancelled": the person closed the share
 * menu (show nothing). A share menu that fails for another reason, or a touch device without one,
 * falls back to copying. Call it straight from the tap: browsers allow the share menu only in
 * response to one.
 */
export const shareSong = async (
    data: { title: string; url: string },
    nav: NavigatorLike | undefined = typeof navigator === "undefined" ? undefined : navigator,
    touch: boolean = isTouchDevice(),
): Promise<ShareOutcome> => {
    if (touch && typeof nav?.share === "function") {
        try {
            await nav.share({ title: data.title, url: data.url });
            return "shared";
        } catch (error) {
            if ((error as { name?: string } | null)?.name === "AbortError") return "cancelled";
        }
    }
    try {
        if (!nav?.clipboard) return "failed";
        await nav.clipboard.writeText(data.url);
        return "copied";
    } catch {
        return "failed";
    }
};

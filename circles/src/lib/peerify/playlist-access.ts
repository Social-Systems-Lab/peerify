// Client-safe (no db). The Playlist (item 73, Tim 2026-12-11): a tab on a person's own personal
// profile, listing the songs they favourited. Only that person ever sees it: not connections, not
// followers, not platform admins, not signed-out visitors. It is never stored in enabledModules
// (which reaches anonymous visitors and would tell them this person has favourited a song) and never
// appears in any circle's module settings: it switches on when the owner has a favourite.
// The route guard is /api/access; the page checks again itself (app/circles/[handle]/playlist/page.tsx).

import type { Circle } from "@/models/models";

export const PLAYLIST_MODULE = "playlist";

/** The viewer is the owner of this personal profile. Nobody else, platform admins included. */
export const isPlaylistOwner = (
    circle: Pick<Circle, "circleType" | "did"> | null | undefined,
    viewerDid: string | null | undefined,
): boolean => !!viewerDid && circle?.circleType === "user" && !!circle.did && circle.did === viewerDid;

/** For the tab bar: the owner, once they have at least one favourite. */
export const canSeePlaylistTab = (
    circle: Pick<Circle, "circleType" | "did"> | null | undefined,
    viewer: { did?: string } | null | undefined,
    playlistStatus: { did: string; hasFavoriteTracks: boolean } | null | undefined,
): boolean =>
    isPlaylistOwner(circle, viewer?.did) &&
    playlistStatus?.did === viewer?.did &&
    playlistStatus?.hasFavoriteTracks === true;

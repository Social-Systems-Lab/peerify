// Peerify: song favourites (item 73, the Playlist). A favourite is one row in `reactions` per person
// and song: { contentType: "track", contentId, userDid, reactionType: "favorite", count: 1, createdAt }.
// One row with its own createdAt keeps the data usable for later counts and trending; nothing shows a
// count yet, to anyone (Tim, 2026-12-11). Account erasure already deletes a person's reactions and
// every reaction on a deleted track (account-erasure.ts).
//
// Private: only the person who favourited ever reads their own rows. Ovation readers filter on
// reactionType "ovation" and the likers list on "like" (2026-12-11), so these rows reach no other list.

import { ObjectId } from "mongodb";
import type { Circle, Track } from "@/models/models";
import { features } from "@/lib/data/constants";
import { isAuthorized } from "@/lib/auth/auth";
import { isModuleEnabled } from "@/lib/auth/client-auth";
import { isPeerifyArtistIdentity } from "@/lib/peerify/artist-profile";
import { signAudioToken } from "@/lib/audio/audio-token";
import { statPrivateObject } from "@/lib/data/storage";
import { Circles, Members, Reactions, Tracks } from "./db";
import { NOT_HIDDEN } from "./track";
import { isCirclePublished, SAFE_CIRCLE_PROJECTION } from "./circle";
import { isSongShareable } from "@/lib/peerify/song-share";

export const FAVORITE_REACTION = "favorite";
export const PLAYLIST_LIMIT = 200;

const favoriteFilter = (userDid: string, trackId: string) => ({
    contentType: "track" as const,
    contentId: trackId,
    userDid,
    reactionType: FAVORITE_REACTION,
});

const ownFavoritesFilter = (userDid: string) => ({
    contentType: "track" as const,
    userDid,
    reactionType: FAVORITE_REACTION,
});

/** One row per person and song: favouriting twice keeps the first row and its createdAt. */
export const addTrackFavorite = async (userDid: string, trackId: string): Promise<void> => {
    await Reactions.updateOne(
        favoriteFilter(userDid, trackId),
        { $setOnInsert: { ...favoriteFilter(userDid, trackId), count: 1, createdAt: new Date() } },
        { upsert: true },
    );
};

export const removeTrackFavorite = async (userDid: string, trackId: string): Promise<void> => {
    await Reactions.deleteMany(favoriteFilter(userDid, trackId));
};

export const isTrackFavorite = async (userDid: string, trackId: string): Promise<boolean> =>
    !!(await Reactions.findOne(favoriteFilter(userDid, trackId), { projection: { _id: 1 } }));

/** Which of these songs this person has favourited. Their own rows only. */
export const getFavoriteTrackIdSet = async (userDid: string | undefined, trackIds: string[]): Promise<Set<string>> => {
    if (!userDid || trackIds.length === 0) return new Set();
    const rows = await Reactions.find(
        { ...ownFavoritesFilter(userDid), contentId: { $in: trackIds } },
        { projection: { contentId: 1 } },
    ).toArray();
    return new Set(rows.map((row) => String(row.contentId)));
};

/** Whether this person has any favourite row at all: switches their Playlist tab on. */
export const hasAnyTrackFavorite = async (userDid: string): Promise<boolean> =>
    !!(await Reactions.findOne(ownFavoritesFilter(userDid), { projection: { _id: 1 } }));

/**
 * An admin of the artist circle (or its creator): the star is hidden for them on that circle's own
 * songs, and adding is refused (Tim, 2026-12-11). Membership is read from the database, never taken
 * from the caller.
 */
export const isArtistAdminOf = async (viewerDid: string | undefined, circle: Pick<Circle, "_id" | "createdBy" | "did">) => {
    if (!viewerDid || !circle?._id) return false;
    if (circle.createdBy === viewerDid || circle.did === viewerDid) return true;
    const membership = await Members.findOne(
        { userDid: viewerDid, circleId: String(circle._id) },
        { projection: { userGroups: 1 } },
    );
    return !!membership?.userGroups?.includes("admins");
};

/**
 * Whether this signed-in person may play the song from their Playlist, and favourite it: the
 * artist circle exists, is a Peerify artist identity, is published (a draft never, even for its own
 * admins), has its Music module on, and still lets this person view its music. "No longer public"
 * means exactly this (Tim, 2026-12-11): a circle's isPublic flag is only about follow approval.
 */
export const isArtistMusicOpenTo = async (circle: Circle | null | undefined, viewerDid: string): Promise<boolean> => {
    if (!circle?._id) return false;
    if (!isPeerifyArtistIdentity(circle)) return false;
    if (!isCirclePublished(circle)) return false;
    if (!isModuleEnabled(circle, "music")) return false;
    return isAuthorized(viewerDid, String(circle._id), features.music.view);
};

const loadTrack = async (trackId: string): Promise<Track | null> => {
    if (typeof trackId !== "string" || !ObjectId.isValid(trackId)) return null;
    // A song hidden by a superadmin (BACKLOG 101) is no longer anyone's to star or play.
    const track = (await Tracks.findOne({ _id: new ObjectId(trackId), ...NOT_HIDDEN } as any)) as Track | null;
    if (!track) return null;
    return { ...track, _id: String(track._id) };
};

const loadCircle = async (circleId: string | undefined): Promise<Circle | null> => {
    if (!circleId || !ObjectId.isValid(circleId)) return null;
    const circle = (await Circles.findOne(
        { _id: new ObjectId(circleId) },
        { projection: SAFE_CIRCLE_PROJECTION },
    )) as Circle | null;
    if (!circle) return null;
    return { ...circle, _id: String(circle._id) };
};

/** The song and its artist circle, only when the song is playable for this person (see above). */
export const getPlayableTrack = async (
    trackId: string,
    viewerDid: string,
): Promise<{ track: Track; circle: Circle } | null> => {
    const track = await loadTrack(trackId);
    if (!track) return null;
    const circle = await loadCircle(track.artistProfileId);
    if (!(await isArtistMusicOpenTo(circle, viewerDid))) return null;
    return { track, circle: circle! };
};

export type SetTrackFavoriteResult =
    | { success: true; isFavorite: boolean; hasFavoriteTracks: boolean }
    | { success: false; message: string };

/**
 * Favourite or unfavourite a song for this person. Removing is always allowed (the song may be gone
 * already). Adding only for a playable song, and never for an admin on their own artist's songs.
 */
export const setTrackFavorite = async (
    userDid: string,
    trackId: string,
    favorite: boolean,
): Promise<SetTrackFavoriteResult> => {
    if (typeof trackId !== "string" || !ObjectId.isValid(trackId)) {
        return { success: false, message: "Song not found" };
    }
    if (!favorite) {
        await removeTrackFavorite(userDid, trackId);
        return { success: true, isFavorite: false, hasFavoriteTracks: await hasAnyTrackFavorite(userDid) };
    }
    const playable = await getPlayableTrack(trackId, userDid);
    if (!playable) {
        return { success: false, message: "Song not found" };
    }
    if (await isArtistAdminOf(userDid, playable.circle)) {
        return { success: false, message: "You can't add your own songs to your Playlist" };
    }
    await addTrackFavorite(userDid, trackId);
    return { success: true, isFavorite: true, hasFavoriteTracks: true };
};

export type TrackFavoriteState = { canFavorite: boolean; favoriteIds: string[] };

/**
 * For a list of one artist circle's songs: whether this viewer gets the star at all (signed in, the
 * songs are playable for them, and they aren't an admin of that artist), and which of the songs they
 * have favourited. Their own favourites only; the circle is read from the database, so a shaped
 * (public) circle never decides this.
 */
export const getTrackFavoriteState = async (
    viewerDid: string | undefined,
    circleId: string,
    trackIds: string[],
): Promise<TrackFavoriteState> => {
    const none: TrackFavoriteState = { canFavorite: false, favoriteIds: [] };
    if (!viewerDid || trackIds.length === 0) return none;
    const circle = await loadCircle(circleId);
    if (!circle || !(await isArtistMusicOpenTo(circle, viewerDid))) return none;
    if (await isArtistAdminOf(viewerDid, circle)) return none;
    const favoriteIds = await getFavoriteTrackIdSet(viewerDid, trackIds);
    return { canFavorite: true, favoriteIds: trackIds.filter((id) => favoriteIds.has(id)) };
};

export type PlaylistItem = {
    trackId: string;
    title: string;
    durationSec?: number;
    artistName: string;
    artistHandle: string;
    // "Share song" in the row's ⋯ menu (lib/peerify/song-share.ts): a published, public artist profile.
    canShare: boolean;
};

/**
 * The signed-in person's own Playlist: their favourited songs that are still playable for them
 * (see isArtistMusicOpenTo), newest favourite first, at most PLAYLIST_LIMIT. It takes the session's
 * DID only, so it can't be pointed at anyone else. Songs that are gone or no longer open are left
 * out silently, and nothing about them is returned. No stream URL: one is signed when Play is
 * tapped (getPlaylistStreamUrl).
 */
export const getPlaylistForOwner = async (viewerDid: string): Promise<PlaylistItem[]> => {
    const rows = await Reactions.find(ownFavoritesFilter(viewerDid), { projection: { contentId: 1, createdAt: 1 } })
        .sort({ createdAt: -1 })
        .toArray();
    const trackIds = Array.from(new Set(rows.map((row) => String(row.contentId)))).filter((id) =>
        ObjectId.isValid(id),
    );
    if (trackIds.length === 0) return [];

    const tracks = (await Tracks.find({
        _id: { $in: trackIds.map((id) => new ObjectId(id)) },
        ...NOT_HIDDEN,
    } as any).toArray()) as Track[];
    const trackById = new Map(tracks.map((track) => [String(track._id), track]));

    const circleIds = Array.from(new Set(tracks.map((track) => track.artistProfileId))).filter((id) =>
        ObjectId.isValid(id),
    );
    const circles = (await Circles.find(
        { _id: { $in: circleIds.map((id) => new ObjectId(id)) } },
        { projection: SAFE_CIRCLE_PROJECTION },
    ).toArray()) as Circle[];
    const circleById = new Map(circles.map((circle) => [String(circle._id), { ...circle, _id: String(circle._id) }]));

    const openByCircle = new Map<string, boolean>();
    const items: PlaylistItem[] = [];
    for (const trackId of trackIds) {
        if (items.length >= PLAYLIST_LIMIT) break;
        const track = trackById.get(trackId);
        if (!track) continue;
        const circle = circleById.get(track.artistProfileId);
        if (!circle) continue;
        if (!openByCircle.has(circle._id)) {
            openByCircle.set(circle._id, await isArtistMusicOpenTo(circle, viewerDid));
        }
        if (!openByCircle.get(circle._id) || !circle.handle) continue;
        items.push({
            trackId,
            title: track.title,
            durationSec: track.durationSec,
            artistName: circle.name ?? circle.handle,
            artistHandle: circle.handle,
            canShare: isSongShareable(circle),
        });
    }
    return items;
};

/**
 * A fresh signed stream URL for one song of this person's Playlist, checked when Play is tapped: the
 * song must be in their own favourites, still playable for them, and its audio file must exist. Same token and route as the
 * artist pages (/api/peerify/audio, play-only).
 */
export const getPlaylistStreamUrl = async (viewerDid: string, trackId: string): Promise<string | null> => {
    if (typeof trackId !== "string" || !ObjectId.isValid(trackId)) return null;
    if (!(await isTrackFavorite(viewerDid, trackId))) return null;
    const playable = await getPlayableTrack(trackId, viewerDid);
    if (!playable) return null;
    // The song's audio file must be there: a missing one (e.g. on a restored staging) would only fail
    // inside the browser's player, with nothing telling the person why (Tim, 2026-12-11).
    const previewKey = playable.track.previewKey;
    if (!previewKey) return null;
    try {
        await statPrivateObject(previewKey);
    } catch {
        return null;
    }
    const token = await signAudioToken({ trackId, previewKey });
    return `/api/peerify/audio?t=${encodeURIComponent(token)}`;
};

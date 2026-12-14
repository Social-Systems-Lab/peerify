// An artist's songs as the profile shows them (item 72, 2026-12-14): the Featured songs (Main first)
// and the other songs grouped by album, each shaped field by field for the viewer, with a signed
// one-hour play link. Used by the About page (Featured only, with the song count for its "All songs"
// link) and the compact song lists (map popup, slider panel, Discover). The caller has already decided
// the viewer may see this artist's music.
//
// Nothing else of a Track leaves the server: no storage keys, no uploader, no rights text.

import { Circle } from "@/models/models";
import { signAudioToken } from "@/lib/audio/audio-token";
import { groupSongsByAlbum } from "@/lib/peerify/song-albums";
import { resolveSongSections } from "@/lib/peerify/song-sections";
import { getTrackOvationCount, getTracksByCircleId } from "./track";
import { getTrackFavoriteState } from "./track-favorites";

export type ProfileSong = {
    id: string;
    title: string;
    album?: string;
    durationSec?: number;
    streamUrl: string;
    commentCount: number;
    // The song star (Playlist, item 73): whether this viewer gets it, and whether they starred it.
    canFavorite: boolean;
    isFavorite: boolean;
    // The total ovations: only when the caller asked for them, after checking the viewer may manage
    // the artist's music (the Music tab's gate). Never for anyone else.
    ovationCount?: number;
};

export type ProfileSongGroup = { album: string | null; songs: ProfileSong[] };

export type ProfileSongs = {
    featured: ProfileSong[]; // Main first
    more: ProfileSongGroup[]; // empty when every song is Featured, or with featuredOnly
    songCount: number; // all the artist's songs, also with featuredOnly
};

type Options = {
    // Only the Featured songs (compact lists): the others aren't signed or returned at all.
    featuredOnly?: boolean;
    // Add each song's ovation count. Only for a viewer who may manage the artist's music.
    ovationCounts?: boolean;
};

export const getProfileSongs = async (
    circle: Pick<Circle, "_id" | "featuredTrackId" | "featuredTrackIds">,
    viewerDid: string | undefined,
    options: Options = {},
): Promise<ProfileSongs> => {
    const circleId = String(circle._id);
    const tracks = await getTracksByCircleId(circleId);
    const sections = resolveSongSections(tracks, circle);
    const shown = options.featuredOnly ? sections.featured : [...sections.featured, ...sections.more];

    const favoriteState = await getTrackFavoriteState(
        viewerDid,
        circleId,
        shown.map((track) => String(track._id)),
    );
    const shaped = new Map<string, ProfileSong>();
    for (const track of shown) {
        const id = String(track._id);
        shaped.set(id, {
            id,
            title: track.title,
            ...(track.album ? { album: track.album } : {}),
            durationSec: track.durationSec,
            streamUrl: `/api/peerify/audio?t=${encodeURIComponent(
                await signAudioToken({ trackId: id, previewKey: track.previewKey }),
            )}`,
            commentCount: track.commentCount ?? 0,
            canFavorite: favoriteState.canFavorite,
            isFavorite: favoriteState.favoriteIds.includes(id),
            ...(options.ovationCounts ? { ovationCount: await getTrackOvationCount(id) } : {}),
        });
    }

    const featured = sections.featured.map((track) => shaped.get(String(track._id))!);
    const more = options.featuredOnly
        ? []
        : groupSongsByAlbum(sections.more).map((group) => ({
              album: group.album,
              songs: group.songs.map((track) => shaped.get(String(track._id))!),
          }));
    return { featured, more, songCount: tracks.length };
};

// Item 82 (2026-12-15): a fresh play link for one song, asked for when Play is tapped in a compact song
// list (the Music tab, the About page, Discover and the map popup), as the Playlist does. The links in
// a page expire after an hour (lib/audio/audio-token.ts), so a page left open stopped playing.
//
// The same rule as the lists that hand out these links (getTracksForCirclePreviewAction and the Music
// tab): an artist profile the viewer may open (published, or a draft they may see), and its music
// open to them (signed out: a Peerify-managed identity; signed in: music.view). Anything else, a
// made-up id included, gets nothing.

import { ObjectId } from "mongodb";
import { isAuthorized } from "@/lib/auth/auth";
import { getCircleById } from "./circle";
import { canViewerOpenCircle } from "./event";
import { getTrackById } from "./track";
import { signAudioToken } from "@/lib/audio/audio-token";
import { isPeerifyArtistIdentity, isPeerifyManagedIdentity } from "@/lib/peerify/artist-profile";
import { features } from "./constants";

export const getSongStreamUrl = async (viewerDid: string | undefined, trackId: string): Promise<string | null> => {
    if (typeof trackId !== "string" || !ObjectId.isValid(trackId)) return null;
    const track = await getTrackById(trackId);
    if (!track?.artistProfileId || !track.previewKey || !ObjectId.isValid(track.artistProfileId)) return null;
    const circle = await getCircleById(track.artistProfileId);
    if (!circle?._id || !isPeerifyArtistIdentity(circle)) return null;
    if (!(await canViewerOpenCircle(circle, viewerDid || undefined))) return null;
    const canViewMusic = viewerDid
        ? await isAuthorized(viewerDid, String(circle._id), features.music.view)
        : isPeerifyManagedIdentity(circle);
    if (!canViewMusic) return null;
    const token = await signAudioToken({ trackId: String(track._id), previewKey: track.previewKey });
    return `/api/peerify/audio?t=${encodeURIComponent(token)}`;
};

// components/modules/music/Music.tsx
"use server";

import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { features } from "@/lib/data/constants";
import { getTracksByCircleId, getTrackOvationCount } from "@/lib/data/track";
import { getUserPrivate } from "@/lib/data/user";
import { getTrackFavoriteState } from "@/lib/data/track-favorites";
import { getUnreadSongCommentCounts } from "@/lib/data/notifications";
import { signAudioToken } from "@/lib/audio/audio-token";
import TrackUploadForm from "@/components/modules/music/track-upload-form";
import TrackRow from "@/components/modules/music/track-row";
import { Circle } from "@/models/models";
import { isPeerifyManagedIdentity } from "@/lib/peerify/artist-profile";
import { MAX_SONGS_PER_ARTIST } from "@/lib/peerify/music-limits";
import { albumSuggestions } from "@/lib/peerify/song-albums";
import { resolveSongSections } from "@/lib/peerify/song-sections";
import { getCircleById } from "@/lib/data/circle";
import FeaturedSongsButton from "@/components/modules/music/featured-songs-button";

type Props = {
    circle: Circle;
    // From a song-comment link (song-comment-link.ts): open this song's comments, this comment in view.
    openTrackId?: string;
    openCommentId?: string;
};

export default async function MusicModule({ circle, openTrackId, openCommentId }: Props) {
    const userDid = await getAuthenticatedUserDid();
    const isPublicPeerifyManagedMusic = !userDid && isPeerifyManagedIdentity(circle);

    if (!userDid && !isPublicPeerifyManagedMusic) {
        return (
            <div className="p-4">
                <h2 className="mb-2 text-xl font-semibold">Music</h2>
                <p className="text-gray-600">Please sign in to view music.</p>
            </div>
        );
    }

    if (!isPublicPeerifyManagedMusic) {
        const canViewMusic = await isAuthorized(userDid, circle._id!.toString(), features.music.view);
        if (!canViewMusic) {
            return (
                <div className="p-6 text-center">
                    <h2 className="mb-2 text-xl font-semibold">Access Denied</h2>
                    <p className="text-gray-600">You don&apos;t have permission to view music in this circle.</p>
                </div>
            );
        }
    }

    const canUpload = userDid
        ? await isAuthorized(userDid, circle._id!.toString(), features.music.upload)
        : false;
    // Owner/admin-only gate for the ovation aggregate view — deliberately the same
    // feature deleteTrackCommentAction uses for moderation, not the looser upload
    // permission, since this is a real security boundary, not a UI-only hide.
    const canManageMusic = userDid
        ? await isAuthorized(userDid, circle._id!.toString(), features.music.manage)
        : false;

    const user = userDid ? await getUserPrivate(userDid) : null;

    const circleId = circle._id!.toString();
    const tracks = await getTracksByCircleId(circleId);
    // The viewer's own favourites only, and no star for the artist's admins (Playlist, item 73).
    const favoriteState = await getTrackFavoriteState(
        userDid,
        circleId,
        tracks.map((track) => track._id!.toString()),
    );

    // The artist's admins see how many comments on each song they haven't read (their own bells).
    const unreadCommentCounts =
        canManageMusic && userDid
            ? await getUnreadSongCommentCounts(
                  userDid,
                  tracks.map((track) => track._id!.toString()),
              )
            : {};

    const albums = albumSuggestions(tracks);
    // Featured and Main as every page shows them (item 72). Read from the stored circle: the circle
    // passed in is shaped for the viewer and doesn't carry the featured fields.
    const sections = resolveSongSections(tracks, await getCircleById(circleId));

    const tracksWithUrls = await Promise.all(
        tracks.map(async (track) => ({
            id: track._id!.toString(),
            title: track.title,
            album: track.album,
            durationSec: track.durationSec,
            commentCount: track.commentCount ?? 0,
            unreadCommentCount: canManageMusic ? (unreadCommentCounts[track._id!.toString()] ?? 0) : undefined,
            ovationCount: canManageMusic ? await getTrackOvationCount(track._id!.toString()) : undefined,
            streamUrl: `/api/peerify/audio?t=${encodeURIComponent(
                await signAudioToken({ trackId: track._id!.toString(), previewKey: track.previewKey }),
            )}`,
        })),
    );

    return (
        <div className="space-y-4 p-2 md:p-4">
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
                <h2 className="text-xl font-semibold">Music</h2>

                {canUpload && (
                    <FeaturedSongsButton
                        circleId={circleId}
                        songs={tracks.map((track) => ({
                            id: track._id!.toString(),
                            title: track.title,
                            album: track.album,
                        }))}
                        featuredIds={sections.featured.map((track) => track._id!.toString())}
                        mainId={sections.main?._id?.toString() ?? null}
                    />
                )}

                {canUpload &&
                    (tracksWithUrls.length >= MAX_SONGS_PER_ARTIST ? (
                        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm font-medium text-amber-800">
                            You&apos;ve reached the limit of {MAX_SONGS_PER_ARTIST} songs. Delete a song to upload
                            another.
                        </p>
                    ) : (
                        <>
                            <TrackUploadForm circleId={circleId} albums={albums} />
                            <p className="text-sm font-medium text-gray-600">
                                {tracksWithUrls.length} of {MAX_SONGS_PER_ARTIST} songs used
                            </p>
                        </>
                    ))}

                {tracksWithUrls.length === 0 ? (
                    <p className="text-sm text-gray-500">No tracks yet.</p>
                ) : (
                    <ul className="flex flex-col gap-4">
                        {tracksWithUrls.map((track) => (
                            <TrackRow
                                key={track.id}
                                trackId={track.id}
                                title={track.title}
                                album={track.album}
                                albums={albums}
                                durationSec={track.durationSec}
                                streamUrl={track.streamUrl}
                                initialCommentCount={track.commentCount}
                                unreadCommentCount={track.unreadCommentCount}
                                ovationCount={track.ovationCount}
                                circle={circle}
                                user={user}
                                canManage={canUpload}
                                canFavorite={favoriteState.canFavorite}
                                isFavorite={favoriteState.favoriteIds.includes(track.id)}
                                openComments={track.id === openTrackId}
                                highlightCommentId={track.id === openTrackId ? openCommentId : undefined}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

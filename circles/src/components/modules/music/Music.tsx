// components/modules/music/Music.tsx
"use server";

import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { features } from "@/lib/data/constants";
import { getTracksByCircleId, getTrackOvationCount, isTrackHidden } from "@/lib/data/track";
import { hiddenSongNotice } from "@/lib/peerify/song-takedown";
import { getUserPrivate } from "@/lib/data/user";
import { getTrackFavoriteState } from "@/lib/data/track-favorites";
import { getUnreadSongCommentCounts } from "@/lib/data/notifications";
import { signAudioToken } from "@/lib/audio/audio-token";
import TrackUploadForm from "@/components/modules/music/track-upload-form";
import TrackRow from "@/components/modules/music/track-row";
import { Circle } from "@/models/models";
import { isPeerifyManagedIdentity } from "@/lib/peerify/artist-profile";
import { MAX_SONGS_PER_ARTIST } from "@/lib/peerify/music-limits";
import { albumSuggestions, groupSongsByAlbum } from "@/lib/peerify/song-albums";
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

    // Upload, Edit, Delete and "Choose featured songs": the artist's admins only, the same check the
    // server actions make (settings.edit_about). Moderators have music.upload but the actions refuse
    // them, so they don't see the buttons either (item 72, Tim's answer 10).
    const canEditMusic = userDid
        ? await isAuthorized(userDid, circle._id!.toString(), features.settings.edit_about)
        : false;
    // Owner/admin-only gate for the ovation aggregate view — deliberately the same
    // feature deleteTrackCommentAction uses for moderation, not the looser upload
    // permission, since this is a real security boundary, not a UI-only hide.
    const canManageMusic = userDid
        ? await isAuthorized(userDid, circle._id!.toString(), features.music.manage)
        : false;

    const user = userDid ? await getUserPrivate(userDid) : null;

    const circleId = circle._id!.toString();
    // Songs hidden by Peerify (BACKLOG 101): only the artist's admins get them, listed apart with the
    // reason and no player; everyone else never receives them. They still count towards the limit.
    const allTracks = await getTracksByCircleId(circleId, undefined, { includeHidden: canEditMusic });
    const tracks = allTracks.filter((track) => !isTrackHidden(track));
    const hiddenTracks = canEditMusic ? allTracks.filter(isTrackHidden) : [];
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

    const rowById = new Map(tracksWithUrls.map((track) => [track.id, track]));
    const mainId = sections.main?._id?.toString() ?? null;
    const moreGroups = groupSongsByAlbum(sections.more);
    const anyAlbum = moreGroups.some((group) => group.album !== null);

    const renderRow = (trackId: string, showAlbum: boolean) => {
        const track = rowById.get(trackId)!;
        return (
            <TrackRow
                key={track.id}
                trackId={track.id}
                title={track.title}
                album={track.album}
                albums={albums}
                showAlbum={showAlbum}
                // The "Main" tag: for the artist's admins only, who choose it (Tim, 2026-12-15). Everyone
                // sees Main first.
                isMain={canEditMusic && track.id === mainId}
                durationSec={track.durationSec}
                streamUrl={track.streamUrl}
                initialCommentCount={track.commentCount}
                unreadCommentCount={track.unreadCommentCount}
                ovationCount={track.ovationCount}
                circle={circle}
                user={user}
                canManage={canEditMusic}
                canFavorite={favoriteState.canFavorite}
                isFavorite={favoriteState.favoriteIds.includes(track.id)}
                // A link with a comment opens the comments on it; a song link alone (?track=, e.g. a
                // shared song) only brings the song into view and highlights it.
                openComments={track.id === openTrackId && !!openCommentId}
                highlightCommentId={track.id === openTrackId ? openCommentId : undefined}
                highlight={track.id === openTrackId && !openCommentId}
            />
        );
    };

    return (
        <div className="space-y-4 p-2 md:p-4">
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
                <h2 className="text-xl font-semibold">Music</h2>

                {canEditMusic &&
                    (allTracks.length >= MAX_SONGS_PER_ARTIST ? (
                        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm font-medium text-amber-800">
                            You&apos;ve reached the limit of {MAX_SONGS_PER_ARTIST} songs. Delete a song to upload
                            another.
                        </p>
                    ) : (
                        <>
                            <TrackUploadForm circleId={circleId} albums={albums} />
                            <p className="text-sm font-medium text-gray-600">
                                {allTracks.length} of {MAX_SONGS_PER_ARTIST} songs used
                            </p>
                        </>
                    ))}

                {tracksWithUrls.length === 0 ? (
                    hiddenTracks.length === 0 && <p className="text-sm text-gray-500">No songs yet.</p>
                ) : (
                    <>
                        <section className="flex flex-col gap-3" aria-labelledby="music-featured">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 id="music-featured" className="text-lg font-semibold">
                                    Featured
                                </h3>
                                {canEditMusic && (
                                    <FeaturedSongsButton
                                        circleId={circleId}
                                        songs={tracks.map((track) => ({
                                            id: track._id!.toString(),
                                            title: track.title,
                                            album: track.album,
                                        }))}
                                        featuredIds={sections.featured.map((track) => track._id!.toString())}
                                        mainId={mainId}
                                    />
                                )}
                            </div>
                            <ul className="flex flex-col gap-1">
                                {sections.featured.map((track) => renderRow(track._id!.toString(), true))}
                            </ul>
                        </section>

                        {moreGroups.length > 0 && (
                            <section className="flex flex-col gap-3" aria-labelledby="music-more">
                                <h3 id="music-more" className="text-lg font-semibold">
                                    More songs
                                </h3>
                                {moreGroups.map((group) => (
                                    <div key={group.album ?? ""} className="flex flex-col gap-1.5">
                                        {anyAlbum && (
                                            <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                                                {group.album ?? "Other songs"}
                                            </h4>
                                        )}
                                        <ul className="flex flex-col gap-1">
                                            {group.songs.map((track) => renderRow(track._id!.toString(), false))}
                                        </ul>
                                    </div>
                                ))}
                            </section>
                        )}
                    </>
                )}

                {hiddenTracks.length > 0 && (
                    <section className="flex flex-col gap-3" aria-labelledby="music-hidden" data-testid="hidden-songs">
                        <h3 id="music-hidden" className="text-lg font-semibold">
                            Hidden by Peerify
                        </h3>
                        <p className="text-sm text-gray-600">
                            Only you and the other admins of this profile see these songs. Nobody can find or play them.
                        </p>
                        <ul className="flex flex-col gap-2">
                            {hiddenTracks.map((track) => (
                                <li
                                    key={track._id!.toString()}
                                    className="flex flex-col gap-1 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm"
                                >
                                    <p className="m-0 font-medium text-gray-800">
                                        {track.title}
                                        {track.album ? <span className="text-gray-500"> · {track.album}</span> : null}
                                    </p>
                                    <p className="m-0 whitespace-pre-wrap text-gray-800">
                                        <span className="font-medium">Reason:</span> {track.hiddenReason}
                                    </p>
                                    <p className="m-0 text-gray-600">{hiddenSongNotice(track.hiddenAt!)}</p>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </div>
    );
}

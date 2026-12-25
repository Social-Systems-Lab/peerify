// Peerify: data-access for audio tracks. Stores storage *keys* only — signed
// playback URLs are derived at request time (see src/lib/audio/audio-token.ts).

import { ObjectId } from "mongodb";
import { ArtistCommentReaction, ArtistReply, Comment, CommentDisplay, Track } from "@/models/models";
import { Circles, Comments, Reactions, Tracks } from "./db";
import { recordAudioDeletions, removeRecordedAudio } from "./audio-deletion";
import { MAX_FEATURED_SONGS } from "@/lib/peerify/music-limits";

// Hidden songs (BACKLOG 101, part 1): a superadmin set hiddenAt (lib/data/track-takedown.ts). Every read
// here leaves them out unless the caller passes { includeHidden: true }, which only these do: the Music
// tab for the artist's own admins (to show "Hidden by Peerify"), the song limit, and the artist actions
// that refuse a hidden song with a clear message. Deletion (deleteTrack, deleteCircleTracksAndAudio,
// account erasure) reads the collection directly, so hidden songs are always deleted with the rest.
export const NOT_HIDDEN = { hiddenAt: { $exists: false } } as const;
export type TrackReadOptions = { includeHidden?: boolean };
const visible = (options?: TrackReadOptions) => (options?.includeHidden ? {} : NOT_HIDDEN);

export const isTrackHidden = (track: Pick<Track, "hiddenAt"> | null | undefined): boolean => !!track?.hiddenAt;

export const createTrack = async (trackData: Omit<Track, "_id">): Promise<Track> => {
    try {
        const toInsert = { ...trackData, createdAt: trackData.createdAt || new Date() };
        const result = await Tracks.insertOne(toInsert as any);
        if (!result.insertedId) {
            throw new Error("Failed to insert track into database.");
        }
        const created = (await Tracks.findOne({ _id: result.insertedId })) as Track | null;
        if (!created) {
            throw new Error("Failed to retrieve created track immediately after insertion.");
        }
        created._id = created._id!.toString();
        return created;
    } catch (error) {
        console.error("Error creating track:", error);
        throw new Error(`Database error creating track: ${error instanceof Error ? error.message : String(error)}`);
    }
};

// featuredTrackId (Circle.featuredTrackId) moves that one track to the front, leaving the rest in
// their normal createdAt: -1 (newest-first) order behind it. Passed as undefined/null (no
// featured track set) or a value that doesn't match any track here (e.g. it was deleted) both
// fall back to plain newest-first, silently — callers never need to handle a "not found" case.
export const getTracksByCircleId = async (
    circleId: string,
    featuredTrackId?: string | null,
    options?: TrackReadOptions,
): Promise<Track[]> => {
    const tracks = (await Tracks.find({ artistProfileId: circleId, ...visible(options) } as any)
        .sort({ createdAt: -1 })
        .toArray()) as Track[];
    const normalized = tracks.map((t) => ({ ...t, _id: t._id!.toString() }));

    if (!featuredTrackId) return normalized;
    const featuredIndex = normalized.findIndex((t) => t._id === featuredTrackId);
    if (featuredIndex <= 0) return normalized; // not found, or already first — nothing to reorder

    const [featured] = normalized.splice(featuredIndex, 1);
    normalized.unshift(featured);
    return normalized;
};

// After an upload has been stored: is this song still within the artist's song limit? Two uploads
// can both pass uploadTrackAction's early count at the same moment, so the action asks again once
// its song exists. The circle's songs are ranked oldest first (then by id, so every caller ranks
// them the same way); a song ranked past the limit is deleted, with both its audio files, and
// true is returned. Of two racing uploads only the later one goes. A song that is already gone
// returns false.
export const removeTrackIfOverLimit = async (
    circleId: string,
    trackId: string,
    maxTracks: number,
): Promise<boolean> => {
    const rows = await Tracks.find({ artistProfileId: circleId }, { projection: { _id: 1, createdAt: 1 } })
        .sort({ createdAt: 1, _id: 1 })
        .toArray();
    const rank = rows.findIndex((row) => String(row._id) === trackId);
    if (rank < maxTracks) return false;
    await deleteTrack(trackId);
    return true;
};

// The artist's choice of Featured songs and Main song (item 72), written together in one update.
// The caller (setFeaturedSongsAction) has checked the admin and that every id is one of this
// circle's songs, with mainId among them.
export const setCircleFeaturedSongs = async (circleId: string, featuredIds: string[], mainId: string) => {
    await Circles.updateOne(
        { _id: new ObjectId(circleId) },
        { $set: { featuredTrackIds: featuredIds, featuredTrackId: mainId } },
    );
};

// A new upload joins the artist's chosen Featured songs while there are fewer than 3 (item 72). One
// conditional update, so two uploads can't both take the last place. An artist who never chose (no
// list) or whose chosen songs are all gone (empty list) is left alone: song-sections.ts' default
// rule already features their oldest songs, and starting a list here would change what shows.
export const addTrackToFeaturedIfRoom = async (circleId: string, trackId: string) => {
    await Circles.updateOne(
        {
            _id: new ObjectId(circleId),
            "featuredTrackIds.0": { $exists: true },
            [`featuredTrackIds.${MAX_FEATURED_SONGS - 1}`]: { $exists: false },
        },
        { $push: { featuredTrackIds: trackId } },
    );
};

// Which of the given artist circles have at least one track. Returns ids only, never track data,
// so callers can expose it as a plain boolean (e.g. Discover's hasPlayableTracks). Every stored
// Track is playable (uploadTrackAction only inserts after the preview transcode has succeeded), except
// hidden ones, which don't count.
export const getCircleIdsWithTracks = async (circleIds: string[]): Promise<Set<string>> => {
    if (circleIds.length === 0) return new Set();
    const ids = (await Tracks.distinct("artistProfileId", {
        artistProfileId: { $in: circleIds },
        ...NOT_HIDDEN,
    } as any)) as string[];
    return new Set(ids);
};

// A song's title and album (item 72's Edit song dialog). album undefined = no album: the field is
// removed. The caller has checked who may edit and validated both values.
export const updateTrackDetails = async (
    trackId: string,
    details: { title: string; album?: string },
): Promise<boolean> => {
    if (!ObjectId.isValid(trackId)) return false;
    const update = details.album
        ? { $set: { title: details.title, album: details.album } }
        : { $set: { title: details.title }, $unset: { album: "" as const } };
    // A hidden song can't be edited (BACKLOG 101): the action says so; this is the backstop.
    const result = await Tracks.updateOne({ _id: new ObjectId(trackId), ...NOT_HIDDEN } as any, update);
    return result.matchedCount > 0;
};

export const getTrackById = async (trackId: string, options?: TrackReadOptions): Promise<Track | null> => {
    if (typeof trackId !== "string" || !ObjectId.isValid(trackId)) {
        return null;
    }
    const track = (await Tracks.findOne({ _id: new ObjectId(trackId), ...visible(options) } as any)) as Track | null;
    if (!track) return null;
    track._id = track._id!.toString();
    return track;
};

// The audio route's check (BACKLOG 101): a play link is signed for an hour, so the route asks again
// whether the song is still there, not hidden, and still has the file the link names.
export const isTrackStreamable = async (trackId: string, previewKey: string): Promise<boolean> => {
    if (typeof trackId !== "string" || !ObjectId.isValid(trackId) || typeof previewKey !== "string") return false;
    const track = await Tracks.findOne({ _id: new ObjectId(trackId), ...NOT_HIDDEN } as any, {
        projection: { previewKey: 1 },
    });
    return !!track && track.previewKey === previewKey;
};

// Deletes the track document and its two private storage objects (original + derivative). The files
// are recorded first (audio-deletion.ts), so the song goes at once even when storage fails, and a
// file that can't be removed now is retried hourly until it is gone.
export const deleteTrack = async (trackId: string): Promise<void> => {
    if (!ObjectId.isValid(trackId)) return;
    const track = (await Tracks.findOne({ _id: new ObjectId(trackId) })) as Track | null;
    if (!track) return;
    const recorded = await recordAudioDeletions({
        keys: [track.originalKey, track.previewKey],
        source: "song",
        circleId: track.artistProfileId,
        trackId,
    });
    await Tracks.deleteOne({ _id: new ObjectId(trackId) });
    // Ids only, never the title: after a restore from backup, these lines say which songs to delete
    // again (scripts/backup/RESTORE-RUNBOOK.md).
    console.log(`[SONG DELETED] track=${trackId} profile=${track.artistProfileId} via=song`);

    // Best-effort follow-up write, not atomic with the delete above (this codebase doesn't use
    // Mongo transactions anywhere). Matched against the current featuredTrackId value so this
    // can't clobber a concurrent re-feature of a different track that lands in between; a
    // non-featured track's deletion matches zero documents and is a no-op.
    await Circles.updateOne(
        { _id: new ObjectId(track.artistProfileId), featuredTrackId: trackId },
        { $set: { featuredTrackId: null } },
    );
    // The artist's chosen Featured songs (item 72): this one drops out, the others stay; nothing is
    // filled in (lib/peerify/song-sections.ts decides what shows when fewer, or none, are left).
    await Circles.updateOne(
        { _id: new ObjectId(track.artistProfileId), featuredTrackIds: trackId },
        { $pull: { featuredTrackIds: trackId } },
    );
    await removeRecordedAudio(recorded);
};

// Ovation ("clap") taps are repeatable and uncapped: a single (userDid, trackId,
// reactionType) Reaction doc is upserted and its count incremented per tap, rather
// than inserting one row per tap. Never returned to the tapping fan — only the
// owning artist/admin's aggregate view reads getTrackOvationCount.
export const ovateTrack = async (trackId: string, userDid: string): Promise<void> => {
    await Reactions.updateOne(
        { contentId: trackId, contentType: "track", userDid, reactionType: "ovation" },
        {
            $inc: { count: 1 },
            $setOnInsert: {
                contentId: trackId,
                contentType: "track",
                userDid,
                reactionType: "ovation",
                createdAt: new Date(),
            },
        },
        { upsert: true },
    );
};

export const getTrackOvationCount = async (trackId: string): Promise<number> => {
    const result = await Reactions.aggregate<{ total: number }>([
        { $match: { contentId: trackId, contentType: "track", reactionType: "ovation" } },
        { $group: { _id: null, total: { $sum: "$count" } } },
    ]).toArray();
    return result[0]?.total ?? 0;
};

// Whether this specific fan has ever ovated this track — used only to restore
// OvateButton's persistent active/enlarged look on mount, never a count.
export const hasUserOvatedTrack = async (trackId: string, userDid: string): Promise<boolean> => {
    const existing = await Reactions.findOne(
        { contentId: trackId, contentType: "track", userDid, reactionType: "ovation" },
        { projection: { _id: 1 } },
    );
    return !!existing;
};

// Comments on a track are always flat (no threading — see PEERIFY_CONTEXT.md); parentCommentId
// is always null. Fans can't reply to comments (Quote & reply was removed 2026-12-13).
export const createTrackComment = async (comment: Comment): Promise<Comment> => {
    // Stored without `author`, as in createComment (feed.ts): readers look the author up fresh.
    const { author: _author, ...stored } = comment as Comment & { author?: unknown };
    const result = await Comments.insertOne(stored);
    await Tracks.updateOne({ _id: new ObjectId(comment.trackId!) }, { $inc: { commentCount: 1 } });
    return { ...comment, _id: result.insertedId.toString() };
};

export const getTrackComments = async (trackId: string): Promise<CommentDisplay[]> => {
    const comments = (await Comments.aggregate([
        { $match: { trackId, isDeleted: { $ne: true } } },
        {
            $lookup: {
                from: "circles",
                localField: "createdBy",
                foreignField: "did",
                as: "authorDetails",
            },
        },
        { $unwind: "$authorDetails" },
        {
            $lookup: {
                from: "circles",
                let: {
                    mentionIds: { $ifNull: [{ $map: { input: "$mentions", as: "m", in: "$$m.id" } }, []] },
                },
                pipeline: [
                    { $match: { $expr: { $in: [{ $toString: "$_id" }, "$$mentionIds"] } } },
                    {
                        $project: {
                            _id: { $toString: "$_id" },
                            did: 1,
                            name: 1,
                            picture: 1,
                            handle: 1,
                        },
                    },
                ],
                as: "mentionsDetails",
            },
        },
        { $sort: { createdAt: -1 } },
        {
            $project: {
                _id: { $toString: "$_id" },
                trackId: 1,
                parentCommentId: 1,
                content: 1,
                createdBy: 1,
                createdAt: 1,
                reactions: 1,
                replies: 1,
                isDeleted: 1,
                mentions: 1,
                artistReply: 1,
                artistReactions: 1,
                mentionsDisplay: {
                    $map: {
                        input: { $ifNull: ["$mentions", []] },
                        as: "mention",
                        in: {
                            type: "$$mention.type",
                            id: "$$mention.id",
                            circle: {
                                $arrayElemAt: [
                                    {
                                        $filter: {
                                            input: { $ifNull: ["$mentionsDetails", []] },
                                            as: "circle",
                                            cond: { $eq: ["$$circle._id", "$$mention.id"] },
                                        },
                                    },
                                    0,
                                ],
                            },
                        },
                    },
                },
                author: {
                    did: "$authorDetails.did",
                    name: "$authorDetails.name",
                    picture: "$authorDetails.picture",
                    handle: "$authorDetails.handle",
                },
            },
        },
    ]).toArray()) as CommentDisplay[];

    return comments;
};

// Song comments are flat (no replies), so deletion is always a hard delete —
// unlike deleteComment() for posts, there's never a "has replies" case to soft-delete for.
export const deleteTrackComment = async (commentId: string, trackId: string): Promise<void> => {
    await Comments.deleteOne({ _id: new ObjectId(commentId) });
    await Tracks.updateOne({ _id: new ObjectId(trackId) }, { $inc: { commentCount: -1 } });
};

// --- The artist's reply and reactions on a song comment (2026-12-13) ----------------------------
// Kept on the comment itself, so there is at most one reply, it goes when the comment goes (deleting
// it, or erasing the commenter's account), and nothing records which admin wrote or reacted.
// Callers check that the person is an admin of the song's artist; these only write. Every write is
// scoped to the comment's track, and none touches a deleted comment.

const liveTrackComment = (commentId: string, trackId: string) => ({
    _id: new ObjectId(commentId),
    trackId,
    isDeleted: { $ne: true },
});

/** Adds the artist's reply; null if the comment already has one (or is gone). */
export const addArtistReply = async (
    commentId: string,
    trackId: string,
    content: string,
): Promise<ArtistReply | null> => {
    if (!ObjectId.isValid(commentId)) return null;
    const reply: ArtistReply = { content, createdAt: new Date() };
    const result = await Comments.updateOne(
        { ...liveTrackComment(commentId, trackId), artistReply: { $exists: false } },
        { $set: { artistReply: reply } },
    );
    return result.matchedCount > 0 ? reply : null;
};

/** Changes the text of an existing reply; false if there is none. */
export const editArtistReply = async (commentId: string, trackId: string, content: string): Promise<boolean> => {
    if (!ObjectId.isValid(commentId)) return false;
    const result = await Comments.updateOne(
        { ...liveTrackComment(commentId, trackId), artistReply: { $exists: true } },
        { $set: { "artistReply.content": content, "artistReply.editedAt": new Date() } },
    );
    return result.matchedCount > 0;
};

export const deleteArtistReply = async (commentId: string, trackId: string): Promise<boolean> => {
    if (!ObjectId.isValid(commentId)) return false;
    const result = await Comments.updateOne(liveTrackComment(commentId, trackId), { $unset: { artistReply: "" } });
    return result.matchedCount > 0;
};

/** Switches one of the artist's reactions on or off. Several can be on at once. */
export const setArtistReaction = async (
    commentId: string,
    trackId: string,
    reaction: ArtistCommentReaction,
    on: boolean,
): Promise<boolean> => {
    if (!ObjectId.isValid(commentId)) return false;
    const result = await Comments.updateOne(
        liveTrackComment(commentId, trackId),
        on ? { $addToSet: { artistReactions: reaction } } : { $pull: { artistReactions: reaction } },
    );
    return result.matchedCount > 0;
};

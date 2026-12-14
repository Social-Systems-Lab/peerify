// Peerify: server actions for song comments. Mirrors the Noticeboard post-comment
// pattern in feeds/actions.ts, but keyed by trackId instead of postId — comments on a
// song are always flat. Fans don't reply to each other: "Quote & reply" was removed on
// song comments (2026-12-13); only the artist answers a comment.
"use server";

import {
    ARTIST_REPLY_MAX_LENGTH,
    ArtistCommentReaction,
    ArtistReply,
    Circle,
    Comment,
    CommentDisplay,
    Track,
    artistCommentReactionSchema,
    commentSchema,
} from "@/models/models";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { features } from "@/lib/data/constants";
import {
    getTrackById,
    createTrackComment,
    getTrackComments,
    deleteTrackComment,
    addArtistReply,
    editArtistReply,
    deleteArtistReply,
    setArtistReaction,
} from "@/lib/data/track";
import { getMember } from "@/lib/data/member";
import { canPerformRestrictedAction } from "@/lib/auth/verification";
import { getComment, updateComment, extractMentions } from "@/lib/data/feed";
import { validateMentionPermissions } from "@/lib/data/chat";
import { getCircleById } from "@/lib/data/circle";
import { getUserByDid } from "@/lib/data/user";
import { resolveActingAuthor, canActAsAuthor } from "@/lib/data/acting-identity";
import {
    markSongCommentNotificationsRead,
    notifyArtistCommentResponse,
    notifyTrackComment,
    notifyTrackCommentMentions,
} from "@/lib/data/notifications";

export async function createTrackCommentAction(
    trackId: string,
    content: string,
    postAsCircleId?: string,
): Promise<{ success: boolean; message?: string; comment?: CommentDisplay }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to comment" };
    }

    try {
        const track = await getTrackById(trackId);
        if (!track) {
            return { success: false, message: "Song not found" };
        }

        const authorized = await isAuthorized(userDid, track.artistProfileId, features.music.comment);
        if (!authorized) {
            return { success: false, message: "You are not authorized to comment on this song" };
        }

        const user = await getUserByDid(userDid);
        if (!user) {
            return { success: false, message: "User not found" };
        }

        // Attribute to whichever persona the client says is currently active — re-verified
        // server-side, never trusted blindly (see resolveActingAuthor).
        const acting = await resolveActingAuthor(userDid, postAsCircleId);
        if (!acting.ok) {
            return { success: false, message: acting.message };
        }
        const { authorDid, actingCircle } = acting;
        const author = actingCircle ?? user;

        const mentions = extractMentions(content);
        await validateMentionPermissions(userDid, mentions);

        let comment: CommentDisplay = {
            trackId,
            parentCommentId: null,
            content,
            createdBy: authorDid,
            createdAt: new Date(),
            reactions: {},
            replies: 0,
            mentions,
            author,
        };

        try {
            await commentSchema.parseAsync(comment);
        } catch (validationError) {
            console.error("Song comment validation failed:", validationError);
            return { success: false, message: "Invalid comment data" };
        }

        const newComment = await createTrackComment(comment);
        comment._id = newComment._id;

        // Notifications name whoever the comment is shown as: the artist when posted as the artist,
        // never the admin's own profile behind it (2026-12-13).
        try {
            const artistCircle = await getCircleById(track.artistProfileId);
            if (artistCircle) {
                await notifyTrackComment(track, artistCircle, newComment, author, userDid);

                if (mentions.length > 0) {
                    const mentionedCircles = (await Promise.all(mentions.map((m) => getCircleById(m.id)))).filter(
                        (circle) => circle !== null,
                    );
                    if (mentionedCircles.length > 0) {
                        await notifyTrackCommentMentions(newComment, track, author, mentionedCircles);
                    }
                }
            }
        } catch (notificationError) {
            console.error("Failed to send song comment notifications:", notificationError);
        }

        return { success: true, message: "Comment posted successfully", comment };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to post comment." };
    }
}

export async function getTrackCommentsAction(
    trackId: string,
): Promise<{ success: boolean; comments?: CommentDisplay[]; canRespondAsArtist?: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to view comments" };
    }

    try {
        const track = await getTrackById(trackId);
        if (!track) {
            return { success: false, message: "Song not found" };
        }

        const authorized = await isAuthorized(userDid, track.artistProfileId, features.music.view);
        if (!authorized) {
            return { success: false, message: "You are not authorized to view comments on this song" };
        }

        const comments = await getTrackComments(trackId);
        // Whether to show "Reply as <Artist>" and the reaction buttons; every response re-checks.
        const canRespondAsArtist = await isArtistAdmin(userDid, track);
        return { success: true, comments, canRespondAsArtist };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to get comments." };
    }
}

export async function editTrackCommentAction(
    commentId: string,
    updatedContent: string,
): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit a comment" };
    }

    try {
        const comment = await getComment(commentId);
        if (!comment || !comment.trackId) {
            return { success: false, message: "Comment not found" };
        }

        // Your own comments, and those posted as an artist you administer (2026-12-13).
        if (!(await canActAsAuthor(userDid, comment.createdBy))) {
            return { success: false, message: "You are not authorized to edit this comment" };
        }

        const updatedMentions = extractMentions(updatedContent);
        await validateMentionPermissions(userDid, updatedMentions);
        await updateComment(commentId, updatedContent, updatedMentions);

        try {
            const track = await getTrackById(comment.trackId);
            const previousMentions = comment.mentions?.map((m) => m.id) || [];
            const newMentions = updatedMentions.filter((mention) => !previousMentions.includes(mention.id));
            if (track && newMentions.length > 0) {
                // The comment's own author (the artist, for a comment posted as the artist), not the editor.
                const author = await getUserByDid(comment.createdBy);
                const mentionedCircles = (await Promise.all(newMentions.map((m) => getCircleById(m.id)))).filter(
                    (circle) => circle !== null,
                );
                if (author && mentionedCircles.length > 0) {
                    await notifyTrackCommentMentions(
                        { ...comment, content: updatedContent, mentions: updatedMentions },
                        track,
                        author,
                        mentionedCircles,
                    );
                }
            }
        } catch (notificationError) {
            console.error("Failed to send mention notifications:", notificationError);
        }

        return { success: true, message: "Comment updated successfully" };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to edit comment." };
    }
}

export async function deleteTrackCommentAction(commentId: string): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to delete a comment" };
    }

    try {
        const comment = await getComment(commentId);
        if (!comment || !comment.trackId) {
            return { success: false, message: "Comment not found" };
        }

        const track = await getTrackById(comment.trackId);
        if (!track) {
            return { success: false, message: "Song not found" };
        }

        const canModerate = await isAuthorized(userDid, track.artistProfileId, features.music.manage);
        if (!canModerate && !(await canActAsAuthor(userDid, comment.createdBy))) {
            return { success: false, message: "You are not authorized to delete this comment" };
        }

        await deleteTrackComment(commentId, comment.trackId);

        return { success: true, message: "Comment deleted successfully" };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to delete comment." };
    }
}

// --- The artist's reply and reactions (2026-12-13) ------------------------------------------------
// Only admins of the song's artist circle, whatever persona they have selected, and always shown as
// the artist. Checked here on every call; the client's buttons are only a convenience.

// An admin of the song's artist circle, with a verified profile (as commenting needs).
const isArtistAdmin = async (userDid: string, track: Track): Promise<boolean> => {
    const membership = await getMember(userDid, track.artistProfileId);
    if (!membership?.userGroups?.includes("admins")) return false;
    return canPerformRestrictedAction(await getUserByDid(userDid));
};

type ArtistResponseTarget = {
    comment: Comment & { _id: string; trackId: string };
    track: Track;
    artistCircle: Circle;
    userDid: string;
};

// The comment the artist is answering, if the signed-in person may answer it as the artist.
const getArtistResponseTarget = async (
    commentId: string,
): Promise<{ target?: ArtistResponseTarget; message?: string }> => {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) return { message: "You need to be logged in" };

    const comment = typeof commentId === "string" && commentId ? await getComment(commentId) : null;
    if (!comment || !comment.trackId || comment.isDeleted) return { message: "Comment not found" };

    const track = await getTrackById(comment.trackId);
    if (!track) return { message: "Song not found" };

    if (!(await isArtistAdmin(userDid, track))) {
        return { message: "Only the artist can respond to comments on this song" };
    }

    // Not on the artist's own comments.
    const artistCircle = await getCircleById(track.artistProfileId);
    if (!artistCircle) return { message: "Artist not found" };
    if (artistCircle.did && comment.createdBy === artistCircle.did) {
        return { message: "This comment is the artist's own" };
    }

    return { target: { comment: comment as ArtistResponseTarget["comment"], track, artistCircle, userDid } };
};

const cleanReplyText = (content: unknown): { text?: string; message?: string } => {
    const text = typeof content === "string" ? content.trim() : "";
    if (!text) return { message: "Write a reply first" };
    if (text.length > ARTIST_REPLY_MAX_LENGTH) {
        return { message: `Replies can be at most ${ARTIST_REPLY_MAX_LENGTH} characters` };
    }
    return { text };
};

export async function replyToTrackCommentAction(
    commentId: string,
    content: string,
): Promise<{ success: boolean; message?: string; artistReply?: ArtistReply }> {
    try {
        const { text, message: textMessage } = cleanReplyText(content);
        if (!text) return { success: false, message: textMessage };

        const { target, message } = await getArtistResponseTarget(commentId);
        if (!target) return { success: false, message };

        const artistReply = await addArtistReply(target.comment._id, target.track._id!, text);
        if (!artistReply) {
            return { success: false, message: "This comment already has a reply from the artist" };
        }
        await notifyArtistCommentResponse("reply", target.comment, target.track, target.artistCircle, target.userDid);
        return { success: true, artistReply };
    } catch (error) {
        console.error("Failed to reply to song comment:", error);
        return { success: false, message: "Failed to post the reply." };
    }
}

export async function editArtistReplyAction(
    commentId: string,
    content: string,
): Promise<{ success: boolean; message?: string }> {
    try {
        const { text, message: textMessage } = cleanReplyText(content);
        if (!text) return { success: false, message: textMessage };

        const { target, message } = await getArtistResponseTarget(commentId);
        if (!target) return { success: false, message };

        if (!(await editArtistReply(target.comment._id, target.track._id!, text))) {
            return { success: false, message: "Reply not found" };
        }
        return { success: true };
    } catch (error) {
        console.error("Failed to edit the artist's reply:", error);
        return { success: false, message: "Failed to edit the reply." };
    }
}

export async function deleteArtistReplyAction(commentId: string): Promise<{ success: boolean; message?: string }> {
    try {
        const { target, message } = await getArtistResponseTarget(commentId);
        if (!target) return { success: false, message };

        await deleteArtistReply(target.comment._id, target.track._id!);
        return { success: true };
    } catch (error) {
        console.error("Failed to delete the artist's reply:", error);
        return { success: false, message: "Failed to delete the reply." };
    }
}

export async function setArtistReactionAction(
    commentId: string,
    reaction: ArtistCommentReaction,
    on: boolean,
): Promise<{ success: boolean; message?: string; artistReactions?: ArtistCommentReaction[] }> {
    try {
        const parsed = artistCommentReactionSchema.safeParse(reaction);
        if (!parsed.success || typeof on !== "boolean") {
            return { success: false, message: "Unknown reaction" };
        }

        const { target, message } = await getArtistResponseTarget(commentId);
        if (!target) return { success: false, message };

        const wasOn = target.comment.artistReactions?.includes(parsed.data) ?? false;
        await setArtistReaction(target.comment._id, target.track._id!, parsed.data, on);
        const updated = await getComment(target.comment._id);
        // Only when a reaction is switched on, not off; the bell shows one row per comment.
        if (on && !wasOn && updated?.artistReactions?.includes(parsed.data)) {
            await notifyArtistCommentResponse(
                "reaction",
                target.comment,
                target.track,
                target.artistCircle,
                target.userDid,
                parsed.data,
            );
        }
        return { success: true, artistReactions: updated?.artistReactions ?? [] };
    } catch (error) {
        console.error("Failed to set the artist's reaction:", error);
        return { success: false, message: "Failed to react." };
    }
}

// Opening a song's comments clears the unread count on it for this admin (and those bells). It only
// ever touches the signed-in person's own notifications, so it needs no other check.
export async function markSongCommentsSeenAction(trackId: string): Promise<{ success: boolean }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid || typeof trackId !== "string" || !/^[0-9a-f]{24}$/i.test(trackId)) {
        return { success: false };
    }
    try {
        await markSongCommentNotificationsRead(userDid, trackId);
        return { success: true };
    } catch (error) {
        console.error("Failed to mark song comments seen:", error);
        return { success: false };
    }
}

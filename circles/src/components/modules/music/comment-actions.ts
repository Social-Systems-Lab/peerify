// Peerify: server actions for song comments. Mirrors the Noticeboard post-comment
// pattern in feeds/actions.ts, but keyed by trackId instead of postId — comments on a
// song are always flat. Fans don't reply to each other: "Quote & reply" was removed on
// song comments (2026-12-13); only the artist answers a comment.
"use server";

import { Comment, CommentDisplay, commentSchema } from "@/models/models";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { features } from "@/lib/data/constants";
import { getTrackById, createTrackComment, getTrackComments, deleteTrackComment } from "@/lib/data/track";
import { getComment, updateComment, extractMentions } from "@/lib/data/feed";
import { validateMentionPermissions } from "@/lib/data/chat";
import { getCircleById } from "@/lib/data/circle";
import { getUserByDid } from "@/lib/data/user";
import { resolveActingAuthor, canActAsAuthor } from "@/lib/data/acting-identity";
import { notifyTrackComment, notifyTrackCommentMentions } from "@/lib/data/notifications";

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
        const { authorDid, actingCircle } = await resolveActingAuthor(userDid, postAsCircleId);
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
                await notifyTrackComment(track, artistCircle, newComment, author);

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
): Promise<{ success: boolean; comments?: CommentDisplay[]; message?: string }> {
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
        return { success: true, comments };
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

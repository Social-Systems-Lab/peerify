"use client";

import React, { KeyboardEvent, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Circle, CommentDisplay, UserPrivate } from "@/models/models";
import { Button } from "@/components/ui/button";
import { Edit, Loader2, MoreHorizontal, Trash2 } from "lucide-react";
import { UNVERIFIED_PROFILE_EXPLAINER } from "@/lib/auth/verification";
import { getPublishTime } from "@/lib/utils";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
const TextareaAutosize = require("react-textarea-autosize");
import { useToast } from "@/components/ui/use-toast";
import { isAuthorized } from "@/lib/auth/client-auth";
import { features } from "@/lib/data/constants";
import { useActingIdentity, canActAsAuthorDid } from "@/lib/utils/acting-identity";
import { MentionsInput, Mention } from "react-mentions";
import RichText from "@/components/modules/feeds/RichText";
import { UserPicture } from "@/components/modules/members/user-picture";
import {
    defaultMentionsInputStyle,
    defaultMentionStyle,
    getMentionsPortalHost,
    handleMentionQuery,
    renderCircleSuggestion,
} from "@/components/modules/feeds/post-list";
import {
    createTrackCommentAction,
    getTrackCommentsAction,
    editTrackCommentAction,
    deleteTrackCommentAction,
} from "./comment-actions";
import { ArtistCommentResponse, ArtistResponsePatch } from "./artist-comment-response";
import { ConfirmOptions, useConfirmDialog } from "@/components/ui/confirm-dialog";

// What the Delete confirm says. Deleting a comment also takes the artist's reply and reactions on it
// (they are kept on the comment).
export const deleteCommentConfirm = (comment: CommentDisplay, isOwn: boolean): ConfirmOptions => {
    const answered = !!comment.artistReply || (comment.artistReactions?.length ?? 0) > 0;
    return {
        title: isOwn ? "Delete your comment?" : `Delete ${comment.author?.name ?? "this"}'s comment?`,
        description: answered
            ? "The artist's reply and reactions on it will be deleted too. This can't be undone."
            : "This can't be undone.",
        confirmLabel: "Delete",
    };
};

type SongCommentItemProps = {
    comment: CommentDisplay;
    user: UserPrivate | null;
    circle: Circle;
    onDelete: (commentId: string) => void;
    onEdited: (commentId: string, content: string) => void;
    canRespondAsArtist: boolean;
    onArtistResponse: (commentId: string, patch: ArtistResponsePatch) => void;
    highlighted?: boolean;
};

const SongCommentItem: React.FC<SongCommentItemProps> = ({
    comment,
    user,
    circle,
    onDelete,
    onEdited,
    canRespondAsArtist,
    onArtistResponse,
    highlighted,
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    // Choosing Edit: the edit box keeps the focus, it doesn't go back to the ⋯ button.
    const editChosen = useRef(false);
    const [editContent, setEditContent] = useState(comment.content);
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();
    const { confirm, confirmDialog } = useConfirmDialog();

    // Your own comment, or one posted as an artist you administer (the server checks again).
    const isAuthor = canActAsAuthorDid(user ?? undefined, comment.createdBy);
    const canModerate = isAuthorized(user ?? undefined, circle, features.music.manage);
    // The artist answers fans' comments, not its own.
    const isArtistsOwnComment =
        (!!circle.did && comment.createdBy === circle.did) ||
        (!!circle.handle && comment.author.handle === circle.handle);

    const handleEditSubmit = () => {
        if (isPending || editContent === comment.content) {
            setIsEditing(false);
            return;
        }
        const originalContent = comment.content;
        onEdited(comment._id!, editContent);
        setIsEditing(false);

        startTransition(async () => {
            const result = await editTrackCommentAction(comment._id!, editContent);
            if (!result.success) {
                onEdited(comment._id!, originalContent);
                toast({ title: "Update failed", description: result.message, variant: "destructive" });
            }
        });
    };

    const handleDelete = async () => {
        if (isPending) return;
        if (!(await confirm(deleteCommentConfirm(comment, isAuthor)))) return;
        startTransition(async () => {
            const result = await deleteTrackCommentAction(comment._id!);
            if (result.success) {
                onDelete(comment._id!);
            } else {
                toast({ title: "Delete failed", description: result.message, variant: "destructive" });
            }
        });
    };

    const handleEditKeyDown = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleEditSubmit();
        } else if (e.key === "Escape") {
            e.preventDefault();
            setEditContent(comment.content);
            setIsEditing(false);
        }
    };

    return (
        <div
            id={`song-comment-${comment._id}`}
            className={`group flex items-start gap-2 py-2 transition-colors duration-700 ${highlighted ? "bg-amber-50" : ""}`}
        >
            <UserPicture
                name={comment.author.name}
                picture={comment.author.picture?.url}
                circleType={comment.author.circleType}
                size="32px"
            />
            <div className="flex w-full max-w-[85%] flex-col">
                <div className="inline-block rounded-[15px] bg-gray-100 p-2">
                    <div className="text-sm font-semibold">{comment.author.name}</div>
                    {isEditing ? (
                        <MentionsInput
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            onKeyDown={handleEditKeyDown}
                            className="flex-grow rounded-[20px] bg-gray-200"
                            style={defaultMentionsInputStyle}
                            autoFocus
                            suggestionsPortalHost={getMentionsPortalHost()}
                            allowSuggestionsAboveCursor={true}
                            forceSuggestionsAboveCursor={true}
                        >
                            <Mention
                                trigger="@"
                                data={handleMentionQuery}
                                style={defaultMentionStyle}
                                displayTransform={(id, display) => `${display}`}
                                renderSuggestion={renderCircleSuggestion}
                                markup="[__display__](/circles/__id__)"
                            />
                        </MentionsInput>
                    ) : (
                        <div className="text-sm">
                            <RichText content={comment.content} mentions={comment.mentionsDisplay} />
                        </div>
                    )}
                </div>
                {isEditing ? (
                    // Phones have no Escape key, and Enter may not submit: explicit buttons.
                    <div className="mt-1 flex items-center gap-2">
                        <Button size="sm" className="h-8" onClick={handleEditSubmit} disabled={!editContent.trim()}>
                            Save
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-8"
                            onClick={() => {
                                setEditContent(comment.content);
                                setIsEditing(false);
                            }}
                        >
                            Cancel
                        </Button>
                    </div>
                ) : (
                    <div className="mt-1 flex items-center gap-4 text-xs text-gray-500">
                        <div>{getPublishTime(comment.createdAt)}</div>
                    </div>
                )}
                <ArtistCommentResponse
                    comment={comment}
                    artist={circle}
                    canRespond={canRespondAsArtist && !isArtistsOwnComment}
                    onChange={onArtistResponse}
                />
            </div>

            {(isAuthor || canModerate) && !isEditing && (
                // Always shown on touch screens (no hover there); on devices with a mouse it appears on
                // hover or keyboard focus, as before (2026-12-13).
                // It stays visible while its menu is open: the open menu takes the hover and the focus.
                <div
                    className={`relative ml-auto self-start transition-opacity ${
                        menuOpen
                            ? ""
                            : "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100"
                    }`}
                >
                    <DropdownMenu
                        open={menuOpen}
                        onOpenChange={(open) => {
                            if (open) editChosen.current = false;
                            setMenuOpen(open);
                        }}
                    >
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 rounded-full text-gray-500 [@media(hover:hover)]:h-6 [@media(hover:hover)]:w-6"
                                aria-label="Comment options"
                            >
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            align="end"
                            onCloseAutoFocus={(e) => {
                                if (editChosen.current) e.preventDefault();
                                editChosen.current = false;
                            }}
                        >
                            {isAuthor && (
                                <DropdownMenuItem
                                    onClick={() => {
                                        editChosen.current = true;
                                        setMenuOpen(false);
                                        setIsEditing(true);
                                    }}
                                >
                                    <Edit className="mr-2 h-4 w-4" />
                                    <span>Edit</span>
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => void handleDelete()} className="text-red-600">
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            )}
            {confirmDialog}
        </div>
    );
};

type SongCommentsPanelProps = {
    trackId: string;
    circle: Circle;
    user: UserPrivate | null;
    onCommentCountChange?: (count: number) => void;
    // From a song-comment link: scroll this comment into view and mark it for a moment.
    highlightCommentId?: string;
};

export const SongCommentsPanel: React.FC<SongCommentsPanelProps> = ({
    trackId,
    circle,
    user,
    onCommentCountChange,
    highlightCommentId,
}) => {
    const [comments, setComments] = useState<CommentDisplay[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [newContent, setNewContent] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [canRespondAsArtist, setCanRespondAsArtist] = useState(false);
    const [highlightedId, setHighlightedId] = useState<string | null>(null);
    const { toast } = useToast();
    const postingAsCircle = useActingIdentity();

    const canComment = isAuthorized(user ?? undefined, circle, features.music.comment);

    useEffect(() => {
        let cancelled = false;
        setIsLoading(true);
        getTrackCommentsAction(trackId).then((result) => {
            if (cancelled) return;
            if (result.success && result.comments) {
                setComments(result.comments);
                setCanRespondAsArtist(result.canRespondAsArtist === true);
            } else {
                setError(result.message || "Failed to load comments.");
            }
            setIsLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [trackId]);

    // Once the comments are in: bring the linked comment into view. If it was deleted, nothing happens.
    useEffect(() => {
        if (isLoading || !highlightCommentId) return;
        if (!comments.some((c) => c._id === highlightCommentId)) return;
        setHighlightedId(highlightCommentId);
        const scroll = window.setTimeout(() => {
            document
                .getElementById(`song-comment-${highlightCommentId}`)
                ?.scrollIntoView({ block: "center", behavior: "smooth" });
        }, 150); // after the dialog has opened
        const unmark = window.setTimeout(() => setHighlightedId(null), 3000);
        return () => {
            window.clearTimeout(scroll);
            window.clearTimeout(unmark);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once per load, not on every edit
    }, [isLoading, highlightCommentId]);

    const updateComments = (updater: (prev: CommentDisplay[]) => CommentDisplay[]) => {
        setComments((prev) => {
            const next = updater(prev);
            onCommentCountChange?.(next.length);
            return next;
        });
    };

    const handleAddComment = () => {
        if (!newContent.trim() || isSubmitting || !user) return;

        const content = newContent.trim();
        setNewContent("");
        setIsSubmitting(true);

        const tempComment: CommentDisplay = {
            _id: `temp-song-comment-${comments.length}-${content.length}`,
            trackId,
            content,
            createdAt: new Date(),
            author: (postingAsCircle as Circle) ?? ({ name: user.name, did: user.did } as Circle),
            createdBy: postingAsCircle?.did ?? user.did!,
            parentCommentId: null,
            reactions: {},
            replies: 0,
        };

        updateComments((prev) => [tempComment, ...prev]);

        (async () => {
            try {
                const result = await createTrackCommentAction(trackId, content, postingAsCircle?._id);
                if (result.success && result.comment) {
                    const newComment = {
                        ...result.comment,
                        author: (postingAsCircle as Circle) ?? result.comment.author,
                    };
                    updateComments((prev) => prev.map((c) => (c._id === tempComment._id ? newComment : c)));
                } else {
                    updateComments((prev) => prev.filter((c) => c._id !== tempComment._id));
                    toast({
                        title: "Comment failed",
                        description: result.message || "Failed to post comment.",
                        variant: "destructive",
                    });
                }
            } catch (err) {
                updateComments((prev) => prev.filter((c) => c._id !== tempComment._id));
                toast({ title: "Comment failed", description: "An error occurred.", variant: "destructive" });
            } finally {
                setIsSubmitting(false);
            }
        })();
    };

    const handleCommentKeyDown = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleAddComment();
        }
    };

    return (
        <div className="flex flex-col gap-2">
            <h3 className="text-lg font-semibold">Comments</h3>

            {isLoading && (
                <div className="flex items-center justify-center py-4 text-gray-500">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading comments...
                </div>
            )}
            {error && <div className="text-red-600">{error}</div>}

            {!isLoading && !error && (
                <>
                    <div className="flex max-h-[50vh] flex-col divide-y overflow-y-auto">
                        {comments.length > 0 ? (
                            comments.map((comment) => (
                                <SongCommentItem
                                    key={comment._id}
                                    comment={comment}
                                    user={user}
                                    circle={circle}
                                    onDelete={(id) => updateComments((prev) => prev.filter((c) => c._id !== id))}
                                    onEdited={(id, content) =>
                                        updateComments((prev) =>
                                            prev.map((c) => (c._id === id ? { ...c, content } : c)),
                                        )
                                    }
                                    canRespondAsArtist={canRespondAsArtist}
                                    highlighted={highlightedId === comment._id}
                                    onArtistResponse={(id, patch) =>
                                        setComments((prev) => prev.map((c) => (c._id === id ? { ...c, ...patch } : c)))
                                    }
                                />
                            ))
                        ) : (
                            <div className="py-4 text-sm text-gray-500">No comments yet — be the first.</div>
                        )}
                    </div>

                    {user && canComment && (
                        <div className="mt-2 flex items-start gap-2 border-t pt-4">
                            <UserPicture
                                name={(postingAsCircle || user).name}
                                picture={(postingAsCircle || user).picture?.url}
                                circleType={(postingAsCircle || user).circleType}
                                size="32px"
                            />
                            <div className="flex-grow">
                                {/* Whose voice the comment goes out in: the profile selected in the
                                    header (the server checks it again). Tim, 2026-12-13. */}
                                <div className="mb-1 text-xs text-gray-600" data-testid="comment-as">
                                    Comment as{" "}
                                    <span className="font-medium text-gray-800">{(postingAsCircle || user).name}</span>
                                </div>
                                <MentionsInput
                                    value={newContent}
                                    onChange={(e) => setNewContent(e.target.value)}
                                    onKeyDown={handleCommentKeyDown}
                                    placeholder="Write a comment..."
                                    className="flex-grow rounded-[20px] bg-gray-100"
                                    style={defaultMentionsInputStyle}
                                    disabled={isSubmitting}
                                    suggestionsPortalHost={getMentionsPortalHost()}
                                    allowSuggestionsAboveCursor={true}
                                    forceSuggestionsAboveCursor={true}
                                >
                                    <Mention
                                        trigger="@"
                                        data={handleMentionQuery}
                                        style={defaultMentionStyle}
                                        displayTransform={(id, display) => `${display}`}
                                        renderSuggestion={renderCircleSuggestion}
                                        markup="[__display__](/circles/__id__)"
                                    />
                                </MentionsInput>
                                <Button
                                    onClick={handleAddComment}
                                    disabled={isSubmitting || !newContent.trim()}
                                    size="sm"
                                    className="mt-2"
                                >
                                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    Post
                                </Button>
                            </div>
                        </div>
                    )}
                    {user && !canComment && (
                        <p className="mt-2 text-sm text-destructive">{UNVERIFIED_PROFILE_EXPLAINER}</p>
                    )}
                    {!user && <div className="mt-2 text-sm text-gray-500">Log in to comment.</div>}
                </>
            )}
        </div>
    );
};

export default SongCommentsPanel;

"use client";

// Peerify: the artist's answer under a song comment (2026-12-13): its reactions ("❤️ 🔥 from <Artist>")
// and its one plain-text reply, shown to everyone with the artist's name and picture. Admins of the
// artist (canRespond, from the server) also get the reaction buttons and "Reply as <Artist>", and can
// edit or delete the reply. The server checks every action again.

import React, { useRef, useState, useTransition } from "react";
import {
    ARTIST_COMMENT_REACTIONS,
    ARTIST_REACTION_EMOJI,
    ARTIST_REPLY_MAX_LENGTH,
    ArtistCommentReaction,
    Circle,
    CommentDisplay,
} from "@/models/models";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import { UserPicture } from "@/components/modules/members/user-picture";
import { getPublishTime } from "@/lib/utils";
import {
    deleteArtistReplyAction,
    editArtistReplyAction,
    replyToTrackCommentAction,
    setArtistReactionAction,
} from "./comment-actions";

const ARTIST_REACTION_LABEL: Record<ArtistCommentReaction, string> = {
    heart: "Love",
    pray: "Thanks",
    fire: "Fire",
    laugh: "Laugh",
};

export type ArtistResponsePatch = Pick<CommentDisplay, "artistReply" | "artistReactions">;

type ArtistCommentResponseProps = {
    comment: CommentDisplay;
    artist: Circle;
    canRespond: boolean;
    onChange: (commentId: string, patch: ArtistResponsePatch) => void;
};

// Keeps the order of ARTIST_COMMENT_REACTIONS whatever order they were switched on in.
const inOrder = (reactions: ArtistCommentReaction[] | undefined) =>
    ARTIST_COMMENT_REACTIONS.filter((r) => reactions?.includes(r));

const ReplyBox: React.FC<{
    initial: string;
    submitLabel: string;
    pending: boolean;
    onSubmit: (text: string) => void;
    onCancel: () => void;
}> = ({ initial, submitLabel, pending, onSubmit, onCancel }) => {
    const [text, setText] = useState(initial);
    const ref = useRef<HTMLTextAreaElement>(null);
    return (
        <div className="mt-2 flex flex-col gap-2">
            <textarea
                ref={ref}
                value={text}
                onChange={(e) => setText(e.target.value)}
                // On phones the keyboard covers the lower half: keep the box in view.
                onFocus={() =>
                    setTimeout(() => ref.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 300)
                }
                maxLength={ARTIST_REPLY_MAX_LENGTH}
                rows={3}
                autoFocus
                placeholder="Write a reply…"
                className="w-full resize-y rounded-[12px] border border-gray-200 bg-white p-2 text-base sm:text-sm"
                disabled={pending}
            />
            <div className="flex items-center gap-2">
                <Button
                    size="sm"
                    className="h-9"
                    disabled={pending || !text.trim()}
                    onClick={() => onSubmit(text.trim())}
                >
                    {submitLabel}
                </Button>
                <Button size="sm" variant="ghost" className="h-9" disabled={pending} onClick={onCancel}>
                    Cancel
                </Button>
                {text.length > ARTIST_REPLY_MAX_LENGTH - 100 && (
                    <span className="ml-auto text-xs text-gray-500">
                        {text.length}/{ARTIST_REPLY_MAX_LENGTH}
                    </span>
                )}
            </div>
        </div>
    );
};

export const ArtistCommentResponse: React.FC<ArtistCommentResponseProps> = ({
    comment,
    artist,
    canRespond,
    onChange,
}) => {
    const [mode, setMode] = useState<"view" | "replying" | "editing">("view");
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();
    const { confirm, confirmDialog } = useConfirmDialog();

    const commentId = comment._id!;
    const reply = comment.artistReply;
    const reactions = inOrder(comment.artistReactions);
    const isTemporary = commentId.startsWith("temp-");

    const fail = (title: string, message?: string) =>
        toast({ title, description: message || "Please try again.", variant: "destructive" });

    const toggleReaction = (reaction: ArtistCommentReaction) => {
        const on = !reactions.includes(reaction);
        const previous = comment.artistReactions;
        onChange(commentId, {
            artistReactions: on ? [...reactions, reaction] : reactions.filter((r) => r !== reaction),
        });
        startTransition(async () => {
            const result = await setArtistReactionAction(commentId, reaction, on);
            if (result.success) {
                onChange(commentId, { artistReactions: result.artistReactions });
            } else {
                onChange(commentId, { artistReactions: previous });
                fail("Reaction failed", result.message);
            }
        });
    };

    const submitReply = (text: string) =>
        startTransition(async () => {
            const result = await replyToTrackCommentAction(commentId, text);
            if (result.success && result.artistReply) {
                onChange(commentId, { artistReply: result.artistReply });
                setMode("view");
            } else {
                fail("Reply failed", result.message);
            }
        });

    const submitEdit = (text: string) =>
        startTransition(async () => {
            const result = await editArtistReplyAction(commentId, text);
            if (result.success && reply) {
                onChange(commentId, { artistReply: { ...reply, content: text, editedAt: new Date() } });
                setMode("view");
            } else {
                fail("Update failed", result.message);
            }
        });

    const removeReply = async () => {
        const confirmed = await confirm({
            title: `Delete ${artist.name}'s reply?`,
            description: "The comment stays. This can't be undone.",
            confirmLabel: "Delete",
        });
        if (!confirmed) return;
        startTransition(async () => {
            const result = await deleteArtistReplyAction(commentId);
            if (result.success) {
                onChange(commentId, { artistReply: undefined });
            } else {
                fail("Delete failed", result.message);
            }
        });
    };

    if (!reply && reactions.length === 0 && (!canRespond || isTemporary)) {
        return null;
    }

    return (
        <div className="mt-1 flex flex-col gap-1">
            {reactions.length > 0 && (
                <div className="text-xs text-gray-600" data-testid="artist-reactions">
                    <span className="mr-1 text-sm" aria-hidden="true">
                        {reactions.map((r) => ARTIST_REACTION_EMOJI[r]).join(" ")}
                    </span>
                    <span className="sr-only">{reactions.map((r) => ARTIST_REACTION_LABEL[r]).join(", ")} </span>
                    from <span className="font-medium">{artist.name}</span>
                </div>
            )}

            {reply && mode !== "editing" && (
                <div className="mt-1 flex items-start gap-2 border-l-2 border-gray-200 pl-2">
                    <UserPicture
                        name={artist.name}
                        picture={artist.picture?.url}
                        circleType={artist.circleType}
                        size="24px"
                    />
                    <div className="min-w-0 flex-1">
                        <div className="inline-block max-w-full rounded-[12px] bg-gray-50 px-2 py-1">
                            <div className="text-sm font-semibold">{artist.name}</div>
                            <div className="whitespace-pre-wrap break-words text-sm">{reply.content}</div>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-gray-500">
                            <span>
                                {getPublishTime(reply.createdAt)}
                                {reply.editedAt ? " · edited" : ""}
                            </span>
                            {canRespond && (
                                <>
                                    <button
                                        type="button"
                                        className="h-9 px-1 font-medium hover:underline"
                                        disabled={isPending}
                                        onClick={() => setMode("editing")}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        className="h-9 px-1 font-medium text-red-600 hover:underline"
                                        disabled={isPending}
                                        onClick={() => void removeReply()}
                                    >
                                        Delete
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {reply && mode === "editing" && (
                <ReplyBox
                    initial={reply.content}
                    submitLabel="Save"
                    pending={isPending}
                    onSubmit={submitEdit}
                    onCancel={() => setMode("view")}
                />
            )}

            {canRespond && !isTemporary && mode === "view" && (
                <div className="flex flex-wrap items-center gap-1">
                    {ARTIST_COMMENT_REACTIONS.map((reaction) => {
                        const on = reactions.includes(reaction);
                        return (
                            <button
                                key={reaction}
                                type="button"
                                aria-pressed={on}
                                aria-label={`${ARTIST_REACTION_LABEL[reaction]} as ${artist.name}`}
                                title={`${ARTIST_REACTION_LABEL[reaction]} as ${artist.name}`}
                                disabled={isPending}
                                onClick={() => toggleReaction(reaction)}
                                className={`flex h-9 min-w-9 items-center justify-center rounded-full border px-2 text-base transition-colors ${
                                    on
                                        ? "border-gray-800 bg-gray-800 text-white"
                                        : "border-gray-200 bg-white hover:bg-gray-100"
                                }`}
                            >
                                {ARTIST_REACTION_EMOJI[reaction]}
                            </button>
                        );
                    })}
                    {!reply && (
                        // A clear button, outlined and as tall as the reaction buttons, in the brand green
                        // of the Post button (Tim, 2026-12-13). Faded green stays for disabled buttons.
                        <button
                            type="button"
                            className="ml-1 flex h-9 items-center rounded-full border border-[hsl(var(--button-primary))] bg-white px-3 text-xs font-semibold text-[hsl(var(--button-primary))] transition-colors hover:bg-[hsl(var(--button-primary)/0.08)]"
                            onClick={() => setMode("replying")}
                        >
                            Reply as {artist.name}
                        </button>
                    )}
                </div>
            )}

            {canRespond && !reply && mode === "replying" && (
                <ReplyBox
                    initial=""
                    submitLabel={`Reply as ${artist.name}`}
                    pending={isPending}
                    onSubmit={submitReply}
                    onCancel={() => setMode("view")}
                />
            )}
            {confirmDialog}
        </div>
    );
};

export default ArtistCommentResponse;

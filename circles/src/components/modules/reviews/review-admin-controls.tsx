"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import {
    deleteReviewReplyAction,
    saveReviewReplyAction,
    setReviewFeaturedAction,
} from "@/app/circles/[handle]/reviews/review-reply-actions";
import { REVIEW_MAX_LENGTH } from "@/lib/reviews/review-display";

// The artist's controls on a public review (reviews, step 8, 2026-12-08): reply (write, edit, delete)
// for features.reviews.reply, and Feature / Unfeature for features.reviews.feature. Rendered only for
// people with those permissions; the server checks them again.

type Props = {
    circleHandle: string;
    reviewId: string;
    replyText?: string;
    featured: boolean;
    canReply: boolean;
    canFeature: boolean;
};

export default function ReviewAdminControls({
    circleHandle,
    reviewId,
    replyText,
    featured,
    canReply,
    canFeature,
}: Props) {
    const { toast } = useToast();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [editing, setEditing] = useState(false);
    const [text, setText] = useState(replyText ?? "");

    const run = (action: () => Promise<{ success: boolean; message?: string }>, after?: () => void) => {
        startTransition(async () => {
            const result = await action();
            if (!result.success) {
                toast({ title: "Something went wrong", description: result.message, variant: "destructive" });
                return;
            }
            toast({ title: result.message });
            after?.();
            router.refresh();
        });
    };

    return (
        <div className="mt-3 flex flex-col gap-2" data-testid="review-admin-controls">
            {editing && (
                <div className="flex flex-col gap-2">
                    <Textarea
                        value={text}
                        maxLength={REVIEW_MAX_LENGTH}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Your public reply, from the artist"
                        rows={3}
                        aria-label="Your reply"
                    />
                    <div className="flex gap-2">
                        <Button
                            size="sm"
                            disabled={isPending || !text.trim()}
                            onClick={() =>
                                run(
                                    () => saveReviewReplyAction(circleHandle, reviewId, text),
                                    () => setEditing(false),
                                )
                            }
                        >
                            {isPending ? "Saving..." : "Save reply"}
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => {
                                setText(replyText ?? "");
                                setEditing(false);
                            }}
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            )}
            {!editing && (
                <div className="flex flex-wrap gap-2">
                    {canReply && (
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            onClick={() => setEditing(true)}
                        >
                            {replyText ? "Edit reply" : "Reply"}
                        </Button>
                    )}
                    {canReply && replyText && (
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs text-destructive"
                            disabled={isPending}
                            onClick={() => run(() => deleteReviewReplyAction(circleHandle, reviewId))}
                        >
                            Delete reply
                        </Button>
                    )}
                    {canFeature && (
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 gap-1 px-2 text-xs"
                            disabled={isPending}
                            aria-pressed={featured}
                            onClick={() => run(() => setReviewFeaturedAction(circleHandle, reviewId, !featured))}
                        >
                            <Star
                                className={featured ? "h-3.5 w-3.5 fill-amber-400 text-amber-400" : "h-3.5 w-3.5"}
                                aria-hidden="true"
                            />
                            {featured ? "Unfeature" : "Feature"}
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}

"use client";

import React, { useEffect, useState, useTransition } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { saveHostFeedbackAction, type HostFeedbackState } from "@/app/circles/[handle]/events/review-actions";
import { HOST_FEEDBACK_TAG_LABELS } from "@/lib/reviews/host-feedback-labels";
import { HOST_FEEDBACK_TAGS, type HostFeedbackTag } from "@/models/models";

// Feedback for the host (reviews, step 6, 2026-12-07): stars, "what stood out" tags, a private note
// and a private comment on the evening. Only the event's organisers read it. Shown after the review
// form (as an optional second step) and from the RSVP box of an ended event.

const TEXT_MAX = 1000;

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    circleHandle: string;
    eventId: string;
    state: Extract<HostFeedbackState, { canGive: true }>;
    // Opened straight after the review: "Skip" instead of "Cancel".
    afterReview?: boolean;
    onSaved: () => void;
};

export default function HostFeedbackDialog({
    open,
    onOpenChange,
    circleHandle,
    eventId,
    state,
    afterReview,
    onSaved,
}: Props) {
    const { toast } = useToast();
    const [isPending, startTransition] = useTransition();
    const [rating, setRating] = useState(0);
    const [tags, setTags] = useState<HostFeedbackTag[]>([]);
    const [note, setNote] = useState("");
    const [eveningComment, setEveningComment] = useState("");

    useEffect(() => {
        if (!open) return;
        setRating(state.mine?.rating ?? 0);
        setTags(state.mine?.tags ?? []);
        setNote(state.mine?.note ?? "");
        setEveningComment(state.mine?.eveningComment ?? "");
    }, [open, state]);

    const toggleTag = (tag: HostFeedbackTag) =>
        setTags((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]));

    const onSave = () => {
        startTransition(async () => {
            const result = await saveHostFeedbackAction(circleHandle, eventId, { rating, tags, note, eveningComment });
            if (!result.success) {
                toast({ title: "Could not save your feedback", description: result.message, variant: "destructive" });
                return;
            }
            toast({ title: "Feedback sent", description: result.message });
            onOpenChange(false);
            onSaved();
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle>
                        {state.mine ? "Edit your feedback for the host" : "Feedback for the host"}
                    </DialogTitle>
                    <DialogDescription>
                        Private: only the event&apos;s organisers see this, never the artists or anyone else.
                        {afterReview ? " It's optional." : ""}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-5">
                    <div className="space-y-2">
                        <Label>How was the evening?</Label>
                        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                            {[1, 2, 3, 4, 5].map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={rating === value}
                                    aria-label={`${value} star${value === 1 ? "" : "s"}`}
                                    onClick={() => setRating(value)}
                                    className="rounded p-1 hover:bg-muted"
                                >
                                    <Star
                                        className={cn(
                                            "h-7 w-7",
                                            value <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground",
                                        )}
                                    />
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>What stood out?</Label>
                        <div className="flex flex-wrap gap-2">
                            {HOST_FEEDBACK_TAGS.map((tag) => {
                                const selected = tags.includes(tag);
                                return (
                                    <button
                                        key={tag}
                                        type="button"
                                        aria-pressed={selected}
                                        onClick={() => toggleTag(tag)}
                                        className={cn(
                                            "rounded-full border px-3 py-1 text-sm",
                                            selected
                                                ? "border-[#1f6b45] bg-[#e8f4ec] text-[#1f6b45]"
                                                : "border-border text-foreground hover:bg-muted",
                                        )}
                                    >
                                        {HOST_FEEDBACK_TAG_LABELS[tag]}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="host-feedback-evening">About the evening (optional)</Label>
                        <Textarea
                            id="host-feedback-evening"
                            value={eveningComment}
                            maxLength={TEXT_MAX}
                            onChange={(e) => setEveningComment(e.target.value)}
                            placeholder="How was the evening as a whole?"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="host-feedback-note">A note for the host (optional)</Label>
                        <Textarea
                            id="host-feedback-note"
                            value={note}
                            maxLength={TEXT_MAX}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Anything the host should know?"
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
                        {afterReview ? "Skip" : "Cancel"}
                    </Button>
                    <Button onClick={onSave} disabled={isPending || rating < 1}>
                        {isPending ? "Sending..." : "Send to the host"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

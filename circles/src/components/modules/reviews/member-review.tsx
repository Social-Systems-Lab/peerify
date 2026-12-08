"use client";

import React, { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageSquareQuote } from "lucide-react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import {
    getMemberReviewStateAction,
    saveMemberReviewAction,
    type MemberReviewState,
} from "@/app/circles/[handle]/reviews/member-review-actions";
import { reviewVisibilityOptions } from "@/components/modules/events/review-show-dialog";
import { ANONYMOUS_MEMBER_REVIEWER_NAME, REVIEW_MAX_LENGTH } from "@/lib/reviews/review-display";
import type { ReviewVisibility } from "@/models/models";

// Member reviews (reviews, step 7, 2026-12-07): "Write a review" on an artist's About page and Reviews
// tab. Shown only to people who may write one (or, with the reason, to those who could after getting
// verified or vouched for); nothing for the artist's admins and moderators or signed-out visitors.

const VISIBILITY_OPTIONS = reviewVisibilityOptions(ANONYMOUS_MEMBER_REVIEWER_NAME);

type Props = {
    circleHandle: string;
    artistName?: string;
    // "card": a small card for the About page; "inline": a button row for the Reviews tab.
    variant: "card" | "inline";
};

export default function MemberReview({ circleHandle, artistName, variant }: Props) {
    const [state, setState] = useState<MemberReviewState | null>(null);
    const [open, setOpen] = useState(false);

    const load = useCallback(() => {
        getMemberReviewStateAction(circleHandle)
            .then(setState)
            .catch((error) => console.error("Failed to load member review state:", error));
    }, [circleHandle]);
    useEffect(load, [load]);

    if (!state || (!state.canWrite && !state.hint)) return null;
    // On the Reviews tab, someone who has reviewed edits from their own review card (EditMemberReviewButton).
    if (variant === "inline" && state.canWrite && state.mine) return null;

    const button = state.canWrite ? (
        <Button variant={variant === "card" ? "outline" : "default"} size="sm" onClick={() => setOpen(true)}>
            {state.mine ? "Edit your review" : "Write a review"}
        </Button>
    ) : null;
    const hint = !state.canWrite && state.hint ? <p className="mb-0 text-sm text-muted-foreground">{state.hint}</p> : null;

    const dialog = state.canWrite ? (
        <MemberReviewDialog
            open={open}
            onOpenChange={setOpen}
            circleHandle={circleHandle}
            artistName={artistName}
            mine={state.mine}
            onSaved={load}
        />
    ) : null;

    if (variant === "inline") {
        return (
            <div className="flex flex-col items-start gap-2" data-testid="member-review">
                {button}
                {hint}
                {dialog}
            </div>
        );
    }
    return (
        <div className="rounded-[15px] bg-muted/20 p-6 shadow-lg" data-testid="member-review">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
                Reviews
            </div>
            <p className="mb-3 text-sm text-muted-foreground">
                {state.canWrite && state.mine
                    ? `You've reviewed ${artistName || "this artist"}.`
                    : `Know ${artistName || "this artist"}'s work? Share what it means to you.`}
            </p>
            {button}
            {hint}
            {dialog}
        </div>
    );
}

// "Edit your review" on the reviewer's own member review card on the Reviews tab.
export function EditMemberReviewButton({
    circleHandle,
    artistName,
    mine,
}: {
    circleHandle: string;
    artistName?: string;
    mine: { text: string; visibility: ReviewVisibility };
}) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => setOpen(true)}>
                Edit your review
            </Button>
            <MemberReviewDialog
                open={open}
                onOpenChange={setOpen}
                circleHandle={circleHandle}
                artistName={artistName}
                mine={mine}
                onSaved={() => undefined}
            />
        </>
    );
}

function MemberReviewDialog({
    open,
    onOpenChange,
    circleHandle,
    artistName,
    mine,
    onSaved,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    circleHandle: string;
    artistName?: string;
    mine: { text: string; visibility: ReviewVisibility } | null;
    onSaved: () => void;
}) {
    const { toast } = useToast();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [text, setText] = useState("");
    const [visibility, setVisibility] = useState<ReviewVisibility>("public_anonymous");

    useEffect(() => {
        if (!open) return;
        setText(mine?.text ?? "");
        setVisibility(mine?.visibility ?? "public_anonymous");
    }, [open, mine]);

    const save = (input: { text: string; visibility: ReviewVisibility }) => {
        startTransition(async () => {
            const result = await saveMemberReviewAction(circleHandle, input);
            if (!result.success) {
                toast({ title: "Could not save your review", description: result.message, variant: "destructive" });
                return;
            }
            toast({ title: input.text ? "Review saved" : "Review removed", description: result.message });
            onOpenChange(false);
            onSaved();
            router.refresh();
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>{mine ? "Edit your review" : `Review ${artistName || "this artist"}`}</DialogTitle>
                    <DialogDescription>
                        A member review isn&apos;t about one show. It&apos;s labelled &ldquo;Member review&rdquo;, and you
                        can edit it at any time.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-5">
                    <div className="space-y-2">
                        <Label htmlFor="member-review-text">Your review</Label>
                        <Textarea
                            id="member-review-text"
                            value={text}
                            maxLength={REVIEW_MAX_LENGTH}
                            onChange={(e) => setText(e.target.value)}
                            placeholder="What does their work mean to you?"
                            rows={5}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Who can read it</Label>
                        <RadioGroup
                            value={visibility}
                            onValueChange={(value) => setVisibility(value as ReviewVisibility)}
                        >
                            {VISIBILITY_OPTIONS.map((option) => (
                                <label
                                    key={option.value}
                                    htmlFor={`member-review-visibility-${option.value}`}
                                    className="flex cursor-pointer items-start gap-3 rounded-lg border p-3"
                                >
                                    <RadioGroupItem
                                        id={`member-review-visibility-${option.value}`}
                                        value={option.value}
                                        className="mt-0.5"
                                    />
                                    <span className="text-sm">
                                        <span className="font-medium">{option.label}</span>
                                        <span className="block text-muted-foreground">{option.hint}</span>
                                    </span>
                                </label>
                            ))}
                        </RadioGroup>
                    </div>
                </div>

                <DialogFooter className="gap-2 sm:justify-between">
                    {mine ? (
                        <Button
                            variant="ghost"
                            className="text-destructive"
                            onClick={() => save({ text: "", visibility })}
                            disabled={isPending}
                        >
                            Remove review
                        </Button>
                    ) : (
                        <span />
                    )}
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
                            Cancel
                        </Button>
                        <Button onClick={() => save({ text, visibility })} disabled={isPending || !text.trim()}>
                            {isPending ? "Saving..." : "Save review"}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

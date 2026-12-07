"use client";

import React, { useEffect, useState, useTransition } from "react";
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
import { saveEventReviewsAction, type EventReviewState } from "@/app/circles/[handle]/events/review-actions";
import { ANONYMOUS_REVIEWER_NAME, REVIEW_MAX_LENGTH } from "@/lib/reviews/review-display";
import type { ReviewVisibility } from "@/models/models";

// "Review this show" (reviews, step 4, 2026-12-07): one optional text per artist on the bill (at least
// one), and one choice of who sees them. Written text only, no ratings. Reopening loads the saved
// reviews; they can be edited until the window closes.

export const reviewVisibilityOptions = (
    anonymousName: string,
): { value: ReviewVisibility; label: string; hint: string }[] => [
    {
        value: "public_anonymous",
        label: "Public, anonymous",
        hint: `Anyone can read it on the artist's Reviews tab, signed "${anonymousName}". Your name isn't shown.`,
    },
    { value: "public_named", label: "Public, with my name", hint: "Anyone can read it, with your name and profile." },
    { value: "private", label: "Private", hint: "Only the artist's admins can read it." },
];

export const REVIEW_VISIBILITY_OPTIONS = reviewVisibilityOptions(ANONYMOUS_REVIEWER_NAME);

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    circleHandle: string;
    eventId: string;
    eventTitle?: string;
    state: Extract<EventReviewState, { canReview: true }>;
    onSaved: () => void;
};

export default function ReviewShowDialog({
    open,
    onOpenChange,
    circleHandle,
    eventId,
    eventTitle,
    state,
    onSaved,
}: Props) {
    const { toast } = useToast();
    const [isPending, startTransition] = useTransition();
    const [texts, setTexts] = useState<Record<string, string>>({});
    const [visibility, setVisibility] = useState<ReviewVisibility>("public_anonymous");

    // Load the saved reviews each time the dialog opens.
    useEffect(() => {
        if (!open) return;
        const saved = new Map(state.myReviews.map((review) => [review.subjectCircleId, review]));
        setTexts(
            Object.fromEntries(
                state.artists.map((artist) => [artist.circleId, saved.get(artist.circleId)?.text ?? ""]),
            ),
        );
        setVisibility(state.myReviews[0]?.visibility ?? "public_anonymous");
    }, [open, state]);

    const hasText = Object.values(texts).some((text) => text.trim());
    const closes = new Date(state.closesAt).toLocaleDateString(undefined, { day: "numeric", month: "long" });

    const onSave = () => {
        startTransition(async () => {
            const result = await saveEventReviewsAction(circleHandle, eventId, { visibility, texts });
            if (!result.success) {
                toast({ title: "Could not save your review", description: result.message, variant: "destructive" });
                return;
            }
            toast({ title: "Review saved", description: result.message });
            onOpenChange(false);
            onSaved();
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>{state.myReviews.length ? "Edit your review" : "Review this show"}</DialogTitle>
                    <DialogDescription>
                        {eventTitle ? `${eventTitle}. ` : ""}Write about any artist you&apos;d like to; leave the others
                        empty. You can edit your review until {closes}.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-5">
                    {state.artists.map((artist) => {
                        const fieldId = `review-${artist.circleId}`;
                        return (
                            <div key={artist.circleId} className="space-y-2">
                                <Label htmlFor={fieldId} className="flex items-center gap-2">
                                    {artist.picture?.url && (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={artist.picture.url}
                                            alt=""
                                            className="h-6 w-6 rounded-full object-cover"
                                        />
                                    )}
                                    {artist.name || artist.handle || "Artist"}
                                </Label>
                                <Textarea
                                    id={fieldId}
                                    value={texts[artist.circleId] ?? ""}
                                    maxLength={REVIEW_MAX_LENGTH}
                                    onChange={(e) =>
                                        setTexts((current) => ({ ...current, [artist.circleId]: e.target.value }))
                                    }
                                    placeholder="What was it like?"
                                />
                            </div>
                        );
                    })}

                    <div className="space-y-2">
                        <Label>Who can read it</Label>
                        <RadioGroup
                            value={visibility}
                            onValueChange={(value) => setVisibility(value as ReviewVisibility)}
                        >
                            {REVIEW_VISIBILITY_OPTIONS.map((option) => (
                                <label
                                    key={option.value}
                                    htmlFor={`review-visibility-${option.value}`}
                                    className="flex cursor-pointer items-start gap-3 rounded-lg border p-3"
                                >
                                    <RadioGroupItem
                                        id={`review-visibility-${option.value}`}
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

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button onClick={onSave} disabled={isPending || !hasText}>
                        {isPending ? "Saving..." : "Save review"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

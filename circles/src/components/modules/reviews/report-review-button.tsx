"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Flag } from "lucide-react";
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
import { reportReviewAction } from "@/app/circles/[handle]/reviews/report-actions";
import { REPORT_REASON_LABELS, REPORT_REASONS } from "@/lib/reviews/report-reasons";
import { REPORT_NOTE_MAX_LENGTH, type ReportReason } from "@/models/models";

// "Report" on a review (reviews, step 12, 2026-12-08). For signed-in viewers, not on their own
// reviews. The artist's admins are told that their report hides the review straight away; the server
// decides that again.

type Props = {
    circleHandle: string;
    reviewId: string;
    // The viewer is an admin of the reviewed artist: the report hides the review.
    hides: boolean;
};

export default function ReportReviewButton({ circleHandle, reviewId, hides }: Props) {
    const { toast } = useToast();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState<ReportReason | "">("");
    const [note, setNote] = useState("");
    const [isPending, startTransition] = useTransition();

    const submit = () => {
        if (!reason) return;
        startTransition(async () => {
            const result = await reportReviewAction(circleHandle, reviewId, reason, note);
            if (!result.success) {
                toast({ title: "Could not report", description: result.message, variant: "destructive" });
                return;
            }
            toast({ title: result.message });
            setOpen(false);
            setReason("");
            setNote("");
            if (result.hidden) router.refresh();
        });
    };

    return (
        <>
            <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground"
                onClick={() => setOpen(true)}
                data-testid="report-review"
            >
                <Flag className="mr-1 h-3 w-3" aria-hidden="true" />
                Report
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Report this review</DialogTitle>
                        <DialogDescription>
                            {hides
                                ? "As the artist's admin, your report hides this review straight away until Peerify has looked at it. The reviewer is told it is hidden, not who reported it."
                                : "Peerify will look at it. The review stays up meanwhile, and nobody is told who reported it."}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-3">
                        <RadioGroup value={reason} onValueChange={(value) => setReason(value as ReportReason)}>
                            {REPORT_REASONS.map((value) => (
                                <label
                                    key={value}
                                    htmlFor={`report-reason-${reviewId}-${value}`}
                                    className="flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 text-sm"
                                >
                                    <RadioGroupItem id={`report-reason-${reviewId}-${value}`} value={value} />
                                    {REPORT_REASON_LABELS[value]}
                                </label>
                            ))}
                        </RadioGroup>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor={`report-note-${reviewId}`}>Anything else? (optional)</Label>
                            <Textarea
                                id={`report-note-${reviewId}`}
                                value={note}
                                maxLength={REPORT_NOTE_MAX_LENGTH}
                                onChange={(event) => setNote(event.target.value)}
                                rows={3}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
                            Cancel
                        </Button>
                        <Button type="button" onClick={submit} disabled={!reason || isPending}>
                            {hides ? "Report and hide" : "Report"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

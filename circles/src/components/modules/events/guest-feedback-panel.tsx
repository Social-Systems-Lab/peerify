"use client";

import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { getHostFeedbackForEventAction } from "@/app/circles/[handle]/events/review-actions";
import type { HostFeedbackForEvent, HostFeedbackSummary } from "@/lib/data/host-feedback";
import { HOST_FEEDBACK_TAG_LABELS } from "@/lib/reviews/host-feedback-labels";
import type { HostFeedbackTag } from "@/models/models";

// "Guest feedback" (reviews, step 6, 2026-12-07): guests' private feedback for the host, on the event
// page. The action returns it only to the event's guest-list managers; for everyone else this renders
// nothing.

// Kept here (not imported from lib/data/host-feedback, which is server-only); the test checks they match.
export const NOT_RELEASED_TEXT = "Feedback appears after 3 guests have responded or when the review window closes.";

export function GuestFeedbackView({ feedback }: { feedback: HostFeedbackForEvent }) {
    if (!feedback.released) {
        return (
            <div className="rounded-lg border bg-white/70 p-5 shadow-sm" data-testid="guest-feedback">
                <div className="text-sm font-medium text-muted-foreground">Guest feedback</div>
                <p className="mb-0 mt-1 text-sm text-muted-foreground">{NOT_RELEASED_TEXT}</p>
            </div>
        );
    }
    return <ReleasedFeedback feedback={feedback} />;
}

function ReleasedFeedback({ feedback }: { feedback: HostFeedbackSummary }) {
    const tagEntries = Object.entries(feedback.tagCounts) as [HostFeedbackTag, number][];
    return (
        <div className="rounded-lg border bg-white/70 p-5 shadow-sm" data-testid="guest-feedback">
            <div className="text-sm font-medium text-muted-foreground">Guest feedback</div>
            <p className="mb-0 mt-1 text-xs text-muted-foreground">
                Private to the organisers. Guests&apos; names aren&apos;t shown.
            </p>
            {feedback.count === 0 ? (
                <p className="mb-0 mt-3 text-sm text-muted-foreground">No feedback yet.</p>
            ) : (
                <>
                    <div className="mt-3 flex items-center gap-2 text-sm">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                        <span className="font-medium">{feedback.averageRating?.toFixed(1)}</span>
                        <span className="text-muted-foreground">
                            from {feedback.count} {feedback.count === 1 ? "guest" : "guests"}
                        </span>
                    </div>
                    {tagEntries.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {tagEntries.map(([tag, count]) => (
                                <span key={tag} className="rounded-full border px-2 py-0.5 text-xs">
                                    {HOST_FEEDBACK_TAG_LABELS[tag]} · {count}
                                </span>
                            ))}
                        </div>
                    )}
                    <ul className="mb-0 mt-3 list-none space-y-3 pl-0">
                        {feedback.entries.map((entry, index) => (
                            <li key={index} className="rounded-md border p-3 text-sm">
                                <div className="flex items-center gap-1" aria-label={`${entry.rating} of 5 stars`}>
                                    {[1, 2, 3, 4, 5].map((value) => (
                                        <Star
                                            key={value}
                                            className={
                                                value <= entry.rating
                                                    ? "h-3.5 w-3.5 fill-amber-400 text-amber-400"
                                                    : "h-3.5 w-3.5 text-muted-foreground"
                                            }
                                            aria-hidden="true"
                                        />
                                    ))}
                                </div>
                                {entry.tags.length > 0 && (
                                    <div className="mt-1 text-xs text-muted-foreground">
                                        {entry.tags.map((tag) => HOST_FEEDBACK_TAG_LABELS[tag]).join(" · ")}
                                    </div>
                                )}
                                {entry.eveningComment && (
                                    <p className="mb-0 mt-2 whitespace-pre-wrap">{entry.eveningComment}</p>
                                )}
                                {entry.note && (
                                    <p className="mb-0 mt-2 whitespace-pre-wrap text-muted-foreground">
                                        Note: {entry.note}
                                    </p>
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
}

export default function GuestFeedbackPanel({ circleHandle, eventId }: { circleHandle: string; eventId: string }) {
    const [feedback, setFeedback] = useState<HostFeedbackForEvent | null>(null);
    useEffect(() => {
        let mounted = true;
        getHostFeedbackForEventAction(circleHandle, eventId)
            .then((result) => {
                if (mounted) setFeedback(result);
            })
            .catch((error) => console.error("Failed to load guest feedback:", error));
        return () => {
            mounted = false;
        };
    }, [circleHandle, eventId]);
    if (!feedback) return null;
    return <GuestFeedbackView feedback={feedback} />;
}

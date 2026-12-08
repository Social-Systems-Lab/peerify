"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { PublicReview } from "@/lib/data/review";
import MemberReview from "./member-review";
import ReviewAuthorAvatar from "./review-author-avatar";

// "Reviews highlights" (reviews, step 9, 2026-12-08): on an artist's About page, first in the right
// column (after the About text on mobile). Up to 3 featured reviews, otherwise the 3 latest
// (getReviewHighlights). Shown only when there are public reviews to show; "Write a review" sits at
// the bottom for those who may write one.

type Props = {
    circleHandle: string;
    artistName?: string;
    reviews: PublicReview[];
    isCompact?: boolean;
};

export default function ReviewsHighlightsCard({ circleHandle, artistName, reviews, isCompact }: Props) {
    if (!reviews.length) return null;
    return (
        <div
            className={`bg-white px-4 pb-4 pt-3 sm:px-5 sm:pb-5 sm:pt-4 md:px-6 md:pb-6 md:pt-5 ${
                isCompact ? "rounded-none" : "rounded-[15px] border-0 shadow-lg"
            }`}
            data-testid="reviews-highlights"
        >
            <div className="mb-2.5 flex items-center justify-between gap-3">
                <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Reviews highlights
                </div>
                <Button asChild variant="ghost" size="sm">
                    <Link href={`/circles/${circleHandle}/reviews`}>See all reviews</Link>
                </Button>
            </div>
            {/* "!" because the About page wraps everything in .formatted, whose "ul" rule (disc bullets,
                left padding) outranks plain list-none/pl-0. */}
            <ul className="mb-0 !list-none space-y-2 !pl-0">
                {reviews.map((review) => (
                    <li key={review._id} className="rounded-xl border border-slate-200 p-3 sm:p-4">
                        <Link
                            href={`/circles/${circleHandle}/reviews#review-${review._id}`}
                            className="block text-foreground no-underline hover:no-underline"
                        >
                            <p className="mb-0 line-clamp-4 whitespace-pre-wrap text-sm">&ldquo;{review.text}&rdquo;</p>
                        </Link>
                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                            <ReviewAuthorAvatar review={review} size="sm" />
                            {review.author?.handle ? (
                                <Link
                                    href={`/circles/${review.author.handle}`}
                                    className="font-medium text-foreground hover:underline"
                                >
                                    {review.authorName}
                                </Link>
                            ) : (
                                <span className="font-medium text-foreground">{review.authorName}</span>
                            )}
                            <span className="rounded-full border border-[#93ab83] bg-[#edf4e7] px-2 py-0.5 font-medium text-[#42553b]">
                                {review.badge}
                            </span>
                            {review.eventLine && <span>{review.eventLine}</span>}
                        </div>
                    </li>
                ))}
            </ul>
            <div className="mt-3 empty:hidden">
                <MemberReview circleHandle={circleHandle} artistName={artistName} variant="inline" />
            </div>
        </div>
    );
}

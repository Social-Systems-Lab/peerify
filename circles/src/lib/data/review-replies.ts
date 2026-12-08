// Artist reply and "feature" (reviews, step 8, 2026-12-08).
// - Reply: one public reply per public review, written by people with features.reviews.reply on the
//   reviewed artist (by default its admins). It can be edited and deleted. The reply's author is
//   stored but never shown: the reply reads as the artist's. The reviewer gets a bell notification on
//   the first reply (not on edits), which names the artist and links to the review, with no text.
// - Feature: features.reviews.feature (by default the artist's admins) sets or clears featuredAt on a
//   public review; featured reviews lead the "Reviews highlights" card (step 9).
// Only public reviews that aren't hidden or removed can be replied to or featured.

import { ObjectId } from "mongodb";
import { Reviews } from "./db";
import { isAuthorized } from "@/lib/auth/auth";
import { features } from "./constants";
import { REVIEW_MAX_LENGTH } from "@/lib/reviews/review-display";
import type { Review } from "@/models/models";

export const REVIEW_REPLY_NOT_ALLOWED = "Only the artist's admins can reply to reviews.";
export const REVIEW_FEATURE_NOT_ALLOWED = "Only the artist's admins can feature reviews.";
export const REVIEW_NOT_FOUND = "Review not found";
export const REVIEW_REPLY_NEEDS_TEXT = "Write a reply.";
export const REVIEW_REPLY_TOO_LONG = `A reply can be up to ${REVIEW_MAX_LENGTH} characters.`;

type ActionResult = { ok: true; subjectCircleId: string } | { ok: false; message: string };

// A public, live review of this artist.
const loadPublicReview = async (reviewId: string, subjectCircleId: string) => {
    if (!ObjectId.isValid(String(reviewId))) return null;
    return (await Reviews.findOne({
        _id: new ObjectId(String(reviewId)),
        subjectCircleId: String(subjectCircleId),
        visibility: { $in: ["public_anonymous", "public_named"] },
        hiddenAt: { $exists: false },
        removedAt: { $exists: false },
    } as any)) as Review | null;
};

export const canReplyToReviews = (viewerDid: string | null | undefined, subjectCircleId: string) =>
    viewerDid ? isAuthorized(viewerDid, String(subjectCircleId), features.reviews.reply) : Promise.resolve(false);

export const canFeatureReviews = (viewerDid: string | null | undefined, subjectCircleId: string) =>
    viewerDid ? isAuthorized(viewerDid, String(subjectCircleId), features.reviews.feature) : Promise.resolve(false);

/**
 * Write or edit the artist's reply to a review. Returns whether it is a new reply (for the
 * notification) and the reviewer's DID, which only the server uses.
 */
export const saveReviewReply = async (
    subjectCircleId: string,
    reviewId: string,
    replierDid: string,
    rawText: string,
    now: Date = new Date(),
): Promise<{ ok: true; isNew: boolean; reviewerDid: string } | { ok: false; message: string }> => {
    const text = typeof rawText === "string" ? rawText.trim() : "";
    if (!text) return { ok: false, message: REVIEW_REPLY_NEEDS_TEXT };
    if (text.length > REVIEW_MAX_LENGTH) return { ok: false, message: REVIEW_REPLY_TOO_LONG };
    if (!(await canReplyToReviews(replierDid, subjectCircleId)))
        return { ok: false, message: REVIEW_REPLY_NOT_ALLOWED };
    const review = await loadPublicReview(reviewId, subjectCircleId);
    if (!review) return { ok: false, message: REVIEW_NOT_FOUND };

    const isNew = !review.reply?.text;
    await Reviews.updateOne(
        { _id: new ObjectId(String(reviewId)) } as any,
        {
            $set: {
                reply: {
                    text,
                    authorDid: replierDid,
                    createdAt: isNew ? now : (review.reply?.createdAt ?? now),
                    updatedAt: now,
                },
            },
        } as any,
    );
    return { ok: true, isNew, reviewerDid: review.authorDid };
};

export const deleteReviewReply = async (
    subjectCircleId: string,
    reviewId: string,
    viewerDid: string,
): Promise<ActionResult> => {
    if (!(await canReplyToReviews(viewerDid, subjectCircleId))) return { ok: false, message: REVIEW_REPLY_NOT_ALLOWED };
    if (!ObjectId.isValid(String(reviewId))) return { ok: false, message: REVIEW_NOT_FOUND };
    const result = await Reviews.updateOne(
        { _id: new ObjectId(String(reviewId)), subjectCircleId: String(subjectCircleId) } as any,
        { $unset: { reply: "" } } as any,
    );
    if (!result.matchedCount) return { ok: false, message: REVIEW_NOT_FOUND };
    return { ok: true, subjectCircleId: String(subjectCircleId) };
};

export const setReviewFeatured = async (
    subjectCircleId: string,
    reviewId: string,
    viewerDid: string,
    featured: boolean,
    now: Date = new Date(),
): Promise<ActionResult> => {
    if (!(await canFeatureReviews(viewerDid, subjectCircleId))) {
        return { ok: false, message: REVIEW_FEATURE_NOT_ALLOWED };
    }
    // Unfeaturing works on any review of the artist; featuring only on a public, live one.
    const review = featured
        ? await loadPublicReview(reviewId, subjectCircleId)
        : ObjectId.isValid(String(reviewId))
          ? await Reviews.findOne({
                _id: new ObjectId(String(reviewId)),
                subjectCircleId: String(subjectCircleId),
            } as any)
          : null;
    if (!review) return { ok: false, message: REVIEW_NOT_FOUND };
    await Reviews.updateOne(
        { _id: new ObjectId(String(reviewId)) } as any,
        (featured ? { $set: { featuredAt: now } } : { $unset: { featuredAt: "" } }) as any,
    );
    return { ok: true, subjectCircleId: String(subjectCircleId) };
};

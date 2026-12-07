// Reviews data (reviews, step 3, 2026-12-07). Event reviews come from attended guests and crew; member
// reviews need no event. This step adds the collection, the one public shape a review may take, and
// the one-time auto-enable of the Reviews module. Writing reviews comes in step 4, the public list in
// step 5.

import { ObjectId } from "mongodb";
import { Circles, Reviews } from "./db";
import { features } from "./constants";
import { ANONYMOUS_REVIEWER_NAME, reviewBadge, reviewEventLine } from "@/lib/reviews/review-display";
import type { Review, ReviewAuthorRole, ReviewKind } from "@/models/models";

// One review per author per artist per event, and one member review per author per artist.
Reviews?.createIndex(
    { kind: 1, eventId: 1, authorDid: 1, subjectCircleId: 1 },
    { unique: true, partialFilterExpression: { kind: "event" } },
);
Reviews?.createIndex(
    { kind: 1, authorDid: 1, subjectCircleId: 1 },
    { unique: true, partialFilterExpression: { kind: "member" } },
);
Reviews?.createIndex({ subjectCircleId: 1, visibility: 1, createdAt: -1 });

export const REVIEWS_MODULE = "reviews";

// Every field a public read may load. The author's DID is loaded so a named review can show its
// author, but shapeReviewForPublic never passes it on; hidden/removed markers are filters, not output.
export const SAFE_REVIEW_PROJECTION = {
    _id: 1,
    kind: 1,
    subjectCircleId: 1,
    eventId: 1,
    authorDid: 1,
    authorRole: 1,
    text: 1,
    visibility: 1,
    featuredAt: 1,
    "reply.text": 1,
    "reply.createdAt": 1,
    "reply.updatedAt": 1,
    createdAt: 1,
    updatedAt: 1,
} as const;

// Only public, not hidden and not removed reviews ever reach a public read.
export const PUBLIC_REVIEW_FILTER = {
    visibility: { $in: ["public_anonymous", "public_named"] },
    hiddenAt: { $exists: false },
    removedAt: { $exists: false },
} as const;

export type PublicReviewAuthor = { handle?: string; name?: string; picture?: { url?: string } };

export type PublicReview = {
    _id: string;
    kind: ReviewKind;
    subjectCircleId: string;
    // "Verified guest" on an anonymous review, the author's name on a named one.
    authorName: string;
    // Only on a named review.
    author?: PublicReviewAuthor;
    // "Verified attendee", "Crew" or "Member review".
    badge: string;
    text: string;
    // The show, for an event review: "Home show · Cape Town · Dec 2026".
    eventLine?: string;
    featured: boolean;
    reply?: { text: string; createdAt: Date; updatedAt: Date };
    createdAt: Date;
    updatedAt: Date;
};

type ShapeContext = {
    // The author's identity (name, handle, picture); used only on a named review.
    author?: { handle?: string; name?: string; picture?: { url?: string } } | null;
    // The reviewed event, for the show line.
    event?: Parameters<typeof reviewEventLine>[0] | null;
    // The venue circle's name, used only if the event names its venue publicly.
    publicVenueName?: string | null;
};

/**
 * The only shape a review leaves the server in for anyone but its author. Null for a review that
 * isn't public, or is hidden or removed. An anonymous review carries no author at all: no DID, no
 * handle, no name, no picture.
 */
export const shapeReviewForPublic = (review: Partial<Review>, context: ShapeContext = {}): PublicReview | null => {
    if (review.visibility !== "public_anonymous" && review.visibility !== "public_named") return null;
    if (review.hiddenAt || review.removedAt) return null;
    if (!review._id || !review.kind || !review.subjectCircleId || !review.text) return null;

    const named = review.visibility === "public_named" && !!context.author;
    const author: PublicReviewAuthor | undefined = named
        ? {
              ...(context.author?.handle ? { handle: context.author.handle } : {}),
              ...(context.author?.name ? { name: context.author.name } : {}),
              ...(context.author?.picture?.url ? { picture: { url: context.author.picture.url } } : {}),
          }
        : undefined;

    return {
        _id: String(review._id),
        kind: review.kind,
        subjectCircleId: String(review.subjectCircleId),
        authorName: named
            ? context.author?.name || context.author?.handle || ANONYMOUS_REVIEWER_NAME
            : ANONYMOUS_REVIEWER_NAME,
        ...(author ? { author } : {}),
        badge: reviewBadge((review.authorRole ?? "member") as ReviewAuthorRole),
        text: review.text,
        ...(review.kind === "event" && context.event
            ? { eventLine: reviewEventLine(context.event, context.publicVenueName) }
            : {}),
        featured: !!review.featuredAt,
        ...(review.reply?.text
            ? {
                  reply: {
                      text: review.reply.text,
                      createdAt: review.reply.createdAt,
                      updatedAt: review.reply.updatedAt,
                  },
              }
            : {}),
        createdAt: review.createdAt as Date,
        updatedAt: review.updatedAt as Date,
    };
};

// The Reviews module's default access rules, from features.reviews.
const defaultReviewsAccessRules = (): Record<string, string[]> =>
    Object.fromEntries(
        Object.entries(features.reviews).map(([handle, feature]) => [handle, [...(feature.defaultUserGroups ?? [])]]),
    );

/**
 * Switch the Reviews module on for an artist the first time a public review arrives (build plan B4).
 * Runs at most once per circle: it sets reviewsAutoEnabledAt in the same write, so if the artist later
 * switches Reviews off, no later review switches it back on. Seeds the module's access rules if the
 * circle has none. Returns whether it switched the module on now.
 */
export const enableReviewsModuleIfFirstTime = async (circleId: string, now: Date = new Date()): Promise<boolean> => {
    if (!ObjectId.isValid(String(circleId))) return false;
    const _id = new ObjectId(String(circleId));
    const result = await Circles.updateOne(
        { _id, reviewsAutoEnabledAt: { $exists: false } } as any,
        { $set: { reviewsAutoEnabledAt: now }, $addToSet: { enabledModules: REVIEWS_MODULE } } as any,
    );
    if (result.matchedCount === 0) return false;
    await Circles.updateOne(
        { _id, "accessRules.reviews": { $exists: false } } as any,
        { $set: { "accessRules.reviews": defaultReviewsAccessRules() } } as any,
    );
    return true;
};

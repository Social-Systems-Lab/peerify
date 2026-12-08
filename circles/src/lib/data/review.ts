// Reviews data (reviews, step 3, 2026-12-07). Event reviews come from attended guests and crew; member
// reviews need no event. This step adds the collection, the one public shape a review may take, and
// the one-time auto-enable of the Reviews module. Writing reviews comes in step 4, the public list in
// step 5.

import { ObjectId } from "mongodb";
import { Circles, Events, Members, Reviews, Tasks } from "./db";
import { getCirclesByDids } from "./circle";
import { features } from "./constants";
import { isAuthorized } from "@/lib/auth/auth";
import { anonymousReviewerName, publicVenueCircleId, reviewBadge, reviewEventLine } from "@/lib/reviews/review-display";
import type { Review, ReviewAuthorRole, ReviewKind } from "@/models/models";
import { memberReviewAuthorsInGoodStanding } from "./member-reviews";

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
    // Read only to keep a hidden review to its own author (step 12); never in a shape.
    hiddenAt: 1,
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
    // "Anonymous guest" ("Anonymous member" for a member review) on an anonymous review, the author's
    // name on a named one.
    authorName: string;
    // Only on a named review.
    author?: PublicReviewAuthor;
    // "Attended", "Crew" or "Member review".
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
    // Only for the review's own author: a review hidden by an artist flag still shows to them, marked
    // (step 12). Never set for anyone else.
    hiddenToAuthor?: boolean;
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
    return shapeReview(review, context);
};

// The same shape for a private review, for the artist's admins and the review's own author: always
// without the author (a private review was never meant to name anyone but to its writer).
export const shapePrivateReview = (review: Partial<Review>, context: ShapeContext = {}): PublicReview | null => {
    if (review.visibility !== "private") return null;
    return shapeReview(review, { ...context, author: null });
};

const shapeReview = (review: Partial<Review>, context: ShapeContext): PublicReview | null => {
    if (review.removedAt) return null;
    if (review.hiddenAt && !context.hiddenToAuthor) return null;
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
            ? context.author?.name || context.author?.handle || anonymousReviewerName(review.kind)
            : anonymousReviewerName(review.kind),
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

// Fields of an event a review's show line may read: its public location fields only.
const REVIEW_EVENT_PROJECTION = {
    startAt: 1,
    endAt: 1,
    "tags.venueType": 1,
    // The city only; the line uses it only when the event's location is public.
    "location.city": 1,
    "metadata.peerify.locationDisclosure": 1,
    "metadata.peerify.venueDisclosure": 1,
    "metadata.peerify.venueCircleId": 1,
    "metadata.peerify.publicLocationLabel": 1,
    "metadata.peerify.publicMapLocation.city": 1,
    guestConfirmations: 1,
} as const;

type ReviewEventDoc = Parameters<typeof reviewEventLine>[0] & {
    _id: ObjectId;
    guestConfirmations?: { userDid: string; attendance?: string }[];
};

export type ReviewForViewer = PublicReview & {
    // Only on the viewer's own reviews.
    isMine?: true;
    visibility?: Review["visibility"];
    // Only on the viewer's own review that an artist flag hid (step 12): "Hidden pending review".
    hiddenPending?: true;
};

export type CircleReviewsForViewer = {
    // Public reviews: featured first, then the rest, newest first within each. The viewer's own are
    // marked isMine (to them only).
    public: ReviewForViewer[];
    // Private reviews: to the artist's admins only, without their authors.
    privateToAdmins: ReviewForViewer[];
    // The viewer's own private reviews (their public ones are in the list above).
    myPrivate: ReviewForViewer[];
    viewerIsAdmin: boolean;
};

/**
 * The reviews of an artist circle this viewer may see. Read-time rules: an event review shows only
 * while its author still counts as having come (G8); a member review only while its author still
 * meets the member-review rules (G5); hidden and removed reviews never show.
 */
export const getReviewsForCircle = async (
    circleId: string,
    viewerDid?: string | null,
): Promise<CircleReviewsForViewer> => {
    const membership = viewerDid ? await Members.findOne({ userDid: viewerDid, circleId: String(circleId) }) : null;
    const viewerIsAdmin = !!membership?.userGroups?.includes("admins");

    const visibilityFilter = viewerIsAdmin
        ? {}
        : viewerDid
          ? { $or: [{ visibility: { $in: ["public_anonymous", "public_named"] } }, { authorDid: viewerDid }] }
          : { visibility: { $in: ["public_anonymous", "public_named"] } };
    // Hidden reviews: only their own author sees them (marked), nobody else.
    const hiddenFilter = viewerDid
        ? { $or: [{ hiddenAt: { $exists: false } }, { authorDid: viewerDid }] }
        : { hiddenAt: { $exists: false } };
    const reviews = (await Reviews.find(
        {
            subjectCircleId: String(circleId),
            removedAt: { $exists: false },
            $and: [visibilityFilter, hiddenFilter],
        } as any,
        { projection: SAFE_REVIEW_PROJECTION },
    )
        .sort({ createdAt: -1 })
        .toArray()) as Review[];

    // The shows, for the guest check and the show lines.
    const eventIds = Array.from(
        new Set(reviews.filter((r) => r.kind === "event" && r.eventId).map((r) => String(r.eventId))),
    ).filter((id) => ObjectId.isValid(id));
    const events = eventIds.length
        ? ((await Events.find({ _id: { $in: eventIds.map((id) => new ObjectId(id)) } } as any, {
              projection: REVIEW_EVENT_PROJECTION,
          }).toArray()) as unknown as ReviewEventDoc[])
        : [];
    const eventById = new Map(events.map((event) => [String(event._id), event]));

    // Who worked a shift at each show (confirmed, not marked absent): their reviews stand as crew.
    const shifts = eventIds.length
        ? await Tasks.find({ eventId: { $in: eventIds }, taskType: "shift" } as any, {
              projection: { eventId: 1, participants: 1 },
          }).toArray()
        : [];
    const workedShift = new Set(
        shifts.flatMap((task) =>
            (task.participants ?? [])
                .filter((p) => p.verifiedAt && p.attendanceStatus !== "did_not_attend")
                .map((p) => `${task.eventId}|${p.userDid}`),
        ),
    );

    // A member review shows only while its author still meets the rules: verified, vouched for by a
    // verified account, not an admin or moderator of the artist (G5). Not deleted: it comes back when
    // they meet them again.
    const memberAuthorsInGoodStanding = await memberReviewAuthorsInGoodStanding(
        String(circleId),
        reviews.filter((r) => r.kind === "member").map((r) => r.authorDid),
    );

    // An event review shows only while its author still counts as having come: a confirmed guest not
    // marked a no-show, or crew who worked a shift (G8). Whatever the label: a guest who is in the
    // artist's crew writes "Crew" reviews, and unticking them still hides those.
    const shown = reviews.filter((review) => {
        if (review.kind === "member") return memberAuthorsInGoodStanding.has(review.authorDid);
        if (review.kind !== "event") return false;
        const event = eventById.get(String(review.eventId));
        if (!event) return false;
        const attendedAsGuest = (event.guestConfirmations ?? []).some(
            (c) => c.userDid === review.authorDid && c.attendance !== "no_show",
        );
        return attendedAsGuest || workedShift.has(`${review.eventId}|${review.authorDid}`);
    });

    // Venue names, only for venues the event shows publicly.
    const venueIds = Array.from(
        new Set(events.map((event) => publicVenueCircleId(event)).filter((id): id is string => !!id)),
    ).filter((id) => ObjectId.isValid(id));
    const venues = venueIds.length
        ? await Circles.find({ _id: { $in: venueIds.map((id) => new ObjectId(id)) } } as any, {
              projection: { name: 1 },
          }).toArray()
        : [];
    const venueName = new Map(venues.map((venue) => [String(venue._id), venue.name as string | undefined]));

    // Authors: only of named public reviews.
    const namedDids = Array.from(new Set(shown.filter((r) => r.visibility === "public_named").map((r) => r.authorDid)));
    const authors = namedDids.length ? await getCirclesByDids(namedDids, { identityOnly: true }) : [];
    const authorByDid = new Map(authors.map((author) => [author.did, author]));

    const contextFor = (review: Review): ShapeContext => {
        const event = review.kind === "event" ? eventById.get(String(review.eventId)) : undefined;
        const venueId = event ? publicVenueCircleId(event) : null;
        return {
            author: review.visibility === "public_named" ? (authorByDid.get(review.authorDid) as any) : null,
            event: event
                ? {
                      startAt: event.startAt,
                      endAt: event.endAt,
                      tags: event.tags,
                      location: event.location?.city ? { city: event.location.city } : null,
                      metadata: event.metadata,
                  }
                : null,
            publicVenueName: venueId ? venueName.get(venueId) : null,
        };
    };
    const mine = (review: Review, shaped: PublicReview): ReviewForViewer =>
        viewerDid && review.authorDid === viewerDid
            ? {
                  ...shaped,
                  isMine: true,
                  visibility: review.visibility,
                  ...(review.hiddenAt ? { hiddenPending: true as const } : {}),
              }
            : shaped;

    const result: CircleReviewsForViewer = { public: [], privateToAdmins: [], myPrivate: [], viewerIsAdmin };
    for (const review of shown) {
        // Belt and braces: a hidden review reaches this point only for its own author.
        if (review.hiddenAt && review.authorDid !== viewerDid) continue;
        const context = { ...contextFor(review), hiddenToAuthor: !!review.hiddenAt };
        const publicShape = shapeReviewForPublic(review, context);
        if (publicShape) {
            result.public.push(mine(review, publicShape));
            continue;
        }
        const privateShape = shapePrivateReview(review, context);
        if (!privateShape) continue;
        if (viewerDid && review.authorDid === viewerDid) result.myPrivate.push(mine(review, privateShape));
        else if (viewerIsAdmin) result.privateToAdmins.push(privateShape);
    }
    // Featured reviews first, then the rest; newest first within each (Tim, 2026-12-08). Only the
    // artist's admins see a "Featured" label; for everyone else the order is all there is.
    result.public = [...result.public.filter((r) => r.featured), ...result.public.filter((r) => !r.featured)];
    return result;
};

export const REVIEW_HIGHLIGHTS_COUNT = 3;

/**
 * The "Reviews highlights" card on an artist's About page (step 9, 2026-12-08): up to 3 featured
 * reviews, newest first; if none is featured, the 3 latest public reviews. Built from the signed-out
 * view of the Reviews tab, so it carries the same rules (public, live, author still in good standing)
 * and nothing that is only the viewer's own. Empty when the Reviews module is off or the viewer may
 * not view reviews.
 */
export const getReviewHighlights = async (
    circle: { _id?: unknown; enabledModules?: string[] },
    viewerDid?: string | null,
): Promise<PublicReview[]> => {
    if (!circle?._id || !(circle.enabledModules ?? []).includes(REVIEWS_MODULE)) return [];
    const circleId = String(circle._id);
    if (!(await isAuthorized(viewerDid ?? undefined, circleId, features.reviews.view))) return [];
    const { public: reviews } = await getReviewsForCircle(circleId, null);
    const featured = reviews.filter((review) => review.featured);
    return (featured.length ? featured : reviews).slice(0, REVIEW_HIGHLIGHTS_COUNT);
};

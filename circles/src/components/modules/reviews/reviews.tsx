import Link from "next/link";
import { MessageSquareQuote } from "lucide-react";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getReviewsForCircle, type ReviewForViewer } from "@/lib/data/review";
import { canFeatureReviews, canReplyToReviews } from "@/lib/data/review-replies";
import { Circle } from "@/models/models";
import MemberReview, { EditMemberReviewButton } from "./member-review";
import ReviewAdminControls from "./review-admin-controls";
import ReportReviewButton from "./report-review-button";
import ReviewAuthorAvatar from "./review-author-avatar";

// What the viewer may do on public reviews (step 8): reply as the artist, feature.
type ArtistPermissions = { canReply: boolean; canFeature: boolean };
// Who is looking (step 12): signed-in viewers can report others' reviews; the artist's admins' reports
// hide them.
type Viewer = { signedIn: boolean; isArtistAdmin: boolean };

type ReviewsModuleProps = {
    circle: Circle;
};

const VISIBILITY_LABEL: Record<string, string> = {
    public_anonymous: "Public, anonymous",
    public_named: "Public, with your name",
    private: "Private",
};

const formatDate = (value: Date | string) =>
    new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// The Reviews tab (reviews, steps 3, 5 and 7, 2026-12-07). Public reviews (featured first, then newest
// first) for everyone, signed out included. Private reviews only to the artist's admins (without their
// authors), and each reviewer sees their own private reviews. The data comes shaped from getReviewsForCircle: an anonymous
// review carries no author at all.
export default async function ReviewsModule({ circle }: ReviewsModuleProps) {
    const viewerDid = await getAuthenticatedUserDid();
    const reviews = circle?._id
        ? await getReviewsForCircle(String(circle._id), viewerDid)
        : { public: [], privateToAdmins: [], myPrivate: [], viewerIsAdmin: false };
    const [canReply, canFeature] = circle?._id
        ? await Promise.all([
              canReplyToReviews(viewerDid, String(circle._id)),
              canFeatureReviews(viewerDid, String(circle._id)),
          ])
        : [false, false];
    const permissions: ArtistPermissions = { canReply, canFeature };
    const viewer: Viewer = { signedIn: !!viewerDid, isArtistAdmin: reviews.viewerIsAdmin };
    const isEmpty = !reviews.public.length && !reviews.privateToAdmins.length && !reviews.myPrivate.length;

    return (
        <div className="mx-auto flex max-w-[1100px] flex-col gap-6 px-0 py-0 md:px-4 md:py-6">
            {circle?.handle && <MemberReview circleHandle={circle.handle} artistName={circle.name} variant="inline" />}
            {isEmpty ? (
                <div
                    className="flex flex-col items-center rounded-[15px] bg-muted/20 px-6 py-12 text-center shadow-lg"
                    data-testid="reviews-empty"
                >
                    <MessageSquareQuote className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                    <h2 className="mt-3 text-base font-semibold text-foreground">No reviews yet</h2>
                    <p className="mt-1 max-w-md text-sm text-muted-foreground">
                        Reviews from people who came to {circle.name || "this artist"}&rsquo;s shows, and from members
                        who know their work, will appear here.
                    </p>
                </div>
            ) : (
                <div className="flex flex-col gap-8">
                    {reviews.myPrivate.length > 0 && (
                        <ReviewSection
                            title="Your private reviews"
                            hint="Only you and the artist's admins can read these."
                            reviews={reviews.myPrivate}
                            circle={circle}
                            viewer={viewer}
                        />
                    )}
                    {reviews.privateToAdmins.length > 0 && (
                        <ReviewSection
                            title="Private to you"
                            hint="Reviews written for the artist's admins only. They aren't shown to anyone else."
                            reviews={reviews.privateToAdmins}
                            circle={circle}
                            viewer={viewer}
                        />
                    )}
                    <ReviewSection
                        title="Reviews"
                        reviews={reviews.public}
                        circle={circle}
                        viewer={viewer}
                        permissions={permissions}
                        empty={reviews.public.length ? undefined : "No public reviews yet."}
                    />
                </div>
            )}
        </div>
    );
}

function ReviewSection({
    title,
    hint,
    reviews,
    empty,
    circle,
    permissions,
    viewer,
}: {
    title: string;
    hint?: string;
    reviews: ReviewForViewer[];
    empty?: string;
    circle: Circle;
    // Only for the public list: replies and featuring are for public reviews.
    permissions?: ArtistPermissions;
    viewer: Viewer;
}) {
    return (
        <section>
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
            {empty ? (
                <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
            ) : (
                <ul className="mb-0 mt-3 flex list-none flex-col gap-4 pl-0">
                    {reviews.map((review) => (
                        <ReviewCard
                            key={review._id}
                            review={review}
                            circle={circle}
                            permissions={permissions}
                            viewer={viewer}
                        />
                    ))}
                </ul>
            )}
        </section>
    );
}

function ReviewCard({
    review,
    circle,
    permissions,
    viewer,
}: {
    review: ReviewForViewer;
    circle: Circle;
    permissions?: ArtistPermissions;
    viewer: Viewer;
}) {
    return (
        <li
            id={`review-${review._id}`}
            className="scroll-mt-24 rounded-[15px] bg-white p-5 shadow-sm target:ring-2 target:ring-[#93ab83]"
            data-testid="review"
        >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <ReviewAuthorAvatar review={review} />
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
                <span className="rounded-full border border-[#93ab83] bg-[#edf4e7] px-2 py-0.5 text-xs font-medium text-[#42553b]">
                    {review.badge}
                </span>
                {/* The label is for the artist's admins only (Tim, 2026-12-08); visitors just see featured
                    reviews listed first. */}
                {review.featured && permissions?.canFeature && (
                    <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs text-amber-800">
                        Featured
                    </span>
                )}
                {review.isMine && (
                    <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                        Yours{review.visibility ? ` · ${VISIBILITY_LABEL[review.visibility]}` : ""}
                    </span>
                )}
                {/* Step 7 (Tim, 2026-12-08): a member review is edited from its own card. Event reviews are
                    edited from the event page. */}
                {review.hiddenPending && (
                    <span
                        className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs text-amber-800"
                        data-testid="review-hidden-pending"
                    >
                        Hidden pending review
                    </span>
                )}
                {review.isMine &&
                    !review.hiddenPending &&
                    review.kind === "member" &&
                    review.visibility &&
                    circle?.handle && (
                        <EditMemberReviewButton
                            circleHandle={circle.handle}
                            artistName={circle.name}
                            mine={{ text: review.text, visibility: review.visibility }}
                        />
                    )}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">{review.eventLine ?? formatDate(review.createdAt)}</div>
            <p className="mb-0 mt-3 whitespace-pre-wrap text-sm text-foreground">{review.text}</p>
            {review.reply?.text && (
                <div
                    className="mt-4 rounded-lg border-l-2 border-[#93ab83] bg-muted/30 px-4 py-3"
                    data-testid="review-reply"
                >
                    <div className="text-xs font-medium text-muted-foreground">
                        Reply from {circle?.name || "the artist"}
                    </div>
                    <p className="mb-0 mt-1 whitespace-pre-wrap text-sm text-foreground">{review.reply.text}</p>
                </div>
            )}
            {review.hiddenPending && (
                <p className="mb-0 mt-3 text-xs text-muted-foreground">
                    Only you can see this review while Peerify looks at a report about it. You can&rsquo;t change it
                    until then.
                </p>
            )}
            {permissions &&
                (permissions.canReply || permissions.canFeature) &&
                !review.hiddenPending &&
                circle?.handle && (
                    <ReviewAdminControls
                        circleHandle={circle.handle}
                        reviewId={review._id}
                        replyText={review.reply?.text}
                        featured={review.featured}
                        canReply={permissions.canReply}
                        canFeature={permissions.canFeature}
                    />
                )}
            {viewer.signedIn && !review.isMine && circle?.handle && (
                <div className="mt-2 flex justify-end">
                    <ReportReviewButton
                        circleHandle={circle.handle}
                        reviewId={review._id}
                        hides={viewer.isArtistAdmin}
                    />
                </div>
            )}
        </li>
    );
}

import Link from "next/link";
import type { PublicReview } from "@/lib/data/review";

// The reviewer's avatar next to their name (Tim, 2026-12-08). A named public review shows the author's
// picture, linking to their profile like the name. An anonymous (or private) review carries no author
// at all (shapeReview), so it gets the neutral default picture, never the real one. A plain <img> so the
// server-rendered page carries exactly the URL shown (the leak tests check it).

export const DEFAULT_REVIEWER_PICTURE = "/images/default-user-picture.png";

type Props = {
    review: Pick<PublicReview, "author" | "authorName">;
    size?: "sm" | "md";
};

export default function ReviewAuthorAvatar({ review, size = "md" }: Props) {
    const dimension = size === "sm" ? "h-6 w-6" : "h-8 w-8";
    const named = !!review.author;
    const image = (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={(named && review.author?.picture?.url) || DEFAULT_REVIEWER_PICTURE}
            alt=""
            className={`${dimension} shrink-0 rounded-full object-cover`}
            data-testid={named ? "review-avatar" : "review-avatar-anonymous"}
        />
    );
    return named && review.author?.handle ? (
        <Link href={`/circles/${review.author.handle}`} aria-label={review.authorName} className="shrink-0">
            {image}
        </Link>
    ) : (
        image
    );
}

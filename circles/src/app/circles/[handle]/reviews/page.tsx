import { notFound } from "next/navigation";
import { getCircleByHandle } from "@/lib/data/circle";
import { getPublicCircleForViewer } from "@/lib/data/public-circle-for-viewer";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import ReviewsModule from "@/components/modules/reviews/reviews";

type PageProps = {
    params: Promise<{ handle: string }>;
};

// Reviews tab (reviews, step 3, 2026-12-07). Middleware (/api/access) already gives "not found" when
// the module is off and applies features.reviews.view; this page only renders.
export default async function ReviewsPage({ params }: PageProps) {
    const { handle } = await params;
    const circle = await getCircleByHandle(handle);
    if (!circle || !circle._id) {
        notFound();
    }

    const userDid = await getAuthenticatedUserDid();
    const publicCircle = await getPublicCircleForViewer(circle, userDid);
    return <ReviewsModule circle={publicCircle} />;
}

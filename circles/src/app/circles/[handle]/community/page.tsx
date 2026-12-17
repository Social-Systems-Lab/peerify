import { getCircleByHandle } from "@/lib/data/circle";
import { getPublicCircleForViewer } from "@/lib/data/public-circle-for-viewer";
import CommunityModule from "@/components/modules/community/community";
import { notFound } from "next/navigation";
import { createCommunityFeed } from "@/lib/data/feed";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import Link from "next/link";

type PageProps = {
    params: Promise<{ handle: string }>;
};

export default async function CommunityPage(props: PageProps) {
    const params = await props.params;
    const circle = await getCircleByHandle(params.handle);

    if (!circle) {
        notFound();
    }

    // Tim, 2026-12-17: Community is for signed-in people. Visitors get a sign-in prompt, not posts;
    // the server refuses them too (features.community.view needsSignIn, in isAuthorized).
    let userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        const back = encodeURIComponent(`/circles/${params.handle}/community`);
        return (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
                <p className="text-base font-medium text-gray-700">Sign in to see the community</p>
                <Link
                    href={`/login?redirectTo=${back}`}
                    className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                    Sign in
                </Link>
            </div>
        );
    }

    // ensure it has a community feed
    await createCommunityFeed(circle._id);

    // Only what's serialised to client components is shaped; everything above reads the full circle.
    const publicCircle = await getPublicCircleForViewer(circle, userDid);
    const plainCircle = JSON.parse(JSON.stringify(publicCircle));
    return <CommunityModule circle={plainCircle} />;
}

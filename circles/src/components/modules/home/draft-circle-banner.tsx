import Link from "next/link";
import { DRAFT_NOT_VISIBLE, draftPublishHref } from "@/lib/peerify/draft-banner-copy";

// BACKLOG 45: the Draft banner on a draft circle's own pages (every tab, from the circle layout's
// HomeContent), for its admins only. Managed artist and venue drafts get ManagedDraftBanner, which
// has the same first line and its own Publish button; this one is for every other draft circle.
export function DraftCircleBanner({ handle }: { handle: string }) {
    return (
        <div
            data-draft-circle-banner
            className="mb-4 flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
            <p>
                <span className="font-semibold">{DRAFT_NOT_VISIBLE}</span> Only you and the other admins can see it.
            </p>
            <Link
                href={draftPublishHref(handle)}
                className="shrink-0 rounded-md bg-amber-900 px-3 py-1.5 text-center font-medium text-white hover:bg-amber-800"
            >
                Go to Publish
            </Link>
        </div>
    );
}

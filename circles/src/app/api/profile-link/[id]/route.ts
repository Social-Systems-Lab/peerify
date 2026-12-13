// GET /api/profile-link/<profile id>: opens that profile at its current handle (2026-12-13).
// Chat @mentions link here by the account's id, not its handle: handles are freed when an account is
// deleted and can be taken by someone new, so a handle link in an old message could point at another
// person. An id is never reused. A deleted profile, or one the viewer may not see (an unpublished
// draft), goes to "not found" and its handle is not revealed. Under /api, so middleware doesn't treat
// the id as a handle; the profile page applies its own access rules after the redirect.

import { NextResponse } from "next/server";
import { getCircleById, isCirclePublished } from "@/lib/data/circle";
import { canViewUnpublishedCircle } from "@/lib/data/member";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { buildPublicUrl } from "@/lib/utils/public-origin";
import { PROFILE_ID_PATTERN } from "@/lib/utils/chat-mention-link";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const go = (path: string) => NextResponse.redirect(buildPublicUrl(request.headers, request.url, path), 307);

    if (!PROFILE_ID_PATTERN.test(id)) return go("/not-found");
    const circle = await getCircleById(id).catch(() => null);
    if (!circle?.handle) return go("/not-found");
    if (!isCirclePublished(circle)) {
        const viewerDid = await getAuthenticatedUserDid().catch(() => undefined);
        if (!(await canViewUnpublishedCircle(circle, viewerDid))) return go("/not-found");
    }
    return go(`/circles/${encodeURIComponent(circle.handle)}`);
}

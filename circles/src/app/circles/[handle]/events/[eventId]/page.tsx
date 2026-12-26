// circles/[handle]/events/[eventId]/page.tsx
import { getCircleByHandle } from "@/lib/data/circle";
import { getPublicCircleForViewer } from "@/lib/data/public-circle-for-viewer";
import { notFound, redirect } from "next/navigation";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { features } from "@/lib/data/constants";
import { getEventAction } from "@/app/circles/[handle]/events/actions";
import EventDetail from "@/components/modules/events/event-detail";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { canAnonymousViewCircleEvents, hasVenueSideEventAccess } from "@/lib/data/event";
import { isCircleAdminOfAny } from "@/lib/data/member";
import { isHostWithEditAccess } from "@/lib/data/event-host";

type PageProps = {
    params: Promise<{ handle: string; eventId: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function EventDetailPage(props: PageProps) {
    const params = await props.params;
    const searchParams = await props.searchParams;
    const sourceParam = Array.isArray(searchParams?.source) ? searchParams.source[0] : searchParams?.source;
    const isNoticeboardSource = sourceParam === "noticeboard";
    const circle = await getCircleByHandle(params.handle);
    if (!circle) {
        notFound();
    }

    const userDid = await getAuthenticatedUserDid();
    const isPublicEvents = !userDid && (await canAnonymousViewCircleEvents(circle));
    if (!isPublicEvents) {
        if (!userDid) {
            notFound();
        }

        const canView = await isAuthorized(userDid, circle._id as string, features.events.view);
        if (!canView) {
            notFound();
        }
    }

    const event = await getEventAction(circle.handle!, params.eventId);
    if (!event) {
        notFound();
    }

    // The event's host circle can change after creation (see changeEventHostAction). event.circle
    // is populated fresh from a live $lookup on every fetch, so if it no longer matches the URL's
    // handle, this is a stale link — send the visitor to the canonical URL instead of a dead end.
    if (event.circle?.handle && event.circle.handle !== params.handle) {
        redirect(
            `/circles/${event.circle.handle}/events/${params.eventId}${isNoticeboardSource ? "?source=noticeboard" : ""}`,
        );
    }

    // Permissions
    const canModerate = userDid ? await isAuthorized(userDid, circle._id as string, features.events.moderate) : false;
    const canReview = userDid ? await isAuthorized(userDid, circle._id as string, features.events.review) : false;
    const isAuthor = !!userDid && userDid === event.createdBy;
    const isArtistAdmin = userDid ? await isCircleAdminOfAny(userDid, event.artistAdminCircleIds) : false;
    // Adding, withdrawing and removing a host: the venue side only (2026-12-26; not an added
    // artist's admins, not the host). The server checks the same (host-actions.ts).
    const canManageHost =
        !!userDid && (await hasVenueSideEventAccess({ createdBy: event.createdBy ?? "", circleId: event.circleId }, userDid));
    // The host with edit access (2026-12-26) edits and invites like an added artist's admin.
    const canEdit =
        canModerate || isAuthor || isArtistAdmin || (!!userDid && (await isHostWithEditAccess(params.eventId, userDid)));
    // Narrower than canEdit: lets an admin of a listed (non-delegated) band remove that band from
    // this event, without granting them any other edit rights.
    const canRemoveSelfAsArtist = userDid ? await isCircleAdminOfAny(userDid, event.additionalArtistCircleIds) : false;

    // Only what's serialised to client components is shaped; everything above reads the full circle.
    const publicCircle = await getPublicCircleForViewer(circle, userDid);
    return (
        <div className="formatted flex w-full flex-col">
            <div className="mb-4 flex items-center p-4">
                <Button asChild variant="ghost" className="mr-2">
                    <Link href={`/circles/${circle.handle}/${isNoticeboardSource ? "feed" : "events"}`}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        {isNoticeboardSource ? "Back to Noticeboard" : "Back to Events"}
                    </Link>
                </Button>
            </div>

            <div className="mx-auto w-full max-w-4xl px-4">
                <div className="rounded-lg bg-white p-6">
                    <EventDetail
                        circle={publicCircle}
                        circleHandle={circle.handle!}
                        event={event}
                        canEdit={!!canEdit}
                        canManageHost={!!canManageHost}
                        canReview={!!canReview}
                        canModerate={!!canModerate}
                        isAuthor={isAuthor}
                        canRemoveSelfAsArtist={canRemoveSelfAsArtist}
                    />
                </div>
            </div>
        </div>
    );
}

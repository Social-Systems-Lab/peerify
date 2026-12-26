// circles/[handle]/events/[eventId]/edit/page.tsx
import { getCircleByHandle } from "@/lib/data/circle";
import { notFound, redirect } from "next/navigation";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { features } from "@/lib/data/constants";
import { getEventAction } from "@/app/circles/[handle]/events/actions";
import EventForm from "@/components/modules/events/event-form";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { isCircleAdminOfAny } from "@/lib/data/member";
import { isPeerifyVenueIdentity } from "@/lib/peerify/artist-profile";
import { isHostWithEditAccess } from "@/lib/data/event-host";

type PageProps = {
    params: Promise<{ handle: string; eventId: string }>;
};

export default async function EditEventPage(props: PageProps) {
    const params = await props.params;
    const circle = await getCircleByHandle(params.handle);
    if (!circle) {
        notFound();
    }

    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        notFound();
    }

    const event = await getEventAction(circle.handle!, params.eventId);
    if (!event) {
        notFound();
    }

    // See the detail page's identical check: the event's host circle can change after creation,
    // so a stale /edit link should follow it to the new host rather than dead-ending.
    if (event.circle?.handle && event.circle.handle !== params.handle) {
        redirect(`/circles/${event.circle.handle}/events/${params.eventId}/edit`);
    }

    const isAuthor = userDid === event.createdBy;
    const canModerate = await isAuthorized(userDid, circle._id as string, features.events.moderate);
    const isArtistAdmin = await isCircleAdminOfAny(userDid, event.artistAdminCircleIds);
    // The host with edit access (2026-12-26) edits like an added artist's admin.
    const canEdit = isAuthor || canModerate || isArtistAdmin || (await isHostWithEditAccess(params.eventId, userDid));
    if (!canEdit) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                <h2 className="mb-2 text-xl font-semibold">Access Denied</h2>
                <p className="text-gray-600">You don&apos;t have permission to edit this event.</p>
                <Button asChild className="mt-4">
                    <Link href={`/circles/${circle.handle}/events/${params.eventId}`}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Event
                    </Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="formatted flex h-full w-full flex-col">
            <div className="mb-4 flex items-center p-4">
                <Button asChild variant="ghost" className="mr-2">
                    <Link href={`/circles/${circle.handle}/events/${params.eventId}`}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Event
                    </Link>
                </Button>
                <h1 className="text-2xl font-bold">Edit Event</h1>
            </div>

            <div className="p-4">
                <EventForm
                    circleHandle={circle.handle!}
                    event={event}
                    isHostCircleVenue={isPeerifyVenueIdentity(circle)}
                />
            </div>
        </div>
    );
}

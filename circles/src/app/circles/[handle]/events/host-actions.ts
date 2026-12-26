"use server";

// Event host v1 (2026-12-26): name a person as host of an event, separate from the venue (the event's
// circle), which keeps full control. Being host gives no permissions, unless the venue gives the host
// edit access (below).
// - The venue side (hasVenueSideEventAccess: creator, platform admin, venue moderator or admin; not an
//   added artist's admins, 2026-12-26) adds one host, picked from the signed-in PERSON's accepted
//   connections (never the venue's), with a published personal profile.
// - The person gets a notification from the venue (no admin named) and accepts or declines on the
//   event page. Accept only saves if the invitation is still pending for that exact person.
// - The host can remove themselves; the venue side can remove the host (or withdraw the invitation).
// - Only on an open, non-repeating event everyone may see, until HOST_WINDOW_DAYS after it ends.
// - Edit access (2026-12-26): the venue side (hasVenueSideEventAccess) may give the accepted host
//   edit access to this event (setEventHostEditAccessAction): the rights an added artist's admins
//   have, with the same trimmed view (lib/events/single-event-editor.ts). Off by default; never for
//   a pending invitation; stored in the host record, so it ends with it.
// These actions return no host DIDs or ids: only name, handle and picture URL.

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { Circles, Events, UserRelationships } from "@/lib/data/db";
import { getCircleByHandle, isCirclePublished } from "@/lib/data/circle";
import { hasVenueSideEventAccess } from "@/lib/data/event";
import { getHostProfile, toHostIdentity, type StoredEventHost } from "@/lib/data/event-host";
import { isAcceptedConnectionForUserDid } from "@/lib/data/relationships";
import { sendNotifications } from "@/lib/data/notifications";
import { toIdentityCircle } from "@/lib/utils/public-circle";
import {
    HOST_ALREADY_SET,
    HOST_INVITATION_GONE,
    HOST_NO_CONNECTIONS,
    HOST_NOT_A_CONNECTION,
    HOST_PROFILE_NOT_PUBLISHED,
    getHostRefusal,
} from "@/lib/events/event-host-rules";
import type { Circle, Event, EventHostIdentity } from "@/models/models";

type Result = { success: boolean; message?: string };

const NOT_FOUND = "Event not found";
const SIGN_IN = "Please sign in";
const NOT_ALLOWED = "You don't have permission to do that";
const HOST_NOT_ACCEPTED = "The host has changed or hasn't accepted yet. Reload the page and try again.";

type HostEvent = Pick<
    Event,
    "circleId" | "createdBy" | "artistAdminCircleIds" | "stage" | "visibility" | "userGroups" | "recurrence" | "endAt" | "title" | "host"
> & { _id: ObjectId };

// The event (as stored, with its host) and its venue, if the event belongs to the circle in the URL.
const loadEventAndVenue = async (
    circleHandle: string,
    eventId: string,
): Promise<{ event: HostEvent; venue: Circle } | null> => {
    if (!ObjectId.isValid(eventId)) return null;
    const venue = await getCircleByHandle(circleHandle);
    if (!venue?._id) return null;
    const event = (await Events.findOne({ _id: new ObjectId(eventId) } as any, {
        projection: {
            circleId: 1,
            createdBy: 1,
            artistAdminCircleIds: 1,
            stage: 1,
            visibility: 1,
            userGroups: 1,
            recurrence: 1,
            endAt: 1,
            title: 1,
            host: 1,
        },
    })) as HostEvent | null;
    if (!event || String(event.circleId) !== String(venue._id)) return null;
    return { event, venue };
};

const revalidateEvent = (circleHandle: string, eventId: string) => {
    revalidatePath(`/circles/${circleHandle}/events/${eventId}`);
};

/**
 * The people the signed-in person may offer as host: their own accepted connections with a personal
 * profile. Never the venue's connections, even when the person is acting for the venue. Unpublished
 * profiles are listed too; adding one is refused with a message saying why.
 */
export async function getEventHostCandidatesAction(
    circleHandle: string,
    eventId: string,
): Promise<{ candidates: EventHostIdentity[]; message?: string }> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { candidates: [], message: SIGN_IN };
        const loaded = await loadEventAndVenue(circleHandle, eventId);
        if (!loaded) return { candidates: [], message: NOT_FOUND };
        if (!(await hasVenueSideEventAccess(loaded.event as any, userDid))) {
            return { candidates: [], message: NOT_ALLOWED };
        }

        const edges = await UserRelationships.find(
            { fromDid: userDid, connectStatus: "accepted" } as any,
            { projection: { toDid: 1 } },
        ).toArray();
        const dids = Array.from(
            new Set(
                edges
                    .map((edge: any) => (typeof edge?.toDid === "string" ? edge.toDid : ""))
                    .filter((did: string) => did.length > 0 && did !== userDid),
            ),
        );
        if (dids.length === 0) return { candidates: [], message: HOST_NO_CONNECTIONS };

        const profiles = await Circles.find({ did: { $in: dids }, circleType: "user" } as any, {
            projection: { name: 1, handle: 1, picture: 1 },
        }).toArray();
        const candidates = profiles
            .map((profile: any) => toHostIdentity(profile))
            .filter((identity): identity is EventHostIdentity => !!identity)
            .sort((a, b) => a.name.localeCompare(b.name));
        if (candidates.length === 0) return { candidates: [], message: HOST_NO_CONNECTIONS };
        return { candidates };
    } catch (error) {
        console.error("Error in getEventHostCandidatesAction:", error);
        return { candidates: [], message: "Couldn't load your connections. Please try again." };
    }
}

/** The venue side invites one of their own accepted connections to be named host. */
export async function addEventHostAction(circleHandle: string, eventId: string, hostHandle: string): Promise<Result> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { success: false, message: SIGN_IN };
        const loaded = await loadEventAndVenue(circleHandle, eventId);
        if (!loaded) return { success: false, message: NOT_FOUND };
        const { event, venue } = loaded;
        if (!(await hasVenueSideEventAccess(event as any, userDid))) return { success: false, message: NOT_ALLOWED };

        const refusal = getHostRefusal(event);
        if (refusal) return { success: false, message: refusal };
        if (event.host) return { success: false, message: HOST_ALREADY_SET };

        if (typeof hostHandle !== "string" || !hostHandle) return { success: false, message: HOST_NOT_A_CONNECTION };
        const profile = (await Circles.findOne({ handle: hostHandle, circleType: "user" } as any, {
            projection: { _id: 1, did: 1, name: 1, handle: 1, publishStatus: 1 },
        })) as { _id: ObjectId; did?: string; publishStatus?: any } | null;
        if (!profile?.did || profile.did === userDid || !(await isAcceptedConnectionForUserDid(userDid, profile.did))) {
            return { success: false, message: HOST_NOT_A_CONNECTION };
        }
        if (!isCirclePublished(profile as any)) return { success: false, message: HOST_PROFILE_NOT_PUBLISHED };

        const host: StoredEventHost = {
            userDid: profile.did,
            circleId: String(profile._id),
            status: "pending",
            invitedAt: new Date(),
        };
        // Only if no host was set meanwhile.
        const saved = await Events.updateOne(
            { _id: event._id, host: { $exists: false } } as any,
            { $set: { host } } as any,
        );
        if (saved.matchedCount === 0) return { success: false, message: HOST_ALREADY_SET };

        // From the venue: the payload has the venue as `circle` and no `user`, so no admin is named.
        await sendNotifications("event_host_invited", [{ did: profile.did }], {
            circle: toIdentityCircle(venue),
            eventId: String(event._id),
            eventTitle: event.title,
        });

        revalidateEvent(circleHandle, eventId);
        return { success: true, message: "Invitation sent" };
    } catch (error) {
        console.error("Error in addEventHostAction:", error);
        return { success: false, message: "Couldn't add the host. Please try again." };
    }
}

/**
 * The invited person accepts or declines. Saves only if the invitation is still pending for this
 * exact person at the moment of writing (the update's own filter), so an invitation withdrawn or
 * moved to someone else just before can't be accepted.
 */
export async function respondEventHostAction(circleHandle: string, eventId: string, accept: boolean): Promise<Result> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { success: false, message: SIGN_IN };
        const loaded = await loadEventAndVenue(circleHandle, eventId);
        if (!loaded) return { success: false, message: NOT_FOUND };
        const { event } = loaded;
        const host = event.host;
        if (!host || host.userDid !== userDid || host.status !== "pending") {
            return { success: false, message: HOST_INVITATION_GONE };
        }

        const pendingForMe = { _id: event._id, "host.userDid": userDid, "host.status": "pending" } as any;
        if (accept === true) {
            const refusal = getHostRefusal(event);
            if (refusal) return { success: false, message: refusal };
            const profile = await getHostProfile(host.circleId);
            if (!profile || profile.did !== userDid || !isCirclePublished(profile as any)) {
                return { success: false, message: HOST_PROFILE_NOT_PUBLISHED };
            }
            const saved = await Events.updateOne(pendingForMe, {
                $set: { "host.status": "accepted", "host.respondedAt": new Date() },
            } as any);
            if (saved.matchedCount === 0) return { success: false, message: HOST_INVITATION_GONE };
        } else {
            const saved = await Events.updateOne(pendingForMe, { $unset: { host: "" } } as any);
            if (saved.matchedCount === 0) return { success: false, message: HOST_INVITATION_GONE };
        }

        revalidateEvent(circleHandle, eventId);
        return { success: true, message: accept === true ? "You're now the host" : "Invitation declined" };
    } catch (error) {
        console.error("Error in respondEventHostAction:", error);
        return { success: false, message: "Something went wrong. Please try again." };
    }
}

/** The host removes themselves, or the venue side removes the host or withdraws the invitation. */
export async function removeEventHostAction(circleHandle: string, eventId: string): Promise<Result> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { success: false, message: SIGN_IN };
        const loaded = await loadEventAndVenue(circleHandle, eventId);
        if (!loaded) return { success: false, message: NOT_FOUND };
        const { event } = loaded;
        if (!event.host) return { success: false, message: "This event has no host" };

        if (await hasVenueSideEventAccess(event as any, userDid)) {
            await Events.updateOne({ _id: event._id } as any, { $unset: { host: "" } } as any);
        } else if (event.host.userDid === userDid) {
            const saved = await Events.updateOne(
                { _id: event._id, "host.userDid": userDid } as any,
                { $unset: { host: "" } } as any,
            );
            if (saved.matchedCount === 0) return { success: false, message: "This event has no host" };
        } else {
            return { success: false, message: NOT_ALLOWED };
        }

        revalidateEvent(circleHandle, eventId);
        return { success: true, message: "Host removed" };
    } catch (error) {
        console.error("Error in removeEventHostAction:", error);
        return { success: false, message: "Couldn't remove the host. Please try again." };
    }
}

/**
 * The venue side switches the accepted host's edit access on or off (2026-12-26). hostHandle is the
 * host the manager sees on the page: the write only saves while that same person is still the
 * accepted host, so access can't land on someone else after a change, nor on a pending invitation.
 * Not for the host themselves, an added artist's admin or anyone else (NOT_ALLOWED).
 */
export async function setEventHostEditAccessAction(
    circleHandle: string,
    eventId: string,
    hostHandle: string,
    editAccess: boolean,
): Promise<Result> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { success: false, message: SIGN_IN };
        const loaded = await loadEventAndVenue(circleHandle, eventId);
        if (!loaded) return { success: false, message: NOT_FOUND };
        const { event } = loaded;
        if (!(await hasVenueSideEventAccess(event as any, userDid))) return { success: false, message: NOT_ALLOWED };

        const host = event.host;
        if (!host || host.status !== "accepted" || typeof hostHandle !== "string" || !hostHandle) {
            return { success: false, message: HOST_NOT_ACCEPTED };
        }
        const profile = await getHostProfile(host.circleId);
        if (!profile || profile.did !== host.userDid || profile.handle !== hostHandle) {
            return { success: false, message: HOST_NOT_ACCEPTED };
        }

        const sameAcceptedHost = { _id: event._id, "host.userDid": host.userDid, "host.status": "accepted" } as any;
        const saved = await Events.updateOne(
            sameAcceptedHost,
            (editAccess === true ? { $set: { "host.editAccess": true } } : { $unset: { "host.editAccess": "" } }) as any,
        );
        if (saved.matchedCount === 0) return { success: false, message: HOST_NOT_ACCEPTED };

        revalidateEvent(circleHandle, eventId);
        return {
            success: true,
            message: editAccess === true ? "The host can now edit this event" : "Edit access removed",
        };
    } catch (error) {
        console.error("Error in setEventHostEditAccessAction:", error);
        return { success: false, message: "Couldn't change edit access. Please try again." };
    }
}

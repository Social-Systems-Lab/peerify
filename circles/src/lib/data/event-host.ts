// Event host v1 (2026-12-26): reading an event's host and building what a viewer may see of it.
// The rules and the strip are in lib/events/event-host-rules.ts. Only name, handle and picture URL of
// the host ever leave the server (EventHostIdentity): never their DID, ids, location or profile.

import { ObjectId } from "mongodb";
import type { Event, EventDisplay, EventHostIdentity } from "@/models/models";
import { Circles, Events } from "./db";
import { isCirclePublished } from "./circle";

export type StoredEventHost = NonNullable<Event["host"]>;
export type EventHostView = Pick<EventDisplay, "hostedBy" | "hostInvite" | "viewerIsHost">;

const baseEventObjectId = (eventId: string): ObjectId | null => {
    const base = String(eventId ?? "").split("_")[0];
    return ObjectId.isValid(base) ? new ObjectId(base) : null;
};

export const getStoredEventHost = async (eventId: string): Promise<StoredEventHost | null> => {
    const _id = baseEventObjectId(eventId);
    if (!_id) return null;
    const stored = (await Events.findOne({ _id } as any, { projection: { host: 1 } })) as { host?: StoredEventHost } | null;
    return stored?.host ?? null;
};

type HostProfile = { did?: string; name?: string; handle?: string; picture?: { url?: string }; publishStatus?: any; circleType?: string };

// The person's own personal profile, read with only what's needed.
export const getHostProfile = async (circleId: string): Promise<HostProfile | null> => {
    if (!ObjectId.isValid(circleId)) return null;
    return (await Circles.findOne({ _id: new ObjectId(circleId) } as any, {
        projection: { did: 1, name: 1, handle: 1, picture: 1, publishStatus: 1, circleType: 1 },
    })) as HostProfile | null;
};

export const toHostIdentity = (profile: HostProfile): EventHostIdentity | null => {
    if (!profile.handle) return null;
    const url = typeof profile.picture?.url === "string" && profile.picture.url ? profile.picture.url : undefined;
    return { name: profile.name || profile.handle, handle: profile.handle, ...(url ? { picture: { url } } : {}) };
};

/**
 * What this viewer may see of the event's host:
 * - accepted, and the host's personal profile still exists and is published: hostedBy, for everyone
 *   who may see the event (signed out too), plus viewerIsHost for the host themselves;
 * - pending: hostInvite, only for the invited person (forViewer) and the event's managers;
 * - otherwise nothing, so an event without a host looks as it always did.
 */
export const loadEventHostView = async (
    eventId: string,
    viewerDid: string | undefined,
    isManager: boolean,
): Promise<EventHostView> => {
    const host = await getStoredEventHost(eventId);
    if (!host?.circleId || !host.userDid) return {};
    const isInvitee = !!viewerDid && viewerDid === host.userDid;
    if (host.status === "pending" && !isInvitee && !isManager) return {};

    const profile = await getHostProfile(host.circleId);
    if (!profile || profile.circleType !== "user" || profile.did !== host.userDid) return {};
    const identity = toHostIdentity(profile);
    if (!identity) return {};

    if (host.status === "accepted") {
        if (!isCirclePublished(profile as any)) return {};
        return { hostedBy: identity, ...(isInvitee ? { viewerIsHost: true } : {}) };
    }
    if (host.status === "pending") {
        return { hostInvite: { host: identity, forViewer: isInvitee } };
    }
    return {};
};

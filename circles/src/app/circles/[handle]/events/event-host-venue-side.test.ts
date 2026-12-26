// Run: IS_BUILD=true bun test "src/app/circles/[handle]/events/event-host-venue-side.test.ts"
// Event host, round 2 (2026-12-26):
// 1. Adding, withdrawing and removing a host, the host picker and seeing a pending invitation are for
//    the venue side only (hasVenueSideEventAccess: creator, platform admin, venue moderator or admin).
//    An added artist's admins can't; the host can still remove themselves, also when they are an
//    artist's admin too.
// 2. Moving an event to another circle (Move event: the instant route and the approved request) keeps
//    an accepted host named but switches off their edit access, and withdraws a pending invitation, in
//    the same write. The new venue can switch the access on again.
// 3. Someone with edit access on this event only can't change metadata.peerify.venueCircleId (the venue
//    shown in reviews): the stored value is kept, whatever a crafted request sends. The venue side can.
// The database is in-memory fakes; the session and permission checks are stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";
import { features } from "@/lib/data/constants";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const moderators = new Set<string>();
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async (did: string | undefined, circleId: string, feature: unknown) => {
        if (feature === features.events.view) return true;
        if (String(circleId) !== VENUE_ID) return false;
        if (feature === features.events.moderate || feature === features.events.create) {
            return !!did && moderators.has(did);
        }
        return false;
    },
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const {
    getEventAction,
    updateEventAction,
    changeEventHostAction,
    approveEventHostChangeRequestAction,
} = await import("./actions");
const {
    getEventHostCandidatesAction,
    addEventHostAction,
    removeEventHostAction,
    setEventHostEditAccessAction,
} = await import("./host-actions");

const VENUE_ID = "64ea00000000000000000001";
const NEW_VENUE_ID = "64ea00000000000000000002"; // where the event moves to
const ARTIST_ID = "64ea00000000000000000003";
const PICKED_VENUE_ID = "64ea00000000000000000004"; // what a crafted request tries to set
const EVENT_ID = "64ea000000000000000000e1";
const OTHER_EVENT_ID = "64ea000000000000000000e2";

const OWNER = "did:test:owner"; // made both events; venue admin; admin of the new venue
const MANAGER = "did:test:manager"; // a venue moderator
const VENUE_ADMIN = "did:test:venue-admin"; // a venue admin who isn't a moderator
const ADMIN = "did:test:platform-admin";
const ARTIST_ADMIN = "did:test:artist-admin"; // admin of an added artist with edit access
const NEW_VENUE_ADMIN = "did:test:new-venue-admin"; // decides move requests for the new venue
const HOST = "did:test:hanna-host";
const HOST_CIRCLE = "64ea000000000000000000a1";
const HOST_HANDLE = "hanna-host";
const FRIEND = "did:test:friend"; // an accepted connection of everyone above
const FRIEND_CIRCLE = "64ea000000000000000000a2";
const FRIEND_HANDLE = "friend";

const DAY = 86_400_000;
const at = (days: number) => new Date(Date.now() + days * DAY);

type Host = { userDid: string; circleId: string; status: "pending" | "accepted"; invitedAt: Date; respondedAt?: Date; editAccess?: boolean };
const pendingHost = (userDid = HOST, circleId = HOST_CIRCLE): Host => ({ userDid, circleId, status: "pending", invitedAt: new Date() });
const acceptedHost = (editAccess?: boolean, userDid = HOST, circleId = HOST_CIRCLE): Host => ({
    ...pendingHost(userDid, circleId),
    status: "accepted",
    respondedAt: new Date(),
    ...(editAccess === undefined ? {} : { editAccess }),
});

const baseEvent = (id: string, venueCircleId?: string) => ({
    _id: new ObjectId(id),
    circleId: VENUE_ID,
    title: "Sunday session",
    description: "Live music",
    stage: "open",
    visibility: "public",
    userGroups: ["everyone"],
    createdBy: OWNER,
    startAt: at(1),
    endAt: at(1.2),
    additionalArtistCircleIds: [ARTIST_ID],
    artistAdminCircleIds: [ARTIST_ID],
    metadata: {
        peerify: {
            locationDisclosure: "public",
            venueDisclosure: "public",
            ...(venueCircleId ? { venueCircleId } : {}),
        },
    },
});

const person = (did: string, handle: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    handle,
    name: handle,
    circleType: "user",
    publishStatus: "published",
    ...extra,
});

const EVERYONE = [OWNER, MANAGER, VENUE_ADMIN, ADMIN, ARTIST_ADMIN, HOST];

const seed = (opts: { host?: Host; otherHost?: Host; venueCircleId?: string; hostIsArtistAdmin?: boolean } = {}) => {
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(VENUE_ID), did: "did:test:venue", handle: "venue", name: "The Secret Lounge", circleType: "circle", publishStatus: "published" },
            { _id: new ObjectId(NEW_VENUE_ID), did: "did:test:new-venue", handle: "new-venue", name: "New Venue", circleType: "circle", publishStatus: "published" },
            { _id: new ObjectId(ARTIST_ID), did: "did:test:artist", handle: "artist", name: "The Band", circleType: "circle", publishStatus: "published" },
            { _id: new ObjectId(PICKED_VENUE_ID), did: "did:test:picked", handle: "picked", name: "Picked", circleType: "circle", publishStatus: "published" },
            person(OWNER, "owner"),
            person(MANAGER, "manager"),
            person(VENUE_ADMIN, "venue-admin"),
            person(ADMIN, "admin", { isAdmin: true }),
            person(ARTIST_ADMIN, "artist-admin"),
            person(NEW_VENUE_ADMIN, "new-venue-admin"),
            { ...person(HOST, HOST_HANDLE), _id: new ObjectId(HOST_CIRCLE) },
            { ...person(FRIEND, FRIEND_HANDLE), _id: new ObjectId(FRIEND_CIRCLE) },
        ],
        Members: [
            { userDid: OWNER, circleId: VENUE_ID, userGroups: ["admins", "moderators", "members"] },
            { userDid: VENUE_ADMIN, circleId: VENUE_ID, userGroups: ["admins", "members"] },
            { userDid: OWNER, circleId: NEW_VENUE_ID, userGroups: ["admins", "members"] },
            { userDid: NEW_VENUE_ADMIN, circleId: NEW_VENUE_ID, userGroups: ["admins", "members"] },
            { userDid: ARTIST_ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            ...(opts.hostIsArtistAdmin ? [{ userDid: HOST, circleId: ARTIST_ID, userGroups: ["admins", "members"] }] : []),
        ],
        UserRelationships: EVERYONE.flatMap((did) => [
            { fromDid: did, toDid: FRIEND, connectStatus: "accepted" },
            ...(did === HOST ? [] : [{ fromDid: did, toDid: HOST, connectStatus: "accepted" }]),
        ]),
        Events: [
            { ...baseEvent(EVENT_ID, opts.venueCircleId), ...(opts.host ? { host: opts.host } : {}) },
            { ...baseEvent(OTHER_EVENT_ID), ...(opts.otherHost ? { host: opts.otherHost } : {}) },
        ],
        EventHostChangeRequests: [],
        EventInvitations: [],
        Tasks: [],
        Notifications: [],
        Feeds: [],
        Posts: [],
    });
    fakeDb.setAggregateResult(
        "Events",
        [EVENT_ID, OTHER_EVENT_ID].map((id) => ({
            ...baseEvent(id, id === EVENT_ID ? opts.venueCircleId : undefined),
            author: { _id: "64ea000000000000000000b1", did: OWNER, name: "owner", handle: "owner" },
            circle: { _id: VENUE_ID, name: "The Secret Lounge", handle: "venue" },
        })),
        { applyLeadingMatch: true },
    );
    fakeDb.setAggregateResult(
        "Members",
        [{ userDid: NEW_VENUE_ADMIN, circleId: NEW_VENUE_ID, userGroups: ["admins", "members"] }],
        { applyLeadingMatch: true },
    );
    const events = fakeDb.col("Events");
    const realUpdateOne = events.updateOne.bind(events);
    (events as any).updateOne = (filter: any, update: any, options?: any) => {
        beforeNextWrite?.();
        beforeNextWrite = undefined;
        const $set = update?.$set
            ? Object.fromEntries(Object.entries(update.$set).map(([k, v]) => [k, v === undefined ? null : v]))
            : undefined;
        return realUpdateOne(filter, $set ? { ...update, $set } : update, options);
    };
};

let beforeNextWrite: (() => void) | undefined;
const stored = (id = EVENT_ID) => (fakeDb.col("Events").docs as any[]).find((e) => String(e._id) === id);
const hostFields = (host: any) => {
    const { invitedAt: _i, respondedAt: _r, ...rest } = host ?? {};
    return rest;
};

// The edit form as sent, plus whatever a crafted request adds to the metadata.
const editForm = (peerify: Record<string, unknown> = {}) => {
    const fd = new FormData();
    const fields: Record<string, string> = {
        title: "Sunday session (edited)",
        description: "Live music",
        startAt: at(1).toISOString(),
        endAt: at(1.2).toISOString(),
        visibility: "public",
        location: JSON.stringify({ precision: 2, city: "Cape Town", lngLat: { lng: 18.4, lat: -33.9 } }),
        peerifyEventMetadata: JSON.stringify({ locationDisclosure: "public", venueDisclosure: "public", ...peerify }),
        isVirtual: "false",
        isHybrid: "false",
        allDay: "false",
    };
    for (const [k, v] of Object.entries(fields)) fd.set(k, v);
    fd.append("userGroups", "everyone");
    return fd;
};

beforeEach(() => {
    sessionDid = undefined;
    beforeNextWrite = undefined;
    moderators.clear();
    moderators.add(OWNER);
    moderators.add(MANAGER);
    seed();
});

describe("1. host controls are for the venue side only", () => {
    test("an added artist's admin can't list candidates, add, withdraw or remove a host", async () => {
        sessionDid = ARTIST_ADMIN;
        const candidates = await getEventHostCandidatesAction("venue", EVENT_ID);
        expect(candidates.candidates).toEqual([]);
        expect((await addEventHostAction("venue", EVENT_ID, FRIEND_HANDLE)).success).toBe(false);
        expect("host" in stored()).toBe(false);

        seed({ host: pendingHost() });
        sessionDid = ARTIST_ADMIN;
        expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(false); // withdraw
        expect(hostFields(stored().host)).toEqual({ userDid: HOST, circleId: HOST_CIRCLE, status: "pending" });

        seed({ host: acceptedHost(true) });
        sessionDid = ARTIST_ADMIN;
        expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(false);
        expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, false)).success).toBe(false);
        expect(stored().host.editAccess).toBe(true);
    });

    test("an added artist's admin doesn't see a pending invitation, only an accepted host", async () => {
        seed({ host: pendingHost() });
        sessionDid = ARTIST_ADMIN;
        const pending = await getEventAction("venue", EVENT_ID);
        expect(pending?.hostInvite).toBeUndefined();
        expect(JSON.stringify(pending)).not.toContain(HOST_HANDLE);

        seed({ host: acceptedHost() });
        sessionDid = ARTIST_ADMIN;
        expect((await getEventAction("venue", EVENT_ID))?.hostedBy?.handle).toBe(HOST_HANDLE);
    });

    test("a host who is also an artist's admin removes themselves, but can't add, withdraw or switch", async () => {
        seed({ host: acceptedHost(true), otherHost: pendingHost(FRIEND, FRIEND_CIRCLE), hostIsArtistAdmin: true });
        sessionDid = HOST;
        // Another event of the venue with a pending invitation to someone else: nothing about it.
        const other = await getEventAction("venue", OTHER_EVENT_ID);
        expect(other?.hostInvite).toBeUndefined();
        expect((await removeEventHostAction("venue", OTHER_EVENT_ID)).success).toBe(false);
        expect(stored(OTHER_EVENT_ID).host.userDid).toBe(FRIEND);
        expect((await getEventHostCandidatesAction("venue", OTHER_EVENT_ID)).candidates).toEqual([]);
        expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, false)).success).toBe(false);
        // Their own event: they remove themselves.
        expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(true);
        expect("host" in stored()).toBe(false);
        // And can't add anyone afterwards, as an artist's admin.
        expect((await addEventHostAction("venue", EVENT_ID, FRIEND_HANDLE)).success).toBe(false);
        expect("host" in stored()).toBe(false);
    });

    for (const [who, did] of [
        ["a venue moderator", MANAGER],
        ["a venue admin who isn't a moderator", VENUE_ADMIN],
        ["the creator", OWNER],
        ["a platform admin", ADMIN],
    ] as const) {
        test(`${who} adds, sees the pending invitation and withdraws it`, async () => {
            sessionDid = did;
            expect((await getEventHostCandidatesAction("venue", EVENT_ID)).candidates.map((c) => c.handle)).toContain(
                HOST_HANDLE,
            );
            expect((await addEventHostAction("venue", EVENT_ID, HOST_HANDLE)).success).toBe(true);
            expect((await getEventAction("venue", EVENT_ID))?.hostInvite?.host.handle).toBe(HOST_HANDLE);
            expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(true);
            expect("host" in stored()).toBe(false);
        });
    }
});

describe("2. moving the event resets the host's edit access and withdraws a pending invitation", () => {
    const moveInstantly = async () => {
        sessionDid = OWNER; // the creator, an admin of the new venue
        const result = await changeEventHostAction("venue", EVENT_ID, "new-venue");
        expect(result.success).toBe(true);
    };
    const moveByRequest = async () => {
        fakeDb.col("Members").docs.splice(
            (fakeDb.col("Members").docs as any[]).findIndex((m) => m.userDid === OWNER && m.circleId === NEW_VENUE_ID),
            1,
        );
        sessionDid = OWNER;
        const requested = await changeEventHostAction("venue", EVENT_ID, "new-venue");
        expect(requested.pending).toBe(true);
        expect(stored().circleId).toBe(VENUE_ID);
        const request = (fakeDb.col("EventHostChangeRequests").docs as any[])[0];
        sessionDid = NEW_VENUE_ADMIN;
        expect((await approveEventHostChangeRequestAction(String(request._id))).success).toBe(true);
    };

    for (const [route, move] of [
        ["the instant route", moveInstantly],
        ["the approved request", moveByRequest],
    ] as const) {
        test(`${route}: an accepted host stays named, without edit access`, async () => {
            seed({ host: acceptedHost(true) });
            await move();
            expect(stored().circleId).toBe(NEW_VENUE_ID);
            expect(hostFields(stored().host)).toEqual({ userDid: HOST, circleId: HOST_CIRCLE, status: "accepted" });
        });

        test(`${route}: a pending invitation is withdrawn`, async () => {
            seed({ host: pendingHost() });
            await move();
            expect(stored().circleId).toBe(NEW_VENUE_ID);
            expect("host" in stored()).toBe(false);
        });

        test(`${route}: an event without a host just moves`, async () => {
            await move();
            expect(stored().circleId).toBe(NEW_VENUE_ID);
            expect("host" in stored()).toBe(false);
        });
    }

    test("the host changed to a pending invitation just before the move: withdrawn all the same", async () => {
        seed({ host: acceptedHost(true) });
        sessionDid = OWNER;
        beforeNextWrite = () => {
            stored().host = pendingHost(FRIEND, FRIEND_CIRCLE);
        };
        expect((await changeEventHostAction("venue", EVENT_ID, "new-venue")).success).toBe(true);
        expect(stored().circleId).toBe(NEW_VENUE_ID);
        expect("host" in stored()).toBe(false);
    });

    test("the new venue can switch edit access on again", async () => {
        seed({ host: acceptedHost(true) });
        await moveInstantly();
        sessionDid = OWNER; // the creator stays venue side
        expect((await setEventHostEditAccessAction("new-venue", EVENT_ID, HOST_HANDLE, true)).success).toBe(true);
        expect(stored().host.editAccess).toBe(true);
    });
});

describe("3. venueCircleId: kept for edit access on this event only", () => {
    for (const [who, did, setup] of [
        ["an added artist's admin", ARTIST_ADMIN, {}],
        ["the host with edit access", HOST, { host: acceptedHost(true) }],
    ] as const) {
        test(`${who}: a crafted value is ignored, the stored one kept`, async () => {
            seed({ ...setup, venueCircleId: VENUE_ID });
            sessionDid = did;
            expect((await updateEventAction("venue", EVENT_ID, editForm({ venueCircleId: PICKED_VENUE_ID }))).success).toBe(true);
            expect(stored().title).toBe("Sunday session (edited)");
            expect(stored().metadata.peerify.venueCircleId).toBe(VENUE_ID);
        });

        test(`${who}: none stored, none added`, async () => {
            seed({ ...setup });
            sessionDid = did;
            expect((await updateEventAction("venue", EVENT_ID, editForm({ venueCircleId: PICKED_VENUE_ID }))).success).toBe(true);
            expect("venueCircleId" in stored().metadata.peerify).toBe(false);
        });

        test(`${who}: a save without it keeps the stored one`, async () => {
            seed({ ...setup, venueCircleId: VENUE_ID });
            sessionDid = did;
            expect((await updateEventAction("venue", EVENT_ID, editForm())).success).toBe(true);
            expect(stored().metadata.peerify.venueCircleId).toBe(VENUE_ID);
        });
    }

    test("the venue side: unchanged behaviour (the value sent is saved)", async () => {
        seed({ venueCircleId: VENUE_ID });
        sessionDid = MANAGER;
        expect((await updateEventAction("venue", EVENT_ID, editForm({ venueCircleId: PICKED_VENUE_ID }))).success).toBe(true);
        expect(stored().metadata.peerify.venueCircleId).toBe(PICKED_VENUE_ID);
    });
});

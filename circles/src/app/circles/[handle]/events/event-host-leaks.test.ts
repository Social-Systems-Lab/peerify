// Run: IS_BUILD=true bun test "src/app/circles/[handle]/events/event-host-leaks.test.ts"
// Event host v1 (2026-12-26): a person named as host of an event, separate from the venue (the event's
// circle), which keeps full control. Checked here:
// - what reaches whom: signed out, a stranger, a connection of the host, the invited person, a manager
//   and a platform admin. Only name, handle and picture URL of an accepted host; a pending invitation
//   only for the invited person and managers; the raw host record (DID, circle id, status) for nobody,
//   platform admins and managers included, on the event page and in every list;
// - the picker and the server check use the signed-in PERSON's accepted connections, never the venue's;
// - invite and accept until 30 days after the event ends, then refused; drafts, repeating, private and
//   restricted-audience events refused; an unpublished profile refused with a clear message;
// - Accept saves only if the invitation is still pending for that exact person at the moment of writing;
// - the notification comes from the venue and names no admin;
// - the host can remove themselves, managers can remove the host; the host gets no permissions;
// - editing an event keeps its host; creating one never takes a host from the form;
// - an event without a host comes back exactly as before.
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
        if (feature === features.events.view) return true; // the venue's events are public
        if (String(circleId) !== VENUE_ID) return false;
        if (feature === features.events.moderate || feature === features.events.create) {
            return !!did && moderators.has(did);
        }
        return false;
    },
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { getEventAction, getEventsAction, createEventAction, updateEventAction } = await import("./actions");
const { getEventHostCandidatesAction, addEventHostAction, respondEventHostAction, removeEventHostAction } =
    await import("./host-actions");
const {
    getPublicEventsByCircleId,
    getOpenEventsForList,
    getOpenEventsForMap,
    shapeEventsForViewer,
    canManageEvent,
    canSeeEventGuests,
} = await import("@/lib/data/event");
const {
    HOST_ALREADY_SET,
    HOST_INVITATION_GONE,
    HOST_NO_CONNECTIONS,
    HOST_NOT_A_CONNECTION,
    HOST_NOT_OPEN,
    HOST_NOT_PUBLIC,
    HOST_PROFILE_NOT_PUBLISHED,
    HOST_REPEATING,
    HOST_WINDOW_CLOSED,
    HOST_WINDOW_DAYS,
} = await import("@/lib/events/event-host-rules");

const VENUE_ID = "64e700000000000000000001";
const VENUE_DID = "did:test:venue";
const EVENT_ID = "64e7000000000000000000e1";
const OWNER = "did:test:owner"; // made the event (a venue admin)
const MANAGER = "did:test:manager"; // a venue moderator
const MANAGER_NO_FRIENDS = "did:test:manager-alone";
const ADMIN = "did:test:platform-admin";
const STRANGER = "did:test:stranger";

const HOST = "did:test:canary-host";
const HOST_CIRCLE = "64e7000000000000000000a1";
const HOST_NAME = "Gail Canary";
const HOST_HANDLE = "gail-canary";
const HOST_PICTURE = "https://storage.example.invalid/gail.jpg";
const HOST_CITY = "Canaryville-Secret-Town";
const HOST_BIO = "canary-host-bio-text";

const OTHER = "did:test:other-friend"; // another connection of the manager
const OTHER_CIRCLE = "64e7000000000000000000a2";
const UNPUBLISHED = "did:test:unpublished-friend";
const UNPUBLISHED_CIRCLE = "64e7000000000000000000a3";
const VENUE_FRIEND = "did:test:venue-friend"; // connected to the venue's DID only, not to any person
const VENUE_FRIEND_CIRCLE = "64e7000000000000000000a4";
const HOST_FRIEND = "did:test:host-friend"; // a connection of the host

const DAY = 86_400_000;
const at = (days: number) => new Date(Date.now() + days * DAY);

const GUEST_NOTE = "canary-guest-note-door-1234";
const PRIVATE_NOTE = "canary-private-location-note";

const baseEvent = (extra: Record<string, unknown> = {}) => ({
    circleId: VENUE_ID,
    title: "Sunday session",
    description: "Live music",
    stage: "open",
    visibility: "public",
    userGroups: ["everyone"],
    createdBy: OWNER,
    startAt: at(1),
    endAt: at(1.2),
    metadata: { peerify: { locationDisclosure: "public", guestNote: GUEST_NOTE, privateLocationNote: PRIVATE_NOTE } },
    ...extra,
});

const pendingHost = (userDid = HOST, circleId = HOST_CIRCLE) => ({
    userDid,
    circleId,
    status: "pending" as const,
    invitedAt: new Date(),
});
const acceptedHost = () => ({ ...pendingHost(), status: "accepted" as const, respondedAt: new Date() });

const person = (_id: string, did: string, handle: string, name: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(_id),
    did,
    handle,
    name,
    circleType: "user",
    picture: { url: `https://storage.example.invalid/${handle}.jpg` },
    ...extra,
});

const seed = (eventExtra: Record<string, unknown> = {}) => {
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(VENUE_ID),
                did: VENUE_DID,
                handle: "venue",
                name: "The Secret Lounge",
                circleType: "circle",
                publishStatus: "published",
            },
            person(HOST_CIRCLE, HOST, HOST_HANDLE, HOST_NAME, {
                picture: { url: HOST_PICTURE },
                location: { precision: 4, city: HOST_CITY, street: "1 Canary Street", lngLat: { lng: 18.4, lat: -33.9 } },
                description: HOST_BIO,
                email: "canary-host@example.invalid",
                publishStatus: "published",
            }),
            person(OTHER_CIRCLE, OTHER, "other-friend", "Other Friend"),
            person(UNPUBLISHED_CIRCLE, UNPUBLISHED, "hidden-friend", "Hidden Friend", { publishStatus: "unpublished" }),
            person(VENUE_FRIEND_CIRCLE, VENUE_FRIEND, "venue-friend", "Venue Friend"),
            person("64e7000000000000000000b1", MANAGER, "manager", "Manager Person"),
            person("64e7000000000000000000b2", OWNER, "owner", "Owner Person"),
            person("64e7000000000000000000b3", ADMIN, "admin", "Platform Admin", { isAdmin: true }),
        ],
        Members: [{ userDid: OWNER, circleId: VENUE_ID, userGroups: ["admins", "moderators", "members"] }],
        UserRelationships: [
            { fromDid: MANAGER, toDid: HOST, connectStatus: "accepted" },
            { fromDid: MANAGER, toDid: OTHER, connectStatus: "accepted" },
            { fromDid: MANAGER, toDid: UNPUBLISHED, connectStatus: "accepted" },
            { fromDid: MANAGER, toDid: STRANGER, connectStatus: "pending" },
            { fromDid: VENUE_DID, toDid: VENUE_FRIEND, connectStatus: "accepted" },
            { fromDid: HOST_FRIEND, toDid: HOST, connectStatus: "accepted" },
            { fromDid: HOST, toDid: HOST_FRIEND, connectStatus: "accepted" },
        ],
        Events: [{ _id: new ObjectId(EVENT_ID), ...baseEvent(eventExtra) }],
        Notifications: [],
        Feeds: [],
        Posts: [],
    });
    // The event aggregates' output, with the raw host record in it whatever the stored state: the worst
    // case, as if a projection ever let it through. Everything a browser gets must still be without it.
    fakeDb.setAggregateResult(
        "Events",
        [
            {
                _id: new ObjectId(EVENT_ID),
                ...baseEvent(eventExtra),
                host: pendingHost(),
                author: { _id: "64e7000000000000000000b2", did: OWNER, name: "Owner Person", handle: "owner" },
                circle: { _id: VENUE_ID, name: "The Secret Lounge", handle: "venue" },
            },
        ],
        { applyLeadingMatch: true },
    );
    // As the real driver does, store undefined as null (the fake would throw), as event-capacity.test.ts.
    const events = fakeDb.col("Events");
    const realUpdateOne = events.updateOne.bind(events);
    (events as any).updateOne = (filter: any, update: any, options?: any) => {
        const $set = update?.$set
            ? Object.fromEntries(Object.entries(update.$set).map(([k, v]) => [k, v === undefined ? null : v]))
            : undefined;
        return realUpdateOne(filter, $set ? { ...update, $set } : update, options);
    };
    const realInsertOne = events.insertOne.bind(events);
    (events as any).insertOne = (doc: any) =>
        realInsertOne(Object.fromEntries(Object.entries(doc).map(([k, v]) => [k, v === undefined ? null : v])));
};

const storedEvent = () => fakeDb.col("Events").docs[0] as any;
// The named fields of the stored host record (an exact check on just those).
const hostFields = (host: any) => {
    const { invitedAt: _i, respondedAt: _r, ...rest } = host ?? {};
    return rest;
};
const setStoredHost = (host: unknown) => {
    storedEvent().host = host;
};
const text = (value: unknown) => JSON.stringify(value) ?? "";
// Nothing of the host but name, handle and picture URL, and no raw record.
const expectNoHostSecrets = (value: unknown) => {
    const json = text(value);
    expect(json).not.toContain(HOST);
    expect(json).not.toContain(HOST_CIRCLE);
    expect(json).not.toContain(HOST_CITY);
    expect(json).not.toContain(HOST_BIO);
    expect(json).not.toContain("canary-host@example.invalid");
    expect(json).not.toContain("1 Canary Street");
    // The raw record: hostInvite.host / hostedBy (name, handle, picture) are allowed, this isn't.
    expect(json).not.toContain('"host":{"userDid"');
    expect(json).not.toContain('"invitedAt"');
    expect(json).not.toContain('"respondedAt"');
    expect(json).not.toContain('"userDid"');
    expect(json).not.toContain('"status":"pending"');
    expect(json).not.toContain('"status":"accepted"');
};
const expectNoHostAtAll = (value: unknown) => {
    expectNoHostSecrets(value);
    expect(text(value)).not.toContain(HOST_NAME);
    expect(text(value)).not.toContain(HOST_HANDLE);
};

beforeEach(() => {
    sessionDid = undefined;
    moderators.clear();
    moderators.add(OWNER);
    moderators.add(MANAGER);
    moderators.add(MANAGER_NO_FRIENDS);
    seed();
});

describe("what reaches whom (getEventAction)", () => {
    test("accepted host, signed out: hostedBy with only name, handle and picture URL", async () => {
        setStoredHost(acceptedHost());
        const event = await getEventAction("venue", EVENT_ID);
        expect(event?.hostedBy).toEqual({ name: HOST_NAME, handle: HOST_HANDLE, picture: { url: HOST_PICTURE } });
        expect(Object.keys(event!.hostedBy!).sort()).toEqual(["handle", "name", "picture"]);
        expect(Object.keys(event!.hostedBy!.picture!)).toEqual(["url"]);
        expect(event?.hostInvite).toBeUndefined();
        expect(event?.viewerIsHost).toBeUndefined();
        expect(Object.keys(event ?? {})).not.toContain("host");
        expectNoHostSecrets(event);
    });

    for (const [who, did] of [
        ["a stranger", STRANGER],
        ["a connection of the host", HOST_FRIEND],
        ["a manager", MANAGER],
        ["a platform admin", ADMIN],
    ] as const) {
        test(`accepted host, ${who}: hostedBy, and no raw host record`, async () => {
            setStoredHost(acceptedHost());
            sessionDid = did;
            const event = await getEventAction("venue", EVENT_ID);
            expect(event?.hostedBy?.name).toBe(HOST_NAME);
            expect(Object.keys(event ?? {})).not.toContain("host");
            expectNoHostSecrets(event);
        });
    }

    for (const [who, did] of [
        ["signed out", undefined],
        ["a stranger", STRANGER],
        ["a connection of the host", HOST_FRIEND],
    ] as const) {
        test(`pending invitation, ${who}: nothing about the host at all`, async () => {
            setStoredHost(pendingHost());
            sessionDid = did;
            const event = await getEventAction("venue", EVENT_ID);
            expect(event?.title).toBe("Sunday session");
            expect(event?.hostedBy).toBeUndefined();
            expect(event?.hostInvite).toBeUndefined();
            expectNoHostAtAll(event);
        });
    }

    test("pending invitation, the invited person: their invitation (forViewer), no raw record", async () => {
        setStoredHost(pendingHost());
        sessionDid = HOST;
        const event = await getEventAction("venue", EVENT_ID);
        expect(event?.hostInvite).toEqual({
            host: { name: HOST_NAME, handle: HOST_HANDLE, picture: { url: HOST_PICTURE } },
            forViewer: true,
        });
        expect(event?.hostedBy).toBeUndefined();
        expect(Object.keys(event ?? {})).not.toContain("host");
        // Their own DID is only there as the session's, never in the event.
        expectNoHostSecrets(event);
    });

    for (const [who, did] of [
        ["a manager", MANAGER],
        ["a platform admin", ADMIN],
    ] as const) {
        test(`pending invitation, ${who}: who was invited (not forViewer), never the raw record`, async () => {
            setStoredHost(pendingHost());
            sessionDid = did;
            const event = await getEventAction("venue", EVENT_ID);
            expect(event?.hostInvite?.forViewer).toBe(false);
            expect(event?.hostInvite?.host.name).toBe(HOST_NAME);
            expect(Object.keys(event ?? {})).not.toContain("host");
            expectNoHostSecrets(event);
        });
    }

    test("an accepted host whose profile was unpublished since: not shown", async () => {
        setStoredHost(acceptedHost());
        (fakeDb.col("Circles").docs.find((c: any) => c.did === HOST) as any).publishStatus = "unpublished";
        const event = await getEventAction("venue", EVENT_ID);
        expect(event?.hostedBy).toBeUndefined();
        expectNoHostAtAll(event);
    });

    test("no host: the event page data is exactly as before, signed out and as a manager", async () => {
        const { getPublicEventByIdForCircle, getEventById, shapeEventForViewer } = await import("@/lib/data/event");
        const { stripEventHost } = await import("@/lib/events/event-host-rules");
        // Signed out: what the public read gives (the code path before this change), minus the raw record.
        const before = stripEventHost((await getPublicEventByIdForCircle(VENUE_ID, EVENT_ID))!);
        expect(await getEventAction("venue", EVENT_ID)).toEqual(before);
        sessionDid = MANAGER;
        const managerBefore = await shapeEventForViewer((await getEventById(EVENT_ID, MANAGER))!, MANAGER);
        const managerNow = await getEventAction("venue", EVENT_ID);
        expect(managerNow).toEqual(managerBefore!);
        for (const key of ["hostedBy", "hostInvite", "viewerIsHost", "host"]) {
            expect(Object.keys(managerNow ?? {})).not.toContain(key);
        }
    });
});

describe("lists never carry the raw host record", () => {
    test("getEventsAction for a stranger, a manager and a platform admin", async () => {
        setStoredHost(acceptedHost());
        for (const did of [STRANGER, MANAGER, ADMIN]) {
            sessionDid = did;
            const { events } = await getEventsAction("venue");
            expect(events.map((e) => e.title)).toEqual(["Sunday session"]);
            expectNoHostSecrets(events);
        }
    });

    test("signed out list, the map and the list across circles", async () => {
        setStoredHost(acceptedHost());
        expectNoHostSecrets(await getPublicEventsByCircleId(VENUE_ID));
        for (const did of [undefined, STRANGER, MANAGER, ADMIN]) {
            expectNoHostSecrets(await getOpenEventsForMap(did as string));
            expectNoHostSecrets(await getOpenEventsForList(did as string));
        }
    });

    test("shapeEventsForViewer strips it for a platform admin and a manager too", async () => {
        const raw = [{ _id: EVENT_ID, ...baseEvent(), host: acceptedHost() }] as any[];
        for (const did of [ADMIN, MANAGER, OWNER, STRANGER, undefined]) {
            const shaped = await shapeEventsForViewer(raw, did);
            expect(shaped).toHaveLength(1);
            expect(Object.keys(shaped[0])).not.toContain("host");
            expectNoHostSecrets(shaped);
        }
    });
});

describe("the picker uses the signed-in person's own connections", () => {
    test("a manager gets their accepted connections (name, handle, picture), not the venue's, no DIDs", async () => {
        sessionDid = MANAGER;
        const { candidates, message } = await getEventHostCandidatesAction("venue", EVENT_ID);
        expect(message).toBeUndefined();
        expect(candidates.map((c) => c.handle)).toEqual([HOST_HANDLE, "hidden-friend", "other-friend"]);
        expect(candidates.map((c) => c.handle)).not.toContain("venue-friend");
        for (const candidate of candidates) {
            expect(Object.keys(candidate).every((k) => ["name", "handle", "picture"].includes(k))).toBe(true);
        }
        expect(text(candidates)).not.toContain("did:test:");
        expectNoHostSecrets(candidates);
    });

    test("a manager with no connections is told so in plain words", async () => {
        sessionDid = MANAGER_NO_FRIENDS;
        expect(await getEventHostCandidatesAction("venue", EVENT_ID)).toEqual({
            candidates: [],
            message: HOST_NO_CONNECTIONS,
        });
        expect(HOST_NO_CONNECTIONS).toBe(
            "You have no connections yet. You can only add someone you're connected with as host.",
        );
    });

    test("a non-manager gets nothing", async () => {
        sessionDid = STRANGER;
        const { candidates } = await getEventHostCandidatesAction("venue", EVENT_ID);
        expect(candidates).toEqual([]);
    });
});

describe("adding a host", () => {
    test("a manager adds their connection: pending, and a notification from the venue naming no admin", async () => {
        sessionDid = MANAGER;
        expect(await addEventHostAction("venue", EVENT_ID, HOST_HANDLE)).toEqual({
            success: true,
            message: "Invitation sent",
        });
        expect(hostFields(storedEvent().host)).toEqual({ userDid: HOST, circleId: HOST_CIRCLE, status: "pending" });

        const notices = fakeDb.col("Notifications").docs as any[];
        expect(notices).toHaveLength(1);
        const [notice] = notices;
        expect(notice.userId).toBe(HOST);
        expect(notice.type).toBe("event_host_invited");
        expect(notice.content.circle.handle).toBe("venue");
        expect(notice.content.circle.name).toBe("The Secret Lounge");
        expect(notice.content.eventId).toBe(EVENT_ID);
        expect(notice.content.body).toBe("The Secret Lounge invited you to host Sunday session");
        expect(notice.content.user).toBeUndefined();
        expect(notice.actorDid).toBeUndefined();
        expect(text(notice)).not.toContain(MANAGER);
        expect(text(notice)).not.toContain("Manager Person");
    });

    test("someone connected only to the venue's account is refused, even acting for the venue", async () => {
        sessionDid = MANAGER;
        expect(await addEventHostAction("venue", EVENT_ID, "venue-friend")).toEqual({
            success: false,
            message: HOST_NOT_A_CONNECTION,
        });
        expect(storedEvent().host).toBeUndefined();
    });

    test("a pending (not accepted) connection, the manager themselves and a venue circle are refused", async () => {
        sessionDid = MANAGER;
        fakeDb.col("Circles").docs.push(person("64e7000000000000000000c1", STRANGER, "stranger", "Stranger"));
        for (const handle of ["stranger", "manager", "venue", "no-such-handle", ""]) {
            expect((await addEventHostAction("venue", EVENT_ID, handle)).message).toBe(HOST_NOT_A_CONNECTION);
        }
        expect(storedEvent().host).toBeUndefined();
    });

    test("an unpublished profile is refused with a clear message", async () => {
        sessionDid = MANAGER;
        expect(await addEventHostAction("venue", EVENT_ID, "hidden-friend")).toEqual({
            success: false,
            message: HOST_PROFILE_NOT_PUBLISHED,
        });
        expect(HOST_PROFILE_NOT_PUBLISHED).toContain("profile isn't published");
        expect(storedEvent().host).toBeUndefined();
        expect(fakeDb.col("Notifications").docs).toHaveLength(0);
    });

    test("a non-manager can't add a host", async () => {
        for (const did of [STRANGER, HOST, undefined]) {
            sessionDid = did;
            expect((await addEventHostAction("venue", EVENT_ID, HOST_HANDLE)).success).toBe(false);
        }
        expect(storedEvent().host).toBeUndefined();
    });

    test("one host only: a second add is refused while one is pending or accepted", async () => {
        sessionDid = MANAGER;
        expect((await addEventHostAction("venue", EVENT_ID, HOST_HANDLE)).success).toBe(true);
        expect(await addEventHostAction("venue", EVENT_ID, "other-friend")).toEqual({
            success: false,
            message: HOST_ALREADY_SET,
        });
        setStoredHost(acceptedHost());
        expect((await addEventHostAction("venue", EVENT_ID, "other-friend")).message).toBe(HOST_ALREADY_SET);
        expect(storedEvent().host.userDid).toBe(HOST);
    });

    test("drafts, repeating, private and restricted-audience events are refused", async () => {
        sessionDid = MANAGER;
        const cases: [Record<string, unknown>, string][] = [
            [{ stage: "draft" }, HOST_NOT_OPEN],
            [{ stage: "cancelled" }, HOST_NOT_OPEN],
            [{ recurrence: { frequency: "weekly", interval: 1 } }, HOST_REPEATING],
            [{ visibility: "private" }, HOST_NOT_PUBLIC],
            [{ userGroups: ["crew"] }, HOST_NOT_PUBLIC],
        ];
        for (const [extra, message] of cases) {
            seed(extra);
            expect(await addEventHostAction("venue", EVENT_ID, HOST_HANDLE)).toEqual({ success: false, message });
            expect(storedEvent().host).toBeUndefined();
        }
    });
});

describe(`the ${HOST_WINDOW_DAYS}-day window after the event ends`, () => {
    test("is the review window (30 days)", () => {
        expect(HOST_WINDOW_DAYS).toBe(30);
    });

    test("a host can be invited and can accept 29 days after the end", async () => {
        seed({ startAt: at(-29.2), endAt: at(-29) });
        sessionDid = MANAGER;
        expect((await addEventHostAction("venue", EVENT_ID, HOST_HANDLE)).success).toBe(true);
        sessionDid = HOST;
        expect((await respondEventHostAction("venue", EVENT_ID, true)).success).toBe(true);
        expect(storedEvent().host.status).toBe("accepted");
    });

    test("inviting is refused 31 days after the end", async () => {
        seed({ startAt: at(-31.2), endAt: at(-31) });
        sessionDid = MANAGER;
        expect(await addEventHostAction("venue", EVENT_ID, HOST_HANDLE)).toEqual({
            success: false,
            message: HOST_WINDOW_CLOSED,
        });
        expect(storedEvent().host).toBeUndefined();
    });

    test("accepting is refused once the window has closed, and the invitation stays unaccepted", async () => {
        seed({ startAt: at(-31.2), endAt: at(-31), host: pendingHost() });
        sessionDid = HOST;
        expect(await respondEventHostAction("venue", EVENT_ID, true)).toEqual({
            success: false,
            message: HOST_WINDOW_CLOSED,
        });
        expect(storedEvent().host.status).toBe("pending");
    });

    test("removing a host is allowed after the window", async () => {
        seed({ startAt: at(-60.2), endAt: at(-60), host: acceptedHost() });
        sessionDid = MANAGER;
        expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(true);
        expect(storedEvent().host).toBeUndefined();
    });
});

describe("accepting and declining", () => {
    test("the invited person accepts; then the event shows Hosted by for everyone", async () => {
        setStoredHost(pendingHost());
        sessionDid = HOST;
        expect(await respondEventHostAction("venue", EVENT_ID, true)).toEqual({
            success: true,
            message: "You're now the host",
        });
        expect(hostFields(storedEvent().host)).toEqual({ userDid: HOST, circleId: HOST_CIRCLE, status: "accepted" });
        expect((await getEventAction("venue", EVENT_ID))?.viewerIsHost).toBe(true);
        sessionDid = undefined;
        expect((await getEventAction("venue", EVENT_ID))?.hostedBy?.name).toBe(HOST_NAME);
    });

    test("declining removes the invitation", async () => {
        setStoredHost(pendingHost());
        sessionDid = HOST;
        expect((await respondEventHostAction("venue", EVENT_ID, false)).success).toBe(true);
        expect(storedEvent().host).toBeUndefined();
    });

    test("nobody else can accept or decline: not a manager, a stranger or another connection", async () => {
        for (const did of [MANAGER, OWNER, STRANGER, OTHER, ADMIN]) {
            setStoredHost(pendingHost());
            sessionDid = did;
            for (const accept of [true, false]) {
                expect(await respondEventHostAction("venue", EVENT_ID, accept)).toEqual({
                    success: false,
                    message: HOST_INVITATION_GONE,
                });
            }
            expect(hostFields(storedEvent().host)).toEqual({ userDid: HOST, circleId: HOST_CIRCLE, status: "pending" });
        }
    });

    test("an invitation withdrawn before Accept can't be accepted", async () => {
        setStoredHost(pendingHost());
        sessionDid = MANAGER;
        expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(true);
        sessionDid = HOST;
        expect(await respondEventHostAction("venue", EVENT_ID, true)).toEqual({
            success: false,
            message: HOST_INVITATION_GONE,
        });
        expect(storedEvent().host).toBeUndefined();
    });

    test("an invitation moved to someone else before Accept can't be accepted by the first person", async () => {
        setStoredHost(pendingHost());
        sessionDid = MANAGER;
        await removeEventHostAction("venue", EVENT_ID);
        expect((await addEventHostAction("venue", EVENT_ID, "other-friend")).success).toBe(true);
        sessionDid = HOST;
        expect((await respondEventHostAction("venue", EVENT_ID, true)).message).toBe(HOST_INVITATION_GONE);
        expect(hostFields(storedEvent().host)).toEqual({ userDid: OTHER, circleId: OTHER_CIRCLE, status: "pending" });
    });

    // The check that counts is in the write itself: the invitation changes after Accept has read the
    // event (still pending for this person) and before it saves.
    const changeJustBeforeTheWrite = (change: () => void) => {
        const events = fakeDb.col("Events");
        const updateOne = (events as any).updateOne;
        (events as any).updateOne = (filter: any, update: any, options?: any) => {
            if (filter?.["host.userDid"] !== undefined) change();
            return updateOne(filter, update, options);
        };
    };

    test("withdrawn just before Accept saves: refused, nothing accepted", async () => {
        setStoredHost(pendingHost());
        changeJustBeforeTheWrite(() => setStoredHost(undefined));
        sessionDid = HOST;
        expect(await respondEventHostAction("venue", EVENT_ID, true)).toEqual({
            success: false,
            message: HOST_INVITATION_GONE,
        });
        expect(storedEvent().host).toBeUndefined();
    });

    test("moved to someone else just before Accept saves: refused, the other invitation untouched", async () => {
        setStoredHost(pendingHost());
        changeJustBeforeTheWrite(() => setStoredHost(pendingHost(OTHER, OTHER_CIRCLE)));
        sessionDid = HOST;
        expect(await respondEventHostAction("venue", EVENT_ID, true)).toEqual({
            success: false,
            message: HOST_INVITATION_GONE,
        });
        expect(hostFields(storedEvent().host)).toEqual({ userDid: OTHER, circleId: OTHER_CIRCLE, status: "pending" });
        expect(storedEvent().host.respondedAt).toBeUndefined();
    });

    test("accepting with a profile unpublished since the invitation is refused with a clear message", async () => {
        setStoredHost(pendingHost());
        (fakeDb.col("Circles").docs.find((c: any) => c.did === HOST) as any).publishStatus = "unpublished";
        sessionDid = HOST;
        expect(await respondEventHostAction("venue", EVENT_ID, true)).toEqual({
            success: false,
            message: HOST_PROFILE_NOT_PUBLISHED,
        });
        expect(storedEvent().host.status).toBe("pending");
    });
});

describe("removing a host", () => {
    test("the host removes themselves", async () => {
        setStoredHost(acceptedHost());
        sessionDid = HOST;
        expect(await removeEventHostAction("venue", EVENT_ID)).toEqual({ success: true, message: "Host removed" });
        expect(storedEvent().host).toBeUndefined();
    });

    test("a manager removes the host or withdraws the invitation", async () => {
        for (const host of [acceptedHost(), pendingHost()]) {
            setStoredHost(host);
            sessionDid = MANAGER;
            expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(true);
            expect(storedEvent().host).toBeUndefined();
        }
    });

    test("nobody else can remove the host", async () => {
        setStoredHost(acceptedHost());
        for (const did of [STRANGER, OTHER, HOST_FRIEND, undefined]) {
            sessionDid = did;
            expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(false);
        }
        expect(storedEvent().host.userDid).toBe(HOST);
    });
});

describe("being host gives no permissions", () => {
    test("no managing, no guests, no private notes, no author", async () => {
        setStoredHost(acceptedHost());
        const event = { ...baseEvent(), _id: EVENT_ID } as any;
        expect(await canManageEvent(event, HOST)).toBe(false);
        expect(await canSeeEventGuests(event, HOST)).toBe(false);
        sessionDid = HOST;
        const seen = await getEventAction("venue", EVENT_ID);
        expect(seen?.viewerIsHost).toBe(true);
        expect(text(seen)).not.toContain(GUEST_NOTE);
        expect(text(seen)).not.toContain(PRIVATE_NOTE);
        expect(Object.keys(seen ?? {})).not.toContain("createdBy");
        expect(Object.keys(seen ?? {})).not.toContain("author");
        // Can't add or change the host either.
        expect((await addEventHostAction("venue", EVENT_ID, "other-friend")).success).toBe(false);
        expect((await getEventHostCandidatesAction("venue", EVENT_ID)).candidates).toEqual([]);
    });
});

describe("editing and creating events", () => {
    const form = (fields: Record<string, string> = {}) => {
        const fd = new FormData();
        const base: Record<string, string> = {
            title: "Sunday session (edited)",
            description: "Live music",
            startAt: at(1).toISOString(),
            endAt: at(1.2).toISOString(),
            visibility: "public",
            location: JSON.stringify({ precision: 2, city: "Cape Town", lngLat: { lng: 18.4, lat: -33.9 } }),
            peerifyEventMetadata: JSON.stringify({ locationDisclosure: "public" }),
            isVirtual: "false",
            isHybrid: "false",
            allDay: "false",
        };
        for (const [k, v] of Object.entries({ ...base, ...fields })) fd.set(k, v);
        return fd;
    };

    test("editing and saving an event keeps its host (accepted or pending)", async () => {
        for (const host of [acceptedHost(), pendingHost()]) {
            seed({ host });
            sessionDid = OWNER;
            const result = await updateEventAction("venue", EVENT_ID, form());
            expect(result.success).toBe(true);
            expect(storedEvent().title).toBe("Sunday session (edited)");
            expect(storedEvent().host).toEqual(host);
        }
    });

    test("a host sent in the edit form is ignored", async () => {
        seed({ host: acceptedHost() });
        sessionDid = OWNER;
        const crafted = form({ host: JSON.stringify(pendingHost(OTHER, OTHER_CIRCLE)) });
        expect((await updateEventAction("venue", EVENT_ID, crafted)).success).toBe(true);
        expect(hostFields(storedEvent().host)).toEqual({ userDid: HOST, circleId: HOST_CIRCLE, status: "accepted" });
    });

    // There is no "duplicate event" feature: a new event is only made by createEventAction, which
    // builds the event from named form fields. A host sent with it is never stored.
    test("a new event never takes a host from the form", async () => {
        sessionDid = OWNER;
        const crafted = form({ title: "Copy of Sunday session", host: JSON.stringify(acceptedHost()) });
        const result = await createEventAction("venue", crafted);
        expect(result.success).toBe(true);
        const created = (fakeDb.col("Events").docs as any[]).find((e) => e.title === "Copy of Sunday session");
        expect(created).not.toBeUndefined();
        expect("host" in created).toBe(false);
    });
});

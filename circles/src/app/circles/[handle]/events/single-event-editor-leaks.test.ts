// Run: IS_BUILD=true bun test "src/app/circles/[handle]/events/single-event-editor-leaks.test.ts"
// Edit access given on a single event (2026-12-26). An added artist's admins with edit access
// (artistAdminCircleIds) may edit that one event, but never receive:
// - who made it: the creator's DID, name, handle or picture (createdBy, author);
// - who is invited: invitee DIDs (the event's invitations, the invited list, the invite response);
// - the venue's member list (the invite picker and its search).
// Checked on every route that gives them event data: the event page and edit form (getEventAction),
// lists, the comments action, the invite picker and search, the invited list, inviting, the guest
// details, and saving the edit form. Saving the trimmed form must not erase or change what was
// hidden: creator, invitations, host and artist access. Someone who also runs the venue (moderator
// or admin) or made the event keeps the full view.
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
        if (feature === features.feed.comment) return !!did;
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
    getEventsAction,
    updateEventAction,
    getCircleMembersAction,
    searchEligibleUsersAction,
    inviteUsersToEventAction,
    getInvitedUsersAction,
    getEventGuestDetailsAction,
    getEventWithCommentsAction,
} = await import("./actions");

const VENUE_ID = "64e800000000000000000001";
const ARTIST_ID = "64e800000000000000000002";
const EVENT_ID = "64e8000000000000000000e1";

const OWNER = "did:test:canary-owner"; // made the event, runs the venue
const OWNER_NAME = "Olga Canary-Owner";
const OWNER_HANDLE = "olga-canary-owner";
const OWNER_PICTURE = "https://storage.example.invalid/olga-canary-owner.jpg";
const MANAGER = "did:test:manager"; // a venue moderator
const ARTIST_ADMIN = "did:test:artist-admin"; // admin of the added artist, edit access on this event
const ARTIST_ADMIN_MOD = "did:test:artist-admin-mod"; // the same, and a venue moderator
const ARTIST_ADMIN_VENUE_ADMIN = "did:test:artist-admin-venue-admin"; // the same, and a venue admin
const FRIEND = "did:test:artist-friend"; // an accepted connection of every artist admin
const FRIEND_INVITED = "did:test:artist-friend-invited"; // a connection already invited by the venue
const VENUE_MEMBER = "did:test:canary-venue-member"; // follows the venue, no connection to the artist
const VENUE_MEMBER_NAME = "Vera Canary-Member";
const INVITEE = "did:test:canary-invitee"; // invited by the venue

const GUEST_NOTE = "canary-guest-note-door-1234";
const PRIVATE_NOTE = "canary-private-location-note";
const DAY = 86_400_000;
const at = (days: number) => new Date(Date.now() + days * DAY);

const storedHost = { userDid: "did:test:some-host", circleId: "64e8000000000000000000a9", status: "accepted" };

const baseEvent = () => ({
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
    invitations: [INVITEE],
    metadata: { peerify: { locationDisclosure: "public", guestNote: GUEST_NOTE, privateLocationNote: PRIVATE_NOTE } },
});

const person = (did: string, handle: string, name: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    handle,
    name,
    circleType: "user",
    picture: { url: `https://storage.example.invalid/${handle}.jpg` },
    ...extra,
});

const ARTIST_ADMINS = [ARTIST_ADMIN, ARTIST_ADMIN_MOD, ARTIST_ADMIN_VENUE_ADMIN];

const seed = () => {
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(VENUE_ID),
                did: "did:test:venue",
                handle: "venue",
                name: "The Secret Lounge",
                circleType: "circle",
                publishStatus: "published",
            },
            {
                _id: new ObjectId(ARTIST_ID),
                did: "did:test:artist",
                handle: "artist",
                name: "The Band",
                circleType: "circle",
                publishStatus: "published",
            },
            person(OWNER, OWNER_HANDLE, OWNER_NAME, { picture: { url: OWNER_PICTURE } }),
            person(MANAGER, "manager", "Manager Person"),
            person(ARTIST_ADMIN, "artist-admin", "Artist Admin"),
            person(ARTIST_ADMIN_MOD, "artist-admin-mod", "Artist Admin Mod"),
            person(ARTIST_ADMIN_VENUE_ADMIN, "artist-admin-venue-admin", "Artist Admin Venue Admin"),
            person(FRIEND, "artist-friend", "Artist Friend"),
            person(FRIEND_INVITED, "artist-friend-invited", "Artist Friend Invited"),
            person(VENUE_MEMBER, "vera-canary-member", VENUE_MEMBER_NAME),
            person(INVITEE, "canary-invitee", "Ivan Canary-Invitee"),
        ],
        Members: [
            { userDid: OWNER, circleId: VENUE_ID, userGroups: ["admins", "moderators", "members"] },
            { userDid: VENUE_MEMBER, circleId: VENUE_ID, userGroups: ["members"] },
            { userDid: ARTIST_ADMIN_VENUE_ADMIN, circleId: VENUE_ID, userGroups: ["admins", "members"] },
            ...ARTIST_ADMINS.map((did) => ({ userDid: did, circleId: ARTIST_ID, userGroups: ["admins", "members"] })),
        ],
        UserRelationships: [
            ...ARTIST_ADMINS.flatMap((did) => [
                { fromDid: did, toDid: FRIEND, connectStatus: "accepted" },
                { fromDid: did, toDid: FRIEND_INVITED, connectStatus: "accepted" },
            ]),
            { fromDid: MANAGER, toDid: VENUE_MEMBER, connectStatus: "accepted" },
        ],
        Events: [{ _id: new ObjectId(EVENT_ID), ...baseEvent(), host: storedHost }],
        EventInvitations: [
            { eventId: EVENT_ID, circleId: VENUE_ID, userDid: INVITEE, status: "pending" },
            { eventId: EVENT_ID, circleId: VENUE_ID, userDid: FRIEND_INVITED, status: "pending" },
        ],
        Notifications: [],
        Feeds: [],
        Posts: [],
    });
    // The event aggregates' output: the event as stored, with its creator (author) looked up and the raw
    // host record in it (the worst case).
    fakeDb.setAggregateResult(
        "Events",
        [
            {
                _id: new ObjectId(EVENT_ID),
                ...baseEvent(),
                host: storedHost,
                author: { _id: "64e8000000000000000000b1", did: OWNER, name: OWNER_NAME, handle: OWNER_HANDLE, picture: { url: OWNER_PICTURE } },
                circle: { _id: VENUE_ID, name: "The Secret Lounge", handle: "venue" },
            },
        ],
        { applyLeadingMatch: true },
    );
    // getMembers: the venue's members (the follower rows of the invite picker).
    fakeDb.setAggregateResult(
        "Members",
        [
            { userDid: OWNER, circleId: VENUE_ID, userGroups: ["admins", "moderators", "members"] },
            { userDid: VENUE_MEMBER, circleId: VENUE_ID, userGroups: ["members"] },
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
};

const storedEvent = () => fakeDb.col("Events").docs[0] as any;
const text = (value: unknown) => JSON.stringify(value) ?? "";

// Nothing of who made the event, who is invited or who the venue's members are.
const expectNothingHidden = (value: unknown) => {
    const json = text(value);
    for (const secret of [OWNER, OWNER_NAME, OWNER_HANDLE, OWNER_PICTURE, INVITEE, VENUE_MEMBER, VENUE_MEMBER_NAME]) {
        expect(json).not.toContain(secret);
    }
    expect(json).not.toContain('"createdBy"');
    expect(json).not.toContain('"author"');
    expect(json).not.toContain('"invitations"');
    expect(json).not.toContain('"host":{');
    expect(json).not.toContain(storedHost.userDid);
};

// What the edit form sends back, built from what the viewer was given (event-form.tsx's fields).
const formFrom = (event: any) => {
    const fd = new FormData();
    const fields: Record<string, string> = {
        title: `${event.title} (edited)`,
        description: event.description,
        startAt: new Date(event.startAt).toISOString(),
        endAt: new Date(event.endAt).toISOString(),
        visibility: event.visibility,
        location: JSON.stringify({ precision: 2, city: "Cape Town", lngLat: { lng: 18.4, lat: -33.9 } }),
        peerifyEventMetadata: JSON.stringify(event.metadata?.peerify ?? {}),
        isVirtual: "false",
        isHybrid: "false",
        allDay: "false",
    };
    for (const [k, v] of Object.entries(fields)) fd.set(k, v);
    for (const group of event.userGroups ?? []) fd.append("userGroups", group);
    return fd;
};

beforeEach(() => {
    sessionDid = undefined;
    moderators.clear();
    moderators.add(OWNER);
    moderators.add(MANAGER);
    moderators.add(ARTIST_ADMIN_MOD);
    seed();
});

describe("an added artist's admin with edit access (this event only)", () => {
    test("event page and edit form: what they edit, but not who made it or who is invited", async () => {
        sessionDid = ARTIST_ADMIN;
        const event = (await getEventAction("venue", EVENT_ID)) as any;
        expect(event?.title).toBe("Sunday session");
        // What the edit form needs is all there.
        expect(event.metadata.peerify.guestNote).toBe(GUEST_NOTE);
        expect(event.metadata.peerify.privateLocationNote).toBe(PRIVATE_NOTE);
        expect(event.userGroups).toEqual(["everyone"]);
        expect(event.artistAdminCircleIds).toEqual([ARTIST_ID]);
        for (const key of ["createdBy", "author", "invitations", "host"]) expect(Object.keys(event)).not.toContain(key);
        expectNothingHidden(event);
    });

    test("lists and the comments action: the same trimmed event", async () => {
        sessionDid = ARTIST_ADMIN;
        const { events } = await getEventsAction("venue");
        expect(events.length).toBe(1);
        expect((events[0] as any).metadata.peerify.guestNote).toBe(GUEST_NOTE);
        expectNothingHidden(events);
        const withComments = await getEventWithCommentsAction(EVENT_ID);
        expect(withComments.title).toBe("Sunday session");
        expectNothingHidden(withComments);
    });

    test("guest details: the guest note, and nobody's identity", async () => {
        sessionDid = ARTIST_ADMIN;
        const details = await getEventGuestDetailsAction("venue", EVENT_ID);
        expect(details.guestNote).toBe(GUEST_NOTE);
        expectNothingHidden(details);
    });

    test("invite picker and search: only their own connections, never the venue's members", async () => {
        sessionDid = ARTIST_ADMIN;
        const { members } = await getCircleMembersAction("venue", EVENT_ID);
        expect(members.map((m) => m.did).sort()).toEqual([FRIEND, FRIEND_INVITED].sort());
        expectNothingHidden(members);
        for (const query of ["", "vera", "canary", "olga", "friend"]) {
            const { circles } = await searchEligibleUsersAction("venue", query, 10, EVENT_ID);
            expectNothingHidden(circles);
            for (const found of circles) expect([FRIEND, FRIEND_INVITED]).toContain(found.did!);
        }
        expect((await searchEligibleUsersAction("venue", "friend", 10, EVENT_ID)).circles.length).toBe(2);
    });

    test("invited list: a count only, never who", async () => {
        sessionDid = ARTIST_ADMIN;
        const result = await getInvitedUsersAction("venue", EVENT_ID);
        expect(result).toEqual({ users: [], count: 2 });
    });

    test("inviting: the server refuses anyone who isn't their own connection", async () => {
        sessionDid = ARTIST_ADMIN;
        const result = await inviteUsersToEventAction("venue", EVENT_ID, [FRIEND, VENUE_MEMBER, OWNER]);
        expect(result.success).toBe(true);
        expect(result.invitation?.invitedDids).toEqual([FRIEND]);
        expect(result.invitation?.skippedDids.sort()).toEqual([OWNER, VENUE_MEMBER].sort());
        expect(result.invitation?.skippedReason).toBe("not_connected");
        const invited = (fakeDb.col("EventInvitations").docs as any[]).map((inv) => inv.userDid).sort();
        expect(invited).toEqual([FRIEND, FRIEND_INVITED, INVITEE].sort());
    });

    test("inviting a connection already invited by the venue doesn't say so, and sends nothing twice", async () => {
        sessionDid = ARTIST_ADMIN;
        const result = await inviteUsersToEventAction("venue", EVENT_ID, [FRIEND_INVITED]);
        expect(result.success).toBe(true);
        expect(result.invitation).toEqual({
            invitedDids: [FRIEND_INVITED],
            alreadyInvitedDids: [],
            skippedDids: [],
            skippedReason: "no_event_access",
        });
        const rows = (fakeDb.col("EventInvitations").docs as any[]).filter((inv) => inv.userDid === FRIEND_INVITED);
        expect(rows.length).toBe(1);
        expect(fakeDb.col("Notifications").docs.length).toBe(0);
    });

    test("no notification they get names the creator", async () => {
        sessionDid = ARTIST_ADMIN;
        await inviteUsersToEventAction("venue", EVENT_ID, [FRIEND]);
        // The invitation goes to the invited friend, from the artist admin; nothing names the creator.
        const sent = fakeDb.col("Notifications").docs as any[];
        expect(sent.length).toBe(1);
        expectNothingHidden(sent);
    });

    test("saving the trimmed edit form erases and changes nothing that was hidden", async () => {
        sessionDid = ARTIST_ADMIN;
        const before = structuredClone(storedEvent());
        const invitationsBefore = structuredClone(fakeDb.col("EventInvitations").docs);
        const given = await getEventAction("venue", EVENT_ID);
        const result = await updateEventAction("venue", EVENT_ID, formFrom(given));
        expect(result.success).toBe(true);
        const after = storedEvent();
        expect(after.title).toBe("Sunday session (edited)");
        expect(after.createdBy).toBe(before.createdBy);
        expect(after.invitations).toEqual(before.invitations);
        expect(after.host).toEqual(before.host);
        expect(after.artistAdminCircleIds).toEqual(before.artistAdminCircleIds);
        expect(after.additionalArtistCircleIds).toEqual(before.additionalArtistCircleIds);
        expect(after.userGroups).toEqual(before.userGroups);
        expect(after.metadata.peerify.guestNote).toBe(GUEST_NOTE);
        expect(after.metadata.peerify.privateLocationNote).toBe(PRIVATE_NOTE);
        expect(fakeDb.col("EventInvitations").docs).toEqual(invitationsBefore);
    });
});

describe("who keeps the full view", () => {
    for (const [who, did] of [
        ["the creator", OWNER],
        ["a venue moderator", MANAGER],
        ["an artist admin who is also a venue moderator", ARTIST_ADMIN_MOD],
        ["an artist admin who is also a venue admin", ARTIST_ADMIN_VENUE_ADMIN],
    ] as const) {
        test(`${who}: creator and invitations, the invited list, the venue's members in the picker`, async () => {
            sessionDid = did;
            const event = (await getEventAction("venue", EVENT_ID)) as any;
            expect(event.createdBy).toBe(OWNER);
            expect(event.author.name).toBe(OWNER_NAME);
            expect(event.invitations).toEqual([INVITEE]);
            const invited = await getInvitedUsersAction("venue", EVENT_ID);
            expect(invited.count).toBeUndefined();
            expect(invited.users.map((u) => u.did).sort()).toEqual([FRIEND_INVITED, INVITEE].sort());
            const { members } = await getCircleMembersAction("venue", EVENT_ID);
            expect(members.map((m) => m.did)).toContain(VENUE_MEMBER);
        });
    }

    test("a venue moderator can still invite the venue's members", async () => {
        sessionDid = MANAGER;
        const result = await inviteUsersToEventAction("venue", EVENT_ID, [VENUE_MEMBER]);
        expect(result.invitation?.invitedDids).toEqual([VENUE_MEMBER]);
    });
});

describe("no edit access", () => {
    test("someone else gets the public event, no picker and only their own invitation", async () => {
        sessionDid = FRIEND;
        const event = await getEventAction("venue", EVENT_ID);
        expect(text(event)).not.toContain(GUEST_NOTE);
        expectNothingHidden(event);
        expect((await getCircleMembersAction("venue", EVENT_ID)).members).toEqual([]);
        expect((await inviteUsersToEventAction("venue", EVENT_ID, [VENUE_MEMBER])).success).toBe(false);
        expect(await getInvitedUsersAction("venue", EVENT_ID)).toEqual({ users: [] });
    });
});

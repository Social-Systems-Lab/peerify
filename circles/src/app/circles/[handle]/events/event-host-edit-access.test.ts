// Run: IS_BUILD=true bun test "src/app/circles/[handle]/events/event-host-edit-access.test.ts"
// Event host, edit access (2026-12-26). The venue side (creator, platform admin, venue moderator or
// admin) may give the accepted host edit access to this one event: the rights an added artist's admins
// have (edit, address and guest note, invite), with the same trimmed view (no creator, no invitees, no
// venue members). Checked here:
// - off by default, also after a new invitation;
// - pending, declined and removed hosts have no access (erased hosts: account-erasure.test.ts);
// - no access to the venue's other events or settings;
// - whatever the artist rule allows, the host can't grant or change edit access, add or replace a
//   host, move the event or read host feedback, nor see guests, cancel or delete; each refused on the
//   server. They can still remove themselves, which ends the access;
// - a stranger, an added artist's admin or the host can't switch it on; the switch only saves while
//   the same person is still the accepted host;
// - saving the trimmed edit form erases nothing hidden; a save after the access ended is refused;
// - the raw host record still reaches no browser.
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

const {
    getEventAction,
    getEventsAction,
    updateEventAction,
    deleteEventAction,
    changeEventHostAction,
    changeEventStageAction,
    addArtistToEvent,
    setArtistAdminStatus,
    getEventGuestsAction,
    getEventGuestDetailsAction,
    confirmEventGuestAction,
    markEventGuestAttendanceAction,
    getCircleMembersAction,
    searchEligibleUsersAction,
    inviteUsersToEventAction,
    getInvitedUsersAction,
    getEventHostChangeRequestsForCircleAction,
} = await import("./actions");
const {
    addEventHostAction,
    respondEventHostAction,
    removeEventHostAction,
    setEventHostEditAccessAction,
} = await import("./host-actions");
const { getHostFeedbackForEventAction } = await import("./review-actions");
const { canManageEvent } = await import("@/lib/data/event");

const VENUE_ID = "64e900000000000000000001";
const OTHER_VENUE_ID = "64e900000000000000000002";
const ARTIST_ID = "64e900000000000000000003";
const EVENT_ID = "64e9000000000000000000e1";
const OTHER_EVENT_ID = "64e9000000000000000000e2"; // another event of the same venue, no host

const OWNER = "did:test:canary-owner"; // made both events, runs the venue
const OWNER_NAME = "Olga Canary-Owner";
const MANAGER = "did:test:manager"; // a venue moderator
const ADMIN = "did:test:platform-admin";
const STRANGER = "did:test:stranger";
const ARTIST_ADMIN = "did:test:artist-admin"; // admin of an added artist with edit access
const HOST = "did:test:hanna-host";
const HOST_CIRCLE = "64e9000000000000000000a1";
const HOST_HANDLE = "hanna-host";
const OTHER = "did:test:other-person"; // a second connection of the manager
const OTHER_CIRCLE = "64e9000000000000000000a2";
const HOST_FRIEND = "did:test:host-friend"; // an accepted connection of the host
const VENUE_MEMBER = "did:test:canary-venue-member";
const VENUE_MEMBER_NAME = "Vera Canary-Member";
const INVITEE = "did:test:canary-invitee";
const GUEST = "did:test:guest";

const GUEST_NOTE = "canary-guest-note-door-1234";
const PRIVATE_NOTE = "canary-private-location-note";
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

const baseEvent = (id: string) => ({
    _id: new ObjectId(id),
    circleId: VENUE_ID,
    title: id === EVENT_ID ? "Sunday session" : "Monday session",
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
    guestConfirmations: [],
    metadata: { peerify: { locationDisclosure: "public", guestNote: GUEST_NOTE, privateLocationNote: PRIVATE_NOTE } },
});

const person = (did: string, handle: string, name: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    handle,
    name,
    circleType: "user",
    publishStatus: "published",
    picture: { url: `https://storage.example.invalid/${handle}.jpg` },
    ...extra,
});

// The aggregates always carry a raw host record (with edit access) and the creator: the worst case.
const RAW_HOST_IN_AGGREGATE = acceptedHost(true);

const seed = (host?: Host) => {
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(VENUE_ID), did: "did:test:venue", handle: "venue", name: "The Secret Lounge", circleType: "circle", publishStatus: "published" },
            { _id: new ObjectId(OTHER_VENUE_ID), did: "did:test:other-venue", handle: "other-venue", name: "Elsewhere", circleType: "circle", publishStatus: "published" },
            { _id: new ObjectId(ARTIST_ID), did: "did:test:artist", handle: "artist", name: "The Band", circleType: "circle", publishStatus: "published" },
            person(OWNER, "olga-canary-owner", OWNER_NAME),
            person(MANAGER, "manager", "Manager Person"),
            person(ADMIN, "admin", "Platform Admin", { isAdmin: true }),
            person(STRANGER, "stranger", "Stranger"),
            person(ARTIST_ADMIN, "artist-admin", "Artist Admin"),
            { ...person(HOST, HOST_HANDLE, "Hanna Host"), _id: new ObjectId(HOST_CIRCLE) },
            { ...person(OTHER, "other-person", "Other Person"), _id: new ObjectId(OTHER_CIRCLE) },
            person(HOST_FRIEND, "host-friend", "Host Friend"),
            person(VENUE_MEMBER, "vera-canary-member", VENUE_MEMBER_NAME),
            person(INVITEE, "canary-invitee", "Ivan Canary-Invitee"),
            person(GUEST, "guest", "Guest"),
        ],
        Members: [
            { userDid: OWNER, circleId: VENUE_ID, userGroups: ["admins", "moderators", "members"] },
            { userDid: VENUE_MEMBER, circleId: VENUE_ID, userGroups: ["members"] },
            { userDid: ARTIST_ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
        ],
        UserRelationships: [
            { fromDid: MANAGER, toDid: HOST, connectStatus: "accepted" },
            { fromDid: MANAGER, toDid: OTHER, connectStatus: "accepted" },
            { fromDid: HOST, toDid: HOST_FRIEND, connectStatus: "accepted" },
        ],
        Events: [
            { ...baseEvent(EVENT_ID), ...(host ? { host } : {}) },
            baseEvent(OTHER_EVENT_ID),
        ],
        EventInvitations: [
            { eventId: EVENT_ID, circleId: VENUE_ID, userDid: INVITEE, status: "pending" },
            { eventId: OTHER_EVENT_ID, circleId: VENUE_ID, userDid: INVITEE, status: "pending" },
        ],
        EventRsvps: [{ eventId: EVENT_ID, circleId: VENUE_ID, userDid: GUEST, status: "going" }],
        HostFeedbacks: [],
        Notifications: [],
        Feeds: [],
        Posts: [],
    });
    fakeDb.setAggregateResult(
        "Events",
        [EVENT_ID, OTHER_EVENT_ID].map((id) => ({
            ...baseEvent(id),
            host: RAW_HOST_IN_AGGREGATE,
            author: { _id: "64e9000000000000000000b1", did: OWNER, name: OWNER_NAME, handle: "olga-canary-owner" },
            circle: { _id: VENUE_ID, name: "The Secret Lounge", handle: "venue" },
        })),
        { applyLeadingMatch: true },
    );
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
        beforeNextWrite?.();
        beforeNextWrite = undefined;
        const $set = update?.$set
            ? Object.fromEntries(Object.entries(update.$set).map(([k, v]) => [k, v === undefined ? null : v]))
            : undefined;
        return realUpdateOne(filter, $set ? { ...update, $set } : update, options);
    };
};

// Runs once, just before the next write to an event: something changing in between the checks and the save.
let beforeNextWrite: (() => void) | undefined;

const stored = (id = EVENT_ID) => (fakeDb.col("Events").docs as any[]).find((e) => String(e._id) === id);
const text = (value: unknown) => JSON.stringify(value) ?? "";
const hostFields = (host: any) => {
    const { invitedAt: _i, respondedAt: _r, ...rest } = host ?? {};
    return rest;
};

const editForm = (title = "Sunday session (edited)") => {
    const fd = new FormData();
    const fields: Record<string, string> = {
        title,
        description: "Live music",
        startAt: at(1).toISOString(),
        endAt: at(1.2).toISOString(),
        visibility: "public",
        location: JSON.stringify({ precision: 2, city: "Cape Town", lngLat: { lng: 18.4, lat: -33.9 } }),
        peerifyEventMetadata: JSON.stringify({ locationDisclosure: "public", guestNote: GUEST_NOTE, privateLocationNote: PRIVATE_NOTE }),
        isVirtual: "false",
        isHybrid: "false",
        allDay: "false",
    };
    for (const [k, v] of Object.entries(fields)) fd.set(k, v);
    fd.append("userGroups", "everyone");
    return fd;
};

// No creator, invitees, venue members or raw host record.
const expectNothingHidden = (value: unknown) => {
    const json = text(value);
    for (const secret of [OWNER, OWNER_NAME, INVITEE, VENUE_MEMBER, VENUE_MEMBER_NAME]) expect(json).not.toContain(secret);
    expect(json).not.toContain('"createdBy"');
    expect(json).not.toContain('"author"');
    expect(json).not.toContain('"invitations"');
    expectNoRawHost(value);
};
const expectNoRawHost = (value: unknown) => {
    const json = text(value);
    expect(json).not.toContain('"host":{');
    expect(json).not.toContain('"editAccess"');
    expect(json).not.toContain('"invitedAt"');
    expect(json).not.toContain('"respondedAt"');
    expect(json).not.toContain(HOST);
    expect(json).not.toContain(HOST_CIRCLE);
};

// What the host with access can do on EVENT_ID, all at once.
const hostAccess = async () => {
    sessionDid = HOST;
    const page = await getEventAction("venue", EVENT_ID);
    const details = await getEventGuestDetailsAction("venue", EVENT_ID);
    const picker = await getCircleMembersAction("venue", EVENT_ID);
    const invited = await getInvitedUsersAction("venue", EVENT_ID);
    const save = await updateEventAction("venue", EVENT_ID, editForm("Edited by the host"));
    return {
        seesPrivate: text(page).includes(GUEST_NOTE) || details.guestNote === GUEST_NOTE,
        picker: picker.members.length,
        invitedCount: invited.count,
        saved: save.success,
        page,
    };
};
const NO_ACCESS = { seesPrivate: false, picker: 0, invitedCount: undefined, saved: false };
const expectNoAccess = async () => {
    const { page: _page, ...access } = await hostAccess();
    expect(access).toEqual(NO_ACCESS);
    expect(stored().title).toBe("Sunday session");
};

beforeEach(() => {
    sessionDid = undefined;
    beforeNextWrite = undefined;
    moderators.clear();
    moderators.add(OWNER);
    moderators.add(MANAGER);
    seed();
});

describe("off by default", () => {
    test("a host invited and accepted has no edit access until the venue switches it on", async () => {
        sessionDid = MANAGER;
        expect((await addEventHostAction("venue", EVENT_ID, HOST_HANDLE)).success).toBe(true);
        sessionDid = HOST;
        expect((await respondEventHostAction("venue", EVENT_ID, true)).success).toBe(true);
        expect(hostFields(stored().host)).toEqual({ userDid: HOST, circleId: HOST_CIRCLE, status: "accepted" });
        await expectNoAccess();
        sessionDid = MANAGER;
        const seen = await getEventAction("venue", EVENT_ID);
        expect(seen?.hostEditAccess).toBe(false);
        expect(seen?.canSetHostEditAccess).toBe(true);
    });

    test("removed and invited again: off again", async () => {
        seed(acceptedHost(true));
        sessionDid = MANAGER;
        expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(true);
        expect((await addEventHostAction("venue", EVENT_ID, HOST_HANDLE)).success).toBe(true);
        sessionDid = HOST;
        expect((await respondEventHostAction("venue", EVENT_ID, true)).success).toBe(true);
        expect(stored().host.editAccess).toBeUndefined();
        await expectNoAccess();
    });
});

describe("the switch", () => {
    for (const [who, did] of [
        ["a venue moderator", MANAGER],
        ["the creator", OWNER],
        ["a platform admin", ADMIN],
    ] as const) {
        test(`${who} switches it on and off`, async () => {
            seed(acceptedHost());
            sessionDid = did;
            expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, true)).success).toBe(true);
            expect(hostFields(stored().host)).toEqual({ userDid: HOST, circleId: HOST_CIRCLE, status: "accepted", editAccess: true });
            expect((await getEventAction("venue", EVENT_ID))?.hostEditAccess).toBe(true);
            sessionDid = did;
            expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, false)).success).toBe(true);
            expect(hostFields(stored().host)).toEqual({ userDid: HOST, circleId: HOST_CIRCLE, status: "accepted" });
        });
    }

    for (const [who, did] of [
        ["signed out", undefined],
        ["a stranger", STRANGER],
        ["an added artist's admin", ARTIST_ADMIN],
        ["the host themselves", HOST],
    ] as const) {
        test(`${who} can't switch it on`, async () => {
            seed(acceptedHost());
            sessionDid = did;
            expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, true)).success).toBe(false);
            expect(stored().host.editAccess).toBeUndefined();
        });
    }

    test("only the venue side is told about it or offered the switch", async () => {
        seed(acceptedHost(true));
        for (const did of [STRANGER, ARTIST_ADMIN, HOST_FRIEND]) {
            sessionDid = did;
            const seen = await getEventAction("venue", EVENT_ID);
            expect(seen?.hostEditAccess).toBeUndefined();
            expect(seen?.canSetHostEditAccess).toBeUndefined();
        }
        sessionDid = HOST;
        const theirs = await getEventAction("venue", EVENT_ID);
        expect(theirs?.hostEditAccess).toBe(true);
        expect(theirs?.canSetHostEditAccess).toBeUndefined();
    });

    test("never for a pending invitation", async () => {
        seed(pendingHost());
        sessionDid = MANAGER;
        expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, true)).success).toBe(false);
        expect(stored().host.editAccess).toBeUndefined();
        expect((await getEventAction("venue", EVENT_ID))?.canSetHostEditAccess).toBeUndefined();
    });

    test("for the host the manager saw only: another host's handle is refused", async () => {
        seed(acceptedHost());
        sessionDid = MANAGER;
        expect((await setEventHostEditAccessAction("venue", EVENT_ID, "other-person", true)).success).toBe(false);
        expect(stored().host.editAccess).toBeUndefined();
    });

    test("the host replaced just before the switch saves: refused, the new host gets nothing", async () => {
        seed(acceptedHost());
        sessionDid = MANAGER;
        beforeNextWrite = () => {
            stored().host = acceptedHost(undefined, OTHER, OTHER_CIRCLE);
        };
        expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, true)).success).toBe(false);
        expect(hostFields(stored().host)).toEqual({ userDid: OTHER, circleId: OTHER_CIRCLE, status: "accepted" });
    });

    test("the host removed just before the switch saves: refused, no host record appears", async () => {
        seed(acceptedHost());
        sessionDid = MANAGER;
        beforeNextWrite = () => {
            delete stored().host;
        };
        expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, true)).success).toBe(false);
        expect("host" in stored()).toBe(false);
    });

    test("the invitation went back to pending just before the switch saves: refused", async () => {
        seed(acceptedHost());
        sessionDid = MANAGER;
        beforeNextWrite = () => {
            stored().host = pendingHost();
        };
        expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, true)).success).toBe(false);
        expect(stored().host.editAccess).toBeUndefined();
    });
});

describe("a host with edit access", () => {
    beforeEach(() => seed(acceptedHost(true)));

    test("the event page and edit form: what they edit, not who made it or who is invited", async () => {
        sessionDid = HOST;
        const event = (await getEventAction("venue", EVENT_ID)) as any;
        expect(event.metadata.peerify.guestNote).toBe(GUEST_NOTE);
        expect(event.metadata.peerify.privateLocationNote).toBe(PRIVATE_NOTE);
        expect(event.userGroups).toEqual(["everyone"]);
        expect(event.viewerIsHost).toBe(true);
        expect(event.hostEditAccess).toBe(true);
        expectNothingHidden(event);
    });

    test("lists and guest details: nothing hidden", async () => {
        sessionDid = HOST;
        expectNothingHidden((await getEventsAction("venue")).events);
        const details = await getEventGuestDetailsAction("venue", EVENT_ID);
        expect(details.guestNote).toBe(GUEST_NOTE);
        expectNothingHidden(details);
    });

    test("inviting: only their own connections, a count of who is invited", async () => {
        sessionDid = HOST;
        const { members } = await getCircleMembersAction("venue", EVENT_ID);
        expect(members.map((m) => m.did)).toEqual([HOST_FRIEND]);
        for (const query of ["", "vera", "canary", "friend"]) {
            const { circles } = await searchEligibleUsersAction("venue", query, 10, EVENT_ID);
            for (const found of circles) expect(found.did).toBe(HOST_FRIEND);
            expectNothingHidden(circles);
        }
        expect(await getInvitedUsersAction("venue", EVENT_ID)).toEqual({ users: [], count: 1 });
        const result = await inviteUsersToEventAction("venue", EVENT_ID, [HOST_FRIEND, VENUE_MEMBER]);
        expect(result.invitation?.invitedDids).toEqual([HOST_FRIEND]);
        expect(result.invitation?.skippedDids).toEqual([VENUE_MEMBER]); // what they sent, sent back
        expectNothingHidden({ ...result, invitation: { ...result.invitation, skippedDids: [] } });
    });

    test("saving the trimmed edit form erases and changes nothing that was hidden", async () => {
        const before = structuredClone(stored());
        const invitationsBefore = structuredClone(fakeDb.col("EventInvitations").docs);
        sessionDid = HOST;
        expect((await updateEventAction("venue", EVENT_ID, editForm())).success).toBe(true);
        const after = stored();
        expect(after.title).toBe("Sunday session (edited)");
        expect(after.createdBy).toBe(before.createdBy);
        expect(after.invitations).toEqual(before.invitations);
        expect(after.host).toEqual(before.host);
        expect(after.artistAdminCircleIds).toEqual(before.artistAdminCircleIds);
        expect(after.additionalArtistCircleIds).toEqual(before.additionalArtistCircleIds);
        expect(after.metadata.peerify.guestNote).toBe(GUEST_NOTE);
        expect(fakeDb.col("EventInvitations").docs).toEqual(invitationsBefore);
    });

    test("access switched off just before the save: refused, nothing saved", async () => {
        sessionDid = HOST;
        beforeNextWrite = () => {
            delete stored().host.editAccess;
        };
        const result = await updateEventAction("venue", EVENT_ID, editForm());
        expect(result.success).toBe(false);
        expect(stored().title).toBe("Sunday session");
    });

    test("host removed just before the save: refused, nothing saved", async () => {
        sessionDid = HOST;
        beforeNextWrite = () => {
            delete stored().host;
        };
        expect((await updateEventAction("venue", EVENT_ID, editForm())).success).toBe(false);
        expect(stored().title).toBe("Sunday session");
    });

    test("it isn't manager status: canManageEvent stays false", async () => {
        expect(await canManageEvent(stored(), HOST)).toBe(false);
    });
});

describe("no access to the venue's other events or settings", () => {
    beforeEach(() => seed(acceptedHost(true)));

    test("another event of the same venue: no edit, notes, picker or invited list", async () => {
        sessionDid = HOST;
        const page = await getEventAction("venue", OTHER_EVENT_ID);
        expect(text(page)).not.toContain(GUEST_NOTE);
        expectNothingHidden(page);
        expect((await getEventGuestDetailsAction("venue", OTHER_EVENT_ID)).guestNote).toBeUndefined();
        expect((await getCircleMembersAction("venue", OTHER_EVENT_ID)).members).toEqual([]);
        expect(await getInvitedUsersAction("venue", OTHER_EVENT_ID)).toEqual({ users: [] });
        expect((await inviteUsersToEventAction("venue", OTHER_EVENT_ID, [HOST_FRIEND])).success).toBe(false);
        expect((await updateEventAction("venue", OTHER_EVENT_ID, editForm("Hijacked"))).success).toBe(false);
        expect(stored(OTHER_EVENT_ID).title).toBe("Monday session");
        expect((await addEventHostAction("venue", OTHER_EVENT_ID, "host-friend")).success).toBe(false);
    });

    test("the venue's settings: nothing (event move requests)", async () => {
        sessionDid = HOST;
        const requests = await getEventHostChangeRequestsForCircleAction("venue");
        expect(requests.success).toBe(false);
        expect(requests.requests).toBeUndefined();
    });
});

describe("refused on the server, whatever the artist rule allows", () => {
    beforeEach(() => seed(acceptedHost(true)));

    test("granting or changing edit access", async () => {
        sessionDid = HOST;
        expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, false)).success).toBe(false);
        expect((await setEventHostEditAccessAction("venue", EVENT_ID, HOST_HANDLE, true)).success).toBe(false);
        expect(stored().host.editAccess).toBe(true);
    });

    test("adding or replacing a host", async () => {
        sessionDid = HOST;
        expect((await addEventHostAction("venue", EVENT_ID, "host-friend")).success).toBe(false);
        expect(hostFields(stored().host)).toEqual({ userDid: HOST, circleId: HOST_CIRCLE, status: "accepted", editAccess: true });
    });

    test("moving the event (Move event)", async () => {
        sessionDid = HOST;
        expect((await changeEventHostAction("venue", EVENT_ID, "other-venue")).success).toBe(false);
        expect(stored().circleId).toBe(VENUE_ID);
    });

    test("reading host feedback", async () => {
        sessionDid = HOST;
        expect(await getHostFeedbackForEventAction("venue", EVENT_ID)).toBeNull();
    });

    test("the guest list, confirming guests and attendance", async () => {
        sessionDid = HOST;
        const guests = await getEventGuestsAction("venue", EVENT_ID);
        expect(guests.canSeeGuests).toBe(false);
        expect(text(guests)).not.toContain(GUEST);
        expect((await confirmEventGuestAction("venue", EVENT_ID, GUEST)).success).toBe(false);
        expect((await markEventGuestAttendanceAction("venue", EVENT_ID, GUEST, true)).success).toBe(false);
        expect(stored().guestConfirmations).toEqual([]);
    });

    test("cancelling, deleting and managing artists", async () => {
        sessionDid = HOST;
        expect((await changeEventStageAction("venue", EVENT_ID, "cancelled")).success).toBe(false);
        expect((await deleteEventAction("venue", EVENT_ID)).success).toBe(false);
        expect((await addArtistToEvent("venue", EVENT_ID, OTHER_VENUE_ID)).success).toBe(false);
        expect((await setArtistAdminStatus("venue", EVENT_ID, ARTIST_ID, false)).success).toBe(false);
        expect(stored().stage).toBe("open");
        expect(stored().artistAdminCircleIds).toEqual([ARTIST_ID]);
    });

    test("they can still remove themselves, which ends the access", async () => {
        sessionDid = HOST;
        expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(true);
        expect("host" in stored()).toBe(false);
        await expectNoAccess();
    });
});

describe("pending, declined and removed hosts have no access", () => {
    test("pending, even with editAccess set in the record", async () => {
        seed({ ...pendingHost(), editAccess: true });
        await expectNoAccess();
    });

    test("declined", async () => {
        seed(pendingHost());
        sessionDid = HOST;
        expect((await respondEventHostAction("venue", EVENT_ID, false)).success).toBe(true);
        await expectNoAccess();
    });

    test("removed by the venue", async () => {
        seed(acceptedHost(true));
        sessionDid = MANAGER;
        expect((await removeEventHostAction("venue", EVENT_ID)).success).toBe(true);
        await expectNoAccess();
    });

    test("an accepted host without the switch on", async () => {
        seed(acceptedHost(false));
        await expectNoAccess();
    });
});

describe("the raw host record reaches no browser", () => {
    for (const [who, did] of [
        ["signed out", undefined],
        ["a stranger", STRANGER],
        ["a venue moderator", MANAGER],
        ["the creator", OWNER],
        ["a platform admin", ADMIN],
        ["an added artist's admin", ARTIST_ADMIN],
        ["the host with edit access", HOST],
    ] as const) {
        test(`${who}: the event page and lists`, async () => {
            seed(acceptedHost(true));
            sessionDid = did;
            expectNoRawHost(await getEventAction("venue", EVENT_ID));
            expectNoRawHost((await getEventsAction("venue")).events);
        });
    }
});

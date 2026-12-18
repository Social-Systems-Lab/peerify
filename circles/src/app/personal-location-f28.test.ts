// Run: IS_BUILD=true bun test src/app/personal-location-f28.test.ts
// F28 (Tim, 2026-12-05): a personal profile's street and coordinates went to other people through
// chat, event invite lists, shifts, bookmarks, the name-search pickers and the Offers map. Only the
// owner may ever receive them (platform admins too until 18 December 2026), and exactConfirmedAt never
// leaves the server for anyone else. Every request below is called for real and its whole response is serialised and
// searched, for each way a personal location can be saved:
//   - exact, ticked "Show my exact location publicly" (precision 4 + exactConfirmedAt);
//   - street level (precision 3);
//   - exact, not ticked (precision 4).
// The database is in-memory fakes (testing/fake-db.ts), and the session, permission and chat-access
// checks are stubbed, so nothing real is touched. Before the fix, the ticked and street-level runs
// fail on every path (street and exact pin), and the unticked run on the grid pin.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";
import { features } from "@/lib/data/constants";

// Offer pin ids are keyed from the JWT secret (lib/offer-pin-id.ts). Test-only value, set before
// anything reads it.
process.env.CIRCLES_JWT_SECRET = "test-only-secret-for-personal-location-f28-0123456789";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
// "did|circleId|module.feature" entries; everything else is refused.
const grants = new Set<string>();
const grantKey = (did: string, circleId: string, feature: { module?: string; handle?: string }) =>
    `${did}|${circleId}|${feature?.module}.${feature?.handle}`;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async (did: string | undefined, circleId: string, feature: any) =>
        !!did && grants.has(grantKey(did, String(circleId), feature)),
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
mock.module("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
const realCookie = await import("@/lib/auth/cookie");
mock.module("@/lib/auth/cookie", () => ({ ...realCookie, readAuthToken: () => "token" }));
const realJwt = await import("@/lib/auth/jwt");
mock.module("@/lib/auth/jwt", () => ({ ...realJwt, verifyUserToken: async () => ({ userDid: sessionDid }) }));

// The signed-in user's own private document (bookmarks, pins, memberships), by did.
const privateUsers = new Map<string, Record<string, unknown>>();
const realUser = await import("@/lib/data/user");
mock.module("@/lib/data/user", () => ({
    ...realUser,
    getUserPrivate: async (did: string) => privateUsers.get(did),
}));

// Chat: access is granted, and the message reads return the docs set by the test.
let chatDocs: Record<string, unknown>[] = [];
const realMongoChat = await import("@/lib/data/mongo-chat");
mock.module("@/lib/data/mongo-chat", () => ({
    ...realMongoChat,
    resolveMongoConversationAccess: async () => ({ ok: true, conversation: { _id: CONVERSATION_ID, type: "group" } }),
    fetchRecentMessages: async () => chatDocs,
    fetchMessagesSince: async () => chatDocs,
    fetchTopicStarters: async () => chatDocs,
    fetchThreadReplies: async () => chatDocs,
    findThreadStarter: async () => ({ _id: "thread-1" }),
}));

// Tasks: one shift, where the person confirmed someone else's attendance, visible to everyone.
const realTask = await import("@/lib/data/task");
mock.module("@/lib/data/task", () => ({
    ...realTask,
    getTaskById: async () => ({
        _id: "task-1",
        circleId: HOST_ID,
        taskType: "shift",
        participants: [{ did: STRANGER, attendanceVerifiedBy: PERSON }],
    }),
    filterTasksForViewer: async (tasks: unknown[]) => tasks,
}));

// Page children: keep their props, skip their client-side code.
mock.module("@/app/bookmarks/bookmark-card", () => ({ default: (props: unknown) => props }));
mock.module("@/components/modules/circles/circles-list", () => ({ default: (props: unknown) => props }));
mock.module("@/components/modules/circles/circles-tab", () => ({ default: () => null }));

const { GET: bookmarksApi } = await import("@/app/api/bookmarks/route");
const { GET: pinsApi } = await import("@/app/api/pins/route");
const { getBookmarkedCirclesAction } = await import("@/components/modules/home/actions");
const { default: BookmarksPage } = await import("@/app/bookmarks/page");
const { default: CirclesPage } = await import("@/app/circles/page");
const chat = await import("@/components/modules/chat/mongo-actions");
const { mapConversationToChatRoomDisplay } = await import("@/lib/data/mongo-chat");
const { getInvitedUsersAction, getCircleMembersAction, getCirclesBySearchQueryAction } = await import(
    "@/app/circles/[handle]/events/actions"
);
const { getShiftViewerContextAction } = await import("@/app/circles/[handle]/tasks/actions");
const { getOfferMapPins, getOfferDetailsForMember } = await import("@/lib/data/circle");
const { OFFER_PIN_ID_PATTERN } = await import("@/lib/offer-pin-id");
const { calculateDistance } = await import("@/lib/utils/metrics");

const STREET = "Hemvägen 12";
const EXACT = { lng: 18.064312, lat: 59.334591 };
// EXACT snapped to the 0.1° grid (PERSONAL_OFFER_PIN_GRID_DEGREES): personal offer pins sit here.
const GRID_POINT = { lng: 18.1, lat: 59.3 };
const CONFIRMED_AT = new Date("2026-11-01T09:00:00Z");

const PERSON = "did:test:person";
const STRANGER = "did:test:stranger";
const CONNECTION = "did:test:connection";
const ADMIN = "did:test:admin";
const HOST = "did:test:host";
const PERSON_ID = "64a000000000000000000f01";
const HOST_ID = "64a000000000000000000f02";
const STRANGER_ID = "64a000000000000000000f03";
const CONNECTION_ID = "64a000000000000000000f04";
const ADMIN_ID = "64a000000000000000000f05";
const EVENT_ID = "64a000000000000000000fe1";
const CONVERSATION_ID = "64a000000000000000000fc1";
const OFFERING_ID = "offer-f28";

const SAVED_FORMS = {
    "exact, ticked": { precision: 4, exactConfirmedAt: CONFIRMED_AT },
    "street level": { precision: 3 },
    "exact, not ticked": { precision: 4 },
} as const;
type SavedForm = keyof typeof SAVED_FORMS;

const personLocation = (form: SavedForm) => ({
    country: "Sweden",
    countryCode: "SE",
    region: "Stockholm",
    city: "Stockholm",
    street: STREET,
    lngLat: { ...EXACT },
    ...SAVED_FORMS[form],
});

// Everything in a response that must stay with the owner and platform admins. "pin" is any lngLat on
// the person's own circle (not even the ~5 km grid one); the street and coordinates are searched
// across the whole response.
const exposure = (output: unknown) => {
    const text = JSON.stringify(output) ?? "";
    const personLngLat = (() => {
        let found = false;
        JSON.parse(text === "" ? "null" : text, (_key, value) => {
            if (value && typeof value === "object" && value.did === PERSON && value.location?.lngLat) found = true;
            return value;
        });
        return found;
    })();
    return {
        street: text.includes(STREET),
        exactCoordinates: text.includes(String(EXACT.lng)) || text.includes(String(EXACT.lat)),
        exactConfirmedAt: text.includes("exactConfirmedAt") || text.includes(CONFIRMED_AT.toISOString()),
        pin: personLngLat,
    };
};
const NOTHING = { street: false, exactCoordinates: false, exactConfirmedAt: false, pin: false };

let form: SavedForm = "exact, ticked";
const person = () => ({
    _id: new ObjectId(PERSON_ID),
    did: PERSON,
    handle: "person",
    name: "Person",
    circleType: "user",
    publishStatus: "published",
    isVerified: true,
    location: personLocation(form),
    offersVisible: true,
    offerPinOffset: { bearingDeg: 45, distanceM: 300 },
    tourTeamOfferings: [{ id: OFFERING_ID, type: "custom", label: "Sofa" }],
});
const host = () => ({
    _id: new ObjectId(HOST_ID),
    did: HOST,
    createdBy: HOST,
    handle: "host",
    name: "Host",
    circleType: "circle",
    isPublic: true,
    publishStatus: "published",
    enabledModules: ["events"],
});
const userCircle = (id: string, did: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(id),
    did,
    handle: did.split(":").pop(),
    name: did,
    circleType: "user",
    publishStatus: "published",
    isVerified: true,
    ...extra,
});

const seed = () => {
    sessionDid = undefined;
    grants.clear();
    privateUsers.clear();
    chatDocs = [];
    fakeDb.reset({
        Circles: [
            person(),
            host(),
            userCircle(STRANGER_ID, STRANGER),
            userCircle(CONNECTION_ID, CONNECTION),
            userCircle(ADMIN_ID, ADMIN, { isAdmin: true }),
        ],
        Events: [{ _id: new ObjectId(EVENT_ID), circleId: HOST_ID, title: "Show", stage: "open", createdBy: HOST }],
        EventInvitations: [{ eventId: EVENT_ID, userDid: PERSON }],
        UserRelationships: [
            { fromDid: CONNECTION, toDid: PERSON, connectStatus: "accepted" },
            { fromDid: PERSON, toDid: CONNECTION, connectStatus: "accepted" },
        ],
    });
    fakeDb.setAggregateResult("Members", [{ _id: "m1", circleId: HOST_ID, userDid: PERSON, userGroups: ["members"] }]);
    fakeDb.setAggregateResult("Events", [
        { _id: EVENT_ID, circleId: HOST_ID, title: "Show", stage: "open", createdBy: HOST },
    ]);
    for (const did of [STRANGER, CONNECTION, ADMIN, HOST, PERSON]) {
        grants.add(grantKey(did, HOST_ID, features.events.view));
        grants.add(grantKey(did, HOST_ID, features.followers.view));
    }
    for (const [id, did] of [
        [STRANGER_ID, STRANGER],
        [CONNECTION_ID, CONNECTION],
        [ADMIN_ID, ADMIN],
        [PERSON_ID, PERSON],
    ] as const) {
        privateUsers.set(did, {
            _id: id,
            did,
            circleType: "user",
            isVerified: true,
            bookmarkedCircles: [PERSON_ID],
            pinnedCircles: [PERSON_ID],
            memberships: [{ circle: { _id: PERSON_ID, circleType: "user", handle: "person" } }],
        });
    }
};

const message = () => ({
    _id: new ObjectId(),
    conversationId: CONVERSATION_ID,
    senderDid: PERSON,
    body: "hello",
    createdAt: new Date("2026-12-01T10:00:00Z"),
});

// Every path, as the given viewer. Each entry: [label, response]. The responses must contain the
// person (checked below), so an empty answer can't pass as "nothing leaked".
const allPaths = async (viewer: string): Promise<[string, unknown][]> => {
    sessionDid = viewer;
    chatDocs = [message()];
    const room = await mapConversationToChatRoomDisplay(viewer, {
        _id: CONVERSATION_ID,
        type: "group",
        participants: [viewer, PERSON],
        createdAt: new Date(),
        updatedAt: new Date(),
    } as any);
    return [
        ["chat: recent messages", await chat.fetchRecentMessagesAction(CONVERSATION_ID)],
        ["chat: messages", await chat.fetchMongoMessagesAction(CONVERSATION_ID)],
        ["chat: thread replies", await chat.fetchThreadRepliesAction("thread-1", CONVERSATION_ID)],
        ["chat: topic starters", await chat.fetchTopicStartersAction(CONVERSATION_ID)],
        ["chat: room participants", room],
        ["shift: who confirmed attendance", await getShiftViewerContextAction("host", "task-1")],
        ["bookmarks API", await (await bookmarksApi()).json()],
        ["pins API", await (await pinsApi()).json()],
        ["bookmarks action", await getBookmarkedCirclesAction()],
        ["bookmarks page", await BookmarksPage()],
        [
            "/circles following tab",
            await CirclesPage({
                params: Promise.resolve({ handle: "" }),
                searchParams: Promise.resolve({ tab: "following", circleType: "user" }),
            } as any),
        ],
    ];
};

for (const savedForm of Object.keys(SAVED_FORMS) as SavedForm[]) {
    describe(`a personal location saved as "${savedForm}"`, () => {
        beforeEach(() => {
            form = savedForm;
            seed();
        });

        test("someone in the same chat, shift or with a bookmark gets town and country only", async () => {
            for (const [label, response] of await allPaths(STRANGER)) {
                expect([label, JSON.stringify(response).includes("Person")]).toEqual([label, true]);
                expect([label, exposure(response)]).toEqual([label, NOTHING]);
            }
        });

        test("the event's organiser: the invited list and the invite picker", async () => {
            sessionDid = HOST;
            const invited = await getInvitedUsersAction("host", EVENT_ID);
            const picker = await getCircleMembersAction("host", EVENT_ID);
            expect(invited.users.map((user) => user.did)).toEqual([PERSON]);
            expect(picker.members.map((user) => user.did)).toEqual([PERSON]);
            expect(exposure(invited)).toEqual(NOTHING);
            expect(exposure(picker)).toEqual(NOTHING);
            expect(invited.users[0].location?.city).toBe("Stockholm");
            expect((invited.users[0].location?.precision ?? 0) <= 2).toBe(true);
        });

        test("an accepted connection: the name-search picker", async () => {
            sessionDid = CONNECTION;
            const { circles } = await getCirclesBySearchQueryAction("Person", 25);
            expect(circles.map((circle) => circle.did)).toEqual([PERSON]);
            expect(exposure(circles)).toEqual(NOTHING);
        });

        // BACKLOG 99 stopgap (2026-12-18): the 0.1° grid point, never the real point moved 200-400 m,
        // and not the grid point moved by the stored offset either (that would give the offset away).
        test("the Offers map, logged out: the 0.1° grid point, no street, an id that names nobody", async () => {
            const pins = await getOfferMapPins();
            expect(pins).toHaveLength(1);
            const [pin] = pins;
            expect(exposure(pins)).toEqual({ ...NOTHING, pin: false });
            expect(OFFER_PIN_ID_PATTERN.test(pin._id)).toBe(true);
            expect(pin._id.includes(PERSON_ID) || pin._id.includes(OFFERING_ID)).toBe(false);
            expect(pin.location?.lngLat).toEqual(GRID_POINT);
            const metres = calculateDistance(EXACT, pin.location!.lngLat!)! * 1000;
            expect(metres > 1000).toBe(true);
            expect(pin.location?.precision).toBe(2);
            expect(pin.location?.city).toBe("Stockholm");
        });

        test("the Offers map details resolve the opaque id, and only that id", async () => {
            const [pin] = await getOfferMapPins();
            const details = await getOfferDetailsForMember(pin._id, STRANGER);
            expect(details?.offerLabel).toBe("Sofa");
            expect(details?._id).toBe(pin._id);
            expect(exposure(details)).toEqual(NOTHING);
            expect(await getOfferDetailsForMember(`${PERSON_ID}:${OFFERING_ID}`, STRANGER)).toBeNull();
            expect(await getOfferDetailsForMember("A".repeat(22), STRANGER)).toBeNull();
        });

        // Since 18 December 2026 (Tim): only the owner; a platform admin gets the city like everyone else.
        test("the owner still gets the whole location; a platform admin only the city", async () => {
            sessionDid = PERSON;
            chatDocs = [message()];
            const own = exposure(await chat.fetchRecentMessagesAction(CONVERSATION_ID));
            expect(own.street).toBe(true);
            expect(own.pin).toBe(true);
            sessionDid = ADMIN;
            const admin = exposure(await getCircleMembersAction("host"));
            expect(admin.street).toBe(false);
            expect(admin.pin).toBe(false);
            expect(admin.exactConfirmedAt).toBe(false);
        });
    });
}

describe("createdBy is not ownership for a personal profile", () => {
    beforeEach(() => {
        form = "exact, ticked";
        seed();
        // e.g. an account someone else set up: only the profile's own did counts as its owner.
        fakeDb.reset({ Circles: [{ ...person(), createdBy: STRANGER }, userCircle(STRANGER_ID, STRANGER)] });
    });

    test("whoever created it gets town and country only", async () => {
        sessionDid = STRANGER;
        const bookmarks = await (await bookmarksApi()).json();
        expect(bookmarks.map((circle: { did?: string }) => circle.did)).toEqual([PERSON]);
        expect(exposure(bookmarks)).toEqual(NOTHING);
    });
});

// Region or Country (Tim, 2026-12-18), or no coordinates: no offer pin at all, so the Offers count
// doesn't give the person away either.
describe("the Offers map for a personal profile without a pin point", () => {
    for (const [label, location] of [
        [
            "set to Region",
            { country: "Sweden", region: "Stockholm", city: "Stockholm", precision: 1, lngLat: { ...EXACT } },
        ],
        [
            "set to Country",
            { country: "Sweden", region: "Stockholm", city: "Stockholm", precision: 0, lngLat: { ...EXACT } },
        ],
        ["without coordinates", { country: "Sweden", city: "Stockholm", precision: 2 }],
    ] as const) {
        test(`${label}: no offer pins`, async () => {
            form = "exact, ticked";
            seed();
            fakeDb.reset({ Circles: [{ ...person(), location }] });
            expect(await getOfferMapPins()).toEqual([]);
        });
    }

    test("set to City: the pin is there", async () => {
        form = "exact, ticked";
        seed();
        fakeDb.reset({ Circles: [{ ...person(), location: { ...personLocation("exact, ticked"), precision: 2 } }] });
        const pins = await getOfferMapPins();
        expect(pins).toHaveLength(1);
        expect(pins[0].location?.lngLat).toEqual(GRID_POINT);
    });
});

describe("the Offers map without a stored offset", () => {
    beforeEach(() => {
        form = "exact, ticked";
        seed();
        const withoutOffset = { ...person(), offerPinOffset: undefined };
        fakeDb.reset({ Circles: [withoutOffset] });
    });

    test("a ticked personal location gets the same 0.1° grid point, never the real point", async () => {
        const [pin] = await getOfferMapPins();
        expect(exposure(pin)).toEqual(NOTHING);
        expect(pin.location?.lngLat).toEqual(GRID_POINT);
    });
});

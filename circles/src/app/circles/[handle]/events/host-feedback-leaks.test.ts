// Run: IS_BUILD=true bun test "src/app/circles/[handle]/events/host-feedback-leaks.test.ts"
// Host feedback (reviews, step 6, 2026-12-07): a guest's private rating, tags, note and comment on the
// evening for an event's host. Only the event's guest-list managers read it: its creator and people with
// "See and manage guests" on the host circle. Not platform admins (Tim, 2026-12-07), not the admins of
// an artist on the bill (delegated edit rights or not), not other guests, not signed-out visitors.
// Canary text is checked in every surface that reads events, reviews, notifications or circles. Real
// access rules (isAuthorized) on in-memory fakes; only the session is stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const {
    getHostFeedbackForEventAction,
    getHostFeedbackStateAction,
    saveHostFeedbackAction,
    saveEventReviewsAction,
    getEventReviewStateAction,
} = await import("./review-actions");
const { getEventAction, getEventsAction, getEventGuestsAction } = await import("./actions");
const { GET: eventIcs } = await import("./[eventId]/ics/route");
const { GET: feedIcs } = await import("./ics/route");
const { getReviewsForCircle } = await import("@/lib/data/review");
const { listNotificationsForUser } = await import("@/lib/data/notifications");
const { getCircleByHandle } = await import("@/lib/data/circle");
const { getPublicCircleForViewer } = await import("@/lib/data/public-circle-for-viewer");
const { GuestFeedbackView } = await import("@/components/modules/events/guest-feedback-panel");

const HOST_ID = "64f5000000000000000000a1"; // the host: an artist hosting its own show
const ARTIST_ID = "64f5000000000000000000a2"; // another artist on the bill
const DELEGATED_ID = "64f5000000000000000000a3"; // an artist on the bill with edit rights
const EVENT_ID = "64f5000000000000000000e1";

const CREATOR = "did:test:creator";
const HOST_ADMIN = "did:test:host-admin"; // "See and manage guests" by default (admins)
const GUEST = "did:test:guest";
const OTHER_GUEST = "did:test:other-guest";
const ARTIST_ADMIN = "did:test:artist-admin";
const DELEGATED_ADMIN = "did:test:delegated-admin";
const SUPERADMIN = "did:test:superadmin";
const STRANGER = "did:test:stranger";

const NOTE = "CANARY_HOST_NOTE";
const COMMENT = "CANARY_EVENING_COMMENT";

const HOUR = 60 * 60 * 1000;
const user = (did: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":")[2],
    name: did.split(":")[2],
    circleType: "user",
    verificationStatus: "verified",
    isVerified: true,
    ...extra,
});
const artist = (id: string, handle: string) => ({
    _id: new ObjectId(id),
    did: `did:test:${handle}`,
    handle,
    name: handle,
    circleType: "circle",
    publishStatus: "published",
    enabledModules: ["home", "events", "reviews", "settings"],
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
});
const eventDoc = () => ({
    _id: new ObjectId(EVENT_ID),
    circleId: HOST_ID,
    additionalArtistCircleIds: [ARTIST_ID, DELEGATED_ID],
    artistAdminCircleIds: [DELEGATED_ID],
    createdBy: CREATOR,
    title: "House concert",
    description: "",
    stage: "open",
    visibility: "public",
    userGroups: [],
    startAt: new Date(Date.now() - 4 * HOUR),
    endAt: new Date(Date.now() - 2 * HOUR),
    guestConfirmations: [GUEST, OTHER_GUEST].map((userDid) => ({
        userDid,
        confirmedAt: new Date(0),
        confirmedBy: CREATOR,
    })),
});

beforeEach(async () => {
    const event = eventDoc();
    fakeDb.reset({
        Circles: [
            artist(HOST_ID, "host"),
            artist(ARTIST_ID, "artist"),
            artist(DELEGATED_ID, "delegated"),
            ...[CREATOR, HOST_ADMIN, GUEST, OTHER_GUEST, ARTIST_ADMIN, DELEGATED_ADMIN, STRANGER].map((did) =>
                user(did),
            ),
            user(SUPERADMIN, { isAdmin: true }),
        ],
        Events: [event],
        EventRsvps: [GUEST, OTHER_GUEST].map((userDid) => ({
            eventId: EVENT_ID,
            circleId: HOST_ID,
            userDid,
            status: "going",
            updatedAt: new Date(),
        })),
        Members: [
            { userDid: HOST_ADMIN, circleId: HOST_ID, userGroups: ["admins", "members"] },
            { userDid: ARTIST_ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: DELEGATED_ADMIN, circleId: DELEGATED_ID, userGroups: ["admins", "members"] },
        ],
        Reviews: [],
        HostFeedbacks: [],
        Notifications: [],
    });
    fakeDb.setAggregateResult("Events", [{ ...event, _id: EVENT_ID }]);

    // GUEST writes a public review and host feedback with canaries.
    sessionDid = GUEST;
    expect(
        (await saveEventReviewsAction("host", EVENT_ID, { visibility: "public_named", texts: { [ARTIST_ID]: "Fine" } }))
            .success,
    ).toBe(true);
    expect(
        (
            await saveHostFeedbackAction("host", EVENT_ID, {
                rating: 2,
                tags: ["good_sound", "easy_to_find"],
                note: NOTE,
                eveningComment: COMMENT,
            })
        ).success,
    ).toBe(true);
    sessionDid = undefined;
});

const readFeedback = () => getHostFeedbackForEventAction("host", EVENT_ID);

// Everything a viewer can read about the event, its artists and their notifications.
const everySurface = async () => {
    const parts: unknown[] = [
        await getEventAction("host", EVENT_ID),
        await getEventsAction("host"),
        await getEventGuestsAction("host", EVENT_ID),
        await getEventReviewStateAction("host", EVENT_ID),
        await (
            await eventIcs(new Request(`http://localhost/circles/host/events/${EVENT_ID}/ics`), {
                params: Promise.resolve({ handle: "host", eventId: EVENT_ID }),
            })
        ).text(),
        await (
            await feedIcs(new Request("http://localhost/circles/host/events/ics"), {
                params: Promise.resolve({ handle: "host" }),
            })
        ).text(),
    ];
    for (const id of [HOST_ID, ARTIST_ID, DELEGATED_ID]) parts.push(await getReviewsForCircle(id, sessionDid));
    for (const handle of ["host", "artist", "delegated"]) {
        const circle = await getCircleByHandle(handle);
        parts.push(circle ? await getPublicCircleForViewer(circle, sessionDid) : null);
    }
    if (sessionDid) parts.push(await listNotificationsForUser(sessionDid));
    return JSON.stringify(parts);
};

describe("who reads host feedback", () => {
    for (const [who, did] of [
        ["the event's creator", CREATOR],
        ["an admin of the host circle (See and manage guests)", HOST_ADMIN],
    ] as const) {
        test(`${who}: the rating, tags, note and comment, without the author`, async () => {
            sessionDid = did;
            const feedback = await readFeedback();
            expect(feedback?.count).toBe(1);
            expect(feedback?.averageRating).toBe(2);
            expect(feedback?.tagCounts).toEqual({ good_sound: 1, easy_to_find: 1 });
            expect(feedback?.entries[0].note).toBe(NOTE);
            expect(feedback?.entries[0].eveningComment).toBe(COMMENT);
            expect(JSON.stringify(feedback)).not.toContain(GUEST);
        });
    }

    for (const [who, did] of [
        ["a signed-out visitor", undefined],
        ["the guest who wrote it", GUEST],
        ["another guest", OTHER_GUEST],
        ["an admin of an artist on the bill", ARTIST_ADMIN],
        ["an admin of an artist with delegated edit rights", DELEGATED_ADMIN],
        ["a platform admin who isn't an organiser", SUPERADMIN],
        ["a stranger", STRANGER],
    ] as const) {
        test(`${who}: nothing from the reader, and no canary anywhere`, async () => {
            sessionDid = did;
            expect(await readFeedback()).toBeNull();
            const out = await everySurface();
            expect(out).not.toContain(NOTE);
            expect(out).not.toContain(COMMENT);
            expect(out).not.toContain("good_sound");
            expect(out).not.toContain("averageRating");
            // The surfaces really returned the event and the review (so the checks above aren't empty).
            expect(out).toContain("House concert");
            expect(out).toContain("SUMMARY:House concert");
            expect(out).toContain('"text":"Fine"');
        });
    }

    test("organisers see no canary outside the feedback reader either", async () => {
        sessionDid = CREATOR;
        const out = await everySurface();
        expect(out).not.toContain(NOTE);
        expect(out).not.toContain(COMMENT);
    });
});

describe("writing it", () => {
    test("the author gets their own feedback back to edit, and nobody else's", async () => {
        sessionDid = GUEST;
        const mine = await getHostFeedbackStateAction("host", EVENT_ID);
        expect(mine.canGive && mine.mine?.note).toBe(NOTE);
        sessionDid = OTHER_GUEST;
        const theirs = await getHostFeedbackStateAction("host", EVENT_ID);
        expect(theirs.canGive && theirs.mine).toBeNull();
        expect(JSON.stringify(theirs)).not.toContain(NOTE);
    });

    test("editing replaces it; clearing a text removes it", async () => {
        sessionDid = GUEST;
        expect((await saveHostFeedbackAction("host", EVENT_ID, { rating: 5, tags: [], note: "" })).success).toBe(true);
        const docs = fakeDb.col("HostFeedbacks").docs as Record<string, unknown>[];
        expect(docs).toHaveLength(1);
        expect(docs[0].rating).toBe(5);
        expect(docs[0].note).toBeUndefined();
        expect(docs[0].eveningComment).toBeUndefined();
    });

    test("a rating is required, from 1 to 5; only the fixed tags", async () => {
        sessionDid = OTHER_GUEST;
        for (const rating of [0, 6, 2.5]) {
            expect((await saveHostFeedbackAction("host", EVENT_ID, { rating })).success).toBe(false);
        }
        expect((await saveHostFeedbackAction("host", EVENT_ID, { rating: 3, tags: ["free_beer"] })).success).toBe(
            false,
        );
        expect(fakeDb.col("HostFeedbacks").docs).toHaveLength(1);
    });

    for (const [who, did] of [
        ["the event's organisers", CREATOR],
        ["a host admin", HOST_ADMIN],
        ["someone who didn't come", STRANGER],
        ["a signed-out visitor", undefined],
    ] as const) {
        test(`${who} can't give it`, async () => {
            sessionDid = did;
            expect((await getHostFeedbackStateAction("host", EVENT_ID)).canGive).toBe(false);
            expect((await saveHostFeedbackAction("host", EVENT_ID, { rating: 5 })).success).toBe(false);
            expect(fakeDb.col("HostFeedbacks").docs).toHaveLength(1);
        });
    }

    test("not before the show has ended", async () => {
        const event = fakeDb.col("Events").docs[0] as Record<string, unknown>;
        event.endAt = new Date(Date.now() + HOUR);
        sessionDid = OTHER_GUEST;
        expect((await saveHostFeedbackAction("host", EVENT_ID, { rating: 5 })).success).toBe(false);
    });
});

describe("the organisers' panel", () => {
    test("shows the average, tag counts and each entry, with no names", async () => {
        sessionDid = CREATOR;
        const feedback = (await readFeedback())!;
        const html = renderToStaticMarkup(React.createElement(GuestFeedbackView, { feedback }));
        expect(html).toContain("Guest feedback");
        expect(html).toContain("2.0");
        expect(html).toContain("from 1 guest");
        expect(html).toContain("Good sound · 1");
        expect(html).toContain("Easy to find · 1");
        expect(html).toContain(NOTE);
        expect(html).toContain(COMMENT);
        expect(html).not.toContain('guest"');
        expect(html).not.toContain(GUEST);
    });
});

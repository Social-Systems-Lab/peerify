// Run: IS_BUILD=true bun test "src/app/circles/[handle]/events/event-guest-attendance.test.ts"
// Attendance (reviews, step 1, 2026-12-07): once an event has started, its organisers (canSeeEventGuests)
// tick who came on the guest list. A confirmed guest counts as attended unless unticked ("no_show");
// ticking someone who clicked Attend but wasn't confirmed confirms them too, with no capacity cap. Who
// marked it and when are stored. Nobody else can mark, nothing can be marked before the start or on a
// repeating event, and a guest's own entry never shows their mark. In-memory fakes; session and
// permissions stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";
import { features } from "@/lib/data/constants";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const HOST_ID = "64e500000000000000000001";
const EVENT_ID = "64e5000000000000000000e1";
const CREATOR = "did:test:creator";
const ORGANISER = "did:test:organiser";
const ANN = "did:test:ann";
const BO = "did:test:bo";
const CY = "did:test:cy";
const FAN = "did:test:fan";
const MEMBER = "did:test:member";

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async (did: string | undefined, circleId: string, feature: unknown) => {
        if (!did || String(circleId) !== HOST_ID) return false;
        if (feature === features.events.view || feature === features.events.rsvp) return true;
        return feature === features.events.guests && did === ORGANISER;
    },
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { markEventGuestAttendanceAction, getEventGuestsAction, sendEventReviewPromptAction } = await import("./actions");

const HOUR = 60 * 60 * 1000;
const person = (did: string) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":")[2],
    name: did.split(":")[2],
    circleType: "user",
    verificationStatus: "verified",
    isVerified: true,
});
const eventDoc = (extra: Record<string, unknown> = {}) => ({
    circleId: HOST_ID,
    createdBy: CREATOR,
    title: "Home show",
    stage: "open",
    visibility: "public",
    userGroups: [],
    startAt: new Date(Date.now() - 3 * HOUR),
    endAt: new Date(Date.now() - HOUR),
    ...extra,
});
const seed = (extra: Record<string, unknown> = {}) => {
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(HOST_ID), did: "did:test:host", handle: "host", name: "Host", circleType: "circle" },
            ...[CREATOR, ORGANISER, ANN, BO, CY, FAN, MEMBER].map(person),
        ],
        Events: [{ _id: new ObjectId(EVENT_ID), ...eventDoc(extra) }],
        EventRsvps: [
            { eventId: EVENT_ID, circleId: HOST_ID, userDid: ANN, status: "going", updatedAt: new Date(1) },
            { eventId: EVENT_ID, circleId: HOST_ID, userDid: BO, status: "going", updatedAt: new Date(2) },
            { eventId: EVENT_ID, circleId: HOST_ID, userDid: CY, status: "going", updatedAt: new Date(3) },
            { eventId: EVENT_ID, circleId: HOST_ID, userDid: FAN, status: "interested", updatedAt: new Date(4) },
        ],
        Members: [],
    });
    fakeDb.setAggregateResult("Events", [{ _id: EVENT_ID, ...eventDoc(extra) }]);
};
const stored = () =>
    (fakeDb.col("Events").docs[0].guestConfirmations ?? []) as {
        userDid: string;
        confirmedBy: string;
        attendance?: string;
        attendanceMarkedBy?: string;
        attendanceMarkedAt?: Date;
    }[];
const entry = (did: string) => stored().find((c) => c.userDid === did);
const mark = (did: string, attended: boolean) => markEventGuestAttendanceAction("host", EVENT_ID, did, attended);

// ANN confirmed; capacity 1, so the event is full.
const confirmedAnn = () => ({
    capacity: 1,
    guestConfirmations: [{ userDid: ANN, confirmedAt: new Date(0), confirmedBy: CREATOR }],
});

beforeEach(() => {
    sessionDid = ORGANISER;
    seed(confirmedAnn());
});

describe("marking attendance", () => {
    test("unticking a confirmed guest marks a no-show; who and when are stored; they stay confirmed", async () => {
        expect((await mark(ANN, false)).success).toBe(true);
        const ann = entry(ANN)!;
        expect(ann.attendance).toBe("no_show");
        expect(ann.attendanceMarkedBy).toBe(ORGANISER);
        expect(ann.attendanceMarkedAt instanceof Date).toBe(true);
        expect(ann.confirmedBy).toBe(CREATOR);
        expect(stored()).toHaveLength(1);
    });

    test("ticking them again marks them as attended", async () => {
        await mark(ANN, false);
        expect((await mark(ANN, true)).success).toBe(true);
        expect(entry(ANN)!.attendance).toBe("attended");
    });

    test("ticking an unconfirmed guest who clicked Attend confirms them, even when the event is full", async () => {
        expect((await mark(BO, true)).success).toBe(true);
        const bo = entry(BO)!;
        expect(bo.confirmedBy).toBe(ORGANISER);
        expect(bo.attendance).toBe("attended");
        expect(stored().map((c) => c.userDid)).toEqual([ANN, BO]);
    });

    test("Interested, or no reply, can't be ticked; an unconfirmed guest can't be marked a no-show", async () => {
        expect(await mark(FAN, true)).toEqual({
            success: false,
            message: "Only someone who clicked Attend can be marked as attended",
        });
        expect((await mark(MEMBER, true)).success).toBe(false);
        expect((await mark(BO, false)).success).toBe(false);
        expect(stored().map((c) => c.userDid)).toEqual([ANN]);
    });

    test("nothing can be marked before the event has started", async () => {
        seed({ ...confirmedAnn(), startAt: new Date(Date.now() + HOUR), endAt: new Date(Date.now() + 2 * HOUR) });
        expect(await mark(ANN, false)).toEqual({
            success: false,
            message: "Attendance can be marked once the event has started",
        });
        expect((await mark(BO, true)).success).toBe(false);
        expect(entry(ANN)!.attendance).toBeUndefined();
        expect(entry(BO)).toBeUndefined();
    });

    test("not on a repeating event", async () => {
        seed({ ...confirmedAnn(), recurrence: { frequency: "weekly", interval: 1 } });
        expect((await mark(ANN, false)).success).toBe(false);
        expect(entry(ANN)!.attendance).toBeUndefined();
    });

    test("the creator may mark; nobody else may, the guest included", async () => {
        sessionDid = CREATOR;
        expect((await mark(ANN, false)).success).toBe(true);
        for (const did of [MEMBER, ANN, BO, FAN, undefined]) {
            sessionDid = did;
            expect((await mark(ANN, true)).success).toBe(false);
            expect((await mark(CY, true)).success).toBe(false);
        }
        expect(entry(ANN)!.attendance).toBe("no_show");
        expect(entry(CY)).toBeUndefined();
    });
});

describe("the guest list", () => {
    const attendedOf = (guests: { user: { did?: string }; attended?: boolean }[], did: string) =>
        guests.find((guest) => guest.user.did === did)?.attended;

    test("after the start, organisers see who attended: confirmed guests unless marked a no-show", async () => {
        await mark(BO, true);
        await mark(ANN, false);
        const result = await getEventGuestsAction("host", EVENT_ID);
        expect(result.eventStarted).toBe(true);
        expect(attendedOf(result.guests, ANN)).toBe(false);
        expect(attendedOf(result.guests, BO)).toBe(true);
        expect(attendedOf(result.guests, CY)).toBe(false);
    });

    test("a confirmed guest nobody has marked counts as attended", async () => {
        const result = await getEventGuestsAction("host", EVENT_ID);
        expect(attendedOf(result.guests, ANN)).toBe(true);
    });

    test("before the start: no attendance and no eventStarted", async () => {
        seed({ ...confirmedAnn(), startAt: new Date(Date.now() + HOUR), endAt: new Date(Date.now() + 2 * HOUR) });
        const result = await getEventGuestsAction("host", EVENT_ID);
        expect(result.eventStarted).toBe(false);
        expect(result.guests.every((guest) => guest.attended === undefined)).toBe(true);
    });

    test("a guest's own entry never shows their mark", async () => {
        await mark(ANN, false);
        sessionDid = ANN;
        const result = await getEventGuestsAction("host", EVENT_ID);
        expect(result.canSeeGuests).toBe(false);
        expect(result.eventStarted).toBeUndefined();
        expect(JSON.stringify(result)).not.toContain("no_show");
        expect(result.guests.every((guest) => guest.attended === undefined)).toBe(true);
    });
});

describe("ticking after the show prompts the guest to review (reviews, step 11)", () => {
    test("BO, ticked after the show on an artist's event, gets 'Review this show' once; nobody else does", async () => {
        const host = fakeDb.col("Circles").docs.find((c) => c.handle === "host")!;
        host.metadata = { peerify: { managedIdentity: true, identityType: "band" } };
        fakeDb.col("Notifications").docs.length = 0;
        const prompts = () =>
            (fakeDb.col("Notifications").docs as any[]).filter((n) => n.type === "event_review_prompt");

        expect((await mark(BO, true)).success).toBe(true);
        expect(prompts().map((n) => n.userId)).toEqual([BO]);
        await mark(BO, false);
        await mark(BO, true);
        expect(prompts().map((n) => n.userId)).toEqual([BO]);
    });

    test("ticking during the show sends nothing", async () => {
        seed({ ...confirmedAnn(), startAt: new Date(Date.now() - HOUR), endAt: new Date(Date.now() + HOUR) });
        const host = fakeDb.col("Circles").docs.find((c) => c.handle === "host")!;
        host.metadata = { peerify: { managedIdentity: true, identityType: "band" } };
        expect((await mark(BO, true)).success).toBe(true);
        expect((fakeDb.col("Notifications").docs as any[]).filter((n) => n.type === "event_review_prompt")).toEqual([]);
    });
});

describe("'Ask guests to review' (2026-12-09)", () => {
    // A show four days ago, by an artist, with ANN confirmed: the hourly prompt missed it.
    const seedPastShow = () => {
        seed({
            ...confirmedAnn(),
            startAt: new Date(Date.now() - 98 * HOUR),
            endAt: new Date(Date.now() - 96 * HOUR),
        });
        const host = fakeDb.col("Circles").docs.find((c) => c.handle === "host")!;
        host.metadata = { peerify: { managedIdentity: true, identityType: "band" } };
        fakeDb.col("Notifications").docs.length = 0;
    };
    const prompts = () =>
        (fakeDb.col("Notifications").docs as any[])
            .filter((n) => n.type === "event_review_prompt")
            .map((n) => n.userId);

    test("the guest list offers it to organisers, and an organiser sends it once per person", async () => {
        seedPastShow();
        const before = (await getEventGuestsAction("host", EVENT_ID)).reviewPrompt;
        expect(before?.recipients).toBe(1);
        expect(before?.lastAskedAt).toBeUndefined();
        const res = await sendEventReviewPromptAction("host", EVENT_ID);
        expect(res).toEqual({ success: true, message: "Asked 1 person to review the show" });
        expect(prompts()).toEqual([ANN]);
        const after = (await getEventGuestsAction("host", EVENT_ID)).reviewPrompt;
        expect(!!after?.lastAskedAt).toBe(true);
        expect(after?.recipients).toBe(0);
        expect(after?.leftOut.asked).toBe(1);
        expect((await sendEventReviewPromptAction("host", EVENT_ID)).success).toBe(false);
        expect(prompts()).toEqual([ANN]);
    });

    test("the creator may send it; nobody else may, a guest included, and they never see it", async () => {
        for (const did of [ANN, MEMBER, FAN, undefined]) {
            seedPastShow();
            sessionDid = did;
            expect((await sendEventReviewPromptAction("host", EVENT_ID)).success).toBe(false);
            expect((await getEventGuestsAction("host", EVENT_ID)).reviewPrompt).toBeUndefined();
            expect(prompts()).toEqual([]);
        }
        seedPastShow();
        sessionDid = CREATOR;
        expect((await sendEventReviewPromptAction("host", EVENT_ID)).success).toBe(true);
    });

    test("not offered during the show", async () => {
        seed({ ...confirmedAnn(), startAt: new Date(Date.now() - HOUR), endAt: new Date(Date.now() + HOUR) });
        expect((await getEventGuestsAction("host", EVENT_ID)).reviewPrompt).toBeUndefined();
        expect((await sendEventReviewPromptAction("host", EVENT_ID)).success).toBe(false);
    });
});

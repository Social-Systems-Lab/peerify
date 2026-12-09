// Run: IS_BUILD=true bun test src/lib/data/event-review-prompts.test.ts
// "Review this show" prompts (reviews, step 11, 2026-12-08). The hourly cron prompts each one-off open
// event once, 24–48 hours after it ends: guests who came and crew who worked it, who may review it and
// haven't, get event_review_prompt; when guests said they're going but nobody was confirmed, the
// organisers get event_attendance_prompt instead (G9). In-memory fakes; sendNotifications is recorded.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";
import { features } from "@/lib/data/constants";

// The fields given, compared with toEqual (this project's bun:test types have no toMatchObject).
const expectFields = (actual: Record<string, unknown>, expected: Record<string, unknown>) =>
    expect(Object.fromEntries(Object.keys(expected).map((key) => [key, actual[key]]))).toEqual(expected);

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const HOST_ID = "64e6000000000000000000a1";
const EVENT_ID = "64e6000000000000000000e1";
const ORGANISER = "did:test:organiser";
const GUEST_MANAGER = "did:test:guest-manager";
const PLAIN_MEMBER = "did:test:plain-member";
const GUEST = "did:test:guest";
const GUEST_2 = "did:test:guest2";
const NO_SHOW = "did:test:noshow";
const UNVERIFIED = "did:test:unverified";
const REVIEWED = "did:test:reviewed";
const CREW = "did:test:crew";
const ABSENT_CREW = "did:test:absentcrew";
const HOST_ADMIN_GUEST = "did:test:hostadmin";

const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    // "See and manage guests" on the host circle: the guest manager only.
    isAuthorized: async (did: string | undefined, circleId: string, feature: unknown) =>
        did === GUEST_MANAGER && String(circleId) === HOST_ID && feature === features.events.guests,
}));

type Sent = { type: string; to: string[]; payload: any };
const sent: Sent[] = [];
const realNotifications = await import("@/lib/data/notifications");
mock.module("@/lib/data/notifications", () => ({
    ...realNotifications,
    sendNotifications: async (type: string, recipients: { did: string }[], payload: any) => {
        sent.push({ type, to: recipients.map((r) => r.did).sort(), payload });
    },
}));

const {
    processEventReviewPrompts,
    promptGuestAfterAttendanceTick,
    getManualReviewPromptState,
    sendManualReviewPrompt,
    MANUAL_REVIEW_PROMPT_NOBODY,
    MANUAL_REVIEW_PROMPT_UNAVAILABLE,
} = await import("./event-review-prompts");
const { buildNotificationBody } = realNotifications;
const { getPushCategoryForType, resolvePushUrl } = await import("./push");
const { GET: route } = await import("@/app/api/cron/event-review-prompts/route");
const { NextRequest } = await import("next/server");

const HOUR = 60 * 60 * 1000;
const NOW = new Date("2026-12-10T12:00:00Z");
const hoursBefore = (hours: number) => new Date(NOW.getTime() - hours * HOUR);

const person = (did: string, verified = true) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":")[2],
    name: `CANARY NAME ${did}`,
    circleType: "user",
    ...(verified ? { verificationStatus: "verified", isVerified: true } : { verificationStatus: "unverified" }),
});
const confirmed = (userDid: string, extra: Record<string, unknown> = {}) => ({
    userDid,
    confirmedAt: new Date(0),
    confirmedBy: ORGANISER,
    ...extra,
});
const eventDoc = (id: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(id),
    circleId: HOST_ID,
    createdBy: ORGANISER,
    title: "Home show",
    stage: "open",
    startAt: hoursBefore(32),
    endAt: hoursBefore(30),
    guestConfirmations: [
        confirmed(GUEST),
        confirmed(GUEST_2),
        confirmed(NO_SHOW, { attendance: "no_show" }),
        confirmed(UNVERIFIED),
        confirmed(REVIEWED),
        confirmed(HOST_ADMIN_GUEST),
    ],
    ...extra,
});
const going = (eventId: string, userDid: string, status = "going") => ({
    _id: new ObjectId(),
    eventId,
    circleId: HOST_ID,
    userDid,
    status,
    createdAt: new Date(0),
    updatedAt: new Date(0),
});

const seed = (events: Record<string, unknown>[], extra: Record<string, unknown[]> = {}) => {
    sent.length = 0;
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(HOST_ID),
                did: "did:test:hostband",
                handle: "hostband",
                name: "Host Band",
                circleType: "circle",
                metadata: { peerify: { managedIdentity: true, identityType: "band" } },
            },
            ...[ORGANISER, GUEST_MANAGER, PLAIN_MEMBER, GUEST, GUEST_2, NO_SHOW, REVIEWED, CREW, ABSENT_CREW].map(
                (did) => person(did),
            ),
            person(HOST_ADMIN_GUEST),
            person(UNVERIFIED, false),
        ],
        Events: events,
        Members: [
            { userDid: GUEST_MANAGER, circleId: HOST_ID, userGroups: ["moderators", "members"] },
            { userDid: PLAIN_MEMBER, circleId: HOST_ID, userGroups: ["members"] },
            // An admin of the only artist on the bill has nobody to review.
            { userDid: HOST_ADMIN_GUEST, circleId: HOST_ID, userGroups: ["admins", "members"] },
        ],
        Tasks: [
            {
                _id: new ObjectId(),
                circleId: HOST_ID,
                taskType: "shift",
                eventId: EVENT_ID,
                title: "Door",
                userGroups: [],
                participants: [
                    { userDid: CREW, joinedAt: new Date(0), verifiedAt: new Date(0) },
                    {
                        userDid: ABSENT_CREW,
                        joinedAt: new Date(0),
                        verifiedAt: new Date(0),
                        attendanceStatus: "did_not_attend",
                    },
                ],
            },
        ],
        Reviews: [
            {
                _id: new ObjectId(),
                kind: "event",
                eventId: EVENT_ID,
                subjectCircleId: HOST_ID,
                authorDid: REVIEWED,
                authorRole: "guest",
                text: "Already reviewed",
                visibility: "public_anonymous",
                createdAt: new Date(0),
                updatedAt: new Date(0),
            },
        ],
        EventRsvps: [],
        Notifications: [],
        ...extra,
    });
};
const eventById = (id: string) => fakeDb.col("Events").docs.find((e) => String(e._id) === id) as any;

beforeEach(() => seed([eventDoc(EVENT_ID)]));

describe("who gets 'Review this show'", () => {
    test("guests who came and crew who worked it; not no-shows, absent crew, the unverified, those who already reviewed, or an artist's admin", async () => {
        const stats = await processEventReviewPrompts({ now: NOW });
        expect(sent.map((s) => s.type)).toEqual(["event_review_prompt"]);
        expect(sent[0].to).toEqual([CREW, GUEST, GUEST_2].sort());
        expectFields(stats, { events: 1, promptedEvents: 1, reviewPrompts: 3, attendancePrompts: 0 });
    });

    test("the payload: the host circle, the event id and its name; no guest or organiser", async () => {
        await processEventReviewPrompts({ now: NOW });
        const { payload } = sent[0];
        expect(payload.eventId).toBe(EVENT_ID);
        expect(payload.eventName).toBe("Home show");
        expect(payload.circle.handle).toBe("hostband");
        expect(Object.keys(payload).sort()).toEqual(["circle", "eventId", "eventName"]);
        const json = JSON.stringify(payload);
        for (const canary of [GUEST, ORGANISER, "CANARY NAME"]) expect(json).not.toContain(canary);
    });

    test("text, push category and links: to the event page, with the review form or the guest list open", () => {
        const payload = { circle: { handle: "hostband" }, eventId: EVENT_ID, eventName: "Home show" };
        expect(buildNotificationBody("event_review_prompt", payload)).toBe("How was Home show? Review this show");
        expect(buildNotificationBody("event_attendance_prompt", payload)).toBe(
            "Tick who came to Home show so they can review the show",
        );
        for (const type of ["event_review_prompt", "event_attendance_prompt"]) {
            expect(getPushCategoryForType(type)).toBe("events");
        }
        expect(resolvePushUrl("event_review_prompt", payload)).toBe(`/circles/hostband/events/${EVENT_ID}?open=review`);
        expect(resolvePushUrl("event_attendance_prompt", payload)).toBe(
            `/circles/hostband/events/${EVENT_ID}?open=guests`,
        );
    });
});

describe("when", () => {
    test("window boundaries: ended 24 to 48 hours ago", async () => {
        const cases: [number, boolean][] = [
            [23.9, false],
            [24, true],
            [47.9, true],
            [48, false],
            [24 * 10, false],
        ];
        for (const [hours, expected] of cases) {
            seed([eventDoc(EVENT_ID, { endAt: hoursBefore(hours) })]);
            const stats = await processEventReviewPrompts({ now: NOW });
            expect([hours, stats.events]).toEqual([hours, expected ? 1 : 0]);
            expect([hours, !!eventById(EVENT_ID).reviewPromptSentAt]).toEqual([hours, expected]);
        }
    });

    test("runs only once per event: a second run, or a later one still in the window, sends nothing", async () => {
        await processEventReviewPrompts({ now: NOW });
        expect(eventById(EVENT_ID).reviewPromptSentAt).toEqual(NOW);
        // A prompted event isn't even looked at again.
        expect((await processEventReviewPrompts({ now: NOW })).events).toBe(0);
        await processEventReviewPrompts({ now: new Date(NOW.getTime() + 10 * HOUR) });
        expect(sent).toHaveLength(1);
    });

    test("two runs at the same time: only the one that claims the event notifies", async () => {
        await Promise.all([processEventReviewPrompts({ now: NOW }), processEventReviewPrompts({ now: NOW })]);
        expect(sent).toHaveLength(1);
    });

    test("repeating events and events that aren't open are skipped", async () => {
        for (const extra of [
            { recurrence: { frequency: "weekly", interval: 1 } },
            { stage: "draft" },
            { stage: "cancelled" },
        ]) {
            seed([eventDoc(EVENT_ID, extra)]);
            const stats = await processEventReviewPrompts({ now: NOW });
            expect(stats.events).toBe(0);
            expect(sent).toHaveLength(0);
            expect(eventById(EVENT_ID).reviewPromptSentAt).toBeUndefined();
        }
    });

    test("dry run: counts, notifies nobody, writes nothing", async () => {
        const before = JSON.stringify(fakeDb.col("Events").docs);
        const stats = await processEventReviewPrompts({ now: NOW, dryRun: true });
        expectFields(stats, { dryRun: true, events: 1, promptedEvents: 0, reviewPrompts: 3 });
        expect(sent).toHaveLength(0);
        expect(JSON.stringify(fakeDb.col("Events").docs)).toBe(before);
    });
});

describe("G9: going guests, nobody confirmed", () => {
    const openRsvpEvent = () => eventDoc(EVENT_ID, { guestConfirmations: [] });

    test("the organisers (creator and guest managers) get the attendance prompt; plain members don't", async () => {
        seed([openRsvpEvent()], { EventRsvps: [going(EVENT_ID, GUEST), going(EVENT_ID, GUEST_2)], Tasks: [] });
        const stats = await processEventReviewPrompts({ now: NOW });
        expect(sent.map((s) => [s.type, s.to])).toEqual([
            ["event_attendance_prompt", [GUEST_MANAGER, ORGANISER].sort()],
        ]);
        expectFields(stats, { reviewPrompts: 0, attendancePrompts: 2 });
    });

    test("crew still get their prompt alongside it", async () => {
        seed([openRsvpEvent()], { EventRsvps: [going(EVENT_ID, GUEST)] });
        await processEventReviewPrompts({ now: NOW });
        expect(sent.map((s) => s.type)).toEqual(["event_review_prompt", "event_attendance_prompt"]);
        expect(sent[0].to).toEqual([CREW]);
    });

    test("no prompt when only 'interested' or cancelled, or when someone was confirmed", async () => {
        seed([openRsvpEvent()], {
            EventRsvps: [going(EVENT_ID, GUEST, "interested"), going(EVENT_ID, GUEST_2, "cancelled")],
            Tasks: [],
        });
        await processEventReviewPrompts({ now: NOW });
        expect(sent).toHaveLength(0);
        // Claimed all the same: the next runs don't look at it again.
        expect(eventById(EVENT_ID).reviewPromptSentAt).toEqual(NOW);

        seed([eventDoc(EVENT_ID, { guestConfirmations: [confirmed(GUEST)] })], {
            EventRsvps: [going(EVENT_ID, GUEST), going(EVENT_ID, GUEST_2)],
        });
        await processEventReviewPrompts({ now: NOW });
        expect(sent.map((s) => s.type)).toEqual(["event_review_prompt"]);
    });
});

describe("the route", () => {
    test("Bearer secret required; ?dryRun=1 returns counts only", async () => {
        process.env.CRON_SECRET = "test-cron-secret";
        const call = (query: string, auth?: string) =>
            route(
                new NextRequest(`http://localhost/api/cron/event-review-prompts${query}`, {
                    headers: auth ? { authorization: auth } : {},
                }),
            );
        expect((await call("")).status).toBe(401);
        expect((await call("", "Bearer wrong")).status).toBe(401);
        const response = await call("?dryRun=1", "Bearer test-cron-secret");
        expect(response.status).toBe(200);
        const body = await response.json();
        expectFields(body, { success: true, dryRun: true });
        for (const canary of [GUEST, ORGANISER, "CANARY NAME"]) expect(JSON.stringify(body)).not.toContain(canary);
        expect(sent).toHaveLength(0);
    });
});

describe("ticked as attended after the show (Tim, 2026-12-08)", () => {
    const LATE = "did:test:late";
    const entryOf = (did: string) => eventById(EVENT_ID).guestConfirmations.find((c: any) => c.userDid === did);
    const tick = (did: string, at: Date = NOW) => {
        const entry = entryOf(did);
        if (entry) entry.attendance = "attended";
        else eventById(EVENT_ID).guestConfirmations.push(confirmed(did, { attendance: "attended" }));
        return promptGuestAfterAttendanceTick(EVENT_ID, did, at);
    };
    const seedWithLate = (extra: Record<string, unknown> = {}) => {
        seed([eventDoc(EVENT_ID, extra)]);
        fakeDb.col("Circles").docs.push(person(LATE));
    };

    test("an organiser ticks a guest after the show: the guest is prompted at once, and only once", async () => {
        seedWithLate({ endAt: hoursBefore(2), startAt: hoursBefore(4) });
        expect(await tick(LATE)).toBe(true);
        expect(sent.map((s) => [s.type, s.to])).toEqual([["event_review_prompt", [LATE]]]);
        expect(sent[0].payload.eventId).toBe(EVENT_ID);
        expect(entryOf(LATE).reviewPromptedAt).toEqual(NOW);
        // Unticked and ticked again: no second prompt.
        entryOf(LATE).attendance = "no_show";
        expect(await tick(LATE, new Date(NOW.getTime() + HOUR))).toBe(false);
        expect(sent).toHaveLength(1);
    });

    test("the hourly run later skips the guest who was already prompted, and prompts the rest", async () => {
        seedWithLate({ endAt: hoursBefore(2), startAt: hoursBefore(4) });
        await tick(LATE);
        const later = new Date(NOW.getTime() + 24 * HOUR);
        expect((await processEventReviewPrompts({ now: later, dryRun: true })).reviewPrompts).toBe(3);
        const stats = await processEventReviewPrompts({ now: later });
        expect(sent.map((s) => s.to)).toEqual([[LATE], [CREW, GUEST, GUEST_2].sort()]);
        expect(stats.reviewPrompts).toBe(3);
    });

    test("ticked after the hourly run (the G9 case): prompted; a guest the run prompted isn't prompted again", async () => {
        seedWithLate();
        await processEventReviewPrompts({ now: NOW });
        expect(entryOf(GUEST).reviewPromptedAt).toEqual(NOW);
        const later = new Date(NOW.getTime() + 30 * HOUR);
        expect(await tick(LATE, later)).toBe(true);
        expect(await tick(GUEST, later)).toBe(false);
        expect(sent.map((s) => s.to)).toEqual([[CREW, GUEST, GUEST_2].sort(), [LATE]]);
    });

    test("no prompt before the show ends, after reviews close, or to someone who can't or already did review", async () => {
        seedWithLate({ startAt: hoursBefore(1), endAt: new Date(NOW.getTime() + HOUR) });
        expect(await tick(LATE)).toBe(false);
        expect(entryOf(LATE).reviewPromptedAt).toBeUndefined();

        seedWithLate({ startAt: hoursBefore(24 * 31 + 2), endAt: hoursBefore(24 * 31) });
        expect(await tick(LATE)).toBe(false);

        seedWithLate({ endAt: hoursBefore(2), startAt: hoursBefore(4) });
        expect(await tick(REVIEWED)).toBe(false);
        expect(await tick(UNVERIFIED)).toBe(false);
        expect(await tick(HOST_ADMIN_GUEST)).toBe(false);
        expect(sent).toHaveLength(0);
    });

    test("two ticks at the same moment: one prompt", async () => {
        seedWithLate({ endAt: hoursBefore(2), startAt: hoursBefore(4) });
        eventById(EVENT_ID).guestConfirmations.push(confirmed(LATE, { attendance: "attended" }));
        const results = await Promise.all([
            promptGuestAfterAttendanceTick(EVENT_ID, LATE, NOW),
            promptGuestAfterAttendanceTick(EVENT_ID, LATE, NOW),
        ]);
        expect(results.filter(Boolean)).toHaveLength(1);
        expect(sent).toHaveLength(1);
    });
});

describe("asked by hand from the guest list (Tim, 2026-12-09; once per person)", () => {
    // A show the hourly run missed: it ended four days ago.
    const PAST = { startAt: hoursBefore(98), endAt: hoursBefore(96) };
    const entryOf = (did: string) => eventById(EVENT_ID).guestConfirmations.find((c: any) => c.userDid === did);
    // The default event: one reviewed, one incomplete profile, one admin of the artist (the no-show
    // and the absent crew member didn't come, so they aren't counted at all).
    const LEFT_OUT = {
        reviewed: 1,
        asked: 0,
        crewAskedOnce: 0,
        incompleteProfile: 1,
        ownArtist: 1,
        noArtist: 0,
        other: 0,
    };
    const completeProfile = (did: string) => {
        const circle = (fakeDb.col("Circles").docs as any[]).find((c: any) => c.did === did);
        circle.verificationStatus = "verified";
        circle.isVerified = true;
    };

    test("a past show: the people the hourly run would ask, with who is left out and why", async () => {
        seed([eventDoc(EVENT_ID, PAST)]);
        expect(await getManualReviewPromptState(EVENT_ID, NOW)).toEqual({ recipients: 3, leftOut: LEFT_OUT });
        expect(await sendManualReviewPrompt(EVENT_ID, NOW)).toEqual({ ok: true, sent: 3 });
        expect(sent.map((s) => [s.type, s.to])).toEqual([["event_review_prompt", [CREW, GUEST, GUEST_2].sort()]]);
        expect(sent[0].payload.eventId).toBe(EVENT_ID);
        expect(eventById(EVENT_ID).reviewPromptSentAt).toEqual(NOW);
        expect(entryOf(GUEST).reviewPromptedAt).toEqual(NOW);
        expect(await getManualReviewPromptState(EVENT_ID, NOW)).toEqual({
            lastAskedAt: NOW,
            recipients: 0,
            leftOut: { ...LEFT_OUT, asked: 2, crewAskedOnce: 1 },
        });

        // Pressed again with nobody new: nothing sent.
        const later = new Date(NOW.getTime() + HOUR);
        expect(await sendManualReviewPrompt(EVENT_ID, later)).toEqual({
            ok: false,
            message: MANUAL_REVIEW_PROMPT_NOBODY,
        });
        expect(sent).toHaveLength(1);
    });

    test("a guest who completes their profile later can be asked then, once; the others aren't asked again", async () => {
        seed([eventDoc(EVENT_ID, PAST)]);
        expect(await sendManualReviewPrompt(EVENT_ID, NOW)).toEqual({ ok: true, sent: 3 });

        completeProfile(UNVERIFIED);
        const later = new Date(NOW.getTime() + 24 * HOUR);
        expect(await getManualReviewPromptState(EVENT_ID, later)).toEqual({
            lastAskedAt: NOW,
            recipients: 1,
            leftOut: { ...LEFT_OUT, incompleteProfile: 0, asked: 2, crewAskedOnce: 1 },
        });
        expect(await sendManualReviewPrompt(EVENT_ID, later)).toEqual({ ok: true, sent: 1 });
        expect(sent[1].to).toEqual([UNVERIFIED]);
        expect(entryOf(UNVERIFIED).reviewPromptedAt).toEqual(later);
        // The first prompt's time stays on the event (it keeps the hourly run away).
        expect(eventById(EVENT_ID).reviewPromptSentAt).toEqual(NOW);
        expect((await getManualReviewPromptState(EVENT_ID, later))?.lastAskedAt).toEqual(later);
        expect((await sendManualReviewPrompt(EVENT_ID, later)).ok).toBe(false);
        expect(sent).toHaveLength(2);
    });

    test("crew are asked only with the show's first prompt", async () => {
        seed([eventDoc(EVENT_ID, { ...PAST, guestConfirmations: [confirmed(GUEST), confirmed(UNVERIFIED)] })]);
        // First press: the guest and the crew member.
        expect(await sendManualReviewPrompt(EVENT_ID, NOW)).toEqual({ ok: true, sent: 2 });
        expect(sent[0].to).toEqual([CREW, GUEST].sort());
        completeProfile(UNVERIFIED);
        expect(await sendManualReviewPrompt(EVENT_ID, NOW)).toEqual({ ok: true, sent: 1 });
        expect(sent[1].to).toEqual([UNVERIFIED]);
    });

    test("guests already prompted when ticked aren't asked again", async () => {
        seed([eventDoc(EVENT_ID, PAST)]);
        entryOf(GUEST).reviewPromptedAt = hoursBefore(50);
        expect(await getManualReviewPromptState(EVENT_ID, NOW)).toEqual({
            lastAskedAt: hoursBefore(50),
            recipients: 2,
            leftOut: { ...LEFT_OUT, asked: 1 },
        });
        expect(await sendManualReviewPrompt(EVENT_ID, NOW)).toEqual({ ok: true, sent: 2 });
        expect(sent[0].to).toEqual([CREW, GUEST_2].sort());
    });

    test("after the hourly run: only people who may review since then", async () => {
        seed([eventDoc(EVENT_ID)]);
        await processEventReviewPrompts({ now: NOW });
        expect(await getManualReviewPromptState(EVENT_ID, NOW)).toEqual({
            lastAskedAt: NOW,
            recipients: 0,
            leftOut: { ...LEFT_OUT, asked: 2, crewAskedOnce: 1 },
        });
        expect((await sendManualReviewPrompt(EVENT_ID, NOW)).ok).toBe(false);
        completeProfile(UNVERIFIED);
        expect(await sendManualReviewPrompt(EVENT_ID, NOW)).toEqual({ ok: true, sent: 1 });
        expect(sent.map((s) => s.to)).toEqual([[CREW, GUEST, GUEST_2].sort(), [UNVERIFIED]]);
    });

    test("asked by hand first: the hourly run then skips the show", async () => {
        seed([eventDoc(EVENT_ID, { startAt: hoursBefore(4), endAt: hoursBefore(2) })]);
        expect((await sendManualReviewPrompt(EVENT_ID, NOW)).ok).toBe(true);
        const stats = await processEventReviewPrompts({ now: new Date(NOW.getTime() + 24 * HOUR) });
        expect(stats.events).toBe(0);
        expect(sent).toHaveLength(1);
    });

    test("nobody to ask: nothing sent, nothing claimed", async () => {
        seed([eventDoc(EVENT_ID, { ...PAST, guestConfirmations: [confirmed(REVIEWED), confirmed(UNVERIFIED)] })], {
            Tasks: [],
        });
        expect(await getManualReviewPromptState(EVENT_ID, NOW)).toEqual({
            recipients: 0,
            leftOut: { ...LEFT_OUT, ownArtist: 0 },
        });
        expect(await sendManualReviewPrompt(EVENT_ID, NOW)).toEqual({
            ok: false,
            message: MANUAL_REVIEW_PROMPT_NOBODY,
        });
        expect(eventById(EVENT_ID).reviewPromptSentAt).toBeUndefined();
        expect(sent).toHaveLength(0);
    });

    test("no artist on the bill: counted apart from the artist's own admins", async () => {
        seed([eventDoc(EVENT_ID, PAST)]);
        (fakeDb.col("Circles").docs as any[]).find((c: any) => c.handle === "hostband").metadata = {};
        expect(await getManualReviewPromptState(EVENT_ID, NOW)).toEqual({
            recipients: 0,
            leftOut: { ...LEFT_OUT, ownArtist: 0, noArtist: 4 },
        });
    });

    test("not before the show ends, not once reviews close, not for repeating or unpublished events", async () => {
        const cases: Record<string, unknown>[] = [
            { startAt: hoursBefore(1), endAt: new Date(NOW.getTime() + HOUR) },
            { startAt: hoursBefore(24 * 30 + 2), endAt: hoursBefore(24 * 30) },
            { ...PAST, recurrence: { frequency: "weekly" } },
            { ...PAST, stage: "draft" },
        ];
        for (const extra of cases) {
            seed([eventDoc(EVENT_ID, extra)]);
            expect(await getManualReviewPromptState(EVENT_ID, NOW)).toBeNull();
            expect(await sendManualReviewPrompt(EVENT_ID, NOW)).toEqual({
                ok: false,
                message: MANUAL_REVIEW_PROMPT_UNAVAILABLE,
            });
        }
        // The last day of the window still counts.
        seed([eventDoc(EVENT_ID, { startAt: hoursBefore(24 * 30 - 1), endAt: hoursBefore(24 * 30 - 2) })]);
        expect((await getManualReviewPromptState(EVENT_ID, NOW))?.recipients).toBe(3);
        expect(sent).toHaveLength(0);
    });

    test("two clicks at the same moment: each person asked once", async () => {
        seed([eventDoc(EVENT_ID, PAST)]);
        const results = await Promise.all([
            sendManualReviewPrompt(EVENT_ID, NOW),
            sendManualReviewPrompt(EVENT_ID, NOW),
        ]);
        expect(results.filter((r) => r.ok)).toHaveLength(1);
        expect(sent.flatMap((s) => s.to).sort()).toEqual([CREW, GUEST, GUEST_2].sort());
    });
});

// Run: IS_BUILD=true bun test "src/app/circles/[handle]/events/event-review-write.test.ts"
// Writing an event review (reviews, step 4, 2026-12-07). Who may review: confirmed guests not marked a
// no-show, and confirmed crew on a shift linked to the event, with a verified profile, from the end of
// the show for 30 days, not on a repeating event. Which artists: artist circles on the bill, not one the
// reviewer admins or moderates. Crew may review the artist they crew for, labelled "Crew" (Tim,
// 2026-12-07). Saving: one text per artist (at least one), one visibility,
// editable until the window closes; a cleared box removes that review. Once a show has ended nobody can
// RSVP or cancel. In-memory fakes; session and permissions stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";
import { features } from "@/lib/data/constants";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async (did: string | undefined, circleId: string, feature: unknown) =>
        !!did && String(circleId) === HOST_ID && (feature === features.events.view || feature === features.events.rsvp),
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { getEventReviewStateAction, saveEventReviewsAction } = await import("./review-actions");
const { rsvpEventAction, cancelRsvpAction } = await import("./actions");
const { default: RsvpPanel, EVENT_ENDED_TEXT } = await import("@/components/modules/events/rsvp-panel");

// The host circle is itself an artist; a second artist is on the bill; a plain circle is on it too.
const HOST_ID = "64e5000000000000000000a1";
const ARTIST_2 = "64e5000000000000000000a2";
const PLAIN = "64e5000000000000000000a3";
const EVENT_ID = "64e5000000000000000000e1";
const GUEST = "did:test:guest";
const NO_SHOW = "did:test:noshow";
const CREW = "did:test:crew";
const ABSENT_CREW = "did:test:absentcrew";
const UNVERIFIED = "did:test:unverified";
const ADMIN_GUEST = "did:test:adminguest";
const STRANGER = "did:test:stranger";
const CREW_GUEST = "did:test:crewguest";
const MOD_GUEST = "did:test:modguest";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const person = (did: string, verified = true) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":")[2],
    name: did.split(":")[2],
    circleType: "user",
    ...(verified ? { verificationStatus: "verified", isVerified: true } : { verificationStatus: "unverified" }),
});
const artistCircle = (id: string, name: string) => ({
    _id: new ObjectId(id),
    did: `did:test:${name}`,
    handle: name,
    name,
    circleType: "circle",
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
});
const eventDoc = (extra: Record<string, unknown> = {}) => ({
    circleId: HOST_ID,
    additionalArtistCircleIds: [ARTIST_2, PLAIN],
    createdBy: "did:test:organiser",
    title: "Home show",
    description: "",
    stage: "open",
    visibility: "public",
    userGroups: [],
    startAt: new Date(Date.now() - 4 * HOUR),
    endAt: new Date(Date.now() - 2 * HOUR),
    guestConfirmations: [
        { userDid: GUEST, confirmedAt: new Date(0), confirmedBy: "did:test:organiser" },
        { userDid: NO_SHOW, confirmedAt: new Date(0), confirmedBy: "did:test:organiser", attendance: "no_show" },
        { userDid: UNVERIFIED, confirmedAt: new Date(0), confirmedBy: "did:test:organiser" },
        { userDid: ADMIN_GUEST, confirmedAt: new Date(0), confirmedBy: "did:test:organiser" },
        { userDid: CREW_GUEST, confirmedAt: new Date(0), confirmedBy: "did:test:organiser" },
        { userDid: MOD_GUEST, confirmedAt: new Date(0), confirmedBy: "did:test:organiser" },
    ],
    ...extra,
});
const shift = (participants: Record<string, unknown>[]) => ({
    _id: new ObjectId(),
    circleId: HOST_ID,
    taskType: "shift",
    eventId: EVENT_ID,
    title: "Door",
    participants,
    userGroups: [],
});
const seed = (extra: Record<string, unknown> = {}) => {
    const event = { _id: new ObjectId(EVENT_ID), ...eventDoc(extra) };
    fakeDb.reset({
        Circles: [
            artistCircle(HOST_ID, "hostband"),
            artistCircle(ARTIST_2, "secondband"),
            { _id: new ObjectId(PLAIN), did: "did:test:plain", handle: "plain", name: "Plain", circleType: "circle" },
            ...[GUEST, NO_SHOW, CREW, ABSENT_CREW, ADMIN_GUEST, STRANGER, CREW_GUEST, MOD_GUEST].map((did) =>
                person(did),
            ),
            person(UNVERIFIED, false),
        ],
        Events: [event],
        EventRsvps: [GUEST, NO_SHOW, UNVERIFIED, ADMIN_GUEST, STRANGER].map((userDid) => ({
            eventId: EVENT_ID,
            circleId: HOST_ID,
            userDid,
            status: "going",
            updatedAt: new Date(),
        })),
        Members: [
            { userDid: ADMIN_GUEST, circleId: ARTIST_2, userGroups: ["admins", "members"] },
            { userDid: CREW, circleId: HOST_ID, userGroups: ["crew", "members"] },
            { userDid: CREW_GUEST, circleId: ARTIST_2, userGroups: ["crew", "members"] },
            { userDid: MOD_GUEST, circleId: HOST_ID, userGroups: ["moderators", "members"] },
        ],
        Tasks: [
            shift([
                { userDid: CREW, joinedAt: new Date(0), verifiedAt: new Date(0) },
                {
                    userDid: ABSENT_CREW,
                    joinedAt: new Date(0),
                    verifiedAt: new Date(0),
                    attendanceStatus: "did_not_attend",
                },
            ]),
        ],
        Reviews: [],
    });
    fakeDb.setAggregateResult("Events", [{ ...event, _id: EVENT_ID }]);
};
const state = () => getEventReviewStateAction("hostband", EVENT_ID);
const save = (texts: Record<string, string>, visibility = "public_anonymous") =>
    saveEventReviewsAction("hostband", EVENT_ID, { visibility: visibility as any, texts });
const reviews = () =>
    fakeDb.col("Reviews").docs as {
        authorDid: string;
        subjectCircleId: string;
        text: string;
        visibility: string;
        authorRole: string;
    }[];

beforeEach(() => {
    sessionDid = GUEST;
    seed();
});

describe("who may review", () => {
    test("a confirmed guest who came: both artists on the bill, not the plain circle", async () => {
        const result = await state();
        expect(result.canReview).toBe(true);
        if (!result.canReview) return;
        expect(result.role).toBe("guest");
        expect(result.artists.map((a) => a.circleId)).toEqual([HOST_ID, ARTIST_2]);
        expect(new Date(result.closesAt).getTime()).toBeGreaterThan(Date.now() + 29 * DAY);
    });

    test("crew on a linked shift may review every artist on the bill, the one they crew for included, as Crew", async () => {
        sessionDid = CREW;
        const result = await state();
        expect(result.canReview).toBe(true);
        if (!result.canReview) return;
        expect(result.role).toBe("crew");
        expect(result.artists.map((a) => a.circleId)).toEqual([HOST_ID, ARTIST_2]);
        expect((await save({ [HOST_ID]: "My band", [ARTIST_2]: "The support" })).success).toBe(true);
        expect(reviews().map((r) => [r.subjectCircleId, r.authorRole])).toEqual([
            [HOST_ID, "crew"],
            [ARTIST_2, "crew"],
        ]);
    });

    test("a guest in an artist's crew may review that artist too: that review is labelled Crew", async () => {
        sessionDid = CREW_GUEST;
        const result = await state();
        expect(result.canReview && result.artists.map((a) => a.circleId)).toEqual([HOST_ID, ARTIST_2]);
        await save({ [HOST_ID]: "Great host band", [ARTIST_2]: "My crew's band" });
        expect(reviews().map((r) => [r.subjectCircleId, r.authorRole])).toEqual([
            [HOST_ID, "guest"],
            [ARTIST_2, "crew"],
        ]);
    });

    test("an artist's moderator who came can't review that artist", async () => {
        sessionDid = MOD_GUEST;
        const result = await state();
        expect(result.canReview && result.artists.map((a) => a.circleId)).toEqual([ARTIST_2]);
        await save({ [HOST_ID]: "Mine", [ARTIST_2]: "Theirs" });
        expect(reviews().map((r) => r.subjectCircleId)).toEqual([ARTIST_2]);
    });

    test("an artist's admin who came can't review that artist", async () => {
        sessionDid = ADMIN_GUEST;
        const result = await state();
        expect(result.canReview && result.artists.map((a) => a.circleId)).toEqual([HOST_ID]);
    });

    for (const [who, did] of [
        ["a guest marked a no-show", NO_SHOW],
        ["crew marked absent", ABSENT_CREW],
        ["someone who clicked Attend but wasn't confirmed", STRANGER],
        ["a confirmed guest whose profile isn't verified", UNVERIFIED],
        ["a signed-out visitor", undefined],
    ] as const) {
        test(`not ${who}`, async () => {
            sessionDid = did;
            expect((await state()).canReview).toBe(false);
            expect((await save({ [HOST_ID]: "Great" })).success).toBe(false);
            expect(reviews()).toHaveLength(0);
        });
    }

    test("not before the show has ended", async () => {
        seed({ endAt: new Date(Date.now() + HOUR) });
        expect((await state()).canReview).toBe(false);
        expect((await save({ [HOST_ID]: "Great" })).success).toBe(false);
    });

    test("not 30 days after it ended", async () => {
        seed({ startAt: new Date(Date.now() - 31 * DAY - HOUR), endAt: new Date(Date.now() - 31 * DAY) });
        expect((await state()).canReview).toBe(false);
        expect((await save({ [HOST_ID]: "Great" })).message).toContain("30 days");
    });

    test("not on a repeating event, nor a cancelled one", async () => {
        seed({ recurrence: { frequency: "weekly", interval: 1 } });
        expect((await state()).canReview).toBe(false);
        seed({ stage: "cancelled" });
        expect((await state()).canReview).toBe(false);
    });
});

describe("saving", () => {
    test("one review per artist with text, all with the chosen visibility, written as a guest", async () => {
        expect((await save({ [HOST_ID]: "  Lovely set  ", [ARTIST_2]: "" })).success).toBe(true);
        expect(reviews()).toHaveLength(1);
        const [review] = reviews();
        expect([review.authorDid, review.subjectCircleId, review.text, review.visibility, review.authorRole]).toEqual([
            GUEST,
            HOST_ID,
            "Lovely set",
            "public_anonymous",
            "guest",
        ]);
    });

    test("at least one text is needed", async () => {
        expect((await save({ [HOST_ID]: " ", [ARTIST_2]: "" })).success).toBe(false);
        expect(reviews()).toHaveLength(0);
    });

    test("texts for artists the reviewer may not review are ignored", async () => {
        sessionDid = ADMIN_GUEST;
        await save({ [HOST_ID]: "Good", [ARTIST_2]: "My own band, brilliant", [PLAIN]: "Plain" });
        expect(reviews().map((r) => r.subjectCircleId)).toEqual([HOST_ID]);
    });

    test("too long is refused", async () => {
        expect((await save({ [HOST_ID]: "x".repeat(2001) })).success).toBe(false);
    });

    test("reopening loads the saved reviews; editing updates them; a cleared box removes that review", async () => {
        await save({ [HOST_ID]: "First", [ARTIST_2]: "Second" });
        const before = await state();
        expect(before.canReview && before.myReviews.map((r) => r.text).sort()).toEqual(["First", "Second"]);

        expect((await save({ [HOST_ID]: "Edited", [ARTIST_2]: "" }, "public_named")).success).toBe(true);
        expect(reviews()).toHaveLength(1);
        const [review] = reviews();
        expect([review.subjectCircleId, review.text, review.visibility]).toEqual([HOST_ID, "Edited", "public_named"]);
    });

    test("an unknown visibility is refused", async () => {
        expect((await save({ [HOST_ID]: "Great" }, "everyone")).success).toBe(false);
    });
});

describe("an ended event's RSVP box", () => {
    test("nobody can RSVP or cancel once it has ended", async () => {
        sessionDid = STRANGER;
        expect(await rsvpEventAction("hostband", EVENT_ID, "interested")).toEqual({
            success: false,
            message: "This event has ended",
        });
        expect((await cancelRsvpAction("hostband", EVENT_ID)).success).toBe(false);
    });

    const render = (props: Partial<React.ComponentProps<typeof RsvpPanel>>) =>
        renderToStaticMarkup(
            React.createElement(RsvpPanel, {
                event: { attendees: 3, userRsvpStatus: "going" } as any,
                size: "full",
                signedIn: true,
                signInHref: "/login",
                isPending: false,
                onAttend: () => undefined,
                onInterested: () => undefined,
                onCancel: () => undefined,
                ...props,
            }),
        );

    test("says it has ended, with no RSVP buttons", () => {
        const html = render({ ended: true });
        expect(html).toContain(EVENT_ENDED_TEXT);
        for (const label of ["Attend", "Interested", "Join the waiting list", "Cancel RSVP"]) {
            expect(html).not.toContain(`>${label}<`);
        }
        expect(html).not.toContain("Review this show");
    });

    test("offers 'Review this show' to someone who may review", () => {
        const html = render({ ended: true, review: { label: "Review this show", onClick: () => undefined } });
        expect(html).toContain("Review this show");
    });

    test("offers 'Feedback for the host' next to it, to someone who may give it", () => {
        const html = render({
            ended: true,
            review: { label: "Review this show", onClick: () => undefined },
            hostFeedback: { label: "Feedback for the host", onClick: () => undefined },
        });
        expect(html).toContain("Review this show");
        expect(html).toContain("Feedback for the host");
        expect(render({ ended: true })).not.toContain("Feedback for the host");
    });

    test("before the end, the usual buttons", () => {
        const html = render({ ended: false });
        expect(html).toContain("Cancel RSVP");
        expect(html).not.toContain(EVENT_ENDED_TEXT);
    });
});

describe("hidden or removed reviews are locked (reviews, steps 12-13)", () => {
    const doc = (subjectCircleId: string) =>
        (fakeDb.col("Reviews").docs as any[]).find((r) => r.subjectCircleId === subjectCircleId);

    test("a hidden review: left as it is when its box is unchanged or empty; a changed box refuses the save", async () => {
        await save({ [HOST_ID]: "Host review", [ARTIST_2]: "Second review" });
        doc(HOST_ID).hiddenAt = new Date();
        // Unchanged or empty: the other review still saves, the hidden one stays as it was.
        for (const hostText of ["Host review", ""]) {
            const result = await save(
                { [HOST_ID]: hostText, [ARTIST_2]: `Second, edited ${hostText.length}` },
                "public_named",
            );
            expect(result.success).toBe(true);
            expect(doc(HOST_ID).text).toBe("Host review");
            expect(doc(HOST_ID).visibility).toBe("public_anonymous");
        }
        expect(doc(ARTIST_2).text).toBe("Second, edited 0");
        const changed = await save({ [HOST_ID]: "Rewritten", [ARTIST_2]: "Another edit" });
        expect(changed).toEqual({
            success: false,
            message: "Your review is hidden while we look at it, so it can't be changed for now.",
        });
        expect(doc(HOST_ID).text).toBe("Host review");
        expect(doc(ARTIST_2).text).toBe("Second, edited 0");
    });

    test("a removed review can't be rewritten or deleted", async () => {
        await save({ [HOST_ID]: "Host review" });
        doc(HOST_ID).removedAt = new Date();
        expect((await save({ [HOST_ID]: "A new one" })).success).toBe(false);
        expect((await save({ [HOST_ID]: "", [ARTIST_2]: "Second review" })).success).toBe(true);
        expect(doc(HOST_ID).text).toBe("Host review");
        expect(doc(HOST_ID).removedAt instanceof Date).toBe(true);
    });
});

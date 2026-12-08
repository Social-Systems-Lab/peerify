// Run: IS_BUILD=true bun test "src/app/circles/[handle]/reviews/review-leaks.test.ts"
// The public Reviews tab (reviews, step 5, 2026-12-07), checked with canary strings in what the tab
// renders and in the data it is built from:
// - private review text reaches only the artist's admins and the review's own author: never a signed-out
//   visitor, another user, a member or a moderator;
// - an anonymous review never carries its author's DID, handle or name, not even to the artist's admins;
// - a private venue's name and the event's street and own address never appear; a public venue is named;
// - a guest marked a no-show after writing loses their review from the tab, and gets it back if ticked;
// - the first public review switches the Reviews module on once; after the artist switches it off, a
//   later review doesn't switch it back on; a private review never switches it on.
// In-memory fakes; session and permissions stubbed.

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
    isAuthorized: async (did: string | undefined, circleId: string, feature: unknown) => {
        if (feature === features.settings.edit_pages) return did === ARTIST_ADMIN;
        return (
            !!did &&
            String(circleId) === ARTIST_ID &&
            (feature === features.events.view || feature === features.events.rsvp)
        );
    },
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
// The Report button (step 12) uses the router.
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({ ...realNavigation, useRouter: () => ({ refresh: () => undefined }) }));

const { default: ReviewsModule } = await import("@/components/modules/reviews/reviews");
const { getReviewsForCircle } = await import("@/lib/data/review");
const { default: ReviewsHighlightsCard } = await import("@/components/modules/reviews/reviews-highlights-card");
const { DEFAULT_REVIEWER_PICTURE } = await import("@/components/modules/reviews/review-author-avatar");
const { saveEventReviewsAction } = await import("@/app/circles/[handle]/events/review-actions");
const { markEventGuestAttendanceAction } = await import("@/app/circles/[handle]/events/actions");
const { setModuleEnabledAction } = await import("@/app/circles/[handle]/settings/pages/actions");

const ARTIST_ID = "64e5000000000000000000b1";
const PRIVATE_VENUE_ID = "64e5000000000000000000b2";
const PUBLIC_VENUE_ID = "64e5000000000000000000b3";
const HOME_EVENT = "64e5000000000000000000c1";
const VENUE_EVENT = "64e5000000000000000000c2";

const ANON = "did:test:canary-anon-did";
const NAMED = "did:test:named";
const PRIVATE_AUTHOR = "did:test:private-author";
const ARTIST_ADMIN = "did:test:artist-admin";
const MODERATOR = "did:test:moderator";
const MEMBER = "did:test:member";
const STRANGER = "did:test:stranger";

const CANARY = {
    privateText: "CANARY_PRIVATE_REVIEW_TEXT",
    anonHandle: "canary-anon-handle",
    anonName: "CANARY ANON NAME",
    anonPicture: "https://cdn.example/canary-anon-avatar.png",
    privateVenue: "CANARY PRIVATE VENUE",
    street: "CANARY STREET 1",
    ownCity: "CANARYOWNCITY",
};

const NAMED_PICTURE = "https://cdn.example/named-avatar.png";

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
const ended = { startAt: new Date("2026-12-05T18:00:00Z"), endAt: new Date(Date.now() - HOUR) };
const confirmations = [ANON, NAMED, PRIVATE_AUTHOR].map((userDid) => ({
    userDid,
    confirmedAt: new Date(0),
    confirmedBy: ARTIST_ADMIN,
}));
const homeEvent = () => ({
    _id: new ObjectId(HOME_EVENT),
    circleId: ARTIST_ID,
    createdBy: ARTIST_ADMIN,
    title: "Living room show",
    description: "",
    stage: "open",
    visibility: "public",
    userGroups: [],
    ...ended,
    tags: { venueType: "home" },
    location: { precision: 4, street: CANARY.street, city: CANARY.ownCity, lngLat: { lng: 18.4, lat: -33.9 } },
    metadata: {
        peerify: {
            venueDisclosure: "private",
            venueCircleId: PRIVATE_VENUE_ID,
            locationDisclosure: "secret_after_acceptance",
            publicLocationLabel: "Cape Town",
        },
    },
    guestConfirmations: confirmations,
});
const venueEvent = () => ({
    ...homeEvent(),
    _id: new ObjectId(VENUE_EVENT),
    title: "Club show",
    tags: { venueType: "public_venue" },
    metadata: { peerify: { venueDisclosure: "public", venueCircleId: PUBLIC_VENUE_ID } },
});
const review = (authorDid: string, visibility: string, text: string, eventId = HOME_EVENT) => ({
    _id: new ObjectId(),
    kind: "event",
    subjectCircleId: ARTIST_ID,
    eventId,
    authorDid,
    authorRole: "guest",
    text,
    visibility,
    createdAt: new Date(),
    updatedAt: new Date(),
});

const seed = (reviews: Record<string, unknown>[] = [], artistExtra: Record<string, unknown> = {}) => {
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(ARTIST_ID),
                did: "did:test:artist",
                handle: "artist",
                name: "The Artist",
                circleType: "circle",
                enabledModules: ["home", "feed", "settings", "events"],
                metadata: { peerify: { managedIdentity: true, identityType: "band" } },
                ...artistExtra,
            },
            {
                _id: new ObjectId(PRIVATE_VENUE_ID),
                did: "did:test:pv",
                handle: "pv",
                name: CANARY.privateVenue,
                circleType: "circle",
            },
            {
                _id: new ObjectId(PUBLIC_VENUE_ID),
                did: "did:test:v",
                handle: "v",
                name: "The Blue Room",
                circleType: "circle",
            },
            user(ANON, { handle: CANARY.anonHandle, name: CANARY.anonName, picture: { url: CANARY.anonPicture } }),
            user(NAMED, { name: "Nadia Named", picture: { url: NAMED_PICTURE } }),
            ...[PRIVATE_AUTHOR, ARTIST_ADMIN, MODERATOR, MEMBER, STRANGER].map((did) => user(did)),
        ],
        Events: [homeEvent(), venueEvent()],
        EventRsvps: [ANON, NAMED, PRIVATE_AUTHOR].map((userDid) => ({
            eventId: HOME_EVENT,
            circleId: ARTIST_ID,
            userDid,
            status: "going",
            updatedAt: new Date(),
        })),
        Members: [
            { userDid: ARTIST_ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: MODERATOR, circleId: ARTIST_ID, userGroups: ["moderators", "members"] },
            { userDid: MEMBER, circleId: ARTIST_ID, userGroups: ["members"] },
        ],
        Reviews: reviews,
    });
    fakeDb.setAggregateResult("Events", [{ ...homeEvent(), _id: HOME_EVENT }]);
};
const allReviews = () => [
    review(ANON, "public_anonymous", "Anonymous words"),
    review(NAMED, "public_named", "Named words", VENUE_EVENT),
    review(PRIVATE_AUTHOR, "private", CANARY.privateText),
];

const artistCircle = { _id: ARTIST_ID, handle: "artist", name: "The Artist" } as any;
// What the tab sends: the rendered HTML, plus the data it was built from.
const tabOutput = async () =>
    renderToStaticMarkup(await ReviewsModule({ circle: artistCircle })) +
    JSON.stringify(await getReviewsForCircle(ARTIST_ID, sessionDid));
const stored = () => fakeDb.col("Circles").docs.find((c: any) => String(c._id) === ARTIST_ID) as Record<string, any>;

beforeEach(() => {
    sessionDid = undefined;
    seed(allReviews());
});

describe("who sees what", () => {
    for (const [who, did] of [
        ["a signed-out visitor", undefined],
        ["another user", STRANGER],
        ["a member", MEMBER],
        ["a moderator", MODERATOR],
    ] as const) {
        test(`${who}: the public reviews, no private text`, async () => {
            sessionDid = did;
            const out = await tabOutput();
            expect(out).toContain("Anonymous words");
            expect(out).toContain("Named words");
            expect(out).not.toContain(CANARY.privateText);
            expect(out).not.toContain("Private to you");
        });
    }

    test("the artist's admin: also the private review, under 'Private to you', without its author", async () => {
        sessionDid = ARTIST_ADMIN;
        const data = await getReviewsForCircle(ARTIST_ID, ARTIST_ADMIN);
        expect(data.privateToAdmins.map((r) => r.text)).toEqual([CANARY.privateText]);
        expect(data.privateToAdmins[0].authorName).toBe("Anonymous guest");
        const out = await tabOutput();
        expect(out).toContain("Private to you");
        expect(out).not.toContain(PRIVATE_AUTHOR);
        expect(out).not.toContain("private-author");
    });

    test("the private review's author sees it as theirs; nobody else's private review", async () => {
        sessionDid = PRIVATE_AUTHOR;
        const data = await getReviewsForCircle(ARTIST_ID, PRIVATE_AUTHOR);
        expect(data.myPrivate.map((r) => r.text)).toEqual([CANARY.privateText]);
        expect(data.privateToAdmins).toEqual([]);
        expect(await tabOutput()).toContain("Your private reviews");
    });

    test("the anonymous reviewer's own review is marked as theirs, to them only", async () => {
        sessionDid = ANON;
        expect((await getReviewsForCircle(ARTIST_ID, ANON)).public.find((r) => r.isMine)?.text).toBe("Anonymous words");
        sessionDid = STRANGER;
        expect((await getReviewsForCircle(ARTIST_ID, STRANGER)).public.some((r) => r.isMine)).toBe(false);
    });
});

describe("anonymity and private venues", () => {
    for (const [who, did] of [
        ["a signed-out visitor", undefined],
        ["another user", STRANGER],
        ["the artist's admin", ARTIST_ADMIN],
    ] as const) {
        test(`${who}: no trace of the anonymous author, the private venue or the address`, async () => {
            sessionDid = did;
            const out = await tabOutput();
            for (const secret of [
                ANON,
                CANARY.anonHandle,
                CANARY.anonName,
                CANARY.anonPicture,
                CANARY.privateVenue,
                CANARY.street,
                CANARY.ownCity,
            ]) {
                expect(out).not.toContain(secret);
            }
            expect(out).not.toContain("authorDid");
            expect(out).toContain("Anonymous guest");
            expect(out).toContain("Attended");
            expect(out).toContain("Home show · Cape Town · Dec 2026");
        });
    }

    for (const disclosure of ["public", "approximate"]) {
        test(`a show whose location is ${disclosure}: its city, never its street`, async () => {
            const event = fakeDb.col("Events").docs.find((e: any) => String(e._id) === HOME_EVENT) as any;
            event.metadata.peerify.locationDisclosure = disclosure;
            const out = await tabOutput();
            expect(out).toContain(`Home show · ${CANARY.ownCity} · Dec 2026`);
            expect(out).not.toContain(CANARY.street);
            expect(out).not.toContain(CANARY.privateVenue);
        });
    }

    test("avatars: the named author's picture links to their profile; the anonymous one is the default", async () => {
        for (const did of [undefined, STRANGER, ARTIST_ADMIN]) {
            sessionDid = did;
            // What getReviewHighlights hands the card once its module and access checks pass (this
            // file's auth stub doesn't grant reviews.view): the signed-out view's public reviews.
            const highlights = (await getReviewsForCircle(ARTIST_ID, null)).public.slice(0, 3);
            const card = renderToStaticMarkup(
                React.createElement(ReviewsHighlightsCard, { circleHandle: "artist", reviews: highlights }),
            );
            for (const out of [await tabOutput(), card + JSON.stringify(highlights)]) {
                expect(out).not.toContain(CANARY.anonPicture);
                expect(out).not.toContain("canary-anon");
                expect(out).toContain(NAMED_PICTURE);
            }
            for (const html of [renderToStaticMarkup(await ReviewsModule({ circle: artistCircle })), card]) {
                expect(html).toContain(`src="${DEFAULT_REVIEWER_PICTURE}" alt="" class="`);
                expect(html).toContain(`data-testid="review-avatar-anonymous"`);
                expect(html).toContain(`href="/circles/named"><img src="${NAMED_PICTURE}"`);
            }
        }
    });

    test("a named review shows its author and a public venue by name", async () => {
        const out = await tabOutput();
        expect(out).toContain("Nadia Named");
        expect(out).toContain("The Blue Room · Dec 2026");
        expect(out).not.toContain(NAMED);
    });
});

describe("a guest marked a no-show after writing", () => {
    test("their review leaves the tab, and comes back when they're ticked again", async () => {
        sessionDid = ARTIST_ADMIN;
        expect((await markEventGuestAttendanceAction("artist", HOME_EVENT, ANON, false)).success).toBe(true);
        sessionDid = undefined;
        expect(await tabOutput()).not.toContain("Anonymous words");
        sessionDid = ARTIST_ADMIN;
        await markEventGuestAttendanceAction("artist", HOME_EVENT, ANON, true);
        sessionDid = undefined;
        expect(await tabOutput()).toContain("Anonymous words");
    });
});

describe("a guest in the artist's crew", () => {
    test("their review is labelled Crew, and unticking them still hides it", async () => {
        seed([]);
        fakeDb.col("Members").docs.push({ userDid: NAMED, circleId: ARTIST_ID, userGroups: ["crew", "members"] });
        sessionDid = NAMED;
        expect(
            (
                await saveEventReviewsAction("artist", HOME_EVENT, {
                    visibility: "public_named",
                    texts: { [ARTIST_ID]: "Crew words" },
                })
            ).success,
        ).toBe(true);
        sessionDid = undefined;
        let out = await tabOutput();
        expect(out).toContain("Crew words");
        expect(out).toContain(">Crew<");
        expect(out).not.toContain(">Attended<");

        sessionDid = ARTIST_ADMIN;
        await markEventGuestAttendanceAction("artist", HOME_EVENT, NAMED, false);
        sessionDid = undefined;
        out = await tabOutput();
        expect(out).not.toContain("Crew words");
    });
});

describe("switching the module on", () => {
    beforeEach(() => seed([]));

    test("the first public review switches Reviews on", async () => {
        sessionDid = ANON;
        expect(
            (
                await saveEventReviewsAction("artist", HOME_EVENT, {
                    visibility: "public_anonymous",
                    texts: { [ARTIST_ID]: "Wow" },
                })
            ).success,
        ).toBe(true);
        expect(stored().enabledModules).toContain("reviews");
        expect(stored().reviewsAutoEnabledAt instanceof Date).toBe(true);
    });

    test("a private review doesn't", async () => {
        sessionDid = PRIVATE_AUTHOR;
        await saveEventReviewsAction("artist", HOME_EVENT, { visibility: "private", texts: { [ARTIST_ID]: "Quiet" } });
        expect(stored().enabledModules).not.toContain("reviews");
    });

    test("once the artist switches it off, a later public review leaves it off", async () => {
        sessionDid = ANON;
        await saveEventReviewsAction("artist", HOME_EVENT, {
            visibility: "public_anonymous",
            texts: { [ARTIST_ID]: "Wow" },
        });
        sessionDid = ARTIST_ADMIN;
        expect((await setModuleEnabledAction(ARTIST_ID, "reviews", false)).success).toBe(true);
        sessionDid = NAMED;
        await saveEventReviewsAction("artist", HOME_EVENT, {
            visibility: "public_named",
            texts: { [ARTIST_ID]: "Again" },
        });
        expect(stored().enabledModules).not.toContain("reviews");
    });
});

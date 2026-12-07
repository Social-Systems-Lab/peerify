// Run: IS_BUILD=true bun test "src/app/circles/[handle]/reviews/reviews-module.test.ts"
// Reviews module skeleton (reviews, step 3, 2026-12-07):
// - the Reviews tab exists only when the module is on, and is public (logged out too);
// - only artist profiles can switch it on in Settings → Pages; switching it off always works;
// - enableReviewsModuleIfFirstTime switches it on once, and never again after the artist turns it off;
// - shapeReviewForPublic, the only public shape of a review: an anonymous review carries no author at
//   all, private/hidden/removed reviews never come out, and a private venue is never named.
// In-memory fakes; the session and the settings permission are stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async (did: string | undefined) => !!did && did === OWNER,
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    notFound: () => {
        throw new Error("NOT_FOUND");
    },
}));

const { POST: access } = await import("@/app/api/access/route");
const { setModuleEnabledAction } = await import("@/app/circles/[handle]/settings/pages/actions");
const { default: ReviewsPage } = await import("./page");
const { enableReviewsModuleIfFirstTime, shapeReviewForPublic } = await import("@/lib/data/review");
const { reviewEventLine } = await import("@/lib/reviews/review-display");
const { SAFE_CIRCLE_PROJECTION } = await import("@/lib/data/circle");
const { features, getDefaultAccessRules, modules } = await import("@/lib/data/constants");

const OWNER = "did:test:owner";
const ARTIST_ID = "652000000000000000000a01";
const BAND_ID = "652000000000000000000a02";
const MODULES = ["home", "feed", "followers", "settings", "events"];

const artist = (extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(ARTIST_ID),
    did: "did:test:artist",
    handle: "artist",
    name: "The Artist",
    circleType: "circle",
    createdBy: OWNER,
    publishStatus: "published",
    enabledModules: MODULES,
    metadata: { peerify: { managedIdentity: true, identityType: "artist" } },
    ...extra,
});
// A plain circle, not an artist identity.
const band = () => ({
    _id: new ObjectId(BAND_ID),
    did: "did:test:band",
    handle: "band",
    name: "Plain Circle",
    circleType: "circle",
    createdBy: OWNER,
    publishStatus: "published",
    enabledModules: MODULES,
});
const seed = (artistExtra: Record<string, unknown> = {}) =>
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(), did: OWNER, handle: "owner", name: "Owner", circleType: "user" },
            artist(artistExtra),
            band(),
        ],
    });
const stored = (id = ARTIST_ID) =>
    fakeDb.col("Circles").docs.find((circle: any) => String(circle._id) === id) as Record<string, any>;
const guard = async (handle: string) => {
    const response = await access(
        new Request("http://localhost/api/access", {
            method: "POST",
            body: JSON.stringify({ circleHandle: handle, moduleHandle: "reviews" }),
        }),
    );
    return (await response.json()) as { authorized?: boolean; notFound?: boolean };
};

beforeEach(() => {
    sessionDid = undefined;
    seed();
});

describe("the module", () => {
    test("is registered after Crew, public to view, replies and featuring for admins", () => {
        const handles = modules.map((m) => m.handle);
        expect(handles.indexOf("reviews")).toBe(handles.indexOf("crew") + 1);
        expect(features.reviews.view.defaultUserGroups).toContain("everyone");
        expect(features.reviews.reply.defaultUserGroups).toEqual(["admins"]);
        expect(features.reviews.feature.defaultUserGroups).toEqual(["admins"]);
        expect(getDefaultAccessRules().reviews.view).toContain("everyone");
    });

    test("isn't on by default", async () => {
        expect((await guard("artist")).notFound).toBe(true);
    });

    test("when on, the tab is open to a signed-out visitor and shows the empty state", async () => {
        seed({ enabledModules: [...MODULES, "reviews"] });
        expect((await guard("artist")).authorized).toBe(true);
        const page = (await ReviewsPage({ params: Promise.resolve({ handle: "artist" }) })) as any;
        expect(page.props.circle.handle).toBe("artist");
    });

    test("an artist's admin can switch it on and off; the tab follows", async () => {
        sessionDid = OWNER;
        expect((await setModuleEnabledAction(ARTIST_ID, "reviews", true)).success).toBe(true);
        expect(stored().enabledModules).toContain("reviews");
        expect((await guard("artist")).authorized).toBe(true);
        expect((await setModuleEnabledAction(ARTIST_ID, "reviews", false)).success).toBe(true);
        expect(stored().enabledModules).not.toContain("reviews");
        expect((await guard("artist")).notFound).toBe(true);
    });

    test("a circle that isn't an artist can't switch it on", async () => {
        sessionDid = OWNER;
        const result = await setModuleEnabledAction(BAND_ID, "reviews", true);
        expect(result.success).toBe(false);
        expect(stored(BAND_ID).enabledModules).not.toContain("reviews");
    });

    test("someone without settings rights can't switch it on", async () => {
        sessionDid = "did:test:stranger";
        expect((await setModuleEnabledAction(ARTIST_ID, "reviews", true)).success).toBe(false);
        expect(stored().enabledModules).not.toContain("reviews");
    });
});

describe("auto-enable on the first public review", () => {
    test("switches it on once, sets the marker and seeds the access rules", async () => {
        const now = new Date("2026-12-07T10:00:00Z");
        expect(await enableReviewsModuleIfFirstTime(ARTIST_ID, now)).toBe(true);
        expect(stored().enabledModules).toContain("reviews");
        expect(stored().reviewsAutoEnabledAt).toEqual(now);
        expect(stored().accessRules.reviews.view).toContain("everyone");
        expect(stored().accessRules.reviews.reply).toEqual(["admins"]);
    });

    test("never again once the artist has switched it off", async () => {
        await enableReviewsModuleIfFirstTime(ARTIST_ID);
        sessionDid = OWNER;
        await setModuleEnabledAction(ARTIST_ID, "reviews", false);
        expect(await enableReviewsModuleIfFirstTime(ARTIST_ID)).toBe(false);
        expect(stored().enabledModules).not.toContain("reviews");
    });

    test("keeps access rules the artist already set", async () => {
        seed({ accessRules: { reviews: { view: ["members"] } } });
        await enableReviewsModuleIfFirstTime(ARTIST_ID);
        expect(stored().accessRules.reviews).toEqual({ view: ["members"] });
    });

    test("the marker never reaches the browser", async () => {
        expect(Object.keys(SAFE_CIRCLE_PROJECTION)).not.toContain("reviewsAutoEnabledAt");
        await enableReviewsModuleIfFirstTime(ARTIST_ID);
        const page = (await ReviewsPage({ params: Promise.resolve({ handle: "artist" }) })) as any;
        expect(JSON.stringify(page.props)).not.toContain("reviewsAutoEnabledAt");
    });
});

describe("the public shape of a review", () => {
    const AUTHOR_DID = "did:test:canary-author";
    const author = { did: AUTHOR_DID, handle: "canary-author", name: "Canary Author", picture: { url: "/p.png" } };
    const base = {
        _id: new ObjectId(),
        kind: "event" as const,
        subjectCircleId: ARTIST_ID,
        eventId: "652000000000000000000e01",
        authorDid: AUTHOR_DID,
        authorRole: "guest" as const,
        text: "Lovely evening",
        createdAt: new Date(),
        updatedAt: new Date(),
    };
    const homeShow = {
        startAt: new Date("2026-12-05T18:00:00Z"),
        tags: { venueType: "home" },
        location: { city: "SECRET STREET CITY", street: "1 Secret Street", precision: 4 },
        metadata: {
            peerify: {
                venueDisclosure: "private",
                locationDisclosure: "secret_after_acceptance",
                publicLocationLabel: "Cape Town",
            },
        },
    };

    test("anonymous: 'Verified guest', badge 'Verified attendee', and no trace of the author", () => {
        const shaped = shapeReviewForPublic({ ...base, visibility: "public_anonymous" }, { author, event: homeShow })!;
        expect(shaped.authorName).toBe("Verified guest");
        expect(shaped.badge).toBe("Verified attendee");
        expect(shaped.author).toBeUndefined();
        const json = JSON.stringify(shaped);
        for (const secret of [AUTHOR_DID, "canary-author", "Canary Author", "/p.png", "authorDid"]) {
            expect(json).not.toContain(secret);
        }
    });

    test("named: the author's name, handle and picture, never their DID", () => {
        const shaped = shapeReviewForPublic({ ...base, visibility: "public_named" }, { author, event: homeShow })!;
        expect(shaped.authorName).toBe("Canary Author");
        expect(shaped.author).toEqual({ handle: "canary-author", name: "Canary Author", picture: { url: "/p.png" } });
        expect(JSON.stringify(shaped)).not.toContain(AUTHOR_DID);
    });

    test("crew and member reviews get their own badge", () => {
        expect(
            shapeReviewForPublic({ ...base, authorRole: "crew", visibility: "public_named" }, { author })!.badge,
        ).toBe("Crew");
        expect(
            shapeReviewForPublic(
                { ...base, kind: "member", eventId: undefined, authorRole: "member", visibility: "public_named" },
                { author },
            )!.badge,
        ).toBe("Member review");
    });

    test("private, hidden and removed reviews never come out", () => {
        expect(shapeReviewForPublic({ ...base, visibility: "private" }, { author })).toBeNull();
        expect(
            shapeReviewForPublic({ ...base, visibility: "public_named", hiddenAt: new Date() }, { author }),
        ).toBeNull();
        expect(
            shapeReviewForPublic({ ...base, visibility: "public_named", removedAt: new Date() }, { author }),
        ).toBeNull();
    });

    test("a home show: 'Home show · <public city> · <month>', never the event's own address", () => {
        const shaped = shapeReviewForPublic({ ...base, visibility: "public_anonymous" }, { event: homeShow })!;
        expect(shaped.eventLine).toBe("Home show · Cape Town · Dec 2026");
        expect(JSON.stringify(shaped)).not.toContain("SECRET");
    });

    test("a public or approximate location: the city the event page shows, never the street", () => {
        const when = { startAt: new Date("2026-12-05T18:00:00Z") };
        const location = { city: "Stellenbosch", street: "1 Secret Street" } as any;
        // locationDisclosure unset counts as public, as on the public event pages.
        expect(reviewEventLine({ ...when, tags: { venueType: "home" }, location })).toBe(
            "Home show · Stellenbosch · Dec 2026",
        );
        expect(reviewEventLine({ ...when, location, metadata: { peerify: { locationDisclosure: "public" } } })).toBe(
            "Private venue · Stellenbosch · Dec 2026",
        );
        // Approximate: the city the event page shows: the address's, or the public map pin's if set.
        expect(
            reviewEventLine({
                ...when,
                location,
                metadata: { peerify: { locationDisclosure: "approximate", publicLocationLabel: "Western Cape" } },
            }),
        ).toBe("Private venue · Stellenbosch · Dec 2026");
        expect(
            reviewEventLine({
                ...when,
                location,
                metadata: { peerify: { locationDisclosure: "approximate", publicMapLocation: { city: "Paarl" } } },
            }),
        ).toBe("Private venue · Paarl · Dec 2026");
        // Hidden or to be disclosed: never the address's city; the area label instead.
        for (const locationDisclosure of ["secret_after_acceptance", "to_be_disclosed"]) {
            const line = reviewEventLine({
                ...when,
                location,
                metadata: { peerify: { locationDisclosure, publicLocationLabel: "Western Cape" } },
            });
            expect(line).toBe("Private venue · Western Cape · Dec 2026");
        }
    });

    test("show line variants", () => {
        const when = { startAt: new Date("2026-12-05T18:00:00Z") };
        // No public city: left out.
        expect(reviewEventLine({ ...when, tags: { venueType: "home" } })).toBe("Home show · Dec 2026");
        // Not a home: "Private venue"; the public map city is used when there's no label.
        expect(reviewEventLine({ ...when, metadata: { peerify: { publicMapLocation: { city: "Durban" } } } })).toBe(
            "Private venue · Durban · Dec 2026",
        );
        // A public venue is named.
        const publicVenue = { ...when, metadata: { peerify: { venueDisclosure: "public", venueCircleId: "v1" } } };
        expect(reviewEventLine(publicVenue, "The Blue Room")).toBe("The Blue Room · Dec 2026");
        // A venue name for a venue that isn't public is ignored.
        expect(
            reviewEventLine(
                { ...when, metadata: { peerify: { venueDisclosure: "private", venueCircleId: "v1" } } },
                "Hidden Hall",
            ),
        ).toBe("Private venue · Dec 2026");
    });
});

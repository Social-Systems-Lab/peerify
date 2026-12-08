// Run: IS_BUILD=true bun test "src/app/circles/[handle]/reviews/member-reviews.test.ts"
// Member reviews (reviews, step 7, 2026-12-07):
// - who may write one: a verified profile with at least one vouch from a verified account, not an
//   admin or moderator of the artist, not on an artist that switched Reviews off, artists only;
// - one per member per artist: writing again edits it, clearing it removes it;
// - the read-time check (G5): the review hides while its author loses verification, their vouch, or
//   their voucher's verification, or becomes an admin or moderator, and comes back when that's undone;
// - an anonymous member review is signed "Anonymous member" and carries nothing of its author.
// In-memory fakes; session stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
// The review form refreshes the page after saving; rendered here without an app router.
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({ ...realNavigation, useRouter: () => ({ refresh: () => undefined }) }));

const { getMemberReviewStateAction, saveMemberReviewAction } = await import(
    "@/app/circles/[handle]/reviews/member-review-actions"
);
const { getReviewsForCircle } = await import("@/lib/data/review");
const { default: ReviewsModule } = await import("@/components/modules/reviews/reviews");
const { MEMBER_REVIEW_NEEDS_VOUCH, MEMBER_REVIEW_OWN_ARTIST, MEMBER_REVIEW_REVIEWS_OFF } = await import(
    "@/lib/data/member-reviews"
);
const { REVIEW_NEEDS_VERIFIED } = await import("@/lib/data/event-reviews");

const ARTIST_ID = "64e7000000000000000000a1";
const NON_ARTIST_ID = "64e7000000000000000000a2";

const FAN = "did:test:canary-fan-did";
const VOUCHER = "did:test:voucher";
const UNVERIFIED = "did:test:unverified";
const NO_VOUCH = "did:test:no-vouch";
const ADMIN = "did:test:admin";
const MODERATOR = "did:test:moderator";
const CREW = "did:test:crew";
const STRANGER = "did:test:stranger";

const FAN_NAME = "CANARY FAN NAME";
const FAN_HANDLE = "canary-fan-handle";
const TEXT = "Their songs got me through a hard winter.";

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
const vouch = (subjectDid: string, verifierDid = VOUCHER) => ({
    _id: new ObjectId(),
    subjectDid,
    verifierDid,
    level: "real_person",
    createdAt: new Date(),
    updatedAt: new Date(),
});

const seed = (artistExtra: Record<string, unknown> = {}) => {
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(ARTIST_ID),
                did: "did:test:artist",
                handle: "artist",
                name: "The Artist",
                circleType: "circle",
                enabledModules: ["home", "feed", "settings"],
                metadata: { peerify: { managedIdentity: true, identityType: "band" } },
                ...artistExtra,
            },
            { _id: new ObjectId(NON_ARTIST_ID), did: "did:test:plain", handle: "plain", circleType: "circle" },
            user(FAN, { handle: FAN_HANDLE, name: FAN_NAME }),
            user(UNVERIFIED, { verificationStatus: "unverified", isVerified: false }),
            ...[VOUCHER, NO_VOUCH, ADMIN, MODERATOR, CREW, STRANGER].map((did) => user(did)),
        ],
        Members: [
            { userDid: ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: MODERATOR, circleId: ARTIST_ID, userGroups: ["moderators", "members"] },
            { userDid: CREW, circleId: ARTIST_ID, userGroups: ["crew", "members"] },
        ],
        // CREW also has a second voucher, so their review stands when VOUCHER loses verification.
        HumanityVerifications: [
            ...[FAN, UNVERIFIED, ADMIN, MODERATOR, CREW, STRANGER].map((did) => vouch(did)),
            vouch(CREW, STRANGER),
        ],
        Reviews: [],
    });
};

const circleDoc = (id: string) => fakeDb.col("Circles").docs.find((c: any) => String(c._id) === id) as any;
const userDoc = (did: string) => fakeDb.col("Circles").docs.find((c: any) => c.did === did) as any;
const write = async (did: string, text = TEXT, visibility = "public_named") => {
    sessionDid = did;
    return saveMemberReviewAction("artist", { text, visibility: visibility as any });
};
const publicTexts = async (viewer?: string) =>
    (await getReviewsForCircle(ARTIST_ID, viewer)).public.map((review) => review.text);

beforeEach(() => {
    sessionDid = undefined;
    seed();
});

describe("who may write a member review", () => {
    test("a verified member with a vouch from a verified account", async () => {
        sessionDid = FAN;
        expect(await getMemberReviewStateAction("artist")).toEqual({ canWrite: true, mine: null });
        expect((await write(FAN)).success).toBe(true);
    });

    test("crew of the artist may (only admins and moderators are excluded)", async () => {
        expect((await write(CREW)).success).toBe(true);
    });

    for (const [who, did, reason] of [
        ["an unverified profile", UNVERIFIED, REVIEW_NEEDS_VERIFIED],
        ["a verified profile nobody has vouched for", NO_VOUCH, MEMBER_REVIEW_NEEDS_VOUCH],
    ] as const) {
        test(`${who}: refused, and the page says why`, async () => {
            sessionDid = did;
            expect(await getMemberReviewStateAction("artist")).toEqual({ canWrite: false, hint: reason });
            expect(await write(did)).toEqual({ success: false, message: reason });
            expect(fakeDb.col("Reviews").docs).toHaveLength(0);
        });
    }

    test("a vouch from an account that isn't verified doesn't count", async () => {
        userDoc(VOUCHER).verificationStatus = "unverified";
        userDoc(VOUCHER).isVerified = false;
        expect(await write(FAN)).toEqual({ success: false, message: MEMBER_REVIEW_NEEDS_VOUCH });
    });

    test("a revoked vouch doesn't count", async () => {
        for (const v of fakeDb.col("HumanityVerifications").docs as any[]) v.revokedAt = new Date();
        expect(await write(FAN)).toEqual({ success: false, message: MEMBER_REVIEW_NEEDS_VOUCH });
    });

    for (const [who, did] of [
        ["an admin of the artist", ADMIN],
        ["a moderator of the artist", MODERATOR],
    ] as const) {
        test(`${who}: refused, and no button or hint`, async () => {
            sessionDid = did;
            expect(await getMemberReviewStateAction("artist")).toEqual({ canWrite: false });
            expect(await write(did)).toEqual({ success: false, message: MEMBER_REVIEW_OWN_ARTIST });
        });
    }

    test("a signed-out visitor: no button, and no write", async () => {
        expect(await getMemberReviewStateAction("artist")).toEqual({ canWrite: false });
        expect((await write(undefined as any)).success).toBe(false);
    });

    test("not a circle that isn't an artist", async () => {
        sessionDid = FAN;
        expect(await getMemberReviewStateAction("plain")).toEqual({ canWrite: false });
        expect((await saveMemberReviewAction("plain", { text: TEXT, visibility: "public_named" })).success).toBe(
            false,
        );
    });

    test("not once the artist has switched Reviews off", async () => {
        seed({ reviewsAutoEnabledAt: new Date(), enabledModules: ["home"] });
        sessionDid = FAN;
        expect(await getMemberReviewStateAction("artist")).toEqual({ canWrite: false });
        expect(await write(FAN)).toEqual({ success: false, message: MEMBER_REVIEW_REVIEWS_OFF });
    });

    test("rejects an unknown visibility and over-long text", async () => {
        expect((await write(FAN, TEXT, "everyone")).success).toBe(false);
        expect((await write(FAN, "x".repeat(2001))).success).toBe(false);
        expect(fakeDb.col("Reviews").docs).toHaveLength(0);
    });
});

describe("one per member per artist", () => {
    test("writing again edits it; clearing the text removes it", async () => {
        await write(FAN, "First words", "public_anonymous");
        await write(FAN, "Second words", "private");
        const docs = fakeDb.col("Reviews").docs as any[];
        expect(docs).toHaveLength(1);
        expect(docs[0].kind).toBe("member");
        expect(docs[0].authorRole).toBe("member");
        expect(docs[0].text).toBe("Second words");
        expect(docs[0].visibility).toBe("private");
        expect(docs[0].eventId).toBeUndefined();

        sessionDid = FAN;
        expect(await getMemberReviewStateAction("artist")).toEqual({
            canWrite: true,
            mine: { text: "Second words", visibility: "private" },
        });

        expect(await write(FAN, "   ")).toEqual({ success: true, message: "Your review was removed." });
        expect(fakeDb.col("Reviews").docs).toHaveLength(0);
    });

    test("a public member review switches the Reviews module on, a private one doesn't", async () => {
        await write(FAN, TEXT, "private");
        expect(circleDoc(ARTIST_ID).enabledModules).not.toContain("reviews");
        await write(CREW, TEXT, "public_anonymous");
        expect(circleDoc(ARTIST_ID).enabledModules).toContain("reviews");
    });
});

describe("on the Reviews tab", () => {
    test("labelled 'Member review'; named shows the author, anonymous is 'Anonymous member' with no trace", async () => {
        await write(FAN, TEXT, "public_named");
        let shown = (await getReviewsForCircle(ARTIST_ID, STRANGER)).public[0];
        expect(shown.badge).toBe("Member review");
        expect(shown.authorName).toBe(FAN_NAME);
        expect(shown.eventLine).toBeUndefined();

        await write(FAN, TEXT, "public_anonymous");
        for (const viewer of [undefined, STRANGER, ADMIN]) {
            sessionDid = viewer;
            const data = await getReviewsForCircle(ARTIST_ID, viewer);
            shown = data.public[0];
            expect(shown.authorName).toBe("Anonymous member");
            expect(shown.badge).toBe("Member review");
            const out =
                JSON.stringify(data) +
                renderToStaticMarkup(await ReviewsModule({ circle: { _id: ARTIST_ID, handle: "artist" } as any }));
            expect(out).toContain(TEXT);
            for (const canary of [FAN, FAN_NAME, FAN_HANDLE]) expect(out).not.toContain(canary);
        }
    });

    test("'Edit your review' sits on the author's own card only, public or private", async () => {
        const render = async () =>
            renderToStaticMarkup(
                await ReviewsModule({ circle: { _id: ARTIST_ID, handle: "artist", name: "The Artist" } as any }),
            );
        for (const visibility of ["public_named", "public_anonymous", "private"]) {
            await write(FAN, TEXT, visibility);
            sessionDid = FAN;
            const own = await render();
            expect(own.split("Edit your review").length - 1).toBe(1);
            expect(own.indexOf("Edit your review")).toBeGreaterThan(own.indexOf('data-testid="review"'));
            for (const other of [STRANGER, ADMIN, undefined]) {
                sessionDid = other;
                expect(await render()).not.toContain("Edit your review");
            }
        }
    });

    test("a private member review: to the artist's admins without its author, and to its author", async () => {
        await write(FAN, TEXT, "private");
        expect(await publicTexts(STRANGER)).toEqual([]);
        const asAdmin = await getReviewsForCircle(ARTIST_ID, ADMIN);
        expect(asAdmin.privateToAdmins.map((r) => r.text)).toEqual([TEXT]);
        expect(JSON.stringify(asAdmin)).not.toContain(FAN);
        expect((await getReviewsForCircle(ARTIST_ID, FAN)).myPrivate.map((r) => r.text)).toEqual([TEXT]);
        for (const did of [STRANGER, MODERATOR, CREW]) {
            expect(JSON.stringify(await getReviewsForCircle(ARTIST_ID, did))).not.toContain(TEXT);
        }
    });
});

describe("hidden while the author falls short, back when they don't (G5)", () => {
    const cases: [string, () => void, () => void][] = [
        [
            "the vouch is revoked",
            () => {
                for (const v of fakeDb.col("HumanityVerifications").docs as any[])
                    if (v.subjectDid === FAN) v.revokedAt = new Date();
            },
            () => {
                fakeDb.col("HumanityVerifications").docs.push(vouch(FAN));
            },
        ],
        [
            "the voucher loses verification",
            () => Object.assign(userDoc(VOUCHER), { verificationStatus: "unverified", isVerified: false }),
            () => Object.assign(userDoc(VOUCHER), { verificationStatus: "verified", isVerified: true }),
        ],
        [
            "the author loses verification",
            () => Object.assign(userDoc(FAN), { verificationStatus: "unverified", isVerified: false }),
            () => Object.assign(userDoc(FAN), { verificationStatus: "verified", isVerified: true }),
        ],
        [
            "the author becomes a moderator of the artist",
            () => {
                fakeDb.col("Members").docs.push({ userDid: FAN, circleId: ARTIST_ID, userGroups: ["moderators"] });
            },
            () => {
                const members = fakeDb.col("Members").docs as any[];
                members.splice(
                    members.findIndex((m) => m.userDid === FAN),
                    1,
                );
            },
        ],
    ];
    for (const [what, lose, regain] of cases) {
        test(`${what}: hidden from everyone, not deleted, and back afterwards`, async () => {
            await write(FAN, TEXT, "public_named");
            await write(CREW, "Crew words", "private");
            expect(await publicTexts(STRANGER)).toEqual([TEXT]);

            lose();
            for (const viewer of [undefined, STRANGER, ADMIN, FAN]) {
                expect(JSON.stringify(await getReviewsForCircle(ARTIST_ID, viewer))).not.toContain(TEXT);
            }
            expect(fakeDb.col("Reviews").docs).toHaveLength(2);
            // Others' reviews are unaffected.
            expect((await getReviewsForCircle(ARTIST_ID, ADMIN)).privateToAdmins.map((r) => r.text)).toEqual([
                "Crew words",
            ]);

            regain();
            expect(await publicTexts(STRANGER)).toEqual([TEXT]);
        });
    }
});

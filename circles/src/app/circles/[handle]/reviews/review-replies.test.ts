// Run: IS_BUILD=true bun test "src/app/circles/[handle]/reviews/review-replies.test.ts"
// Artist reply and "feature" (reviews, step 8, 2026-12-08):
// - only people with features.reviews.reply (by default the artist's admins, with a complete profile)
//   reply; only features.reviews.feature (admins) features; moderators, members, the reviewer,
//   strangers and signed-out visitors can't; the access rules are honoured;
// - only public, live reviews of this artist can be replied to or featured;
// - the reply shows to everyone under the review, as the artist's: nothing about who wrote it;
// - one bell notification to the reviewer, on the first reply only: it names the artist, links to
//   the review and carries no text; on an anonymous review it reaches the author without the artist
//   learning who that is.
// In-memory fakes; session stubbed; real access rules.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({ ...realNavigation, useRouter: () => ({ refresh: () => undefined }) }));

const { saveReviewReplyAction, deleteReviewReplyAction, setReviewFeaturedAction } = await import(
    "@/app/circles/[handle]/reviews/review-reply-actions"
);
const { getReviewsForCircle } = await import("@/lib/data/review");
const { default: ReviewsModule } = await import("@/components/modules/reviews/reviews");
const { REVIEW_REPLY_NOT_ALLOWED, REVIEW_FEATURE_NOT_ALLOWED, REVIEW_NOT_FOUND } = await import(
    "@/lib/data/review-replies"
);

const ARTIST_ID = "64e8000000000000000000a1";
const OTHER_ARTIST_ID = "64e8000000000000000000a2";

const ADMIN = "did:test:canary-admin-did";
const ADMIN_NAME = "CANARY ADMIN NAME";
const MODERATOR = "did:test:moderator";
const MEMBER = "did:test:member";
const REVIEWER = "did:test:canary-reviewer-did";
const REVIEWER_NAME = "CANARY REVIEWER NAME";
const STRANGER = "did:test:stranger";
const OTHER_ADMIN = "did:test:other-admin";

const REVIEW_TEXT = "CANARY_REVIEW_TEXT";
const REPLY_TEXT = "CANARY_REPLY_TEXT thank you for coming";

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
const artist = (id: string, handle: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(id),
    handle,
    name: handle === "artist" ? "The Artist" : "Other Artist",
    circleType: "circle",
    enabledModules: ["home", "reviews"],
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
    ...extra,
});
const reviewDoc = (visibility: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    kind: "member",
    subjectCircleId: ARTIST_ID,
    authorDid: REVIEWER,
    authorRole: "member",
    text: REVIEW_TEXT,
    visibility,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    updatedAt: new Date("2026-12-01T00:00:00Z"),
    ...extra,
});

let REVIEW_ID = "";
const seed = (visibility = "public_anonymous", extra: Record<string, unknown> = {}, artistExtra = {}) => {
    const review = reviewDoc(visibility, extra);
    REVIEW_ID = String(review._id);
    fakeDb.reset({
        Circles: [
            artist(ARTIST_ID, "artist", artistExtra),
            artist(OTHER_ARTIST_ID, "other"),
            user(ADMIN, { name: ADMIN_NAME }),
            user(REVIEWER, { name: REVIEWER_NAME }),
            ...[MODERATOR, MEMBER, STRANGER, OTHER_ADMIN].map((did) => user(did)),
            user("did:test:voucher"),
        ],
        Members: [
            { userDid: ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: MODERATOR, circleId: ARTIST_ID, userGroups: ["moderators", "members"] },
            { userDid: MEMBER, circleId: ARTIST_ID, userGroups: ["members"] },
            { userDid: OTHER_ADMIN, circleId: OTHER_ARTIST_ID, userGroups: ["admins", "members"] },
        ],
        // The reviewer's member review stands: they're vouched for by a verified account.
        HumanityVerifications: [
            { _id: new ObjectId(), subjectDid: REVIEWER, verifierDid: "did:test:voucher", level: "real_person" },
        ],
        Reviews: [review],
        Notifications: [],
    });
};
const stored = () => fakeDb.col("Reviews").docs[0] as any;
const notifications = () => fakeDb.col("Notifications").docs as any[];
const reply = (did: string | undefined, text = REPLY_TEXT, reviewId = REVIEW_ID, handle = "artist") => {
    sessionDid = did;
    return saveReviewReplyAction(handle, reviewId, text);
};
const feature = (did: string | undefined, on = true, reviewId = REVIEW_ID, handle = "artist") => {
    sessionDid = did;
    return setReviewFeaturedAction(handle, reviewId, on);
};
const renderTab = async () =>
    renderToStaticMarkup(
        await ReviewsModule({ circle: { _id: ARTIST_ID, handle: "artist", name: "The Artist" } as any }),
    );

beforeEach(() => {
    sessionDid = undefined;
    seed();
});

describe("who may reply", () => {
    test("the artist's admin: write, edit (keeps the first date), delete", async () => {
        expect((await reply(ADMIN, "First reply")).success).toBe(true);
        const firstCreated = stored().reply.createdAt;
        expect(stored().reply.text).toBe("First reply");
        expect((await reply(ADMIN, REPLY_TEXT)).success).toBe(true);
        expect(stored().reply.text).toBe(REPLY_TEXT);
        expect(stored().reply.createdAt).toEqual(firstCreated);
        sessionDid = ADMIN;
        expect((await deleteReviewReplyAction("artist", REVIEW_ID)).success).toBe(true);
        expect(stored().reply).toBeUndefined();
    });

    for (const [who, did] of [
        ["a moderator", MODERATOR],
        ["a member", MEMBER],
        ["the reviewer", REVIEWER],
        ["a stranger", STRANGER],
        ["another artist's admin", OTHER_ADMIN],
    ] as const) {
        test(`${who}: can't reply, delete a reply or feature`, async () => {
            expect(await reply(did)).toEqual({ success: false, message: REVIEW_REPLY_NOT_ALLOWED });
            await reply(ADMIN);
            sessionDid = did;
            expect(await deleteReviewReplyAction("artist", REVIEW_ID)).toEqual({
                success: false,
                message: REVIEW_REPLY_NOT_ALLOWED,
            });
            expect(stored().reply.text).toBe(REPLY_TEXT);
            expect(await feature(did)).toEqual({ success: false, message: REVIEW_FEATURE_NOT_ALLOWED });
            expect(stored().featuredAt).toBeUndefined();
            expect(await renderTab()).not.toContain('data-testid="review-admin-controls"');
        });
    }

    test("signed out: nothing", async () => {
        expect((await reply(undefined)).success).toBe(false);
        expect((await feature(undefined)).success).toBe(false);
        expect(stored().reply).toBeUndefined();
    });

    test("an admin without a complete profile can't reply (needsToBeVerified)", async () => {
        Object.assign(fakeDb.col("Circles").docs.find((c: any) => c.did === ADMIN) as any, {
            verificationStatus: "unverified",
            isVerified: false,
        });
        expect(await reply(ADMIN)).toEqual({ success: false, message: REVIEW_REPLY_NOT_ALLOWED });
    });

    test("the access rules are honoured: moderators given Reply can reply", async () => {
        seed("public_anonymous", {}, { accessRules: { reviews: { reply: ["admins", "moderators"] } } });
        expect((await reply(MODERATOR)).success).toBe(true);
    });

    test("the controls show for the admin only", async () => {
        sessionDid = ADMIN;
        const html = await renderTab();
        expect(html).toContain('data-testid="review-admin-controls"');
        expect(html).toContain("Reply");
        expect(html).toContain("Feature");
    });

    test("an empty or over-long reply is refused", async () => {
        expect((await reply(ADMIN, "   ")).success).toBe(false);
        expect((await reply(ADMIN, "x".repeat(2001))).success).toBe(false);
        expect(stored().reply).toBeUndefined();
    });
});

describe("which reviews", () => {
    for (const [what, visibility, extra] of [
        ["a private review", "private", {}],
        ["a hidden review", "public_named", { hiddenAt: new Date() }],
        ["a removed review", "public_named", { removedAt: new Date() }],
    ] as const) {
        test(`${what}: no reply, no feature`, async () => {
            seed(visibility, extra);
            expect(await reply(ADMIN)).toEqual({ success: false, message: REVIEW_NOT_FOUND });
            expect(await feature(ADMIN)).toEqual({ success: false, message: REVIEW_NOT_FOUND });
            expect(stored().reply).toBeUndefined();
            expect(stored().featuredAt).toBeUndefined();
        });
    }

    test("another artist's review, through this artist's page: refused", async () => {
        seed("public_named", { subjectCircleId: OTHER_ARTIST_ID });
        expect(await reply(ADMIN)).toEqual({ success: false, message: REVIEW_NOT_FOUND });
        expect(await feature(ADMIN)).toEqual({ success: false, message: REVIEW_NOT_FOUND });
        sessionDid = ADMIN;
        await deleteReviewReplyAction("artist", REVIEW_ID);
        expect(notifications()).toHaveLength(0);
    });

    test("a bad id: refused", async () => {
        expect((await reply(ADMIN, REPLY_TEXT, "not-an-id")).success).toBe(false);
    });
});

describe("the reply on the Reviews tab", () => {
    test("everyone sees it, signed out included, as the artist's; nothing about who wrote it", async () => {
        await reply(ADMIN);
        for (const viewer of [undefined, STRANGER, MEMBER, REVIEWER, ADMIN]) {
            sessionDid = viewer;
            const data = await getReviewsForCircle(ARTIST_ID, viewer);
            expect(data.public[0].reply?.text).toBe(REPLY_TEXT);
            const out = JSON.stringify(data) + (await renderTab());
            expect(out).toContain("Reply from The Artist");
            for (const canary of [ADMIN, ADMIN_NAME]) expect(out).not.toContain(canary);
        }
    });
});

describe("the reviewer's notification", () => {
    test("on the first reply only: names the artist, links to the review, no text", async () => {
        await reply(ADMIN, "First reply");
        await reply(ADMIN, REPLY_TEXT);
        expect(notifications()).toHaveLength(1);
        const notice = notifications()[0];
        expect(notice.userId).toBe(REVIEWER);
        expect(notice.type).toBe("review_reply_received");
        expect(notice.content.reviewId).toBe(REVIEW_ID);
        expect(notice.content.circle.handle).toBe("artist");
        expect(notice.content.body).toBe("The Artist replied to your review");
        const json = JSON.stringify(notice);
        for (const canary of [REVIEW_TEXT, REPLY_TEXT, "First reply", ADMIN, ADMIN_NAME]) {
            expect(json).not.toContain(canary);
        }
    });

    test("after a delete, a new reply notifies again", async () => {
        await reply(ADMIN);
        sessionDid = ADMIN;
        await deleteReviewReplyAction("artist", REVIEW_ID);
        await reply(ADMIN);
        expect(notifications()).toHaveLength(2);
    });

    test("on an anonymous review, nothing the artist sees names the reviewer", async () => {
        await reply(ADMIN);
        sessionDid = ADMIN;
        const out = JSON.stringify(await getReviewsForCircle(ARTIST_ID, ADMIN)) + (await renderTab());
        for (const canary of [REVIEWER, REVIEWER_NAME]) expect(out).not.toContain(canary);
        // The notice went to the reviewer and no one else.
        expect(notifications().map((n) => n.userId)).toEqual([REVIEWER]);
    });
});

describe("feature", () => {
    test("the admin features and unfeatures; only the artist's admins see the Featured label", async () => {
        expect((await feature(ADMIN, true)).success).toBe(true);
        expect(!!stored().featuredAt).toBe(true);
        expect((await getReviewsForCircle(ARTIST_ID, undefined)).public[0].featured).toBe(true);
        sessionDid = ADMIN;
        expect(await renderTab()).toContain(">Featured<");
        for (const viewer of [undefined, STRANGER, MEMBER, MODERATOR, REVIEWER, OTHER_ADMIN]) {
            sessionDid = viewer;
            const html = await renderTab();
            expect(html).toContain(REVIEW_TEXT);
            expect(html).not.toContain(">Featured<");
        }
        expect((await feature(ADMIN, false)).success).toBe(true);
        expect(stored().featuredAt).toBeUndefined();
        expect((await getReviewsForCircle(ARTIST_ID, undefined)).public[0].featured).toBe(false);
    });

    test("featured reviews come first on the Reviews tab, newest first within each group", async () => {
        const at = (day: number) => new Date(`2026-12-0${day}T00:00:00Z`);
        const docs = [
            reviewDoc("public_anonymous", { text: "PLAIN-OLD", createdAt: at(1) }),
            reviewDoc("public_anonymous", { text: "FEATURED-OLD", createdAt: at(2), featuredAt: at(8) }),
            reviewDoc("public_anonymous", { text: "PLAIN-NEW", createdAt: at(3) }),
            reviewDoc("public_anonymous", { text: "FEATURED-NEW", createdAt: at(4), featuredAt: at(8) }),
            reviewDoc("public_anonymous", { text: "PLAIN-NEWEST", createdAt: at(5) }),
        ];
        fakeDb.col("Reviews").docs.splice(0, 1, ...docs);
        const expected = ["FEATURED-NEW", "FEATURED-OLD", "PLAIN-NEWEST", "PLAIN-NEW", "PLAIN-OLD"];
        for (const viewer of [undefined, ADMIN]) {
            expect((await getReviewsForCircle(ARTIST_ID, viewer)).public.map((r) => r.text)).toEqual(expected);
            sessionDid = viewer;
            const html = await renderTab();
            const positions = expected.map((text) => html.indexOf(text));
            expect(positions.every((p) => p >= 0)).toBe(true);
            expect([...positions].sort((a, b) => a - b)).toEqual(positions);
        }
    });

    test("a review that went private can still be unfeatured", async () => {
        seed("private", { featuredAt: new Date() });
        expect((await feature(ADMIN, false)).success).toBe(true);
        expect(stored().featuredAt).toBeUndefined();
    });
});

// Run: IS_BUILD=true bun test src/components/modules/admin/report-actions.test.ts
// The superadmin "Reports" tab (reviews, step 13, 2026-12-08):
// - only superadmins (isAdmin) see the queue or decide; the artist's admins, others and signed-out
//   visitors get nothing and change nothing;
// - the queue has one item per reported review: its text, the artist, who wrote it (name and handle,
//   also on an anonymous review; Tim, 2026-12-08), and per report the reporter's role, the reason and
//   the note, never who reported;
// - Restore brings a hidden review back and tells the reviewer; Remove hides it for good, tells the
//   reviewer, and stops them writing another; Dismiss leaves a visible review up and tells nobody;
// - "Restored flags" per artist counts the reviews its admins flagged that were restored.
// In-memory fakes; session stubbed; real access rules and notifications.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { getOpenReportsAction, decideReviewReportsAction } = await import("./report-actions");
const { reportReviewAction } = await import("@/app/circles/[handle]/reviews/report-actions");
const { getReviewsForCircle } = await import("@/lib/data/review");
const { getMemberReviewEligibility } = await import("@/lib/data/member-reviews");
const { REPORT_NOTHING_OPEN, REPORT_RESTORE_NOT_HIDDEN, REPORT_DISMISS_HIDDEN } = await import("@/lib/data/report");
const { REVIEW_REMOVED_LOCKED } = await import("@/lib/reviews/review-display");

const ARTIST_ID = "64ea000000000000000000a1";
const SUPERADMIN = "did:test:canary-superadmin";
const ADMIN = "did:test:canary-artist-admin";
const ADMIN_2 = "did:test:canary-artist-admin-two";
const REVIEWER = "did:test:canary-reviewer";
const REVIEWER_NAME = "CANARY REVIEWER NAME";
const STRANGER = "did:test:canary-stranger";
const TEXT = "CANARY_REVIEW_TEXT";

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

let REVIEW_ID = "";
let OTHER_REVIEW_ID = "";
const reviewDoc = (text: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    kind: "member",
    subjectCircleId: ARTIST_ID,
    authorDid: REVIEWER,
    authorRole: "member",
    text,
    visibility: "public_anonymous",
    createdAt: new Date("2026-12-01T00:00:00Z"),
    updatedAt: new Date("2026-12-01T00:00:00Z"),
    ...extra,
});
const seed = () => {
    const review = reviewDoc(TEXT);
    // A second review, by someone else, for the restored-flags count.
    const other = reviewDoc("Other review", { authorDid: STRANGER, visibility: "public_named" });
    REVIEW_ID = String(review._id);
    OTHER_REVIEW_ID = String(other._id);
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(ARTIST_ID),
                handle: "artist",
                name: "The Artist",
                circleType: "circle",
                enabledModules: ["home", "reviews"],
                metadata: { peerify: { managedIdentity: true, identityType: "band" } },
            },
            user(SUPERADMIN, { isAdmin: true }),
            user(REVIEWER, { name: REVIEWER_NAME }),
            ...[ADMIN, ADMIN_2, STRANGER, "did:test:voucher"].map((did) => user(did)),
        ],
        Members: [
            { userDid: ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: ADMIN_2, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
        ],
        HumanityVerifications: [REVIEWER, STRANGER].map((did) => ({
            _id: new ObjectId(),
            subjectDid: did,
            verifierDid: "did:test:voucher",
            level: "real_person",
        })),
        Reviews: [review, other],
        Reports: [],
        Notifications: [],
    });
};
const review = (id = REVIEW_ID) => (fakeDb.col("Reviews").docs as any[]).find((r) => String(r._id) === id);
const reports = () => fakeDb.col("Reports").docs as any[];
const notices = () => (fakeDb.col("Notifications").docs as any[]).map((n) => [n.userId, n.type]);
const flag = (did: string, reviewId = REVIEW_ID, reason = "not_genuine", note?: string) => {
    sessionDid = did;
    return reportReviewAction("artist", reviewId, reason, note);
};
const as = <T>(did: string | undefined, run: () => Promise<T>) => {
    sessionDid = did;
    return run();
};
const visibleTexts = async () => (await getReviewsForCircle(ARTIST_ID, undefined)).public.map((r) => r.text);

beforeEach(() => {
    sessionDid = undefined;
    seed();
});

describe("superadmins only", () => {
    test("everyone else gets an empty queue and can't decide; nothing changes", async () => {
        await flag(ADMIN);
        const before = JSON.stringify([fakeDb.col("Reviews").docs, reports()]);
        for (const viewer of [undefined, ADMIN, STRANGER, REVIEWER]) {
            expect(await as(viewer, () => getOpenReportsAction())).toEqual([]);
            for (const decision of ["remove", "restore", "dismiss"] as const) {
                expect(await as(viewer, () => decideReviewReportsAction(REVIEW_ID, decision))).toEqual({
                    success: false,
                    message: "Unauthorized",
                });
            }
        }
        expect(JSON.stringify([fakeDb.col("Reviews").docs, reports()])).toBe(before);
    });
});

describe("the queue", () => {
    test("one item per review: text, artist, its author, reporter roles, reasons and notes; never who reported", async () => {
        // The stranger first: once hidden, only the artist's admins can see (and report) it.
        await flag(STRANGER, REVIEW_ID, "spam");
        await flag(ADMIN, REVIEW_ID, "abusive", "CANARY NOTE ONE");
        const queue = await as(SUPERADMIN, () => getOpenReportsAction());
        expect(queue).toHaveLength(1);
        const [item] = queue;
        expect(item.targetId).toBe(REVIEW_ID);
        expect(item.review?.text).toBe(TEXT);
        expect(item.review?.hidden).toBe(true);
        expect(item.subject).toEqual({ circleId: ARTIST_ID, name: "The Artist", handle: "artist" });
        expect(item.reports.map((r) => [r.reporterRole, r.reason, r.note])).toEqual([
            ["user", "spam", undefined],
            ["subject_admin", "abusive", "CANARY NOTE ONE"],
        ]);
        // The review is anonymous, but superadmins see who wrote it: name and handle, no DID.
        expect(item.author).toEqual({ name: REVIEWER_NAME, handle: "canary-reviewer" });
        const json = JSON.stringify(queue);
        for (const canary of [ADMIN, STRANGER, REVIEWER, "canary-artist-admin", "canary-stranger"]) {
            expect(json).not.toContain(canary);
        }
    });

    test("a review deleted since it was reported shows as gone and can be dismissed", async () => {
        await flag(STRANGER);
        fakeDb.col("Reviews").docs.splice(0, 1);
        const [item] = await as(SUPERADMIN, () => getOpenReportsAction());
        expect(item.review).toBeNull();
        expect(item.author).toBeNull();
        expect((await as(SUPERADMIN, () => decideReviewReportsAction(REVIEW_ID, "dismiss"))).success).toBe(true);
        expect(await as(SUPERADMIN, () => getOpenReportsAction())).toEqual([]);
    });
});

describe("decisions", () => {
    test("Restore: the hidden review is back, the reviewer is told, the artist's restored count is 1", async () => {
        await flag(ADMIN);
        await flag(ADMIN_2);
        expect(await visibleTexts()).toEqual(["Other review"]);
        const result = await as(SUPERADMIN, () => decideReviewReportsAction(REVIEW_ID, "restore"));
        expect(result.success).toBe(true);
        expect(review().hiddenAt).toBeUndefined();
        expect(review().hiddenReason).toBeUndefined();
        expect((await visibleTexts()).sort()).toEqual([TEXT, "Other review"].sort());
        expect(reports().map((r) => [r.status, r.resolvedBy])).toEqual([
            ["restored", SUPERADMIN],
            ["restored", SUPERADMIN],
        ]);
        expect(notices()).toEqual([
            [REVIEWER, "review_hidden_pending"],
            [REVIEWER, "review_restored"],
        ]);
        const restoredNotice = JSON.stringify(fakeDb.col("Notifications").docs[1]);
        expect(restoredNotice).toContain("Your review of The Artist is visible again");
        expect(restoredNotice).not.toContain(SUPERADMIN);

        // Two admins flagged the one review: it counts once. A second restored review makes it 2.
        await flag(ADMIN, OTHER_REVIEW_ID);
        const [item] = await as(SUPERADMIN, () => getOpenReportsAction());
        expect(item.restoredFlags).toBe(1);
        await as(SUPERADMIN, () => decideReviewReportsAction(OTHER_REVIEW_ID, "restore"));
        await flag(STRANGER, REVIEW_ID);
        const [next] = await as(SUPERADMIN, () => getOpenReportsAction());
        expect(next.restoredFlags).toBe(2);
    });

    test("Remove: hidden for good, also from its author; the reviewer is told and can't write another", async () => {
        await flag(ADMIN);
        expect((await as(SUPERADMIN, () => decideReviewReportsAction(REVIEW_ID, "remove"))).success).toBe(true);
        expect(review().removedAt instanceof Date).toBe(true);
        expect(reports()[0].status).toBe("removed");
        expect(JSON.stringify(await getReviewsForCircle(ARTIST_ID, REVIEWER))).not.toContain(TEXT);
        expect(notices()).toEqual([
            [REVIEWER, "review_hidden_pending"],
            [REVIEWER, "review_removed"],
        ]);
        const eligibility = await getMemberReviewEligibility(ARTIST_ID, REVIEWER);
        expect(eligibility).toEqual({ eligible: false, reason: REVIEW_REMOVED_LOCKED, fixable: false });
        // A removed review isn't counted as restored, and can't be reported again.
        expect((await flag(STRANGER)).success).toBe(false);
    });

    test("Remove works on a visible review that someone else reported", async () => {
        await flag(STRANGER);
        expect((await as(SUPERADMIN, () => decideReviewReportsAction(REVIEW_ID, "remove"))).success).toBe(true);
        expect(await visibleTexts()).toEqual(["Other review"]);
        expect(notices()).toEqual([[REVIEWER, "review_removed"]]);
    });

    test("Dismiss: a visible review stays up, nobody is told", async () => {
        await flag(STRANGER);
        expect((await as(SUPERADMIN, () => decideReviewReportsAction(REVIEW_ID, "dismiss"))).success).toBe(true);
        expect(reports()[0].status).toBe("dismissed");
        expect((await visibleTexts()).sort()).toEqual([TEXT, "Other review"].sort());
        expect(notices()).toEqual([]);
    });

    test("refused: restore a visible review, dismiss a hidden one, decide twice, an unknown decision", async () => {
        await flag(STRANGER);
        expect(await as(SUPERADMIN, () => decideReviewReportsAction(REVIEW_ID, "restore"))).toEqual({
            success: false,
            message: REPORT_RESTORE_NOT_HIDDEN,
        });
        await flag(ADMIN);
        expect(await as(SUPERADMIN, () => decideReviewReportsAction(REVIEW_ID, "dismiss"))).toEqual({
            success: false,
            message: REPORT_DISMISS_HIDDEN,
        });
        expect((await as(SUPERADMIN, () => decideReviewReportsAction(REVIEW_ID, "restore"))).success).toBe(true);
        expect(await as(SUPERADMIN, () => decideReviewReportsAction(REVIEW_ID, "remove"))).toEqual({
            success: false,
            message: REPORT_NOTHING_OPEN,
        });
        expect((await as(SUPERADMIN, () => decideReviewReportsAction(REVIEW_ID, "delete" as any))).success).toBe(false);
        expect(review().removedAt).toBeUndefined();
    });
});

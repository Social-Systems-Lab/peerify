// Run: IS_BUILD=true bun test "src/app/circles/[handle]/reviews/review-reports.test.ts"
// Reporting a review (reviews, step 12, 2026-12-08):
// - any signed-in person who can see a review and didn't write it can report it once, with a reason from
//   a fixed list and an optional note; signed-out visitors, the author and repeat reports can't;
// - a report from an admin of the reviewed artist hides it at once, for everyone but its author, who
//   sees it marked "Hidden pending review" and gets a bell notice naming the artist and nobody else;
//   moderators' and others' reports only queue it;
// - once a superadmin restored a review after an artist flag, more artist flags only queue it;
// - a hidden review can't be changed or deleted by its author;
// - who reported is never in anything a page or notice carries.
// In-memory fakes; session stubbed; real access rules and notifications.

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

const { reportReviewAction } = await import("./report-actions");
const { saveMemberReviewAction } = await import("./member-review-actions");
const { getReviewsForCircle, getReviewHighlights } = await import("@/lib/data/review");
const { default: ReviewsModule } = await import("@/components/modules/reviews/reviews");
const {
    REPORT_ALREADY,
    REPORT_OWN_REVIEW,
    REPORT_NOT_FOUND,
    REPORT_NEEDS_REASON,
    REPORT_NOTE_TOO_LONG,
    REPORT_SIGN_IN,
    REPORT_NEEDS_COMPLETE_PROFILE,
} = await import("@/lib/data/report");
const { REVIEW_HIDDEN_LOCKED } = await import("@/lib/reviews/review-display");

const ARTIST_ID = "64e9000000000000000000a1";
const OTHER_ARTIST_ID = "64e9000000000000000000a2";
const ADMIN = "did:test:canary-admin";
const ADMIN_2 = "did:test:canary-admin-two";
const MODERATOR = "did:test:canary-moderator";
const REVIEWER = "did:test:canary-reviewer";
const REVIEWER_NAME = "CANARY REVIEWER NAME";
const STRANGER = "did:test:canary-stranger";
const REVIEW_TEXT = "CANARY_REVIEW_TEXT";
const NOTE = "CANARY_REPORT_NOTE";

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
    handle,
    name: handle === "artist" ? "The Artist" : "Other Artist",
    circleType: "circle",
    enabledModules: ["home", "reviews"],
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
});

let REVIEW_ID = "";
const seed = (visibility = "public_named", extra: Record<string, unknown> = {}) => {
    const review = {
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
    };
    REVIEW_ID = String(review._id);
    fakeDb.reset({
        Circles: [
            artist(ARTIST_ID, "artist"),
            artist(OTHER_ARTIST_ID, "other"),
            user(REVIEWER, { name: REVIEWER_NAME }),
            ...[ADMIN, ADMIN_2, MODERATOR, STRANGER, "did:test:voucher"].map((did) => user(did)),
        ],
        Members: [
            { userDid: ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: ADMIN_2, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { userDid: MODERATOR, circleId: ARTIST_ID, userGroups: ["moderators", "members"] },
        ],
        HumanityVerifications: [
            { _id: new ObjectId(), subjectDid: REVIEWER, verifierDid: "did:test:voucher", level: "real_person" },
        ],
        Reviews: [review],
        Reports: [],
        Notifications: [],
    });
};
const stored = () => fakeDb.col("Reviews").docs[0] as any;
const reports = () => fakeDb.col("Reports").docs as any[];
const notifications = () => fakeDb.col("Notifications").docs as any[];
const report = (did: string | undefined, reason = "spam", note?: string, reviewId = REVIEW_ID, handle = "artist") => {
    sessionDid = did;
    return reportReviewAction(handle, reviewId, reason, note);
};
const renderTab = async (viewer?: string) => {
    sessionDid = viewer;
    return renderToStaticMarkup(
        await ReviewsModule({ circle: { _id: ARTIST_ID, handle: "artist", name: "The Artist" } as any }),
    );
};
const artistDoc = () => fakeDb.col("Circles").docs.find((c) => c.handle === "artist")!;

beforeEach(() => {
    sessionDid = undefined;
    seed();
});

describe("who can report", () => {
    test("a stranger reports: one open report, the review stays up, nobody is notified", async () => {
        const result = await report(STRANGER, "abusive", NOTE);
        expect(result.success).toBe(true);
        expect(result.hidden).toBe(false);
        expect(reports()).toHaveLength(1);
        const fields = {
            targetType: "review",
            targetId: REVIEW_ID,
            subjectCircleId: ARTIST_ID,
            reporterDid: STRANGER,
            reporterRole: "user",
            reason: "abusive",
            note: NOTE,
            status: "open",
        };
        expect(Object.fromEntries(Object.keys(fields).map((key) => [key, reports()[0][key]]))).toEqual(fields);
        expect(stored().hiddenAt).toBeUndefined();
        expect(notifications()).toHaveLength(0);
        expect((await getReviewsForCircle(ARTIST_ID, undefined)).public).toHaveLength(1);
    });

    test("a moderator's report only queues it (G6: admins only)", async () => {
        const result = await report(MODERATOR);
        expect(result.hidden).toBe(false);
        expect(reports()[0].reporterRole).toBe("user");
        expect(stored().hiddenAt).toBeUndefined();
    });

    test("refused: signed out, own review, twice, unknown reason, long note, wrong artist, unknown review", async () => {
        expect(await report(undefined)).toEqual({ success: false, message: REPORT_SIGN_IN });
        expect(await report(REVIEWER)).toEqual({ success: false, message: REPORT_OWN_REVIEW });
        expect((await report(STRANGER)).success).toBe(true);
        expect(await report(STRANGER, "abusive")).toEqual({ success: false, message: REPORT_ALREADY });
        expect(await report(ADMIN, "nonsense")).toEqual({ success: false, message: REPORT_NEEDS_REASON });
        expect(await report(ADMIN, "spam", "x".repeat(501))).toEqual({ success: false, message: REPORT_NOTE_TOO_LONG });
        expect(await report(ADMIN, "spam", undefined, REVIEW_ID, "other")).toEqual({
            success: false,
            message: REPORT_NOT_FOUND,
        });
        expect(await report(ADMIN, "spam", undefined, new ObjectId().toString())).toEqual({
            success: false,
            message: REPORT_NOT_FOUND,
        });
        expect(reports()).toHaveLength(1);
        expect(stored().hiddenAt).toBeUndefined();
    });

    test("an incomplete profile can't report, not even the artist's admin; the usual wording", async () => {
        for (const did of [STRANGER, ADMIN]) {
            const doc = fakeDb.col("Circles").docs.find((c) => c.did === did)!;
            doc.isVerified = false;
            doc.verificationStatus = "unverified";
            expect(await report(did)).toEqual({ success: false, message: REPORT_NEEDS_COMPLETE_PROFILE });
        }
        expect(REPORT_NEEDS_COMPLETE_PROFILE).toBe(
            "You need a complete profile before you can report reviews. Add a profile picture and a short bio to complete your profile.",
        );
        expect(reports()).toHaveLength(0);
        expect(stored().hiddenAt).toBeUndefined();
    });

    test("a private review can be reported only by the artist's admins (the only others who see it)", async () => {
        seed("private");
        expect(await report(STRANGER)).toEqual({ success: false, message: REPORT_NOT_FOUND });
        expect(await report(MODERATOR)).toEqual({ success: false, message: REPORT_NOT_FOUND });
        expect((await report(ADMIN)).hidden).toBe(true);
    });

    test("a removed review can't be reported", async () => {
        seed("public_named", { removedAt: new Date() });
        expect(await report(STRANGER)).toEqual({ success: false, message: REPORT_NOT_FOUND });
    });
});

describe("an artist admin's flag hides the review at once", () => {
    test("hidden for visitors, members, the admins and the highlights card; the reviewer sees it marked", async () => {
        const result = await report(ADMIN, "not_genuine");
        expect(result.success).toBe(true);
        expect(result.hidden).toBe(true);
        expect(stored().hiddenAt instanceof Date).toBe(true);
        expect(stored().hiddenReason).toBe("artist_flag");
        expect(reports()[0].reporterRole).toBe("subject_admin");

        for (const viewer of [undefined, STRANGER, MODERATOR, ADMIN, ADMIN_2]) {
            const data = await getReviewsForCircle(ARTIST_ID, viewer);
            expect(JSON.stringify(data)).not.toContain(REVIEW_TEXT);
            expect(await renderTab(viewer)).not.toContain(REVIEW_TEXT);
        }
        expect(await getReviewHighlights(artistDoc() as any, undefined)).toEqual([]);

        const mine = (await getReviewsForCircle(ARTIST_ID, REVIEWER)).public;
        expect(mine.map((r) => [r.text, r.hiddenPending, r.isMine])).toEqual([[REVIEW_TEXT, true, true]]);
        const html = await renderTab(REVIEWER);
        expect(html).toContain(REVIEW_TEXT);
        expect(html).toContain("Hidden pending review");
        // No edit button and no report button on it.
        expect(html).not.toContain("Edit your review");
        expect(html).not.toContain('data-testid="report-review"');
    });

    test("the reviewer gets one bell notice naming the artist; nothing about who reported", async () => {
        await report(ADMIN, "abusive", NOTE);
        expect(notifications().map((n) => [n.userId, n.type])).toEqual([[REVIEWER, "review_hidden_pending"]]);
        const notice = JSON.stringify(notifications()[0]);
        expect(notice).toContain(REVIEW_ID);
        expect(notice).toContain("Your review of The Artist is hidden while we look at it");
        for (const canary of [ADMIN, "canary-admin", NOTE, "abusive"]) expect(notice).not.toContain(canary);
    });

    test("a second admin's flag on a hidden review adds a report, nothing else", async () => {
        await report(ADMIN);
        expect((await report(ADMIN_2)).hidden).toBe(false);
        expect(reports()).toHaveLength(2);
        expect(notifications()).toHaveLength(1);
    });

    test("after a superadmin restored it, another admin's flag only queues it", async () => {
        seed("public_named");
        fakeDb.col("Reports").docs.push({
            _id: new ObjectId(),
            targetType: "review",
            targetId: REVIEW_ID,
            subjectCircleId: ARTIST_ID,
            reporterDid: ADMIN,
            reporterRole: "subject_admin",
            reason: "spam",
            status: "restored",
            createdAt: new Date(0),
        });
        expect((await report(ADMIN_2)).hidden).toBe(false);
        expect(stored().hiddenAt).toBeUndefined();
        expect(notifications()).toHaveLength(0);
    });

    test("the hidden review can't be changed or deleted by its author", async () => {
        await report(ADMIN);
        sessionDid = REVIEWER;
        for (const text of ["Changed text", ""]) {
            const result = await saveMemberReviewAction("artist", { text, visibility: "public_named" });
            expect(result).toEqual({ success: false, message: REVIEW_HIDDEN_LOCKED });
        }
        expect(stored().text).toBe(REVIEW_TEXT);
    });
});

describe("the Report button", () => {
    test("for signed-in viewers on others' reviews only; the admin's dialog says it hides", async () => {
        expect(await renderTab(undefined)).not.toContain('data-testid="report-review"');
        expect(await renderTab(REVIEWER)).not.toContain('data-testid="report-review"');
        expect(await renderTab(STRANGER)).toContain('data-testid="report-review"');
        expect(await renderTab(ADMIN)).toContain('data-testid="report-review"');
    });

    test("nothing a page carries names who reported", async () => {
        await report(STRANGER, "spam", NOTE);
        await report(ADMIN, "spam", NOTE);
        for (const viewer of [undefined, STRANGER, ADMIN, REVIEWER]) {
            const out = JSON.stringify(await getReviewsForCircle(ARTIST_ID, viewer)) + (await renderTab(viewer));
            for (const canary of [NOTE, "canary-stranger", "subject_admin"]) expect(out).not.toContain(canary);
        }
    });
});

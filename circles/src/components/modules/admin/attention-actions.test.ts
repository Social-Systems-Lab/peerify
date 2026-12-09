// Run: IS_BUILD=true bun test src/components/modules/admin/attention-actions.test.ts
// The count on the Admin icon (2026-12-09):
// - superadmins (isAdmin) get it; anyone else, signed in or not, gets nothing;
// - it counts reported reviews with an open report (one per card on the Reports tab), not reports, and
//   leaves out decided ones;
// - each source names the admin tab the icon opens.
// In-memory fakes; session stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));

const { getAdminAttentionAction } = await import("./attention-actions");

const SUPERADMIN = "did:test:superadmin";
const SOMEONE = "did:test:someone";
const user = (did: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":")[2],
    name: did.split(":")[2],
    circleType: "user",
    ...extra,
});
const report = (targetId: string, reporterDid: string, status = "open") => ({
    _id: new ObjectId(),
    targetType: "review",
    targetId,
    reporterDid,
    reporterRole: "user",
    reason: "spam",
    status,
    createdAt: new Date("2026-12-08T00:00:00Z"),
});

const REVIEW_A = String(new ObjectId());
const REVIEW_B = String(new ObjectId());
const REVIEW_C = String(new ObjectId());

beforeEach(() => {
    fakeDb.reset({
        Circles: [user(SUPERADMIN, { isAdmin: true }), user(SOMEONE)],
        Reports: [
            report(REVIEW_A, "did:test:r1"),
            report(REVIEW_A, "did:test:r2"),
            report(REVIEW_B, "did:test:r1"),
            report(REVIEW_C, "did:test:r1", "dismissed"),
            report(REVIEW_C, "did:test:r2", "removed"),
        ],
    });
});

describe("Admin-icon count", () => {
    test("superadmin: open reported reviews, not reports; decided ones left out", async () => {
        sessionDid = SUPERADMIN;
        const attention = await getAdminAttentionAction();
        expect(attention?.total).toBe(2);
        expect(attention?.sources).toEqual([{ key: "reports", tab: "reports", count: 2 }]);
    });

    test("nothing open: zero", async () => {
        fakeDb.reset({ Circles: [user(SUPERADMIN, { isAdmin: true })], Reports: [report(REVIEW_A, "x", "restored")] });
        sessionDid = SUPERADMIN;
        expect((await getAdminAttentionAction())?.total).toBe(0);
    });

    test("not a superadmin, or signed out: nothing", async () => {
        sessionDid = SOMEONE;
        expect(await getAdminAttentionAction()).toBeNull();
        sessionDid = undefined;
        expect(await getAdminAttentionAction()).toBeNull();
        sessionDid = "did:test:unknown";
        expect(await getAdminAttentionAction()).toBeNull();
    });
});

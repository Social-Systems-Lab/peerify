// Run: IS_BUILD=true bun test src/lib/data/actionable-email-digests.test.ts
// No daily digest to an address marked unconfirmed (2026-11-29): it may be a stranger's that a bot signed
// up with, or belong to an account a superadmin made that the owner hasn't claimed yet. Neither gets a
// digest, however many unread notifications it has. Legacy accounts from before email verification have
// no isEmailVerified field and keep their digests.
// The database is in-memory fakes and Postmark is mocked. The fake has no $type, so the candidate query
// runs without its $type parts; the rest of the real filter, the isEmailVerified condition included, is applied.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";
import { installPostmarkMock } from "@/lib/testing/mock-postmark";

const postmark = installPostmarkMock();
const fakeDb = createFakeDb();
const fakeModule = fakeDb.module as Record<string, any>;

const withoutType = (filter: Record<string, any>): Record<string, any> =>
    Object.fromEntries(
        Object.entries(filter).map(([key, condition]) => {
            if (condition && typeof condition === "object" && !Array.isArray(condition) && "$type" in condition) {
                const { $type: _ignored, ...rest } = condition;
                return [key, rest];
            }
            return [key, condition];
        }),
    );

const candidateFilters: Record<string, any>[] = [];
const emailedNotificationBatches: Record<string, any>[] = [];
mock.module("@/lib/data/db", () => ({
    ...fakeDb.module,
    // The fake has no updateMany; marking notifications as emailed only needs to be recorded.
    Notifications: {
        ...fakeModule.Notifications,
        updateMany: async (filter: Record<string, any>) => {
            emailedNotificationBatches.push(filter);
            return { matchedCount: 0, modifiedCount: 0 };
        },
    },
    Circles: {
        ...fakeModule.Circles,
        find: (filter: Record<string, any>, options?: unknown) => {
            candidateFilters.push(filter);
            return fakeModule.Circles.find(withoutType(filter), options);
        },
    },
}));

const { processDailyActionableEmailDigests } = await import("./actionable-email-digests");

const twoDaysAgo = () => new Date(Date.now() - 48 * 3600 * 1000);

const user = (did: string, email: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    email,
    handle: did,
    circleType: "user",
    ...extra,
});

const unreadMessage = (userId: string) => ({
    _id: new ObjectId(),
    userId,
    type: "pm_received",
    isRead: false,
    createdAt: twoDaysAgo(),
});

describe("processDailyActionableEmailDigests", () => {
    beforeEach(() => {
        postmark.sent.length = 0;
        candidateFilters.length = 0;
        emailedNotificationBatches.length = 0;
        fakeDb.reset({
            Circles: [
                user("did-confirmed", "confirmed@example.test", { isEmailVerified: true }),
                user("did-unconfirmed", "bot-victim@example.test", { isEmailVerified: false }),
                user("did-admin-made", "owner@example.test", {
                    isEmailVerified: false,
                    createdByAdminDid: "did-superadmin",
                }),
                user("did-legacy", "legacy@example.test"),
            ],
            Notifications: [
                unreadMessage("did-confirmed"),
                unreadMessage("did-unconfirmed"),
                unreadMessage("did-admin-made"),
                unreadMessage("did-legacy"),
            ],
        });
    });

    test("confirmed and legacy (no field) addresses get a digest; unconfirmed ones don't", async () => {
        const stats = await processDailyActionableEmailDigests();
        expect(postmark.sent.map((email) => email.to).sort()).toEqual([
            "confirmed@example.test",
            "legacy@example.test",
        ]);
        expect(stats.sent).toBe(2);
        expect(stats.failed).toBe(0);
        expect(emailedNotificationBatches).toHaveLength(2);
        expect(stats.scannedUsers).toBe(2);
    });

    test("the candidate query itself excludes isEmailVerified: false", async () => {
        await processDailyActionableEmailDigests();
        expect(candidateFilters[0].isEmailVerified).toEqual({ $ne: false });
    });

    test("once the owner confirms the address, the digest goes out", async () => {
        const adminMade = fakeDb.col("Circles").docs.find((doc) => doc.did === "did-admin-made")!;
        adminMade.isEmailVerified = true;
        await processDailyActionableEmailDigests();
        expect(postmark.sent.map((email) => email.to).sort()).toEqual([
            "confirmed@example.test",
            "legacy@example.test",
            "owner@example.test",
        ]);
    });
});

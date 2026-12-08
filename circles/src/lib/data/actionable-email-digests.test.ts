// Run: IS_BUILD=true bun test src/lib/data/actionable-email-digests.test.ts
// No daily digest to an address marked unconfirmed (2026-11-29): it may be a stranger's that a bot signed
// up with, or belong to an account a superadmin made that the owner hasn't claimed yet. Neither gets a
// digest, however many unread notifications it has. Legacy accounts from before email verification have
// no isEmailVerified field and keep their digests.
// Digest safety (step 9b, 2026-12-08): only unread, never-emailed notifications created 24–48 hours ago
// count; at most one digest per user per 20 hours; ?dryRun=1 counts without sending or writing.
// The database is in-memory fakes and Postmark is mocked. The fake has no $type, so the candidate query
// runs without its $type parts; the rest of the real filter, the isEmailVerified condition included, is applied.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";
import { installPostmarkMock } from "@/lib/testing/mock-postmark";

const postmark = installPostmarkMock();
// The fields given, compared with toEqual (this project's bun:test types have no toMatchObject).
const expectFields = (actual: Record<string, unknown>, expected: Record<string, unknown>) =>
    expect(Object.fromEntries(Object.keys(expected).map((key) => [key, actual[key]]))).toEqual(expected);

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
        updateMany: async (filter: Record<string, any>, update: Record<string, any>) => {
            emailedNotificationBatches.push(filter);
            const ids = (filter._id?.$in ?? []).map(String);
            const docs = fakeDb.col("Notifications").docs.filter((doc) => ids.includes(String(doc._id)));
            for (const doc of docs) Object.assign(doc, update.$set ?? {});
            return { matchedCount: docs.length, modifiedCount: docs.length };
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
const { GET: emailRemindersRoute } = await import("@/app/api/cron/email-reminders/route");
const { NextRequest } = await import("next/server");

const HOUR = 3600 * 1000;
const hoursAgo = (hours: number, from = Date.now()) => new Date(from - hours * HOUR);
// Inside the 24–48 hour window.
const twoDaysAgo = () => hoursAgo(30);

const user = (did: string, email: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    email,
    handle: did,
    circleType: "user",
    ...extra,
});

const unreadMessage = (userId: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    userId,
    type: "pm_received",
    isRead: false,
    createdAt: twoDaysAgo(),
    ...extra,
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

describe("digest safety: the 24–48 hour window, never twice, dry run", () => {
    const DID = "did-safety";
    const EMAIL = "safety@example.test";
    const notifications = () => fakeDb.col("Notifications").docs as any[];
    const seed = (items: Record<string, unknown>[], userExtra: Record<string, unknown> = {}) => {
        postmark.sent.length = 0;
        fakeDb.reset({
            Circles: [user(DID, EMAIL, { isEmailVerified: true, ...userExtra })],
            Notifications: items.map((extra) => unreadMessage(DID, extra)),
        });
    };
    const summary = () => postmark.sent.map((email) => email.templateModel.notifications);

    test("window boundaries: under 24 hours and over 48 hours old don't count", async () => {
        const now = new Date();
        const at = (hours: number) => ({ createdAt: hoursAgo(hours, now.getTime()) });
        seed([at(23.9), at(24), at(30), at(47.9), at(48), at(24 * 120)]);
        const stats = await processDailyActionableEmailDigests({ now });
        expect(stats.windowNotifications).toBe(3);
        expect(summary()).toEqual([["3 unread direct messages"]]);
        // Only the counted ones are marked emailed.
        const emailed = notifications().map((n) => !!n.lastEmailedAt);
        expect(emailed).toEqual([false, true, true, true, false, false]);
    });

    test("the first run after months off can't flood: old unread notifications send nothing", async () => {
        seed([{ createdAt: hoursAgo(24 * 90) }, { createdAt: hoursAgo(24 * 3) }, { createdAt: hoursAgo(49) }]);
        const stats = await processDailyActionableEmailDigests();
        expect(stats.windowNotifications).toBe(0);
        expect(stats.sent).toBe(0);
        expect(postmark.sent).toHaveLength(0);
    });

    test("never emailed twice: a later run skips notifications already in a digest", async () => {
        const now = new Date();
        seed([{ createdAt: hoursAgo(25, now.getTime()) }]);
        expect((await processDailyActionableEmailDigests({ now })).sent).toBe(1);
        // 21 hours on: the notification is 46 hours old, still in the window, and the user may get a
        // digest again; it was already emailed, so nothing goes out.
        const later = new Date(now.getTime() + 21 * HOUR);
        const stats = await processDailyActionableEmailDigests({ now: later });
        expect(stats.windowNotifications).toBe(0);
        expect(postmark.sent).toHaveLength(1);
    });

    test("a notification that arrives after a digest goes out in a later run, once", async () => {
        const now = new Date();
        seed([{ createdAt: hoursAgo(30, now.getTime()) }]);
        await processDailyActionableEmailDigests({ now });
        notifications().push(unreadMessage(DID, { createdAt: hoursAgo(23, now.getTime()) }));
        // Hourly runs over the next two days: the second notification is sent exactly once.
        for (let hour = 1; hour <= 48; hour += 1) {
            await processDailyActionableEmailDigests({ now: new Date(now.getTime() + hour * HOUR) });
        }
        expect(summary()).toEqual([["1 unread direct message"], ["1 unread direct message"]]);
    });

    test("read notifications and other users' don't count", async () => {
        seed([{ isRead: true }, { userId: "did-someone-else" }]);
        const stats = await processDailyActionableEmailDigests();
        expect(stats.sent).toBe(0);
        expect(postmark.sent).toHaveLength(0);
    });

    test("at most one digest per user in 20 hours", async () => {
        seed([{}], { lastActionableEmailDigestAt: hoursAgo(10) });
        expect((await processDailyActionableEmailDigests()).sent).toBe(0);
        seed([{}], { lastActionableEmailDigestAt: hoursAgo(21) });
        expect((await processDailyActionableEmailDigests()).sent).toBe(1);
    });

    test("a type the user switched off doesn't count", async () => {
        seed([{ type: "task_assigned" }, {}], { emailTaskAssigned: false });
        await processDailyActionableEmailDigests();
        expect(summary()).toEqual([["1 unread direct message"]]);
        seed([{}], { emailMissedMessages: false });
        expect((await processDailyActionableEmailDigests()).sent).toBe(0);
    });

    test("dry run: counts, sends nothing, writes nothing, even without Postmark configured", async () => {
        seed([{}, {}]);
        const before = JSON.stringify(fakeDb.col("Notifications").docs) + JSON.stringify(fakeDb.col("Circles").docs);
        const token = process.env.POSTMARK_API_TOKEN;
        delete process.env.POSTMARK_API_TOKEN;
        try {
            const stats = await processDailyActionableEmailDigests({ dryRun: true });
            expectFields(stats, {
                dryRun: true,
                emailConfigured: false,
                windowNotifications: 2,
                eligibleUsers: 1,
                sent: 0,
            });
        } finally {
            process.env.POSTMARK_API_TOKEN = token;
        }
        expect(postmark.sent).toHaveLength(0);
        const after = JSON.stringify(fakeDb.col("Notifications").docs) + JSON.stringify(fakeDb.col("Circles").docs);
        expect(after).toBe(before);
    });

    test("the route: Bearer secret required; ?dryRun=1 returns counts only, no DIDs or addresses", async () => {
        seed([{}]);
        process.env.CRON_SECRET = "test-cron-secret";
        const call = (query: string, auth?: string) =>
            emailRemindersRoute(
                new NextRequest(`http://localhost/api/cron/email-reminders${query}`, {
                    headers: auth ? { authorization: auth } : {},
                }),
            );
        expect((await call("?dryRun=1")).status).toBe(401);
        expect((await call("?dryRun=1", "Bearer wrong")).status).toBe(401);
        const response = await call("?dryRun=1", "Bearer test-cron-secret");
        expect(response.status).toBe(200);
        const body = await response.json();
        expectFields(body, { success: true, dryRun: true, eligibleUsers: 1, sent: 0 });
        const text = JSON.stringify(body);
        for (const canary of [DID, EMAIL]) expect(text).not.toContain(canary);
        expect(postmark.sent).toHaveLength(0);
        // Without dryRun it sends.
        const real = await (await call("", "Bearer test-cron-secret")).json();
        expectFields(real, { dryRun: false, sent: 1 });
        expect(postmark.sent).toHaveLength(1);
    });
});

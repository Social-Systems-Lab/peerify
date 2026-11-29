// Run: IS_BUILD=true bun test src/lib/data/first-email-verification.test.ts
// circle/member/user data modules are mocked; this checks what runs, in which order, and that a
// failure in one step never blocks the other or the verification that called it.

import { beforeEach, describe, expect, mock, test } from "bun:test";

const calls: string[] = [];
let loungeExists = true;
let alreadyMember = false;
let addMemberThrows = false;

mock.module("./circle", () => ({
    getCircleByHandle: async (handle: string) => {
        calls.push(`getCircleByHandle:${handle}`);
        return loungeExists ? { _id: "lounge-id", handle } : null;
    },
    autoVerifyUserIfReady: async (id: string) => {
        calls.push(`autoVerify:${id}`);
        return {};
    },
}));
mock.module("./member", () => ({
    getMember: async () => (alreadyMember ? { userDid: "did-1", circleId: "lounge-id" } : null),
    addMember: async (did: string, circleId: string, groups: string[]) => {
        if (addMemberThrows) throw new Error("db down");
        calls.push(`addMember:${did}:${circleId}:${groups.join(",")}`);
        return {};
    },
}));
mock.module("./user", () => ({
    pinCircle: async (did: string, circleId: string) => {
        calls.push(`pin:${did}:${circleId}`);
    },
}));

// The claim step of an admin-made account (2026-11-29): claimedAt and the welcome message.
const claimUpdates: { filter: Record<string, unknown>; update: Record<string, any> }[] = [];
mock.module("./db", () => ({
    Circles: {
        updateOne: async (filter: Record<string, unknown>, update: Record<string, any>) => {
            claimUpdates.push({ filter, update });
            calls.push("claimedAt");
            return { matchedCount: 1, modifiedCount: 1 };
        },
    },
}));
let welcomeThrows = false;
mock.module("./system-message-templates", () => ({
    getResolvedWelcomeTemplate: async () => ({ config: { body: "Welcome" }, senderDid: "did-sender" }),
}));
mock.module("./mongo-chat", () => ({
    ensureWelcomeMessageForNewUser: async (did: string, _config: unknown, senderDid?: string) => {
        if (welcomeThrows) throw new Error("chat down");
        calls.push(`welcome:${did}:${senderDid}`);
    },
}));

const { completeFirstEmailVerification, BACKSTAGE_LOUNGE_HANDLE } = await import("./first-email-verification");

describe("completeFirstEmailVerification", () => {
    beforeEach(() => {
        calls.length = 0;
        loungeExists = true;
        alreadyMember = false;
        addMemberThrows = false;
        welcomeThrows = false;
        claimUpdates.length = 0;
    });

    test("follows and pins the Lounge as a plain member, then runs auto-verify", async () => {
        await completeFirstEmailVerification({ _id: "user-oid", did: "did-1" });
        expect(calls).toEqual([
            `getCircleByHandle:${BACKSTAGE_LOUNGE_HANDLE}`,
            "addMember:did-1:lounge-id:members",
            "pin:did-1:lounge-id",
            "autoVerify:user-oid",
        ]);
    });

    test("an existing Lounge membership (pre-change signup) is left alone", async () => {
        alreadyMember = true;
        await completeFirstEmailVerification({ _id: "user-oid", did: "did-1" });
        expect(calls).toEqual([`getCircleByHandle:${BACKSTAGE_LOUNGE_HANDLE}`, "autoVerify:user-oid"]);
    });

    test("no Lounge in this environment: only auto-verify runs", async () => {
        loungeExists = false;
        await completeFirstEmailVerification({ _id: "user-oid", did: "did-1" });
        expect(calls).toEqual([`getCircleByHandle:${BACKSTAGE_LOUNGE_HANDLE}`, "autoVerify:user-oid"]);
    });

    test("an enrolment failure is logged and auto-verify still runs", async () => {
        addMemberThrows = true;
        const errors: string[] = [];
        const original = console.error;
        console.error = (...args: unknown[]) => errors.push(String(args[0]));
        try {
            await completeFirstEmailVerification({ _id: "user-oid", did: "did-1" });
        } finally {
            console.error = original;
        }
        expect(calls.at(-1)).toBe("autoVerify:user-oid");
        expect(errors[0]).toContain("Failed to enroll user did-1");
    });

    test("no did: nothing runs", async () => {
        await completeFirstEmailVerification({ _id: "user-oid", did: null });
        expect(calls).toEqual([]);
    });

    test("an ordinary signup gets no claimedAt and no welcome message here", async () => {
        await completeFirstEmailVerification({ _id: "user-oid", did: "did-1" });
        expect(calls).not.toContain("claimedAt");
        expect(calls.some((c) => c.startsWith("welcome:"))).toBe(false);
    });

    test("an admin-made account is claimed: claimedAt once, then the welcome message, after auto-verify", async () => {
        await completeFirstEmailVerification({ _id: "user-oid", did: "did-1", createdByAdminDid: "did-admin" });
        expect(calls).toEqual([
            `getCircleByHandle:${BACKSTAGE_LOUNGE_HANDLE}`,
            "addMember:did-1:lounge-id:members",
            "pin:did-1:lounge-id",
            "autoVerify:user-oid",
            "claimedAt",
            "welcome:did-1:did-sender",
        ]);
        expect(claimUpdates[0].filter).toEqual({ _id: "user-oid", claimedAt: { $exists: false } });
        expect(claimUpdates[0].update.$set.claimedAt instanceof Date).toBe(true);
    });

    test("a failed welcome message is logged and doesn't throw", async () => {
        welcomeThrows = true;
        const errors: string[] = [];
        const original = console.error;
        console.error = (...args: unknown[]) => errors.push(String(args[0]));
        try {
            await completeFirstEmailVerification({ _id: "user-oid", did: "did-1", createdByAdminDid: "did-admin" });
        } finally {
            console.error = original;
        }
        expect(calls).toContain("claimedAt");
        expect(errors[0]).toContain("Failed to create the welcome message for claimed user did-1");
    });
});

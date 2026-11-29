// Run: IS_BUILD=true bun test src/lib/auth/create-user-account.test.ts
// createUserAccount's verificationEmail option (2026-11-29). The default (public signup) stores a
// verification token, starts the resend cooldown and sends the verification email. "none" (the
// superadmin "Create account" action) does none of the three. Either way the account starts unverified.
// The database is in-memory fakes, Postmark is mocked, and the key files go to a temporary folder.

import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";
import fs from "fs";
import os from "os";
import path from "path";
import { createFakeDb } from "@/lib/testing/fake-db";
import { installPostmarkMock } from "@/lib/testing/mock-postmark";

const appDir = fs.mkdtempSync(path.join(os.tmpdir(), "create-user-account-test-"));
process.env.APP_DIR = appDir;

const postmark = installPostmarkMock();
const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
// addMember (member chats, counts) has its own tests; here only the call matters.
const addMemberCalls: { userDid: string; circleId: string; userGroups: string[] }[] = [];
const realMember = await import("@/lib/data/member");
mock.module("@/lib/data/member", () => ({
    ...realMember,
    addMember: async (userDid: string, circleId: string, userGroups: string[]) => {
        addMemberCalls.push({ userDid, circleId, userGroups });
    },
}));

const { createUserAccount, USERS_DIR } = await import("./auth");

afterAll(() => {
    fs.rmSync(appDir, { recursive: true, force: true });
});

const storedUser = (handle: string) => fakeDb.col("Circles").docs.find((doc) => doc.handle === handle);

describe("createUserAccount", () => {
    beforeEach(() => {
        fakeDb.reset();
        postmark.sent.length = 0;
        addMemberCalls.length = 0;
    });

    test("default: verification token, cooldown started, verification email sent", async () => {
        const user = await createUserAccount("Sam Signup", "sam-signup", "user", "sam@example.test", "password-123");

        const doc = storedUser("sam-signup")!;
        expect(doc.emailVerificationToken).toBeString();
        expect(doc.emailVerificationTokenExpiry instanceof Date).toBe(true);
        expect(doc.emailVerificationLastSentAt instanceof Date).toBe(true);
        expect(doc.isEmailVerified).toBe(false);
        expect(postmark.sent).toHaveLength(1);
        expect(postmark.sent[0].to).toBe("sam@example.test");
        expect(postmark.sent[0].templateAlias).toBe("email-verification");
        expect(fs.existsSync(path.join(USERS_DIR, user.did!, "privateKey.pem.enc"))).toBe(true);
    });

    test('verificationEmail "none": no token, no cooldown, no email; still unverified', async () => {
        const user = await createUserAccount(
            "Ada Admin-made",
            "ada-made",
            "user",
            "ada@example.test",
            "temp-pass-123",
            {
                verificationEmail: "none",
            },
        );

        const doc = storedUser("ada-made")!;
        expect(doc.emailVerificationToken).toBeNull();
        expect(doc.emailVerificationTokenExpiry).toBeNull();
        expect(doc.emailVerificationLastSentAt).toBeUndefined();
        expect(doc.isEmailVerified).toBe(false);
        expect(doc.verificationStatus).toBe("unverified");
        expect(doc.accountStatus).toBe("pending_verification");
        expect(doc.isVerified).toBeUndefined();
        expect(postmark.sent).toHaveLength(0);
        // The key files exist, so the temporary password works for password login.
        expect(fs.existsSync(path.join(USERS_DIR, user.did!, "privateKey.pem.enc"))).toBe(true);
        // Admin of its own circle, as with signup.
        expect(addMemberCalls).toEqual([
            { userDid: user.did!, circleId: user._id!, userGroups: ["admins", "moderators", "members"] },
        ]);
    });
});

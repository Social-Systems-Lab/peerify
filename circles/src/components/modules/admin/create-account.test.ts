// Run: IS_BUILD=true bun test src/components/modules/admin/create-account.test.ts
// Superadmin "Create account" (2026-11-29): createAccountAsAdminAction on the Users tab.
// - only a logged-in superadmin can call it; anyone else writes nothing;
// - it sends no email, sets no session cookie, and leaves the account unverified;
// - fan, artist and band get the pilot signup's metadata; artist and band get their draft artist circle;
// - email and handle are checked like signup; a Gmail look-alike warns first and is created on confirm;
// - createdByAdmin* are stored but never leave the server through the safe projection.
// The database is in-memory fakes, Postmark is mocked, the session is stubbed, key files go to a
// temporary folder; createUserAccount, the artist circle and the password check are the real code.

import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";
import fs from "fs";
import os from "os";
import path from "path";
import { createFakeDb } from "@/lib/testing/fake-db";
import { installPostmarkMock } from "@/lib/testing/mock-postmark";

const appDir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-create-account-test-"));
process.env.APP_DIR = appDir;

const postmark = installPostmarkMock();
const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

// Every cookie write is recorded: creating an account must not log anyone in.
const cookieWrites: string[] = [];
mock.module("next/headers", () => ({
    cookies: async () => ({
        get: () => undefined,
        set: (name: string) => {
            cookieWrites.push(name);
        },
    }),
    headers: async () => new Headers(),
}));

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
}));

// addMember (member chats, counts) has its own tests; here the memberships it would write are recorded.
const memberships: { userDid: string; circleId: string; userGroups: string[] }[] = [];
const realMember = await import("@/lib/data/member");
mock.module("@/lib/data/member", () => ({
    ...realMember,
    addMember: async (userDid: string, circleId: string, userGroups: string[]) => {
        memberships.push({ userDid, circleId, userGroups });
    },
}));

const { createAccountAsAdminAction } = await import("./actions");
const { gmailMailboxKey } = await import("@/lib/data/admin-create-account");
const { getCircleByHandle } = await import("@/lib/data/circle");

afterAll(() => {
    fs.rmSync(appDir, { recursive: true, force: true });
});

const ADMIN_DID = "did-superadmin";
const MEMBER_DID = "did-member";

const input = (overrides: Record<string, unknown> = {}) => ({
    name: "Ada Lovelace",
    handle: "ada-l",
    email: "ada@example.test",
    role: "fan" as const,
    temporaryPassword: "Temp-pass-1234",
    ...overrides,
});

// success + field of a refusal, so a test can compare both with toEqual.
const outcome = (result: { success: boolean }) => ({
    success: result.success,
    field: (result as { field?: string }).field,
});

const circles = () => fakeDb.col("Circles").docs;
const userByHandle = (handle: string) => circles().find((c) => c.circleType === "user" && c.handle === handle);
const keyFolders = () => (fs.existsSync(path.join(appDir, "users")) ? fs.readdirSync(path.join(appDir, "users")) : []);

describe("createAccountAsAdminAction", () => {
    beforeEach(() => {
        fakeDb.reset({
            Circles: [
                { _id: "admin-oid", did: ADMIN_DID, circleType: "user", handle: "boss", isAdmin: true },
                { _id: "member-oid", did: MEMBER_DID, circleType: "user", handle: "member", email: "m@example.test" },
                {
                    _id: "gmail-oid",
                    did: "did-gmail",
                    circleType: "user",
                    handle: "jo-smith",
                    email: "jo.smith@gmail.com",
                },
            ],
        });
        postmark.sent.length = 0;
        cookieWrites.length = 0;
        memberships.length = 0;
        sessionDid = ADMIN_DID;
    });

    test("logged out: refused, nothing written", async () => {
        sessionDid = undefined;
        expect(await createAccountAsAdminAction(input())).toEqual({ success: false, message: "Unauthorized" });
        expect(circles()).toHaveLength(3);
        expect(keyFolders()).toHaveLength(0);
    });

    test("a logged-in non-superadmin: refused, nothing written", async () => {
        sessionDid = MEMBER_DID;
        expect(await createAccountAsAdminAction(input())).toEqual({ success: false, message: "Unauthorized" });
        expect(circles()).toHaveLength(3);
        expect(keyFolders()).toHaveLength(0);
    });

    test("fan: created unverified, no email, no session, pilot metadata, audit fields", async () => {
        const result = await createAccountAsAdminAction(input());
        expect(result).toEqual({
            success: true,
            handle: "ada-l",
            artistHandle: undefined,
            loginPath: "/login?redirectTo=%2Fonboarding%2Fpilot",
        });

        const doc = userByHandle("ada-l")!;
        expect(postmark.sent).toHaveLength(0);
        expect(cookieWrites).toHaveLength(0);
        expect(doc.isEmailVerified).toBe(false);
        expect(doc.verificationStatus).toBe("unverified");
        expect(doc.accountStatus).toBe("pending_verification");
        expect(doc.isVerified).toBeUndefined();
        expect(doc.emailVerificationToken).toBeNull();
        expect(doc.metadata).toEqual({ onboardingFlow: "pilot-quick-signup", signupIntent: "fan" });
        expect(doc.createdByAdminDid).toBe(ADMIN_DID);
        expect(doc.createdByAdminAt instanceof Date).toBe(true);
        expect(doc.claimedAt).toBeUndefined();
        // No artist circle for a fan.
        expect(circles().filter((c) => c.createdBy === doc.did)).toHaveLength(0);
        // The temporary password unlocks the key file, as password login checks it.
        expect(realAuth.authenticateUser(doc.did, "Temp-pass-1234")).toBe(true);
        let wrongPasswordAccepted = true;
        try {
            wrongPasswordAccepted = realAuth.authenticateUser(doc.did, "wrong-password-1");
        } catch {
            wrongPasswordAccepted = false;
        }
        expect(wrongPasswordAccepted).toBe(false);
    });

    for (const role of ["artist", "band"] as const) {
        test(`${role}: one draft artist circle with identityType ${role}`, async () => {
            const identityType = role;
            const result = await createAccountAsAdminAction(input({ role, bandOrArtistName: "The Night Owls" }));
            expect(result.success).toBe(true);

            const doc = userByHandle("ada-l")!;
            expect(doc.metadata).toEqual({
                onboardingFlow: "pilot-quick-signup",
                signupIntent: "artist",
                bandOrVenueName: "The Night Owls",
            });
            const artistCircles = circles().filter((c) => c.createdBy === doc.did);
            expect(artistCircles).toHaveLength(1);
            expect(artistCircles[0].name).toBe("The Night Owls");
            expect(artistCircles[0].publishStatus).toBe("draft");
            expect(artistCircles[0].metadata.peerify.identityType).toBe(identityType);
            expect(artistCircles[0].metadata.peerify.autoProvisionedFromSignup).toBe(true);
            expect(result.success && result.artistHandle).toBe(artistCircles[0].handle);
            expect(
                memberships.some(
                    (m) =>
                        m.userDid === doc.did &&
                        m.circleId === String(artistCircles[0]._id) &&
                        m.userGroups.join(",") === "admins,moderators,members",
                ),
            ).toBe(true);
            expect(postmark.sent).toHaveLength(0);
            expect(cookieWrites).toHaveLength(0);
        });
    }

    test("artist or band without a name: refused, nothing written", async () => {
        const result = await createAccountAsAdminAction(input({ role: "band", bandOrArtistName: "  " }));
        expect(outcome(result)).toEqual({ success: false, field: "bandOrArtistName" });
        expect(circles()).toHaveLength(3);
    });

    test("email is trimmed and lowercased; an address in use is refused", async () => {
        expect((await createAccountAsAdminAction(input({ email: "  Ada@Example.TEST " }))).success).toBe(true);
        expect(userByHandle("ada-l")!.email).toBe("ada@example.test");

        const again = await createAccountAsAdminAction(input({ handle: "ada-two", email: "ADA@example.test" }));
        expect(outcome(again)).toEqual({ success: false, field: "email" });
        expect(userByHandle("ada-two")).toBeUndefined();
    });

    test("handle: a taken one and one needing clean-up are refused", async () => {
        expect(outcome(await createAccountAsAdminAction(input({ handle: "member" })))).toEqual({
            success: false,
            field: "handle",
        });
        expect(outcome(await createAccountAsAdminAction(input({ handle: "Ada L!" })))).toEqual({
            success: false,
            field: "handle",
        });
        expect(outcome(await createAccountAsAdminAction(input({ handle: "ab" })))).toEqual({
            success: false,
            field: "handle",
        });
        expect(circles()).toHaveLength(3);
    });

    test("a short temporary password is refused", async () => {
        expect(outcome(await createAccountAsAdminAction(input({ temporaryPassword: "short" })))).toEqual({
            success: false,
            field: "temporaryPassword",
        });
    });

    test("Gmail look-alike: warns and writes nothing, then creates on confirm", async () => {
        const warned = await createAccountAsAdminAction(input({ email: "JoSmith+band@googlemail.com" }));
        expect(warned.success).toBe(false);
        expect("gmailLookalike" in warned && warned.gmailLookalike).toEqual([{ handle: "jo-smith" }]);
        expect(circles()).toHaveLength(3);

        const confirmed = await createAccountAsAdminAction(
            input({ email: "JoSmith+band@googlemail.com", confirmGmailLookalike: true }),
        );
        expect(confirmed.success).toBe(true);
        expect(userByHandle("ada-l")!.email).toBe("josmith+band@googlemail.com");
    });

    test("the audit fields don't leave the server through the safe projection", async () => {
        await createAccountAsAdminAction(input());
        const publicView = (await getCircleByHandle("ada-l")) as Record<string, unknown>;
        expect(publicView.handle).toBe("ada-l");
        expect("createdByAdminDid" in publicView).toBe(false);
        expect("createdByAdminAt" in publicView).toBe(false);
        expect("email" in publicView).toBe(false);
    });
});

describe("gmailMailboxKey", () => {
    test("Gmail and Googlemail: dots and +tags ignored", () => {
        expect(gmailMailboxKey("Jo.Smith+x@gmail.com")).toBe("josmith@gmail.com");
        expect(gmailMailboxKey("josmith@googlemail.com")).toBe("josmith@gmail.com");
    });
    test("other domains: no key", () => {
        expect(gmailMailboxKey("jo.smith@example.test")).toBeNull();
        expect(gmailMailboxKey("not-an-address")).toBeNull();
    });
});

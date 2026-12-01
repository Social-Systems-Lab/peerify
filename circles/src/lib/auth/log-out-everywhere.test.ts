// Run: IS_BUILD=true bun test src/lib/auth/log-out-everywhere.test.ts
// Log out everywhere (F13, Tim 2026-12-01; src/lib/auth/session-version.ts).
// - at deploy, existing logins keep working: a cookie issued by the old code (no "sv" claim) for an
//   account without sessionVersion is still a login, and new cookies look exactly as before;
// - "Log out everywhere else" logs out every other login of the account and keeps this browser logged
//   in; every server-side read of the session sees it (getAuthenticatedUserDid, checkAuth, a home action);
// - a new login afterwards works; other accounts' logins are untouched;
// - completing a password reset through the reset link leaves no valid login of the account anywhere,
//   the browser that did the reset included (only the logged-in set-password form keeps this browser).
// Real JWT and session code with a test secret; a cookie jar stands in for next/headers; the database
// is the in-memory fake.

import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";
import { SignJWT, decodeJwt } from "jose";
import { createFakeDb } from "@/lib/testing/fake-db";

process.env.CIRCLES_JWT_SECRET = "test-only-secret-for-log-out-everywhere-0123456789";
// The reset rebuilds the account's key files: a temporary folder, removed afterwards.
const appDir = fs.mkdtempSync(path.join(os.tmpdir(), "log-out-everywhere-test-"));
process.env.APP_DIR = appDir;
afterAll(() => fs.rmSync(appDir, { recursive: true, force: true }));
const SECRET = new TextEncoder().encode(process.env.CIRCLES_JWT_SECRET);

// One browser's cookies. Each "device" is a saved cookie value put back in the jar before a request.
const jar = new Map<string, string>();
mock.module("next/headers", () => ({
    cookies: async () => ({
        get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
        set: (name: string, value: string) => {
            jar.set(name, value);
        },
    }),
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const { AUTH_COOKIE_NAME } = await import("./cookie");
const { getAuthenticatedUserDid, createUserSession } = await import("./auth");
const { generateUserToken } = await import("./jwt");
const { logOutEverywhereElseAction } = await import("./session-actions");
const { resetPassword } = await import("./actions");
const { checkAuth } = await import("@/components/auth/actions");
const { getBookmarkedCirclesAction } = await import("@/components/modules/home/actions");

const ME = "did:test:me";
const OTHER = "did:test:other";

const onDevice = (token: string | undefined) => {
    jar.clear();
    if (token) jar.set(AUTH_COOKIE_NAME, token);
};
const currentCookie = () => jar.get(AUTH_COOKIE_NAME);

// Exactly what the code before this change issued: { userDid } only.
const oldStyleToken = (did: string) => {
    const iat = Math.floor(Date.now() / 1000);
    return new SignJWT({ userDid: did })
        .setProtectedHeader({ alg: "HS256", typ: "JWT" })
        .setExpirationTime(iat + 90 * 24 * 60 * 60)
        .setIssuedAt(iat)
        .setNotBefore(iat)
        .sign(SECRET);
};

beforeEach(() => {
    jar.clear();
    fakeDb.reset({
        Circles: [
            { _id: "me", did: ME, handle: "me", circleType: "user", email: "me@example.test", bookmarkedCircles: [] },
            { _id: "other", did: OTHER, handle: "other", circleType: "user", email: "other@example.test" },
        ],
    });
});

describe("at deploy", () => {
    test("a cookie issued before this change still logs in", async () => {
        onDevice(await oldStyleToken(ME));
        expect(await getAuthenticatedUserDid()).toBe(ME);
        expect((await checkAuth()).authenticated).toBe(true);
    });

    test("new cookies for an account never logged out everywhere look as before (no extra claim)", async () => {
        const payload = decodeJwt(await generateUserToken(ME));
        expect(Object.keys(payload).sort()).toEqual(["exp", "iat", "nbf", "userDid"]);
    });
});

describe("Log out everywhere else", () => {
    test("other devices are logged out; this one stays logged in", async () => {
        const phone = await oldStyleToken(ME);
        const laptop = await oldStyleToken(ME);

        onDevice(laptop);
        expect(await logOutEverywhereElseAction()).toEqual({ success: true });
        const laptopNow = currentCookie()!;
        expect(laptopNow === laptop).toBe(false);

        // The laptop, with its fresh cookie: still logged in.
        onDevice(laptopNow);
        expect(await getAuthenticatedUserDid()).toBe(ME);

        // The phone: signed out on every server-side read, without an error.
        onDevice(phone);
        expect(await getAuthenticatedUserDid()).toBeUndefined();
        expect(await getBookmarkedCirclesAction()).toEqual([]);
        // checkAuth (the client's "who am I") also clears the phone's cookie, without logging an error.
        const errors: unknown[] = [];
        const originalError = console.error;
        console.error = (...args: unknown[]) => errors.push(args);
        try {
            expect((await checkAuth()).authenticated).toBe(false);
        } finally {
            console.error = originalError;
        }
        expect(currentCookie()).toBe("");
        expect(errors).toEqual([]);

        // The laptop's old cookie (e.g. copied before) is logged out too.
        onDevice(laptop);
        expect(await getAuthenticatedUserDid()).toBeUndefined();
    });

    test("doing it twice: only the latest cookie works", async () => {
        onDevice(await oldStyleToken(ME));
        await logOutEverywhereElseAction();
        const first = currentCookie()!;
        await logOutEverywhereElseAction();
        const second = currentCookie()!;

        onDevice(first);
        expect(await getAuthenticatedUserDid()).toBeUndefined();
        onDevice(second);
        expect(await getAuthenticatedUserDid()).toBe(ME);
    });

    test("a new login afterwards works", async () => {
        const phone = await oldStyleToken(ME);
        onDevice(await oldStyleToken(ME));
        await logOutEverywhereElseAction();

        onDevice(phone);
        expect(await getAuthenticatedUserDid()).toBeUndefined();
        jar.clear();
        await createUserSession({} as any, ME); // the phone logs in again
        expect(await getAuthenticatedUserDid()).toBe(ME);
    });

    test("another account's logins are untouched", async () => {
        const otherPhone = await oldStyleToken(OTHER);
        onDevice(await oldStyleToken(ME));
        await logOutEverywhereElseAction();

        onDevice(otherPhone);
        expect(await getAuthenticatedUserDid()).toBe(OTHER);
    });

    test("not logged in: refused, nothing changes", async () => {
        onDevice(undefined);
        expect(await logOutEverywhereElseAction()).toEqual({ success: false, message: "You need to be logged in." });
        expect(fakeDb.col("Circles").docs.every((doc) => doc.sessionVersion === undefined)).toBe(true);
    });
});

describe("completing a password reset through the reset link", () => {
    const RESET_TOKEN = "reset-link-token";
    const seedResetToken = () => {
        const me = fakeDb.col("Circles").docs.find((doc) => doc.did === ME)!;
        me.passwordResetToken = crypto.createHash("sha256").update(RESET_TOKEN).digest("hex");
        me.passwordResetTokenExpiry = new Date(Date.now() + 3600 * 1000);
    };

    test("no login of the account is left anywhere, including the browser that did the reset", async () => {
        const phone = await oldStyleToken(ME);
        const resettingBrowser = await oldStyleToken(ME);
        seedResetToken();

        onDevice(resettingBrowser);
        expect(await resetPassword(RESET_TOKEN, "a new password 123")).toEqual({ success: true });
        // The reset set no cookie: this browser still holds only its old one.
        expect(currentCookie()).toBe(resettingBrowser);
        expect(await getAuthenticatedUserDid()).toBeUndefined();

        onDevice(phone);
        expect(await getAuthenticatedUserDid()).toBeUndefined();

        // Logging in afterwards works.
        jar.clear();
        await createUserSession({} as any, ME);
        expect(await getAuthenticatedUserDid()).toBe(ME);
    });

    test("a browser logged in as someone else (e.g. the superadmin doing the handover) stays logged in", async () => {
        const adminBrowser = await oldStyleToken(OTHER);
        seedResetToken();
        onDevice(adminBrowser);
        expect(await resetPassword(RESET_TOKEN, "a random value 456")).toEqual({ success: true });
        expect(await getAuthenticatedUserDid()).toBe(OTHER);
    });
});

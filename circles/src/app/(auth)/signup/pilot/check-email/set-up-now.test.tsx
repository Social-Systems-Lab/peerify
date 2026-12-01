// Run: IS_BUILD=true bun test "src/app/(auth)/signup/pilot/check-email/set-up-now.test.tsx"
// "Check your email" (F23, Tim 2026-12-01): the signup browser is already logged in, so the page offers
// "Set up your profile now" (the guided setup) and says the email must be confirmed before publishing.
// Only for a logged-in account that isn't confirmed; nobody else sees it.
// The real page renders to HTML on the in-memory fake database, with the session stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
let sessionDid: string | undefined;
let sessionThrows = false;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => {
        if (sessionThrows) throw new Error("bad cookie");
        return sessionDid;
    },
}));

const { renderToStaticMarkup } = await import("react-dom/server");
const { default: PilotCheckEmailPage } = await import("./page");
const { SET_UP_NOW_BUTTON, SET_UP_NOW_NOTE, SET_UP_NOW_PATH } = await import("@/lib/auth/unconfirmed-email-copy");

const render = async () =>
    renderToStaticMarkup(await PilotCheckEmailPage({ searchParams: Promise.resolve({ email: "sam@example.test" }) }));

beforeEach(() => {
    sessionDid = undefined;
    sessionThrows = false;
    fakeDb.reset({
        Circles: [
            { _id: "sam", did: "did-sam", handle: "sam", circleType: "user", isEmailVerified: false },
            { _id: "ola", did: "did-ola", handle: "ola", circleType: "user", isEmailVerified: true },
        ],
    });
});

describe("Check your email: Set up your profile now", () => {
    test("logged in, not confirmed: the button to the guided setup, and the note about publishing", async () => {
        sessionDid = "did-sam";
        const html = await render();
        expect(html).toContain("data-set-up-now");
        expect(html).toContain(`href="${SET_UP_NOW_PATH}"`);
        expect(html).toContain(SET_UP_NOW_BUTTON);
        expect(html).toContain(SET_UP_NOW_NOTE.replace("'", "&#x27;"));
        expect(SET_UP_NOW_NOTE).toContain("confirmed before your profile can be published");
        // The rest of the page is unchanged.
        expect(html).toContain("Check your email");
        expect(html).toContain("sam@example.test");
    });

    test("not logged in, a bad cookie, or already confirmed: no button", async () => {
        expect(await render()).not.toContain("data-set-up-now");
        sessionThrows = true;
        expect(await render()).not.toContain("data-set-up-now");
        sessionThrows = false;
        sessionDid = "did-ola";
        expect(await render()).not.toContain("data-set-up-now");
        sessionDid = "did-gone";
        expect(await render()).not.toContain("data-set-up-now");
    });
});

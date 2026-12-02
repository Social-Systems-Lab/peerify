// Run: IS_BUILD=true bun test src/lib/auth/set-password.test.tsx
// Setting a password while logged in (F13, Tim 2026-12-01).
// - who has a password of their own: pilot signups and team-built accounts don't (they log in with
//   email links); anyone else does, and so does anyone who set one with the form; a reset clears that;
// - setPasswordAction: no current password asked of people without one; otherwise the current password
//   is required, wrong attempts get growing delays, and the account's keypair is kept; the new password
//   works for logging in; every other device is logged out and this browser stays logged in;
// - the optional "Set a password" card on the home page: shown to people without a password, gone
//   after "Not now" (stored on the account) or once they have one;
// - the Settings card asks for the current password only when there is one;
// - the owner gets an email whenever a password is set, changed or reset: what happened, when, how, and
//   what to do if it wasn't them; never the password or a link; none for a refused attempt.
// - F17 (2026-12-01): the home card isn't shown to the team on an unclaimed team-built account, nor
//   before the email is confirmed; "You logged in with an email link" (home) and "You log in with an
//   email link" (Settings) only when this browser logged in with one (the "lm" claim, login-method.ts).
// Real key files in a temporary folder, real JWT/session code with a cookie jar, the in-memory fake
// database; the cards render in jsdom.

import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";
import { createFakeDb } from "@/lib/testing/fake-db";
import { installPostmarkMock } from "@/lib/testing/mock-postmark";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/circles/sam/home",
    pretendToBeVisual: true,
});
const g = globalThis as any;
for (const key of Object.getOwnPropertyNames(dom.window)) {
    if (!(key in g)) {
        try {
            g[key] = (dom.window as any)[key];
        } catch {
            // some window getters throw outside a document; not needed here
        }
    }
}
g.window = dom.window;
g.document = dom.window.document;
g.navigator = dom.window.navigator;
g.IS_REACT_ACT_ENVIRONMENT = true;

process.env.CIRCLES_JWT_SECRET = "test-only-secret-for-set-password-0123456789";
const appDir = fs.mkdtempSync(path.join(os.tmpdir(), "set-password-test-"));
process.env.APP_DIR = appDir;
afterAll(() => fs.rmSync(appDir, { recursive: true, force: true }));

const postmark = installPostmarkMock();
const jar = new Map<string, string>();
mock.module("next/headers", () => ({
    cookies: async () => ({
        get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
        set: (name: string, value: string) => {
            jar.set(name, value);
        },
    }),
    headers: async () => new Headers(),
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
mock.module("next/navigation", () => ({
    useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
    redirect: () => undefined,
}));
const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
// Failed-attempt delays: the schedule is tested in rate-limit.test.ts (it needs MongoDB's upsert);
// here failures are recorded per key and a key is delayed on demand.
const failuresRecorded: string[] = [];
const failuresCleared: string[] = [];
let delayedKeys: Record<string, number> = {};
mock.module("@/lib/data/rate-limit", () => ({
    rateLimitKey: (scope: string, value: string) => `${scope}:${value}`,
    claimMinimumWait: async () => ({ allowed: true }),
    checkFailureDelay: async (key: string) =>
        delayedKeys[key] ? { allowed: false, retryAfterSeconds: delayedKeys[key] } : { allowed: true },
    recordFailure: async (key: string) => {
        failuresRecorded.push(key);
        return { failures: failuresRecorded.filter((k) => k === key).length };
    },
    clearFailures: async (key: string) => {
        failuresCleared.push(key);
    },
}));
const realMember = await import("@/lib/data/member");
mock.module("@/lib/data/member", () => ({ ...realMember, addMember: async () => undefined }));

const { AUTH_COOKIE_NAME } = await import("./cookie");
const { createUserAccount, getAuthenticatedUserDid, getUserPrivateKey, createUserSession } = await import("./auth");
const { setPasswordAction, dismissSetPasswordPromptAction, resetPassword, consumeLoginLink } = await import(
    "./actions"
);
const { logOutEverywhereElseAction } = await import("./session-actions");
const { getCurrentLoginMethod } = await import("./login-method");
const { hasOwnPassword, shouldOfferSetPassword, UNCLAIMED_ACCOUNT_PASSWORD_MESSAGE } = await import(
    "./password-status"
);
const { buildPasswordChangedEmailModel, formatPasswordChangeTime } = await import("./password-changed-email");

const doc = (handle: string) => fakeDb.col("Circles").docs.find((d) => d.handle === handle)!;
const canLogIn = (did: string, password: string) => {
    try {
        getUserPrivateKey(did, password);
        return true;
    } catch {
        return false;
    }
};

// A pilot signup: a random password nobody knows, marked as the pilot signup marks it.
const pilotAccount = async (handle: string) => {
    const user = await createUserAccount(handle, handle, "user", `${handle}@example.test`, crypto.randomUUID(), {
        verificationEmail: "none",
    });
    doc(handle).metadata = { ...(doc(handle).metadata ?? {}), onboardingFlow: "pilot-quick-signup" };
    return user.did!;
};
// An ordinary signup with a password the person chose.
const ordinaryAccount = async (handle: string, password: string) => {
    const user = await createUserAccount(handle, handle, "user", `${handle}@example.test`, password, {
        verificationEmail: "none",
    });
    return user.did!;
};

const logInHere = async (did: string) => {
    jar.clear();
    await createUserSession({} as any, did);
    return jar.get(AUTH_COOKIE_NAME)!;
};
const onDevice = (token: string) => {
    jar.clear();
    jar.set(AUTH_COOKIE_NAME, token);
};

beforeEach(() => {
    fakeDb.reset();
    jar.clear();
    postmark.sent.length = 0;
    failuresRecorded.length = 0;
    failuresCleared.length = 0;
    delayedKeys = {};
});

describe("who has a password of their own", () => {
    test("pilot signups and team-built accounts don't; others do; setting one with the form counts", () => {
        expect(hasOwnPassword({ metadata: { onboardingFlow: "pilot-quick-signup" } })).toBe(false);
        expect(hasOwnPassword({ createdByAdminDid: "did-admin" })).toBe(false);
        expect(hasOwnPassword({ metadata: { onboardingFlow: "v2-signup" } })).toBe(true);
        expect(hasOwnPassword({})).toBe(true);
        expect(hasOwnPassword({ createdByAdminDid: "did-admin", passwordChosenAt: new Date() })).toBe(true);
    });

    test("the card is offered to people without one, until 'Not now'", () => {
        const claimed = { createdByAdminDid: "did-admin", claimedAt: new Date() };
        expect(shouldOfferSetPassword(claimed)).toBe(true);
        expect(shouldOfferSetPassword({ metadata: { onboardingFlow: "pilot-quick-signup" } })).toBe(true);
        expect(shouldOfferSetPassword({ ...claimed, setPasswordPromptDismissedAt: new Date() })).toBe(false);
        expect(shouldOfferSetPassword({})).toBe(false);
        expect(shouldOfferSetPassword(null)).toBe(false);
    });

    test("F17: never to the team on an unclaimed team-built account, nor before the email is confirmed", () => {
        expect(shouldOfferSetPassword({ createdByAdminDid: "did-admin" })).toBe(false);
        expect(shouldOfferSetPassword({ createdByAdminDid: "did-admin", claimedAt: new Date() })).toBe(true);
        const pilot = { metadata: { onboardingFlow: "pilot-quick-signup" } };
        expect(shouldOfferSetPassword({ ...pilot, isEmailVerified: false })).toBe(false);
        expect(shouldOfferSetPassword({ ...pilot, isEmailVerified: true })).toBe(true);
    });
});

describe("how this browser logged in (F17)", () => {
    test("a login link marks the login as an email link", async () => {
        const did = await pilotAccount("sam");
        doc("sam").isEmailVerified = true;
        doc("sam").loginLinkToken = crypto.createHash("sha256").update("raw-login-token").digest("hex");
        doc("sam").loginLinkTokenExpiry = new Date(Date.now() + 60_000);
        jar.clear();
        expect((await consumeLoginLink("raw-login-token")).success).toBe(true);
        expect(await getAuthenticatedUserDid()).toBe(did);
        expect(await getCurrentLoginMethod()).toBe("email-link");
    });

    test("a password login (or a cookie from before this change) isn't known to be one", async () => {
        const did = await ordinaryAccount("ola", "ola's password");
        onDevice(await logInHere(did));
        expect(await getCurrentLoginMethod()).toBeUndefined();
        jar.clear();
        expect(await getCurrentLoginMethod()).toBeUndefined();
    });

    test("'Log out everywhere else' keeps this browser's login method", async () => {
        const did = await pilotAccount("sam");
        jar.clear();
        await createUserSession({} as any, did, "email-link");
        expect((await logOutEverywhereElseAction()).success).toBe(true);
        expect(await getAuthenticatedUserDid()).toBe(did);
        expect(await getCurrentLoginMethod()).toBe("email-link");
    });
});

describe("setPasswordAction", () => {
    test("someone who logs in with email links sets a password without a current one", async () => {
        const did = await pilotAccount("sam");
        const phone = await logInHere(did);
        const laptop = await logInHere(did);

        onDevice(laptop);
        expect(await setPasswordAction({ newPassword: "my new password" })).toEqual({ success: true });
        expect(canLogIn(did, "my new password")).toBe(true);
        expect(doc("sam").passwordChosenAt instanceof Date).toBe(true);

        // This browser stays logged in (with a fresh cookie); the phone is logged out.
        onDevice(jar.get(AUTH_COOKIE_NAME)!);
        expect(await getAuthenticatedUserDid()).toBe(did);
        onDevice(phone);
        expect(await getAuthenticatedUserDid()).toBeUndefined();
    });

    test("a team-built account after handover: no current password asked either", async () => {
        const did = await pilotAccount("owls");
        doc("owls").metadata = {};
        doc("owls").createdByAdminDid = "did-admin";
        doc("owls").claimedAt = new Date();
        onDevice(await logInHere(did));
        expect(await setPasswordAction({ newPassword: "owner's password" })).toEqual({ success: true });
        expect(canLogIn(did, "owner's password")).toBe(true);
    });

    test("F17: the team on an unclaimed team-built account can't set or change a password", async () => {
        const did = await pilotAccount("owls");
        doc("owls").metadata = {};
        doc("owls").createdByAdminDid = "did-admin";
        onDevice(await logInHere(did));
        expect(await setPasswordAction({ newPassword: "team's choice" })).toEqual({
            success: false,
            error: UNCLAIMED_ACCOUNT_PASSWORD_MESSAGE,
        });
        // Even with a password chosen earlier (asked for the current one): still refused, nothing checked.
        doc("owls").passwordChosenAt = new Date();
        expect(await setPasswordAction({ currentPassword: "anything", newPassword: "team's choice" })).toEqual({
            success: false,
            error: UNCLAIMED_ACCOUNT_PASSWORD_MESSAGE,
        });
        expect(failuresRecorded).toEqual([]);
        expect(canLogIn(did, "team's choice")).toBe(false);
        expect(postmark.sent.length).toBe(0);
        expect(await getAuthenticatedUserDid()).toBe(did);
    });

    test("F17: an unconfirmed account can set a password, but no email goes to the unconfirmed address", async () => {
        const did = await pilotAccount("sam");
        expect(doc("sam").isEmailVerified).toBe(false);
        onDevice(await logInHere(did));
        expect(await setPasswordAction({ newPassword: "my new password" })).toEqual({ success: true });
        expect(canLogIn(did, "my new password")).toBe(true);
        expect(postmark.sent.length).toBe(0);
    });

    test("once set, changing it needs the current password; the keypair is kept", async () => {
        const did = await pilotAccount("sam");
        onDevice(await logInHere(did));
        await setPasswordAction({ newPassword: "first password" });
        const publicKey = doc("sam").publicKey;

        onDevice(jar.get(AUTH_COOKIE_NAME)!);
        expect(await setPasswordAction({ newPassword: "second password" })).toEqual({
            success: false,
            error: "Enter your current password.",
        });
        expect(await setPasswordAction({ currentPassword: "not it", newPassword: "second password" })).toEqual({
            success: false,
            error: "Your current password isn't right.",
        });
        expect(canLogIn(did, "first password")).toBe(true);

        expect(await setPasswordAction({ currentPassword: "first password", newPassword: "second password" })).toEqual({
            success: true,
        });
        expect(canLogIn(did, "second password")).toBe(true);
        expect(canLogIn(did, "first password")).toBe(false);
        expect(doc("sam").publicKey).toBe(publicKey);
    });

    test("an ordinary account needs its current password", async () => {
        const did = await ordinaryAccount("ola", "chosen at signup");
        onDevice(await logInHere(did));
        expect((await setPasswordAction({ newPassword: "something else" })).success).toBe(false);
        expect(await setPasswordAction({ currentPassword: "chosen at signup", newPassword: "something else" })).toEqual(
            { success: true },
        );
        expect(canLogIn(did, "something else")).toBe(true);
    });

    test("wrong current passwords count towards a delay, as at login; while delayed, nothing is checked", async () => {
        const did = await ordinaryAccount("ola", "chosen at signup");
        onDevice(await logInHere(did));
        const key = `set-password:account:${did}`;

        await setPasswordAction({ currentPassword: "wrong", newPassword: "something else" });
        expect(failuresRecorded).toEqual([key]);

        delayedKeys[key] = 60;
        const result = await setPasswordAction({ currentPassword: "chosen at signup", newPassword: "something else" });
        expect(result).toEqual({ success: false, error: "Too many attempts. Please wait 60 seconds and try again." });
        expect(canLogIn(did, "chosen at signup")).toBe(true);

        delete delayedKeys[key];
        expect(await setPasswordAction({ currentPassword: "chosen at signup", newPassword: "something else" })).toEqual(
            { success: true },
        );
        expect(failuresCleared).toEqual([key]);
    });

    test("too short, or not logged in: refused, nothing changes", async () => {
        const did = await pilotAccount("sam");
        onDevice(await logInHere(did));
        expect(await setPasswordAction({ newPassword: "short" })).toEqual({
            success: false,
            error: "Password must be at least 8 characters long",
        });
        expect(doc("sam").passwordChosenAt).toBeUndefined();
        expect(doc("sam").sessionVersion).toBeUndefined();

        jar.clear();
        expect(await setPasswordAction({ newPassword: "long enough password" })).toEqual({
            success: false,
            error: "You need to be logged in.",
        });
    });

    test("a reset afterwards (e.g. back to a random value) means no current password is asked again", async () => {
        const did = await pilotAccount("sam");
        onDevice(await logInHere(did));
        await setPasswordAction({ newPassword: "first password" });
        expect(hasOwnPassword(doc("sam"))).toBe(true);

        doc("sam").passwordResetToken = crypto.createHash("sha256").update("reset-token").digest("hex");
        doc("sam").passwordResetTokenExpiry = new Date(Date.now() + 3600 * 1000);
        expect(await resetPassword("reset-token", crypto.randomUUID())).toEqual({ success: true });
        expect(doc("sam").passwordChosenAt).toBeUndefined();
        expect(hasOwnPassword(doc("sam"))).toBe(false);
    });
});

describe("Not now", () => {
    test("stored on the account, so the card doesn't come back", async () => {
        const did = await pilotAccount("sam");
        doc("sam").isEmailVerified = true;
        onDevice(await logInHere(did));
        expect(shouldOfferSetPassword(doc("sam"))).toBe(true);
        expect(await dismissSetPasswordPromptAction()).toEqual({ success: true });
        expect(shouldOfferSetPassword(doc("sam"))).toBe(false);
    });
});

describe("the email to the owner", () => {
    const passwordEmails = () => postmark.sent.filter((email) => email.templateAlias === "password-changed");
    // No password and no link anywhere in the data Postmark gets (F19: the shared defaults that are links,
    // product_url, company_url, the signoffs and support_email, are left out of it altogether).
    const expectNoSecretsOrLinks = (model: Record<string, any>, password: string) => {
        for (const field of [
            "product_url",
            "company_url",
            "email_signoff_html",
            "email_signoff_text",
            "support_email",
        ]) {
            expect(field in model).toBe(false);
        }
        const text = JSON.stringify(model);
        expect(text.includes(password)).toBe(false);
        expect(/https?:|www\.|\/\/|\.one\b|<a\b|mailto:/i.test(text)).toBe(false);
    };

    test("set in Settings: one email, saying it was set, when, and what to do if it wasn't them", async () => {
        const did = await pilotAccount("sam");
        doc("sam").isEmailVerified = true;
        onDevice(await logInHere(did));
        await setPasswordAction({ newPassword: "my new password" });

        const sent = passwordEmails();
        expect(sent.map((email) => email.to)).toEqual(["sam@example.test"]);
        const model = sent[0].templateModel;
        expect(model.subject).toBe("A password was set for your Peerify account");
        expect(model.intro_text).toContain("in Settings while logged in");
        expect(model.logged_out_text).toBe("Your account has been logged out on your other devices.");
        expect(model.if_not_you_text).toContain('choose "Reset password"');
        expect(model.if_not_you_text).toContain("let us know at hello@peerify.net.");
        expect(JSON.stringify(model.if_not_you_text).includes("socialsystems")).toBe(false);
        expectNoSecretsOrLinks(model, "my new password");
    });

    test("changed in Settings: 'changed'", async () => {
        const did = await ordinaryAccount("ola", "chosen at signup");
        doc("ola").isEmailVerified = true;
        onDevice(await logInHere(did));
        await setPasswordAction({ currentPassword: "chosen at signup", newPassword: "something else" });
        const model = passwordEmails()[0].templateModel;
        expect(model.subject).toBe("Your Peerify password was changed");
        expect(model.intro_text.startsWith("The password for your Peerify account was changed on")).toBe(true);
        expectNoSecretsOrLinks(model, "something else");
        expectNoSecretsOrLinks(model, "chosen at signup");
    });

    test("reset with a link: 'reset', logged out on all devices", async () => {
        await ordinaryAccount("ola", "chosen at signup");
        doc("ola").passwordResetToken = crypto.createHash("sha256").update("reset-token").digest("hex");
        doc("ola").passwordResetTokenExpiry = new Date(Date.now() + 3600 * 1000);
        expect(await resetPassword("reset-token", "after the reset")).toEqual({ success: true });

        const sent = passwordEmails();
        expect(sent.map((email) => email.to)).toEqual(["ola@example.test"]);
        const model = sent[0].templateModel;
        expect(model.intro_text).toContain("with a password reset link");
        expect(model.logged_out_text).toBe("Your account has been logged out on all your devices.");
        expect(model.handover_text).toBeUndefined();
        expectNoSecretsOrLinks(model, "after the reset");
        expectNoSecretsOrLinks(model, "reset-token");
    });

    test("the handover reset of an unclaimed team-built account says so; once claimed, it doesn't", () => {
        const unclaimed = buildPasswordChangedEmailModel({ createdByAdminDid: "did-admin" }, "reset");
        expect(unclaimed.handover_text).toContain("set up for you by the Peerify team");
        expectNoSecretsOrLinks(unclaimed, "-");
        const claimed = buildPasswordChangedEmailModel(
            { createdByAdminDid: "did-admin", claimedAt: new Date() },
            "reset",
        );
        expect(claimed.handover_text).toBeUndefined();
        expect(buildPasswordChangedEmailModel({ createdByAdminDid: "did-admin" }, "set").handover_text).toBeUndefined();
    });

    test("refused attempts send nothing", async () => {
        const did = await ordinaryAccount("ola", "chosen at signup");
        onDevice(await logInHere(did));
        await setPasswordAction({ currentPassword: "wrong", newPassword: "something else" });
        await setPasswordAction({ newPassword: "short" });
        expect(await resetPassword("unknown-token", "after the reset")).toEqual({
            success: false,
            error: "Invalid or expired reset token.",
        });
        expect(passwordEmails()).toEqual([]);
    });

    test("the time reads plainly, in UTC", () => {
        expect(formatPasswordChangeTime(new Date("2026-12-01T14:05:00Z"))).toBe("1 December 2026 at 14:05 UTC");
    });
});

const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { createStore, Provider } = await import("jotai");
const { userAtom } = await import("@/lib/data/atoms");
const { SetPasswordPrompt } = await import("@/components/modules/home/set-password-prompt");
const { SetPasswordCard, UnclaimedAccountPasswordNote } = await import(
    "@/app/circles/[handle]/settings/subscription/set-password-card"
);

const render = async (element: React.ReactElement, user?: Record<string, unknown>) => {
    const store = createStore();
    if (user) store.set(userAtom, user as any);
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<Provider store={store}>{element}</Provider>));
    // The home card asks the server how this browser logged in before it shows.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
    const html = container.innerHTML;
    await act(async () => root.unmount());
    container.remove();
    return html;
};

describe("the cards", () => {
    test("home: shown to someone without a password, linking to the Settings form", async () => {
        const html = await render(<SetPasswordPrompt />, {
            handle: "sam",
            createdByAdminDid: "did-admin",
            claimedAt: new Date(),
        });
        expect(html).toContain("data-set-password-prompt");
        expect(html).toContain("/circles/sam/settings/subscription#password");
        expect(html).toContain("Not now");
    });

    test("home: not shown after 'Not now', to someone with a password, or when signed out", async () => {
        expect(
            await render(<SetPasswordPrompt />, {
                handle: "sam",
                createdByAdminDid: "did-admin",
                claimedAt: new Date(),
                setPasswordPromptDismissedAt: new Date(),
            }),
        ).not.toContain("data-set-password-prompt");
        expect(await render(<SetPasswordPrompt />, { handle: "ola" })).not.toContain("data-set-password-prompt");
        expect(await render(<SetPasswordPrompt />)).not.toContain("data-set-password-prompt");
    });

    test("after setting a password in Settings, the home card's user is updated without a reload", async () => {
        const did = await pilotAccount("sam");
        doc("sam").isEmailVerified = true;
        onDevice(await logInHere(did));
        const store = createStore();
        store.set(userAtom, { ...doc("sam") } as any);
        expect(shouldOfferSetPassword(store.get(userAtom) as any)).toBe(true);

        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () =>
            root.render(
                <Provider store={store}>
                    <SetPasswordCard askCurrentPassword={false} />
                </Provider>,
            ),
        );
        const type = (id: string, value: string) => {
            const input = container.querySelector(`#${id}`) as HTMLInputElement;
            Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(input, value);
            input.dispatchEvent(new window.Event("input", { bubbles: true }));
        };
        await act(async () => {
            type("new-password", "my new password");
            type("confirm-password", "my new password");
        });
        await act(async () => {
            (container.querySelector("form") as HTMLFormElement).dispatchEvent(
                new window.Event("submit", { bubbles: true, cancelable: true }),
            );
            await new Promise((resolve) => setTimeout(resolve, 300));
        });
        await act(async () => root.unmount());
        container.remove();

        expect(canLogIn(did, "my new password")).toBe(true);
        expect(shouldOfferSetPassword(store.get(userAtom) as any)).toBe(false);
    });

    test("F17 home: not to the team on an unclaimed team-built account, nor while the email is unconfirmed", async () => {
        expect(await render(<SetPasswordPrompt />, { handle: "sam", createdByAdminDid: "did-admin" })).not.toContain(
            "data-set-password-prompt",
        );
        expect(
            await render(<SetPasswordPrompt />, {
                handle: "sam",
                metadata: { onboardingFlow: "pilot-quick-signup" },
                isEmailVerified: false,
            }),
        ).not.toContain("data-set-password-prompt");
    });

    test("F17 home: 'You logged in with an email link' only when this browser did", async () => {
        const did = await pilotAccount("sam");
        const user = { ...doc("sam"), isEmailVerified: true };
        jar.clear();
        await createUserSession({} as any, did, "email-link");
        const viaLink = await render(<SetPasswordPrompt />, user);
        expect(viaLink).toContain("You logged in with an email link.");

        jar.clear();
        await createUserSession({} as any, did);
        const otherwise = await render(<SetPasswordPrompt />, user);
        expect(otherwise).toContain("data-set-password-prompt");
        expect(otherwise).not.toContain("email link");
        expect(otherwise).toContain("You don't have a password of your own yet.");
    });

    test("F17 Settings: 'You log in with an email link' only when this browser did", async () => {
        expect(await render(<SetPasswordCard askCurrentPassword={false} loggedInWithEmailLink />)).toContain(
            "You log in with an email link.",
        );
        const otherwise = await render(<SetPasswordCard askCurrentPassword={false} />);
        expect(otherwise).not.toContain("email link");
        expect(otherwise).toContain("You don't have a password of your own yet.");
    });

    test("F17 Settings: on an unclaimed team-built account, a note in place of the form", async () => {
        const { default: SubscriptionPage } = await import("@/app/circles/[handle]/settings/subscription/page");
        const did = await pilotAccount("owls");
        doc("owls").metadata = {};
        doc("owls").createdByAdminDid = "did-admin";
        onDevice(await logInHere(did));
        const page = async () => {
            const element = await SubscriptionPage({ params: Promise.resolve({ handle: "owls" }) });
            const children = React.Children.toArray((element as any).props.children[2].props.children);
            return children.map((child: any) => child.type);
        };
        expect(await page()).toContain(UnclaimedAccountPasswordNote);
        expect(await page()).not.toContain(SetPasswordCard);
        doc("owls").claimedAt = new Date();
        expect(await page()).toContain(SetPasswordCard);
        expect(await page()).not.toContain(UnclaimedAccountPasswordNote);

        const note = await render(<UnclaimedAccountPasswordNote />);
        expect(note).toContain("hasn't been handed over yet");
        expect(note).not.toContain("<form");
    });

    test("Settings: the current password field only when there is one", async () => {
        const setHtml = await render(<SetPasswordCard askCurrentPassword={false} />);
        expect(setHtml).toContain("Set a password");
        expect(setHtml).not.toContain("current-password");
        const changeHtml = await render(<SetPasswordCard askCurrentPassword />);
        expect(changeHtml).toContain("Change password");
        expect(changeHtml).toContain("current-password");
    });

    test("Settings: 'Forgot your current password?' under that field, to the normal reset", async () => {
        const changeHtml = await render(<SetPasswordCard askCurrentPassword />);
        const anchor = changeHtml.match(/<a[^>]*data-forgot-current-password[^>]*>([^<]*)<\/a>/);
        expect(anchor?.[1]).toBe("Forgot your current password?");
        expect(anchor?.[0]).toContain('href="/forgot-password"');
        // Right after the Current password input, before the New password field.
        const at = (needle: string) => changeHtml.indexOf(needle);
        expect(at('id="current-password"') < at("data-forgot-current-password")).toBe(true);
        expect(at("data-forgot-current-password") < at('id="new-password"')).toBe(true);
        // Not when there's no current password to forget.
        expect(await render(<SetPasswordCard askCurrentPassword={false} />)).not.toContain(
            "data-forgot-current-password",
        );
    });
});

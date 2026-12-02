// Run: IS_BUILD=true bun test src/components/auth/confirm-email-banner.test.tsx
// The "Confirm your email, sent to <address>" banner (F23, Tim 2026-12-01): shown to the owner of an
// unconfirmed account on every page except logging in, signing up and the confirmation pages; the full
// address, so a typo can be spotted; the usual Resend button. Not shown when logged out, confirmed, on an
// account from before email confirmation (no flag), or on a team-built account nobody has claimed.
// The real server check runs on the in-memory fake database; the banner renders in jsdom.

// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";
import { beforeEach, describe, expect, mock, test } from "bun:test";
import { createFakeDb } from "@/lib/testing/fake-db";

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
let pathname = "/circles/sam/home";
mock.module("next/navigation", () => ({
    usePathname: () => pathname,
    useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
}));

const { getConfirmEmailBannerAction } = await import("@/lib/auth/unconfirmed-email-actions");
const { confirmEmailBannerText, isConfirmEmailBannerHiddenPath } = await import("@/lib/auth/unconfirmed-email-copy");
const { ConfirmEmailBanner } = await import("./confirm-email-banner");
const { createRoot } = await import("react-dom/client");
const { act } = await import("react");

const SAM_EMAIL = "sam.typo@exmaple.test";

beforeEach(() => {
    sessionDid = undefined;
    sessionThrows = false;
    pathname = "/circles/sam/home";
    fakeDb.reset({
        Circles: [
            { _id: "sam", did: "did-sam", handle: "sam", circleType: "user", email: SAM_EMAIL, isEmailVerified: false },
            {
                _id: "ola",
                did: "did-ola",
                handle: "ola",
                circleType: "user",
                email: "ola@x.test",
                isEmailVerified: true,
            },
            { _id: "old", did: "did-old", handle: "old", circleType: "user", email: "old@x.test" },
            {
                _id: "built",
                did: "did-built",
                handle: "built",
                circleType: "user",
                email: "built@x.test",
                isEmailVerified: false,
                createdByAdminDid: "did-admin",
            },
            {
                _id: "claimed",
                did: "did-claimed",
                handle: "claimed",
                circleType: "user",
                email: "claimed@x.test",
                isEmailVerified: false,
                createdByAdminDid: "did-admin",
                claimedAt: new Date(),
            },
        ],
    });
});

const render = async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<ConfirmEmailBanner />));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
    const html = container.innerHTML;
    await act(async () => root.unmount());
    container.remove();
    return html;
};

describe("who gets the banner (server check)", () => {
    test("an unconfirmed owner, with the full address", async () => {
        sessionDid = "did-sam";
        expect(await getConfirmEmailBannerAction()).toEqual({ show: true, email: SAM_EMAIL });
        sessionDid = "did-claimed";
        expect(await getConfirmEmailBannerAction()).toEqual({ show: true, email: "claimed@x.test" });
    });

    test("nobody else: logged out, bad cookie, confirmed, no flag, unclaimed team-built, unknown", async () => {
        expect(await getConfirmEmailBannerAction()).toEqual({ show: false });
        sessionThrows = true;
        expect(await getConfirmEmailBannerAction()).toEqual({ show: false });
        sessionThrows = false;
        for (const did of ["did-ola", "did-old", "did-built", "did-nobody"]) {
            sessionDid = did;
            expect(await getConfirmEmailBannerAction()).toEqual({ show: false });
        }
    });
});

describe("where it shows", () => {
    test("hidden on login, signup and confirmation pages only", () => {
        for (const p of [
            "/login",
            "/login-link",
            "/signup",
            "/signup/pilot/check-email",
            "/verify-email",
            "/forgot-password",
            "/reset-password",
            "/logged-out",
        ]) {
            expect(isConfirmEmailBannerHiddenPath(p)).toBe(true);
        }
        for (const p of ["/", "/circles/sam/home", "/onboarding/pilot", "/explore", "/loginfo", "/signups"]) {
            expect(isConfirmEmailBannerHiddenPath(p)).toBe(false);
        }
    });
});

describe("the banner", () => {
    test("shows the full address and the Resend button", async () => {
        sessionDid = "did-sam";
        const html = await render();
        expect(html).toContain("data-confirm-email-banner");
        expect(html).toContain(confirmEmailBannerText(SAM_EMAIL));
        expect(html).toContain("Confirm your email, sent to sam.typo@exmaple.test");
        expect(html).toContain("Resend email");
        expect(html).toContain('href="/verify-email/change"');
        expect(html).toContain("Wrong address? Change it");
    });

    test("not on a confirmation page, nor for a confirmed or logged-out visitor", async () => {
        sessionDid = "did-sam";
        pathname = "/signup/pilot/check-email";
        expect(await render()).toBe("");
        pathname = "/circles/ola/home";
        sessionDid = "did-ola";
        expect(await render()).toBe("");
        sessionDid = undefined;
        expect(await render()).toBe("");
    });

    test("goes away when moving on to a confirmation page", async () => {
        sessionDid = "did-sam";
        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () => root.render(<ConfirmEmailBanner />));
        await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
        expect(container.innerHTML).toContain("data-confirm-email-banner");
        pathname = "/verify-email";
        await act(async () => root.render(<ConfirmEmailBanner />));
        expect(container.innerHTML).toBe("");
        await act(async () => root.unmount());
        container.remove();
    });
});

// Run: IS_BUILD=true bun test src/lib/auth/change-unconfirmed-email.test.ts
// "Wrong address? Change it" (F23, Tim 2026-12-01): the owner of an unconfirmed account changes the
// address; a fresh confirmation goes to the new address only, and every earlier link stops working.
// Checked here, on the in-memory fake database with the Postmark client mocked (nothing is sent):
// - the order: checks, one save (new address, new token, counters, no login-link or reset token), a
//   second check for another account with the address, then the send;
// - another account's address is refused without regard to case, and if one appears at the same moment
//   the change is undone;
// - the shared limits (60 s apart, 5 a day);
// - a failed send keeps the new address, and Resend then sends there;
// - a confirmation link whose token was replaced in between confirms nothing (verifyEmailAction).

import crypto from "crypto";
import { beforeEach, describe, expect, mock, test } from "bun:test";
import { createFakeDb } from "@/lib/testing/fake-db";
import { installPostmarkMock } from "@/lib/testing/mock-postmark";

const postmark = installPostmarkMock();
process.env.CIRCLES_URL = "https://staging.example.test";

type Hook = ((args: any[]) => Promise<void> | void) | null;
let beforeUpdate: Hook = null;
let afterUpdate: Hook = null;
const fakeDb = createFakeDb();
const fakeCircles = (fakeDb.module as Record<string, any>).Circles;
const circlesWithHooks = {
    ...fakeCircles,
    updateOne: async (...args: any[]) => {
        await beforeUpdate?.(args);
        const result = await fakeCircles.updateOne(...args);
        await afterUpdate?.(args);
        return result;
    },
};
mock.module("@/lib/data/db", () => ({ ...fakeDb.module, Circles: circlesWithHooks }));

let sessionDid: string | undefined;
const sessionsCreated: string[] = [];
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    createUserSession: async (_user: unknown, did: string) => {
        sessionsCreated.push(did);
        return "session";
    },
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
mock.module("@/lib/data/first-email-verification", () => ({ completeFirstEmailVerification: async () => undefined }));
mock.module("next/navigation", () => ({
    redirect: (to: string) => {
        throw new Error(`redirect:${to}`);
    },
    useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
    usePathname: () => "/verify-email/change",
}));

const { changeUnconfirmedEmailAction } = await import("./unconfirmed-email-actions");
const { verifyEmailAction, resendVerificationEmailAction } = await import("@/app/(auth)/verify-email/actions");
const copy = await import("./unconfirmed-email-copy");
const { hashToken } = await import("@/lib/data/email");

const OLD_LINK = "old-link-token";
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);

const sam = () => fakeDb.col("Circles").docs.find((d) => d._id === "sam")!;
const tokenFrom = (actionUrl: string) => new URL(actionUrl).searchParams.get("token")!;

beforeEach(() => {
    sessionDid = "did-sam";
    sessionsCreated.length = 0;
    beforeUpdate = null;
    afterUpdate = null;
    postmark.sent.length = 0;
    postmark.failNext = null;
    fakeDb.reset({
        Circles: [
            {
                _id: "sam",
                did: "did-sam",
                handle: "sam",
                name: "Sam",
                circleType: "user",
                email: "sam@exmaple.test",
                isEmailVerified: false,
                emailVerificationToken: hashToken(OLD_LINK),
                emailVerificationTokenExpiry: new Date(Date.now() + 3600_000),
                emailVerificationLastSentAt: minutesAgo(5),
                emailVerificationSendWindowStart: minutesAgo(5),
                emailVerificationSendCount24h: 1,
                loginLinkToken: "old-login-link-hash",
                loginLinkTokenExpiry: new Date(Date.now() + 600_000),
                passwordResetToken: "old-reset-hash",
                passwordResetTokenExpiry: new Date(Date.now() + 600_000),
            },
            { _id: "taken", did: "did-taken", handle: "taken", circleType: "user", email: "Taken@Example.test" },
            { _id: "look", did: "did-look", handle: "look", circleType: "user", email: "look@exampleXtest.com" },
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
        ],
    });
});

describe("changing an unconfirmed address", () => {
    test("saves the new address (trimmed, lower case), sends to it only, and kills every old link", async () => {
        const result = await changeUnconfirmedEmailAction("  Sam@Example.test ");
        expect(result).toEqual({ status: "sent", email: "sam@example.test" });

        const doc = sam();
        expect(doc.email).toBe("sam@example.test");
        expect(doc.isEmailVerified).toBe(false);
        expect(doc.emailVerificationToken).not.toBe(hashToken(OLD_LINK));
        expect(doc.emailVerificationSendCount24h).toBe(2);
        expect(doc.emailVerificationLastSentAt.getTime()).toBeGreaterThan(minutesAgo(1).getTime());
        expect(doc.loginLinkToken).toBeNull();
        expect(doc.passwordResetToken).toBeNull();

        // One email, to the new address; none to the old one.
        expect(postmark.sent.map((m) => [m.to, m.templateAlias])).toEqual([["sam@example.test", "email-verification"]]);
        const newLink = tokenFrom(postmark.sent[0].templateModel.actionUrl);
        expect(doc.emailVerificationToken).toBe(hashToken(newLink));

        // The old link confirms nothing; the new one confirms the new address.
        expect((await verifyEmailAction(OLD_LINK)).success).toBe(false);
        expect(sam().isEmailVerified).toBe(false);
        expect((await verifyEmailAction(newLink)).success).toBe(true);
        expect(sam().isEmailVerified).toBe(true);
        expect(sam().email).toBe("sam@example.test");
    });

    test("another account's address is refused without regard to case, and without saying it's taken", async () => {
        for (const address of ["taken@example.test", "TAKEN@EXAMPLE.TEST", " Taken@Example.test"]) {
            expect(await changeUnconfirmedEmailAction(address)).toEqual({
                status: "refused",
                message: copy.CHANGE_EMAIL_CANT_USE,
            });
        }
        // An address that would match look@exampleXtest.com only if "." were a wildcard is not a clash.
        expect((await changeUnconfirmedEmailAction("look@example.test.com")).status).toBe("sent");
        expect(/taken|already|exists|another account/i.test(copy.CHANGE_EMAIL_CANT_USE)).toBe(false);
    });

    test("another account taking the address at the same moment: the change is undone, nothing is sent", async () => {
        let first = true;
        afterUpdate = async () => {
            if (!first) return;
            first = false;
            // The other change saved between this one's check and its save.
            await fakeCircles.insertOne({ _id: "racer", did: "did-racer", email: "sam@example.test" });
        };
        expect(await changeUnconfirmedEmailAction("sam@example.test")).toEqual({
            status: "refused",
            message: copy.CHANGE_EMAIL_CANT_USE,
        });
        const doc = sam();
        expect(doc.email).toBe("sam@exmaple.test");
        expect(doc.emailVerificationToken).toBeNull();
        expect(postmark.sent).toEqual([]);
        // The old link was killed by the save and stays dead.
        expect((await verifyEmailAction(OLD_LINK)).success).toBe(false);
    });

    test("the send fails: the new address stays, old links are dead, and Resend then sends to it", async () => {
        postmark.failNext = new Error("Postmark down");
        expect(await changeUnconfirmedEmailAction("sam@example.test")).toEqual({
            status: "saved_not_sent",
            email: "sam@example.test",
            message: copy.CHANGE_EMAIL_SAVED_NOT_SENT,
        });
        expect(copy.CHANGE_EMAIL_SAVED_NOT_SENT).toContain("Use Resend in a minute");
        expect(sam().email).toBe("sam@example.test");
        expect(postmark.sent).toEqual([]);
        expect((await verifyEmailAction(OLD_LINK)).success).toBe(false);

        // A minute later, Resend goes to the new address.
        sam().emailVerificationLastSentAt = minutesAgo(2);
        const resend = await resendVerificationEmailAction();
        expect(resend.status).toBe("sent");
        expect(postmark.sent.map((m) => m.to)).toEqual(["sam@example.test"]);
    });

    test("the shared limits: 60 seconds after the last email, and 5 a day", async () => {
        sam().emailVerificationLastSentAt = new Date(Date.now() - 10_000);
        const wait = await changeUnconfirmedEmailAction("sam@example.test");
        expect(wait.status).toBe("rate_limited");
        expect((wait as any).message).toBe(copy.CHANGE_EMAIL_WAIT);

        sam().emailVerificationLastSentAt = minutesAgo(5);
        sam().emailVerificationSendCount24h = 5;
        const cap = await changeUnconfirmedEmailAction("sam@example.test");
        expect((cap as any).message).toBe(copy.CHANGE_EMAIL_DAILY_CAP);

        expect(sam().email).toBe("sam@exmaple.test");
        expect(sam().emailVerificationToken).toBe(hashToken(OLD_LINK));
        expect(postmark.sent).toEqual([]);

        // A change counts as a send: straight after one, Resend has to wait.
        sam().emailVerificationSendCount24h = 1;
        expect((await changeUnconfirmedEmailAction("sam@example.test")).status).toBe("sent");
        expect((await resendVerificationEmailAction()).status).toBe("rate_limited");
    });

    test("refused: logged out, confirmed, no flag, unclaimed team-built, invalid, the same address", async () => {
        sessionDid = undefined;
        expect(await changeUnconfirmedEmailAction("new@x.test")).toEqual({ status: "unauthenticated" });
        sessionDid = "did-ola";
        expect(await changeUnconfirmedEmailAction("new@x.test")).toEqual({
            status: "refused",
            message: copy.CHANGE_EMAIL_ALREADY_CONFIRMED,
        });
        sessionDid = "did-old";
        expect((await changeUnconfirmedEmailAction("new@x.test")).status).toBe("refused");
        sessionDid = "did-built";
        expect(await changeUnconfirmedEmailAction("new@x.test")).toEqual({
            status: "refused",
            message: copy.CHANGE_EMAIL_UNCLAIMED,
        });
        sessionDid = "did-sam";
        expect(await changeUnconfirmedEmailAction("not an address")).toEqual({
            status: "refused",
            message: copy.CHANGE_EMAIL_INVALID,
        });
        expect(await changeUnconfirmedEmailAction("SAM@exmaple.test")).toEqual({
            status: "refused",
            message: copy.CHANGE_EMAIL_SAME,
        });
        for (const did of ["did-ola", "did-old", "did-built"]) {
            const doc = fakeDb.col("Circles").docs.find((d) => d.did === did)!;
            expect(doc.email).not.toBe("new@x.test");
        }
        expect(sam().email).toBe("sam@exmaple.test");
        expect(postmark.sent).toEqual([]);
    });
});

describe("confirming", () => {
    test("a link whose token was replaced in between (an address change) confirms nothing", async () => {
        beforeUpdate = (args) => {
            if (args[1]?.$set?.isEmailVerified === true) {
                sam().emailVerificationToken = hashToken(crypto.randomBytes(8).toString("hex"));
            }
        };
        const result = await verifyEmailAction(OLD_LINK);
        expect(result.success).toBe(false);
        expect(sam().isEmailVerified).toBe(false);
        expect(sessionsCreated).toEqual([]);
    });
});

describe("the change page", () => {
    const renderPage = async () => {
        const { renderToStaticMarkup } = await import("react-dom/server");
        const { default: Page } = await import("@/app/(auth)/verify-email/change/page");
        return renderToStaticMarkup(await Page());
    };

    test("the unconfirmed owner gets the form, with the address on file", async () => {
        const html = await renderPage();
        expect(html).toContain("sam@exmaple.test");
        expect(html).toContain('id="new-email"');
        expect(html).toContain("Change and send a new link");
        expect(html).toContain('href="/circles/sam/home"');
    });

    test("confirmed and unclaimed team-built accounts get a note instead; logged out goes to login", async () => {
        sessionDid = "did-ola";
        let html = await renderPage();
        expect(html).toContain(copy.CHANGE_EMAIL_ALREADY_CONFIRMED);
        expect(html).not.toContain('id="new-email"');
        sessionDid = "did-built";
        html = await renderPage();
        expect(html).toContain("data-change-email-blocked");
        expect(html).not.toContain('id="new-email"');
        sessionDid = undefined;
        const redirected = await renderPage().then(
            () => "rendered",
            (error: Error) => error.message,
        );
        expect(redirected).toBe("redirect:/login?redirectTo=%2Fverify-email%2Fchange");
    });
});

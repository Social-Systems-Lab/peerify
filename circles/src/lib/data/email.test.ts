import assert from "node:assert/strict";
import { applyEmailTemplateDefaults, createEmailSender, redactEmailAddresses } from "./email";

// Run: bun src/lib/data/email.test.ts — no network; the Postmark client is a fake.

const RECIPIENT = "someone@example.com";
const OPTIONS = { to: RECIPIENT, templateAlias: "email-verification", templateModel: { name: "Test" } };

const captureLogs = async <T>(fn: () => Promise<T>): Promise<{ value: T; lines: string[] }> => {
    const lines: string[] = [];
    const original = { log: console.log, error: console.error, warn: console.warn };
    const capture = (...args: unknown[]) => lines.push(args.map(String).join(" "));
    console.log = capture;
    console.error = capture;
    console.warn = capture;
    try {
        return { value: await fn(), lines };
    } finally {
        Object.assign(console, original);
    }
};

const okClient = {
    calls: [] as unknown[],
    async sendEmailWithTemplate(message: unknown) {
        this.calls.push(message);
        return { ErrorCode: 0, Message: "OK", MessageID: "msg-123", SubmittedAt: "", To: RECIPIENT };
    },
};

class FakeInactiveRecipientsError extends Error {
    code = 406;
    statusCode = 422;
}

const failingClient = {
    async sendEmailWithTemplate(): Promise<never> {
        throw new FakeInactiveRecipientsError(`Found inactive addresses: ${RECIPIENT}.`);
    },
};

const main = async () => {
    // --- not configured: no client ---
    {
        const { trySendEmail, sendEmail } = createEmailSender(null, "no-reply@example.org");
        const { value, lines } = await captureLogs(() => trySendEmail(OPTIONS));
        assert.equal(value.ok, false);
        assert.equal(!value.ok && value.reason, "not_configured");
        assert.ok(lines.some((l) => l.includes("POSTMARK_API_TOKEN")));
        // sendEmail must not throw for not_configured (unchanged for existing callers), but now reports it
        const viaSend = await captureLogs(() => sendEmail(OPTIONS));
        assert.equal(viaSend.value.ok, false);
    }

    // --- not configured: no sender ---
    {
        const { trySendEmail } = createEmailSender(okClient as never, undefined);
        const { value } = await captureLogs(() => trySendEmail(OPTIONS));
        assert.equal(!value.ok && value.reason, "not_configured");
        assert.equal(okClient.calls.length, 0, "must not call Postmark without a sender");
    }

    // --- success ---
    {
        const { trySendEmail } = createEmailSender(okClient as never, "no-reply@example.org");
        const { value, lines } = await captureLogs(() => trySendEmail(OPTIONS));
        assert.deepEqual(value, { ok: true, messageId: "msg-123" });
        assert.equal(okClient.calls.length, 1);
        assert.ok(!lines.join("\n").includes(RECIPIENT), "success log must not contain the recipient");
    }

    // --- Postmark rejects ---
    {
        const { trySendEmail, sendEmail } = createEmailSender(failingClient as never, "no-reply@example.org");
        const { value, lines } = await captureLogs(() => trySendEmail(OPTIONS));
        assert.equal(value.ok, false);
        assert.equal(!value.ok && value.reason, "send_failed");
        assert.equal(!value.ok && value.code, 406);
        assert.ok(!lines.join("\n").includes(RECIPIENT), "failure log must not contain the recipient");

        // sendEmail keeps throwing on a Postmark error, as existing callers expect
        await captureLogs(() => assert.rejects(() => sendEmail(OPTIONS), /Failed to send email/));
    }

    assert.equal(redactEmailAddresses("to a.b+c@x.co and d@e.org"), "to <redacted> and <redacted>");

    // --- F19: a link-free template ("password-changed") gets no link defaults, and no link at all ---
    {
        const LINK_FIELDS = [
            "product_url",
            "company_url",
            "email_signoff_html",
            "email_signoff_text",
            "support_email",
            "action_url",
        ];
        const model = { subject: "Your Peerify password was changed", name: "Sam", intro_text: "Changed." };
        const linkFree = applyEmailTemplateDefaults(model, "password-changed");
        for (const field of LINK_FIELDS) assert.ok(!(field in linkFree), `${field} must not be in the data`);
        assert.ok(!/https?:|www\.|\/\/|<a\b|mailto:/i.test(JSON.stringify(linkFree)), "no link anywhere");
        assert.equal(linkFree.intro_text, "Changed.");
        assert.equal(linkFree.product_name, "Peerify");

        // A field that slipped a link in is dropped, and the log names only the field.
        const { value: guarded, lines } = await captureLogs(async () =>
            applyEmailTemplateDefaults(
                { ...model, if_not_you_text: "Go to https://example.org/reset" },
                "password-changed",
            ),
        );
        assert.ok(!("if_not_you_text" in guarded));
        assert.ok(lines.join("\n").includes('"if_not_you_text" dropped'));
        assert.ok(!lines.join("\n").includes("example.org"));

        // Other templates keep the shared defaults, links included.
        const shared = applyEmailTemplateDefaults(model, "email-verification");
        for (const field of [
            "product_url",
            "company_url",
            "email_signoff_html",
            "email_signoff_text",
            "support_email",
        ]) {
            assert.ok(
                typeof shared[field] === "string" && shared[field].length > 0,
                `${field} kept for other templates`,
            );
        }

        // Postmark gets the link-free data.
        okClient.calls.length = 0;
        const { trySendEmail } = createEmailSender(okClient as never, "no-reply@example.org");
        await captureLogs(() =>
            trySendEmail({ to: RECIPIENT, templateAlias: "password-changed", templateModel: model }),
        );
        const sent = (okClient.calls[0] as { TemplateModel: Record<string, unknown> }).TemplateModel;
        for (const field of LINK_FIELDS) assert.ok(!(field in sent), `${field} must not reach Postmark`);

        // Capture mode stores the same link-free data.
        let stored: Record<string, unknown> = {};
        const capturing = createEmailSender(null, undefined, {
            check: () => ({ mode: "on" }) as never,
            store: async (email) => {
                stored = email.templateModel;
                return "captured-1";
            },
        });
        await captureLogs(() =>
            capturing.trySendEmail({ to: RECIPIENT, templateAlias: "password-changed", templateModel: model }),
        );
        for (const field of LINK_FIELDS) assert.ok(!(field in stored), `${field} must not be captured`);
    }

    console.log("email tests passed");
};

main().catch((error) => {
    console.error(error);
    process.exit(1);
});

// "Your password was changed" email (F13, Tim 2026-12-01): sent to the account owner whenever a password
// is set or changed, through the Settings form (setPasswordAction) or a reset link (resetPassword). It
// says what happened, when and how, and what to do if it wasn't them. It never contains the password or
// a link.
//
// Postmark template alias "password-changed" (create it in Postmark before deploying; the wording to
// paste is in the commit's report). Its subject is {{subject}}; its body uses name, intro_text,
// logged_out_text, handover_text (optional) and if_not_you_text, which names the contact address
// (hello@peerify.net). The shared defaults that are links (product_url, company_url, the email
// signoffs, support_email) are left out of its data altogether (LINK_FREE_TEMPLATE_ALIASES in
// email.ts, F19), so it can never contain a link. A send failure never undoes the password change:
// it's logged only.

import { trySendEmail } from "@/lib/data/email";

export const PASSWORD_CHANGED_TEMPLATE = "password-changed";

// "set": in Settings, by someone who had no password of their own; "changed": in Settings, replacing
// their own; "reset": through a password reset link (the superadmin handover's random value included).
export type PasswordChangeKind = "set" | "changed" | "reset";

type PasswordChangedAccount = {
    email?: string | null;
    name?: string | null;
    handle?: string | null;
    createdByAdminDid?: string | null;
    claimedAt?: Date | string | null;
};

export const formatPasswordChangeTime = (when: Date): string =>
    `${new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "UTC",
    })
        .format(when)
        .replace(",", " at")} UTC`;

export const IF_NOT_YOU_TEXT =
    "If this was you, you don't need to do anything. If it wasn't you, someone else may be able to get into your account: go to the Peerify login page, choose \"Reset password\" to set a new password (this logs your account out on every device), and let us know at hello@peerify.net.";

export const buildPasswordChangedEmailModel = (
    account: PasswordChangedAccount,
    kind: PasswordChangeKind,
    when: Date = new Date(),
): Record<string, string> => {
    const time = formatPasswordChangeTime(when);
    const intro =
        kind === "set"
            ? `A password was set for your Peerify account on ${time}, in Settings while logged in.`
            : kind === "changed"
              ? `The password for your Peerify account was changed on ${time}, in Settings while logged in.`
              : `The password for your Peerify account was reset on ${time}, with a password reset link.`;
    const model: Record<string, string> = {
        subject: kind === "set" ? "A password was set for your Peerify account" : "Your Peerify password was changed",
        name: account.name || account.handle || "there",
        intro_text: intro,
        logged_out_text:
            kind === "reset"
                ? "Your account has been logged out on all your devices."
                : "Your account has been logged out on your other devices.",
        if_not_you_text: IF_NOT_YOU_TEXT,
    };
    // A team-built account its owner hasn't claimed yet: the reset is most likely the handover.
    if (kind === "reset" && account.createdByAdminDid && !account.claimedAt) {
        model.handover_text =
            "Your profile was set up for you by the Peerify team. If you were expecting your account, this reset is part of handing it over to you: you can log in with an email link from the Peerify login page.";
    }
    return model;
};

export const sendPasswordChangedEmail = async (
    account: PasswordChangedAccount,
    kind: PasswordChangeKind,
    when: Date = new Date(),
): Promise<void> => {
    if (!account.email) return;
    const result = await trySendEmail({
        to: account.email,
        templateAlias: PASSWORD_CHANGED_TEMPLATE,
        templateModel: buildPasswordChangedEmailModel(account, kind, when),
    });
    if (!result.ok) {
        console.error(`Password-changed email not sent (${result.reason}).`);
    }
};

"use server";

// The "Confirm your email" banner (F23, Tim 2026-12-01): whether the logged-in account has an
// unconfirmed address, and which one. Only the account's own address is ever returned, to its owner.

import { Circles } from "@/lib/data/db";
import { emailSchema } from "@/models/models";
import { generateSecureToken, hashToken, trySendEmail } from "@/lib/data/email";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { isUnclaimedTeamBuiltAccount } from "@/lib/auth/password-status";
import { VERIFICATION_SUBJECT_PROJECTION } from "@/lib/auth/send-verification-email";
import {
    buildEmailVerificationLink,
    EMAIL_VERIFICATION_TOKEN_TTL_MS,
    evaluateVerificationResend,
    VERIFICATION_RESEND_COOLDOWN_SECONDS,
} from "@/lib/auth/verification-email";
import {
    CHANGE_EMAIL_ALREADY_CONFIRMED,
    CHANGE_EMAIL_CANT_USE,
    CHANGE_EMAIL_DAILY_CAP,
    CHANGE_EMAIL_FAILED,
    CHANGE_EMAIL_INVALID,
    CHANGE_EMAIL_SAME,
    CHANGE_EMAIL_SAVED_NOT_SENT,
    CHANGE_EMAIL_UNCLAIMED,
    CHANGE_EMAIL_WAIT,
} from "@/lib/auth/unconfirmed-email-copy";

export type ConfirmEmailBannerState = { show: false } | { show: true; email: string };

export async function getConfirmEmailBannerAction(): Promise<ConfirmEmailBannerState> {
    let did: string | undefined;
    try {
        did = await getAuthenticatedUserDid();
    } catch {
        // An expired or malformed cookie is just "not logged in".
        return { show: false };
    }
    if (!did) return { show: false };

    const account = await Circles.findOne(
        { did },
        { projection: { email: 1, isEmailVerified: 1, createdByAdminDid: 1, claimedAt: 1 } },
    );
    // Only an explicit false is unconfirmed, as for the publish checklist: accounts from before email
    // confirmation have no flag. A team-built account nobody has claimed yet isn't the owner's to confirm.
    if (!account || account.isEmailVerified !== false || !account.email) return { show: false };
    if (isUnclaimedTeamBuiltAccount(account)) return { show: false };
    return { show: true, email: account.email };
}

// --- "Wrong address? Change it" (F23, Tim 2026-12-01) ---
//
// Only while the address is unconfirmed, only by the logged-in owner, and only for an address no other
// account has (compared without regard to case, as login does). The order:
//   1. refuse: not logged in, already confirmed, a team-built account nobody has claimed;
//   2. normalise (trim, lower case) and validate; refuse the address it already has;
//   3. refuse an address another account has (a generic message: it doesn't say whether it's taken);
//   4. the usual confirmation-email limits (60 s apart, 5 a day), shared with Resend;
//   5. one compare-and-set update: the new address, a new confirmation token (which kills every earlier
//      confirmation link), the send counters, and no login-link or password-reset token (those links
//      went to the old address);
//   6. check again for another account with the address (two changes at the same moment), and if so put
//      the old address back, with no confirmation token, and refuse as in 3;
//   7. send the confirmation to the new address. Nothing goes to the old one.
// If the send fails, the new address stays (the owner typed it, and old links are already dead) and
// they're told to use Resend in a minute, which sends to the new address.
// There's no unique index on email in the database, so steps 3 and 6 are what keeps addresses apart.

export type ChangeUnconfirmedEmailResult =
    | { status: "sent"; email: string }
    | { status: "saved_not_sent"; email: string; message: string }
    | { status: "refused"; message: string }
    | { status: "rate_limited"; message: string; retryAfterSeconds: number }
    | { status: "unauthenticated" };

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const sameAddress = (email: string) => new RegExp(`^${escapeRegExp(email)}$`, "i");

const anotherAccountHas = async (email: string, ownId: unknown) =>
    Boolean(
        await Circles.findOne({ email: sameAddress(email), _id: { $ne: ownId as never } }, { projection: { _id: 1 } }),
    );

export async function changeUnconfirmedEmailAction(newEmail: string): Promise<ChangeUnconfirmedEmailResult> {
    let did: string | undefined;
    try {
        did = await getAuthenticatedUserDid();
    } catch {
        return { status: "unauthenticated" };
    }
    if (!did) return { status: "unauthenticated" };

    try {
        const account = await Circles.findOne(
            { did },
            { projection: { ...VERIFICATION_SUBJECT_PROJECTION, createdByAdminDid: 1, claimedAt: 1 } },
        );
        if (!account) return { status: "unauthenticated" };
        if (isUnclaimedTeamBuiltAccount(account)) return { status: "refused", message: CHANGE_EMAIL_UNCLAIMED };
        if (account.isEmailVerified !== false) return { status: "refused", message: CHANGE_EMAIL_ALREADY_CONFIRMED };

        const email = String(newEmail ?? "")
            .trim()
            .toLowerCase();
        if (!emailSchema.safeParse(email).success) return { status: "refused", message: CHANGE_EMAIL_INVALID };
        if (account.email && account.email.toLowerCase() === email) {
            return { status: "refused", message: CHANGE_EMAIL_SAME };
        }
        if (await anotherAccountHas(email, account._id)) return { status: "refused", message: CHANGE_EMAIL_CANT_USE };

        const now = new Date();
        const decision = evaluateVerificationResend(account as Parameters<typeof evaluateVerificationResend>[0], now);
        if (!decision.allowed) {
            return {
                status: "rate_limited",
                message: decision.reason === "daily_cap" ? CHANGE_EMAIL_DAILY_CAP : CHANGE_EMAIL_WAIT,
                retryAfterSeconds: decision.retryAfterSeconds,
            };
        }

        const unhashedToken = generateSecureToken();
        const saved = await Circles.updateOne(
            {
                _id: account._id as never,
                isEmailVerified: false,
                email: (account.email ?? null) as never,
                emailVerificationLastSentAt: account.emailVerificationLastSentAt ?? null,
            },
            {
                $set: {
                    email,
                    emailVerificationToken: hashToken(unhashedToken),
                    emailVerificationTokenExpiry: new Date(now.getTime() + EMAIL_VERIFICATION_TOKEN_TTL_MS),
                    emailVerificationLastSentAt: now,
                    emailVerificationSendWindowStart: decision.windowStart,
                    emailVerificationSendCount24h: decision.sendCount,
                    loginLinkToken: null,
                    loginLinkTokenExpiry: null,
                    passwordResetToken: null,
                    passwordResetTokenExpiry: null,
                },
            },
        );
        if (saved.matchedCount === 0) {
            // Something else changed the account between the read and the write (a Resend, another change).
            return {
                status: "rate_limited",
                message: CHANGE_EMAIL_WAIT,
                retryAfterSeconds: VERIFICATION_RESEND_COOLDOWN_SECONDS,
            };
        }

        if (await anotherAccountHas(email, account._id)) {
            await Circles.updateOne(
                { _id: account._id as never, email },
                {
                    $set: {
                        email: (account.email ?? null) as never,
                        emailVerificationToken: null,
                        emailVerificationTokenExpiry: null,
                    },
                },
            );
            console.warn(
                `Email change for user ${did} undone: another account took the same address at the same moment`,
            );
            return { status: "refused", message: CHANGE_EMAIL_CANT_USE };
        }

        const sent = await trySendEmail({
            to: email,
            templateAlias: "email-verification",
            templateModel: { name: account.name || "User", actionUrl: buildEmailVerificationLink(unhashedToken) },
        });
        if (!sent.ok) {
            console.error(`Email changed for user ${did}, but the confirmation was NOT sent: ${String(sent.reason)}`);
            return { status: "saved_not_sent", email, message: CHANGE_EMAIL_SAVED_NOT_SENT };
        }
        console.log(`Email changed for user ${did}; confirmation sent (MessageID ${sent.messageId})`);
        return { status: "sent", email };
    } catch (error) {
        console.error(`Email change failed for user ${did}:`, error instanceof Error ? error.name : "unknown error");
        return { status: "refused", message: CHANGE_EMAIL_FAILED };
    }
}

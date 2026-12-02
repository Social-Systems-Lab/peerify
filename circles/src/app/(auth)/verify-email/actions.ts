"use server";

import { Circles } from "@/lib/data/db";
import { hashToken } from "@/lib/data/email";
import { revalidatePath } from "next/cache";
import { createUserSession, getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getUserPrivate } from "@/lib/data/user";
import { getAutoProvisionedArtistCircle, getCirclePublishStatus } from "@/lib/data/circle";
import { completeFirstEmailVerification } from "@/lib/data/first-email-verification";
import { evaluateVerificationResend } from "@/lib/auth/verification-email";
import { sendVerificationEmailToSubject, VERIFICATION_SUBJECT_PROJECTION } from "@/lib/auth/send-verification-email";

interface VerifyEmailResponse {
    success: boolean;
    message: string;
    redirectPath?: string;
    // The link had expired: no session, and a fresh email was sent if the limits allowed it.
    expired?: boolean;
}

// Artist-path pilot signups auto-provision a public artist circle alongside the personal
// one (see createPilotArtistCircle in src/components/forms/signup/actions.ts), but the
// two-step onboarding sequence (personal profile "Step 1 of 2" -> artist circle "Step 2 of
// 2", see about-settings-form.tsx / settings/about/page.tsx) starts on the PERSONAL
// profile's Settings/About page — that's where the step 1 fields (picture, About,
// CommunityGuidelinesSettingsCard) actually live, not the artist circle's Home tab. Once the
// artist circle has been published (manually, via the "Publish circle" button once
// isPilotArtistCircleReadyToPublish is true — see src/lib/data/circle.ts), there's no more
// onboarding to walk them through, so a later email-verification click (e.g. an
// already-consumed link) just lands them on their personal profile's Home tab like
// anyone else. Fan-path signups have no auto-provisioned
// artist circle at all, so this is a no-op for them and they land on their personal
// profile's Home tab exactly as before.
const resolveLandingPath = async (did: string, fallbackHandle?: string | null): Promise<string | undefined> => {
    if (!fallbackHandle) {
        const artistCircle = await getAutoProvisionedArtistCircle(did);
        return artistCircle?.handle ? `/circles/${artistCircle.handle}` : undefined;
    }

    const artistCircle = await getAutoProvisionedArtistCircle(did);
    const isArtistOnboardingInProgress = artistCircle && getCirclePublishStatus(artistCircle) !== "published";

    return isArtistOnboardingInProgress ? `/circles/${fallbackHandle}/settings/about` : `/circles/${fallbackHandle}`;
};

export async function verifyEmailAction(token: string): Promise<VerifyEmailResponse> {
    if (!token) {
        return { success: false, message: "Verification token is missing." };
    }

    try {
        const hashedToken = hashToken(token);

        const user = await Circles.findOne({
            emailVerificationToken: hashedToken,
        });

        if (!user) {
            return { success: false, message: "Invalid or expired verification token." };
        }

        if (user.isEmailVerified) {
            await Circles.updateOne(
                { _id: user._id },
                {
                    $set: {
                        emailVerificationToken: null,
                        emailVerificationTokenExpiry: null,
                    },
                },
            );
            // A valid (if already-consumed) token still proves ownership of this account, so establish a
            // session here too — otherwise a link that was pre-fetched by an email scanner (or double-clicked)
            // would leave the browser unauthenticated and break the "Continue to profile" hop that follows.
            if (user.did) {
                const privateUser = await getUserPrivate(user.did);
                await createUserSession(privateUser, user.did, "email-link");
            }
            return {
                success: false,
                message: "This email verification link has already been used. You can log in.",
                redirectPath: user.did
                    ? await resolveLandingPath(user.did, user.handle)
                    : user.handle
                      ? `/circles/${user.handle}`
                      : undefined,
            };
        }

        if (user.emailVerificationTokenExpiry && new Date() > user.emailVerificationTokenExpiry) {
            // An expired link no longer logs in (it used to, so the page could offer a session-based
            // Resend): it sends a fresh verification email instead, under the usual resend limits.
            // The new link replaces this one; clicking it verifies and logs in as normal.
            await Circles.updateOne(
                { _id: user._id },
                {
                    $set: {
                        emailVerificationToken: null,
                        emailVerificationTokenExpiry: null,
                    },
                },
            );
            const resend = await sendVerificationEmailToSubject(user);
            console.log(
                `Expired verification link for user ${user.did}: new email ${
                    resend.status === "rate_limited" ? `not sent (${resend.reason})` : resend.status
                }`,
            );
            return {
                success: false,
                expired: true,
                message:
                    resend.status === "sent"
                        ? "This link has expired, so we've emailed you a new one. Check your inbox (and spam folder)."
                        : resend.status === "rate_limited"
                          ? "This link has expired. A newer one was sent recently: please use the latest email in your inbox."
                          : "This link has expired and we couldn't send a new one. Request a login link from the login page instead.",
            };
        }
        if (!user.did) {
            return { success: false, message: "Could not verify this account. Please contact support." };
        }

        // Token is valid and not expired, verify the email. Matching on the token too: if the address was
        // changed since the read above (F23), the token was replaced and this link confirms nothing.
        const updateResult = await Circles.updateOne(
            { _id: user._id, emailVerificationToken: hashedToken },
            {
                $set: {
                    isEmailVerified: true,
                    emailVerificationToken: null,
                    emailVerificationTokenExpiry: null,
                },
            },
        );

        if (updateResult.modifiedCount === 0) {
            // This might happen if the user was updated between findOne and updateOne
            console.warn(
                `Failed to update email verification status for user ${user._id?.toString()}, but token was valid.`,
            );
            return { success: false, message: "Could not update email verification status. Please try again." };
        }

        // Lounge follow and auto-verification wait for this moment (see first-email-verification.ts).
        await completeFirstEmailVerification(user);

        // Revalidate user-specific paths if necessary, e.g., profile page
        if (user.handle) {
            try {
                revalidatePath(`/circles/${user.handle}`);
            } catch (revalidationError) {
                console.warn("Failed to revalidate user path after email verification:", revalidationError);
            }
        }

        // Clicking the emailed verification link is very often the first request this browser has made to the
        // app (a different tab, device, or in-app browser than the one used to sign up), so it usually carries
        // no session cookie at all. Without establishing one here, the "Continue to profile setup" hop lands on
        // /circles/{handle}/home as an anonymous viewer — isOwnUserProfile is never true, so the welcome dialog
        // (and any other own-profile-only UI) never triggers, unlike the check-email page's fallback link, which
        // stays inside the already-authenticated signup tab.
        const privateUser = await getUserPrivate(user.did);
        await createUserSession(privateUser, user.did, "email-link");

        // This branch only ever runs once per account — the moment isEmailVerified flips
        // false->true for the first time. Every later visit to a (now-consumed) verification
        // link falls into the "already verified" branch above, which still uses
        // resolveLandingPath. That makes this the exact, one-time "new signup" moment, so it's
        // the only place that should ever route into the new card-based onboarding sequence
        // (src/app/onboarding/pilot) — existing accounts can never land here again.
        return {
            success: true,
            message: "Email verified",
            redirectPath: "/onboarding/pilot",
        };
    } catch (error) {
        console.error("Error during email verification:", error);
        return { success: false, message: "An unexpected error occurred during email verification." };
    }
}

// --- Resend verification email ---
//
// For the signed-in account owner only: the recipient is always the address stored on the
// session user's own record, never something the caller supplies, so this can't be used to
// send mail to arbitrary addresses or to probe whether an address has an account.

export type VerificationResendStatus =
    | { status: "unauthenticated" }
    | { status: "already_verified" }
    | { status: "ready"; email: string }
    | { status: "rate_limited"; email: string; reason: "cooldown" | "daily_cap"; retryAfterSeconds: number };

export type ResendVerificationEmailResult =
    | { status: "unauthenticated" }
    | { status: "already_verified" }
    | { status: "sent"; email: string; retryAfterSeconds: number }
    | { status: "rate_limited"; email: string; reason: "cooldown" | "daily_cap"; retryAfterSeconds: number }
    | { status: "failed"; message: string };

const RESEND_STATE_PROJECTION = VERIFICATION_SUBJECT_PROJECTION;

const RESEND_FAILED_MESSAGE = "We couldn't send the email just now. Please try again in a minute.";

const readSessionDid = async (): Promise<string | undefined> => {
    try {
        return await getAuthenticatedUserDid();
    } catch {
        // An expired or malformed session cookie is just "not signed in" here.
        return undefined;
    }
};

const readResendSubject = async (did: string) => Circles.findOne({ did }, { projection: RESEND_STATE_PROJECTION });

export async function getVerificationResendStatusAction(): Promise<VerificationResendStatus> {
    const did = await readSessionDid();
    if (!did) {
        return { status: "unauthenticated" };
    }
    const user = await readResendSubject(did);
    if (!user) {
        return { status: "unauthenticated" };
    }
    if (user.isEmailVerified) {
        return { status: "already_verified" };
    }
    const decision = evaluateVerificationResend(user, new Date());
    if (!decision.allowed) {
        return {
            status: "rate_limited",
            email: user.email ?? "",
            reason: decision.reason,
            retryAfterSeconds: decision.retryAfterSeconds,
        };
    }
    return { status: "ready", email: user.email ?? "" };
}

export async function resendVerificationEmailAction(): Promise<ResendVerificationEmailResult> {
    const did = await readSessionDid();
    if (!did) {
        return { status: "unauthenticated" };
    }

    try {
        const user = await readResendSubject(did);
        if (!user) {
            return { status: "unauthenticated" };
        }
        if (user.isEmailVerified) {
            return { status: "already_verified" };
        }
        if (!user.email) {
            console.error(`Verification email resend skipped for user ${did}: no email address on record`);
            return { status: "failed", message: RESEND_FAILED_MESSAGE };
        }

        const result = await sendVerificationEmailToSubject(user);
        switch (result.status) {
            case "already_verified":
                return { status: "already_verified" };
            case "no_email":
                return { status: "failed", message: RESEND_FAILED_MESSAGE };
            case "rate_limited":
                return {
                    status: "rate_limited",
                    email: user.email,
                    reason: result.reason,
                    retryAfterSeconds: result.retryAfterSeconds,
                };
            case "not_sent":
                console.error(`Verification email resend NOT sent for user ${did}: ${result.reason}`);
                return { status: "failed", message: RESEND_FAILED_MESSAGE };
            case "sent":
                console.log(`Verification email resent for user ${did} (MessageID ${result.messageId})`);
                return { status: "sent", email: user.email, retryAfterSeconds: result.retryAfterSeconds };
        }
    } catch (error) {
        console.error(
            `Verification email resend failed for user ${did}:`,
            error instanceof Error ? error.name : "unknown error",
        );
        return { status: "failed", message: RESEND_FAILED_MESSAGE };
    }
}

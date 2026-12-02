// Text for people whose email isn't confirmed yet (F23, Tim 2026-12-01).

// "Check your email" (signup/pilot/check-email): the signup browser is already logged in, so it can start
// the guided setup while the confirmation email is on its way. Publishing still waits for the
// confirmation (the publish checklist's "Confirm your email").
export const SET_UP_NOW_BUTTON = "Set up your profile now";
export const SET_UP_NOW_NOTE =
    "You can set up your profile while you wait. Your email needs to be confirmed before your profile can be published.";
export const SET_UP_NOW_PATH = "/onboarding/pilot";

// The banner on every other page while the address is unconfirmed. It shows the full address, so the
// owner (the only one who sees it) can spot a typo.
export const confirmEmailBannerText = (email: string) => `Confirm your email, sent to ${email}`;

// Pages where the banner stays out of the way: logging in, signing up, and the confirmation pages
// themselves ("Check your email" already says all of this).
export const BANNER_HIDDEN_PATH_PREFIXES = [
    "/login",
    "/login-link",
    "/signup",
    "/verify-email",
    "/forgot-password",
    "/reset-password",
    "/logged-out",
] as const;

export const isConfirmEmailBannerHiddenPath = (pathname: string | null | undefined): boolean =>
    BANNER_HIDDEN_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`));

// "Wrong address? Change it": a page under /verify-email, so the banner stays off it.
export const CHANGE_EMAIL_LINK = "Wrong address? Change it";
export const CHANGE_EMAIL_PATH = "/verify-email/change";
export const CHANGE_EMAIL_SENT = (email: string) =>
    `Done. We've sent a new confirmation link to ${email}. Earlier links no longer work.`;
export const CHANGE_EMAIL_SAVED_NOT_SENT =
    "We saved your new address, but couldn't send the confirmation email just now. Use Resend in a minute.";
// Doesn't say whether another account has the address.
export const CHANGE_EMAIL_CANT_USE = "We can't use that address. Please check it, or use another one.";
export const CHANGE_EMAIL_INVALID = "Please enter a valid email address.";
export const CHANGE_EMAIL_SAME = "That's the address we already have. Use Resend if the email didn't arrive.";
export const CHANGE_EMAIL_ALREADY_CONFIRMED = "Your email address is already confirmed.";
export const CHANGE_EMAIL_UNCLAIMED =
    "This account was set up by the Peerify team and hasn't been claimed yet, so its address can't be changed here.";
export const CHANGE_EMAIL_WAIT = "We just sent a confirmation email. Please wait a minute before changing the address.";
export const CHANGE_EMAIL_DAILY_CAP =
    "You've reached today's limit for confirmation emails. Please try again tomorrow.";
export const CHANGE_EMAIL_FAILED = "Something went wrong. Please try again in a minute.";

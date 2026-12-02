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

// Who has a password of their own (F13, Tim 2026-12-01). Used by the Settings password form (ask for the
// current password only when there is one to ask for) and by the optional "Set a password" card (shown
// only to people who don't have one).
//
// - passwordChosenAt: set when the person sets a password with the logged-in form;
// - otherwise, a pilot signup (no password asked; a random one nobody knows) or an account a superadmin
//   made (the team's temporary password, later reset to a random value at handover) has none of its own;
// - anyone else chose a password at signup.
// A password reset clears passwordChosenAt, since the reset may be the handover's random value; an
// ordinary account then still counts as having its own (chosen at signup or in the reset).

type PasswordStatusFields = {
    passwordChosenAt?: Date | string | null;
    createdByAdminDid?: string | null;
    metadata?: { onboardingFlow?: unknown } | null;
};

export const hasOwnPassword = (account?: PasswordStatusFields | null): boolean => {
    if (!account) return false;
    if (account.passwordChosenAt) return true;
    if (account.createdByAdminDid) return false;
    if (account.metadata?.onboardingFlow === "pilot-quick-signup") return false;
    return true;
};

// A team-built account its owner hasn't claimed yet (claimedAt is set at the owner's first email
// verification, first-email-verification.ts). Whoever is logged in to it is the team, so no password is
// set or changed from Settings until the owner has it (F17, Tim 2026-12-01).
export const isUnclaimedTeamBuiltAccount = (account?: object | null): boolean => {
    // Not in the Circle model's types: createdByAdmin* and claimedAt are server-side fields.
    const fields = (account ?? {}) as { createdByAdminDid?: unknown; claimedAt?: unknown };
    return Boolean(fields.createdByAdminDid) && !fields.claimedAt;
};

export const UNCLAIMED_ACCOUNT_PASSWORD_MESSAGE =
    "This account was set up by the Peerify team and hasn't been handed over yet. Its owner sets their own password after the handover.";

type SetPasswordPromptFields = PasswordStatusFields & {
    setPasswordPromptDismissedAt?: Date | string | null;
    isEmailVerified?: boolean | null;
    claimedAt?: Date | string | null;
};

// The optional "Set a password" card on the home page: for people without a password of their own, until
// they set one or choose "Not now". Never (F17, Tim 2026-12-01):
// - on a team-built account its owner hasn't claimed yet (claimedAt is set at the owner's first email
//   verification): the person looking is the team, and the owner gets their own login at handover;
// - on an account whose email isn't confirmed yet: confirming comes first.
export const shouldOfferSetPassword = (account?: SetPasswordPromptFields | null): boolean => {
    if (!account) return false;
    if (isUnclaimedTeamBuiltAccount(account)) return false;
    if (account.isEmailVerified === false) return false;
    return !hasOwnPassword(account) && !account.setPasswordPromptDismissedAt;
};

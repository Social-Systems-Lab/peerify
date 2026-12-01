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

type SetPasswordPromptFields = PasswordStatusFields & { setPasswordPromptDismissedAt?: Date | string | null };

// The optional "Set a password" card: for people without a password of their own, until they set one or
// choose "Not now".
export const shouldOfferSetPassword = (account?: SetPasswordPromptFields | null): boolean =>
    Boolean(account) && !hasOwnPassword(account) && !account?.setPasswordPromptDismissedAt;

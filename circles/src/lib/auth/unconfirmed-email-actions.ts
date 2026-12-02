"use server";

// The "Confirm your email" banner (F23, Tim 2026-12-01): whether the logged-in account has an
// unconfirmed address, and which one. Only the account's own address is ever returned, to its owner.

import { Circles } from "@/lib/data/db";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { isUnclaimedTeamBuiltAccount } from "@/lib/auth/password-status";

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

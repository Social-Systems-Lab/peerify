import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChangeUnconfirmedEmailForm } from "@/components/auth/change-unconfirmed-email-form";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { isUnclaimedTeamBuiltAccount } from "@/lib/auth/password-status";
import {
    CHANGE_EMAIL_ALREADY_CONFIRMED,
    CHANGE_EMAIL_PATH,
    CHANGE_EMAIL_UNCLAIMED,
} from "@/lib/auth/unconfirmed-email-copy";
import { Circles } from "@/lib/data/db";

// "Wrong address? Change it" from the "Confirm your email" banner (F23, Tim 2026-12-01). Only the
// logged-in owner, only while the address is unconfirmed; the change itself is
// changeUnconfirmedEmailAction, which checks all of this again.

const readDid = async (): Promise<string | undefined> => {
    try {
        return await getAuthenticatedUserDid();
    } catch {
        return undefined;
    }
};

export default async function ChangeUnconfirmedEmailPage() {
    const did = await readDid();
    const account = did
        ? await Circles.findOne(
              { did },
              { projection: { email: 1, handle: 1, isEmailVerified: 1, createdByAdminDid: 1, claimedAt: 1 } },
          )
        : null;
    if (!account) {
        redirect(`/login?redirectTo=${encodeURIComponent(CHANGE_EMAIL_PATH)}`);
    }
    const homePath = account.handle ? `/circles/${account.handle}/home` : "/";
    const blocked = isUnclaimedTeamBuiltAccount(account)
        ? CHANGE_EMAIL_UNCLAIMED
        : account.isEmailVerified !== false
          ? CHANGE_EMAIL_ALREADY_CONFIRMED
          : null;

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#f7f2ea] px-4 py-10">
            <Card className="w-full max-w-xl border-[#e3d5c2] bg-[#faf6ef] shadow-sm">
                <CardHeader className="space-y-2">
                    <CardTitle className="text-3xl text-[#181512]">Change your email address</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {blocked ? (
                        <p data-change-email-blocked className="text-sm text-[#6b5f52]">
                            {blocked}
                        </p>
                    ) : (
                        <ChangeUnconfirmedEmailForm currentEmail={account.email ?? ""} />
                    )}
                    <p className="text-sm">
                        <Link href={homePath} className="text-[#e8720c] underline hover:text-[#ff8c2a]">
                            Back to your profile
                        </Link>
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}

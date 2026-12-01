"use client";

// The optional "Set a password" card (F13, Tim 2026-12-01), on the person's own profile home and own
// artist page. Shown to people without a password of their own (they log in with email links) until
// they set one or choose "Not now", which is stored on the account so it doesn't come back.

import { useState } from "react";
import Link from "next/link";
import { useAtom } from "jotai";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { userAtom } from "@/lib/data/atoms";
import { dismissSetPasswordPromptAction } from "@/lib/auth/actions";
import { shouldOfferSetPassword } from "@/lib/auth/password-status";

export const SET_PASSWORD_PROMPT_TEXT =
    "You logged in with an email link. If you'd like, set a password so you can also log in with your email and password.";

export function SetPasswordPrompt() {
    const [user, setUser] = useAtom(userAtom);
    const [hidden, setHidden] = useState(false);

    if (hidden || !user?.handle || !shouldOfferSetPassword(user as any)) return null;

    const handleNotNow = async () => {
        setHidden(true);
        const result = await dismissSetPasswordPromptAction();
        if (result.success) setUser({ ...user, setPasswordPromptDismissedAt: new Date() } as typeof user);
    };

    return (
        <div
            data-set-password-prompt
            className="mb-4 flex flex-col gap-3 rounded-lg border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
            <p className="flex items-start gap-2">
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>
                    <span className="font-semibold">Optional: set a password.</span> {SET_PASSWORD_PROMPT_TEXT}
                </span>
            </p>
            <div className="flex shrink-0 items-center gap-2">
                <Button asChild size="sm">
                    <Link href={`/circles/${user.handle}/settings/subscription#password`}>Set a password</Link>
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={handleNotNow}>
                    Not now
                </Button>
            </div>
        </div>
    );
}

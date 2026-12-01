"use client";

// The optional "Set a password" card (F13, Tim 2026-12-01), on the person's own profile home and own
// artist page. Shown to people without a password of their own until they set one or choose "Not now",
// which is stored on the account so it doesn't come back. Not to the team on an unclaimed team-built
// account, nor before the email is confirmed (shouldOfferSetPassword). "You logged in with an email
// link" only when this browser did (F17, login-method.ts).

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAtom } from "jotai";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { userAtom } from "@/lib/data/atoms";
import { dismissSetPasswordPromptAction } from "@/lib/auth/actions";
import { shouldOfferSetPassword } from "@/lib/auth/password-status";
import { getLoggedInWithEmailLinkAction } from "@/lib/auth/login-method-actions";

export const SET_PASSWORD_PROMPT_TEXT =
    "You logged in with an email link. If you'd like, set a password so you can also log in with your email and password.";
export const SET_PASSWORD_PROMPT_TEXT_OTHER =
    "You don't have a password of your own yet. If you'd like, set one so you can log in with your email and password.";

export function SetPasswordPrompt() {
    const [user, setUser] = useAtom(userAtom);
    const [hidden, setHidden] = useState(false);
    const offered = !hidden && Boolean(user?.handle) && shouldOfferSetPassword(user as any);
    // undefined until known, so the card never shows the wrong sentence first.
    const [emailLink, setEmailLink] = useState<boolean | undefined>(undefined);

    useEffect(() => {
        if (!offered || emailLink !== undefined) return;
        let cancelled = false;
        getLoggedInWithEmailLinkAction()
            .then((value) => !cancelled && setEmailLink(value))
            .catch(() => !cancelled && setEmailLink(false));
        return () => {
            cancelled = true;
        };
    }, [offered, emailLink]);

    if (!offered || !user?.handle || emailLink === undefined) return null;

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
                    <span className="font-semibold">Optional: set a password.</span>{" "}
                    {emailLink ? SET_PASSWORD_PROMPT_TEXT : SET_PASSWORD_PROMPT_TEXT_OTHER}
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

"use client";

// "Confirm your email, sent to <address>" across the app while the address is unconfirmed (F23,
// Tim 2026-12-01), with "Wrong address? Change it" and the usual Resend button (same limits as on
// "Check your email").
// Not on the login, signup and confirmation pages; asked again on every page change, so it goes away
// once the address is confirmed.

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ResendVerificationEmail } from "@/components/auth/resend-verification-email";
import { getConfirmEmailBannerAction, type ConfirmEmailBannerState } from "@/lib/auth/unconfirmed-email-actions";
import {
    CHANGE_EMAIL_LINK,
    CHANGE_EMAIL_PATH,
    confirmEmailBannerText,
    isConfirmEmailBannerHiddenPath,
} from "@/lib/auth/unconfirmed-email-copy";

export function ConfirmEmailBanner() {
    const pathname = usePathname();
    const hidden = isConfirmEmailBannerHiddenPath(pathname);
    const [state, setState] = useState<ConfirmEmailBannerState>({ show: false });

    useEffect(() => {
        if (hidden) return;
        let cancelled = false;
        getConfirmEmailBannerAction()
            .then((next) => {
                if (!cancelled) setState(next);
            })
            .catch(() => {
                if (!cancelled) setState({ show: false });
            });
        return () => {
            cancelled = true;
        };
    }, [hidden, pathname]);

    if (hidden || !state.show) return null;

    // pr-20 keeps the text clear of the account menu fixed at the top right.
    return (
        <div
            data-confirm-email-banner
            role="status"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#f0d9c0] bg-[#fff6ec] px-4 py-3 pr-20 text-sm text-[#181512]"
        >
            <p className="font-medium">{confirmEmailBannerText(state.email)}</p>
            <Link href={CHANGE_EMAIL_PATH} className="text-[#e8720c] underline hover:text-[#ff8c2a]">
                {CHANGE_EMAIL_LINK}
            </Link>
            <ResendVerificationEmail className="flex flex-wrap items-center gap-x-3 space-y-0" />
        </div>
    );
}

"use client";

// The form on /verify-email/change (F23, Tim 2026-12-01). The server action does every check; this
// only shows the result. After a change, Resend sends to the new address.

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResendVerificationEmail } from "@/components/auth/resend-verification-email";
import { changeUnconfirmedEmailAction } from "@/lib/auth/unconfirmed-email-actions";
import { CHANGE_EMAIL_FAILED, CHANGE_EMAIL_SENT } from "@/lib/auth/unconfirmed-email-copy";

type Notice = { tone: "success" | "error"; text: string } | null;

export function ChangeUnconfirmedEmailForm({ currentEmail }: { currentEmail: string }) {
    const [current, setCurrent] = useState(currentEmail);
    const [value, setValue] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [notice, setNotice] = useState<Notice>(null);
    // Remounts the Resend button after a change, so it reads the new address and wait time.
    const [resendKey, setResendKey] = useState(0);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setIsSaving(true);
        setNotice(null);
        try {
            const result = await changeUnconfirmedEmailAction(value);
            switch (result.status) {
                case "sent":
                    setCurrent(result.email);
                    setValue("");
                    setNotice({ tone: "success", text: CHANGE_EMAIL_SENT(result.email) });
                    setResendKey((key) => key + 1);
                    break;
                case "saved_not_sent":
                    setCurrent(result.email);
                    setValue("");
                    setNotice({ tone: "error", text: result.message });
                    setResendKey((key) => key + 1);
                    break;
                case "refused":
                case "rate_limited":
                    setNotice({ tone: "error", text: result.message });
                    break;
                case "unauthenticated":
                    window.location.href = "/login";
                    break;
            }
        } catch {
            setNotice({ tone: "error", text: CHANGE_EMAIL_FAILED });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-4">
            <p className="text-sm text-[#6b5f52]">
                We sent the confirmation to <span className="font-medium text-[#181512]">{current}</span>. If
                that&apos;s wrong, enter the right address and we&apos;ll send a new link there. Links sent to the old
                address will stop working.
            </p>
            <form onSubmit={handleSubmit} className="space-y-2">
                <label htmlFor="new-email" className="text-sm font-medium text-[#181512]">
                    New email address
                </label>
                <Input
                    id="new-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                />
                <Button type="submit" disabled={isSaving || !value.trim()}>
                    {isSaving ? "Saving..." : "Change and send a new link"}
                </Button>
            </form>
            <p
                aria-live="polite"
                data-change-email-notice
                className={`text-sm ${notice?.tone === "success" ? "text-green-700" : "text-red-600"}`}
            >
                {notice?.text}
            </p>
            <ResendVerificationEmail key={resendKey} />
        </div>
    );
}

"use client";

import React, { useState } from "react";
import { Copy, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { revealArtistContactEmailAction } from "./artist-contact-email-actions";

// The "Email" button on a published artist profile (Tim, 2026-12-06). The address isn't in the page:
// a click asks the server for it (revealArtistContactEmailAction, rate limited), then opens the mail
// app and shows the address as a small line to copy, for people without a mail app. `before` goes in
// the same row, ahead of the button (the Band Info card's website button).
export const ArtistContactEmailButton = ({ circleId, before }: { circleId: string; before?: React.ReactNode }) => {
    const [email, setEmail] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    const openMail = (address: string) => {
        window.location.href = `mailto:${address}`;
    };

    const onClick = async () => {
        if (email) {
            openMail(email);
            return;
        }
        setLoading(true);
        setMessage(null);
        try {
            const result = await revealArtistContactEmailAction(circleId);
            if ("email" in result) {
                setEmail(result.email);
                openMail(result.email);
            } else {
                setMessage(result.error);
            }
        } catch {
            setMessage("Couldn't get the email address. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const onCopy = async () => {
        if (!email) return;
        try {
            await navigator.clipboard.writeText(email);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="flex w-full flex-col gap-2">
            <div className="flex flex-wrap gap-2">
                {before}
                <Button type="button" variant="outline" size="sm" onClick={onClick} disabled={loading}>
                    <Mail className="mr-2 h-4 w-4" />
                    {loading ? "Getting address…" : "Email"}
                </Button>
            </div>
            {email && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="select-all break-all text-foreground" data-contact-email="">
                        {email}
                    </span>
                    <button
                        type="button"
                        onClick={onCopy}
                        className="inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline"
                        aria-label="Copy email address"
                    >
                        <Copy className="h-3 w-3" />
                        {copied ? "Copied" : "Copy"}
                    </button>
                </div>
            )}
            {message && (
                <p role="status" className="text-sm text-muted-foreground">
                    {message}
                </p>
            )}
        </div>
    );
};

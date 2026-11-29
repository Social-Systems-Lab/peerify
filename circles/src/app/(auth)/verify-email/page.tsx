"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { verifyEmailAction } from "./actions";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useRefreshUser } from "@/components/auth/use-refresh-user";

function VerifyEmailContent() {
    const searchParams = useSearchParams();
    const [title, setTitle] = useState("Email verification");
    const [message, setMessage] = useState("Verifying your email...");
    const [detail, setDetail] = useState<string | null>(null);
    const [error, setError] = useState(false);
    const [continueHref, setContinueHref] = useState("/");
    const [isResolved, setIsResolved] = useState(false);
    const [isExpired, setIsExpired] = useState(false);
    const processedTokenRef = useRef<string | null>(null);
    // A successful verification logs the visitor in (verifyEmailAction sets the session cookie), but
    // the header was rendered logged out on this page's first load and "Continue" is a client-side
    // link, so without this it kept showing Log in / Sign up until a reload (F1, 2026-11-29).
    const refreshUser = useRefreshUser();

    useEffect(() => {
        const token = searchParams.get("token");

        if (token && processedTokenRef.current === token) {
            return;
        }

        if (token) {
            processedTokenRef.current = token;
            verifyEmailAction(token)
                .then((response) => {
                    if (response.expired) {
                        // Not an error the visitor caused: a new link is on its way (or was sent
                        // recently). Nobody is logged in, so the way on is the new email or login.
                        setTitle("Link expired");
                        setMessage(response.message);
                        setDetail(null);
                        setContinueHref("/login");
                        setError(false);
                        setIsExpired(true);
                        setIsResolved(true);
                    } else if (response.success) {
                        void refreshUser();
                        setTitle("Email verified");
                        setMessage(response.message || "Email verified");
                        setDetail(
                            "Your email address has been verified. Continue to your profile next to complete your setup.",
                        );
                        setContinueHref(response.redirectPath || "/");
                        setError(false);
                        setIsResolved(true);
                    } else {
                        setTitle("Email verification");
                        setMessage(
                            response.message || "Failed to verify your email. The email verification link may be invalid or expired.",
                        );
                        setDetail(
                            "If you cannot use the original link right now, you can still continue to your profile, but some account steps may require email verification later.",
                        );
                        setContinueHref(response.redirectPath || "/");
                        setError(true);
                        setIsResolved(true);
                    }
                })
                .catch(() => {
                    setTitle("Email verification");
                    setMessage("An unexpected error occurred. Please try again later.");
                    setDetail(
                        "You can continue to your profile for now, but you may need to verify your email before completing some account steps.",
                    );
                    setError(true);
                    setIsResolved(true);
                });
        } else {
            setTitle("Email verification");
            setMessage("No email verification token was found. Please open the link from your email again.");
            setDetail(
                "If you cannot use the verification link right now, you can continue to your profile for now and come back to email verification later.",
            );
            setError(true);
            setIsResolved(true);
        }
    }, [searchParams, refreshUser]);

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-gray-100 dark:bg-gray-900">
            <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-md dark:bg-gray-800">
                <h1 className="mb-6 text-center text-2xl font-semibold text-gray-900 dark:text-white">{title}</h1>
                <p
                    className={`text-center ${
                        isExpired ? "text-gray-700 dark:text-gray-300" : error ? "text-red-500" : "text-green-500"
                    }`}
                >
                    {message}
                </p>
                {detail && (
                    <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
                        {detail}
                    </p>
                )}
                {isResolved && (
                    <div className="mt-6 text-center">
                        <Button asChild>
                            <Link href={continueHref}>
                                {isExpired ? "Go to log in" : error ? "Continue for now" : "Continue to profile setup"}
                            </Link>
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function VerifyEmailPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen flex-col items-center justify-center">
                    <p>Loading...</p>
                </div>
            }
        >
            <VerifyEmailContent />
        </Suspense>
    );
}

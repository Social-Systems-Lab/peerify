"use client";

// Settings -> Account Settings: set or change the password while logged in (F13, Tim 2026-12-01).
// askCurrentPassword comes from the server (hasOwnPassword, src/lib/auth/password-status.ts): people
// who log in with email links have no password to type. setPasswordAction checks it again.

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAtom } from "jotai";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { setPasswordAction } from "@/lib/auth/actions";
import { getUserPrivateAction } from "@/components/modules/home/actions";
import { userAtom } from "@/lib/data/atoms";
import { UNCLAIMED_ACCOUNT_PASSWORD_MESSAGE } from "@/lib/auth/password-status";

export const SET_PASSWORD_DESCRIPTION =
    "You log in with an email link. If you'd like, set a password so you can also log in with your email and password. Setting it logs you out on your other devices; you stay logged in here.";
// When this browser didn't log in with an email link, or it isn't known (F17, login-method.ts).
export const SET_PASSWORD_DESCRIPTION_OTHER =
    "You don't have a password of your own yet. If you'd like, set one so you can log in with your email and password. Setting it logs you out on your other devices; you stay logged in here.";
// Under the Current password field: the normal reset (an emailed link), for when it's forgotten.
export const FORGOT_CURRENT_PASSWORD_LINK = "Forgot your current password?";
export const FORGOT_PASSWORD_PATH = "/forgot-password";
export const CHANGE_PASSWORD_DESCRIPTION =
    "Changing your password logs you out on your other devices. You stay logged in here.";

export function SetPasswordCard({
    askCurrentPassword,
    loggedInWithEmailLink = false,
}: {
    askCurrentPassword: boolean;
    loggedInWithEmailLink?: boolean;
}) {
    const router = useRouter();
    const { toast } = useToast();
    const [, setUser] = useAtom(userAtom);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError(null);
        if (newPassword !== confirmPassword) {
            setError("The two new passwords don't match.");
            return;
        }
        setIsSaving(true);
        try {
            const result = await setPasswordAction({
                currentPassword: askCurrentPassword ? currentPassword : undefined,
                newPassword,
            });
            if (!result.success) {
                setError(result.error);
                return;
            }
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            toast({
                title: askCurrentPassword ? "Password changed" : "Password set",
                description: "You've been logged out on your other devices. You're still logged in here.",
            });
            // The signed-in user, re-read so the optional "Set a password" card on the home page goes
            // away without a reload (the browser otherwise reads it only on a full page load).
            const refreshedUser = await getUserPrivateAction();
            if (refreshedUser) setUser(refreshedUser);
            // From now on the form asks for the current password.
            router.refresh();
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Card id="password">
            <CardHeader>
                <CardTitle>{askCurrentPassword ? "Change password" : "Set a password"}</CardTitle>
                <CardDescription>
                    {askCurrentPassword
                        ? CHANGE_PASSWORD_DESCRIPTION
                        : loggedInWithEmailLink
                          ? SET_PASSWORD_DESCRIPTION
                          : SET_PASSWORD_DESCRIPTION_OTHER}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="max-w-sm space-y-4">
                    {askCurrentPassword ? (
                        <div className="space-y-2">
                            <Label htmlFor="current-password">Current password</Label>
                            <Input
                                id="current-password"
                                type="password"
                                autoComplete="current-password"
                                value={currentPassword}
                                onChange={(event) => setCurrentPassword(event.target.value)}
                            />
                            <Link
                                href={FORGOT_PASSWORD_PATH}
                                data-forgot-current-password
                                className="inline-block text-sm text-muted-foreground underline hover:text-primary"
                            >
                                {FORGOT_CURRENT_PASSWORD_LINK}
                            </Link>
                        </div>
                    ) : null}
                    <div className="space-y-2">
                        <Label htmlFor="new-password">New password</Label>
                        <Input
                            id="new-password"
                            type="password"
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">At least 8 characters.</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="confirm-password">New password again</Label>
                        <Input
                            id="confirm-password"
                            type="password"
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                        />
                    </div>
                    {error ? (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    ) : null}
                    <Button type="submit" disabled={isSaving || !newPassword}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {askCurrentPassword ? "Change password" : "Set password"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}

// In place of the form on a team-built account its owner hasn't claimed yet (F17): setPasswordAction
// refuses there too.
export function UnclaimedAccountPasswordNote() {
    return (
        <Card id="password" data-unclaimed-password-note>
            <CardHeader>
                <CardTitle>Password</CardTitle>
                <CardDescription>{UNCLAIMED_ACCOUNT_PASSWORD_MESSAGE}</CardDescription>
            </CardHeader>
        </Card>
    );
}

"use client";

import { useState, useTransition } from "react";
import { Copy, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { createAccountAsAdminAction } from "./actions";

type Role = "artist" | "band" | "fan";

type FormState = {
    name: string;
    handle: string;
    email: string;
    role: Role;
    bandOrArtistName: string;
    temporaryPassword: string;
};

const EMPTY_FORM: FormState = {
    name: "",
    handle: "",
    email: "",
    role: "artist",
    bandOrArtistName: "",
    temporaryPassword: "",
};

type Created = { handle: string; artistHandle?: string; loginUrl: string; temporaryPassword: string };

// 16 characters from an alphabet without look-alikes (0/O, 1/l/I), from the browser's CSPRNG.
const PASSWORD_ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const generateTemporaryPassword = (): string => {
    const bytes = new Uint32Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]).join("");
};

// Superadmin "Create account" (Users tab). The server action does the superadmin check; this only
// collects the fields, shows the Gmail look-alike warning, and shows the login link once created.
export function CreateAccountDialog({ onCreated }: { onCreated: () => void }) {
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [error, setError] = useState<{ field?: string; message: string } | null>(null);
    const [gmailWarning, setGmailWarning] = useState<string | null>(null);
    const [created, setCreated] = useState<Created | null>(null);
    const [isSubmitting, startSubmit] = useTransition();

    const isArtist = form.role !== "fan";

    const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
        setError(null);
        setGmailWarning(null);
    };

    const reset = () => {
        setForm(EMPTY_FORM);
        setError(null);
        setGmailWarning(null);
        setCreated(null);
    };

    const submit = (confirmGmailLookalike: boolean) => {
        startSubmit(async () => {
            const result = await createAccountAsAdminAction({
                name: form.name,
                handle: form.handle,
                email: form.email,
                role: form.role,
                bandOrArtistName: isArtist ? form.bandOrArtistName : undefined,
                temporaryPassword: form.temporaryPassword,
                confirmGmailLookalike,
            });
            if (result.success) {
                setCreated({
                    handle: result.handle,
                    artistHandle: result.artistHandle,
                    loginUrl: `${window.location.origin}${result.loginPath}`,
                    temporaryPassword: form.temporaryPassword,
                });
                onCreated();
                return;
            }
            if ("gmailLookalike" in result) {
                const handles = result.gmailLookalike.map((u) => `@${u.handle}`).join(", ");
                setGmailWarning(`${result.message} Existing: ${handles}.`);
                return;
            }
            setError({ field: result.field, message: result.message });
        });
    };

    const copy = (text: string, what: string) => {
        navigator.clipboard.writeText(text).then(
            () => toast({ title: "Copied", description: `${what} copied to clipboard.` }),
            () => toast({ title: "Copy failed", description: "Select and copy it by hand.", variant: "destructive" }),
        );
    };

    const fieldError = (field: string) =>
        error?.field === field ? <p className="text-sm text-red-600">{error.message}</p> : null;

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (!next) reset();
            }}
        >
            <DialogTrigger asChild>
                <Button size="sm">
                    <UserPlus className="h-4 w-4" />
                    <span className="ml-2">Create account</span>
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                {created ? (
                    <>
                        <DialogHeader>
                            <DialogTitle>Account created: @{created.handle}</DialogTitle>
                            <DialogDescription>
                                No email was sent and the address isn&apos;t confirmed. You&apos;re still logged in as
                                yourself.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 text-sm">
                            {created.artistHandle ? (
                                <p>
                                    Artist profile: <span className="font-mono">@{created.artistHandle}</span> (draft)
                                </p>
                            ) : null}
                            <div className="space-y-1">
                                <Label>Log in here to build the profile</Label>
                                <p className="text-xs text-muted-foreground">
                                    Use a private window, or log out first. The link opens the guided profile setup
                                    after login.
                                </p>
                                <div className="flex items-center gap-2">
                                    <Input readOnly value={created.loginUrl} className="font-mono text-xs" />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        onClick={() => copy(created.loginUrl, "Login link")}
                                        aria-label="Copy login link"
                                    >
                                        <Copy className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                            <div className="space-y-1">
                                <Label>Temporary password (shown only now)</Label>
                                <div className="flex items-center gap-2">
                                    <Input readOnly value={created.temporaryPassword} className="font-mono text-xs" />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        onClick={() => copy(created.temporaryPassword, "Password")}
                                        aria-label="Copy temporary password"
                                    >
                                        <Copy className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                At handover: Reset password to a random value (this logs the account out on every device
                                the team used), then the owner requests an email link from the login page.
                            </p>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={reset}>
                                Create another
                            </Button>
                            <Button type="button" onClick={() => setOpen(false)}>
                                Done
                            </Button>
                        </DialogFooter>
                    </>
                ) : (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            submit(false);
                        }}
                        className="space-y-4"
                    >
                        <DialogHeader>
                            <DialogTitle>Create account</DialogTitle>
                            <DialogDescription>
                                For the team to build a profile and hand it over. Sends no email; the account stays
                                unconfirmed until the owner confirms their email.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-1">
                            <Label htmlFor="create-account-role">Role</Label>
                            <select
                                id="create-account-role"
                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.role}
                                onChange={(e) => update("role", e.target.value as Role)}
                            >
                                <option value="artist">Artist</option>
                                <option value="band">Band</option>
                                <option value="fan">Fan</option>
                            </select>
                        </div>
                        {isArtist ? (
                            <div className="space-y-1">
                                <Label htmlFor="create-account-artist-name">
                                    {form.role === "band" ? "Band name" : "Artist name"}
                                </Label>
                                <Input
                                    id="create-account-artist-name"
                                    value={form.bandOrArtistName}
                                    maxLength={80}
                                    onChange={(e) => update("bandOrArtistName", e.target.value)}
                                />
                                {fieldError("bandOrArtistName")}
                            </div>
                        ) : null}
                        <div className="space-y-1">
                            <Label htmlFor="create-account-name">Person&apos;s name</Label>
                            <Input
                                id="create-account-name"
                                value={form.name}
                                onChange={(e) => update("name", e.target.value)}
                            />
                            {fieldError("name")}
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="create-account-handle">Handle (personal profile)</Label>
                            <Input
                                id="create-account-handle"
                                value={form.handle}
                                placeholder="3–20: a-z, 0-9, -"
                                onChange={(e) => update("handle", e.target.value.toLowerCase())}
                            />
                            {fieldError("handle")}
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="create-account-email">Owner&apos;s email</Label>
                            <Input
                                id="create-account-email"
                                type="email"
                                autoComplete="off"
                                value={form.email}
                                onChange={(e) => update("email", e.target.value)}
                            />
                            {fieldError("email")}
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="create-account-password">Temporary password</Label>
                            <div className="flex items-center gap-2">
                                <Input
                                    id="create-account-password"
                                    autoComplete="new-password"
                                    className="font-mono"
                                    value={form.temporaryPassword}
                                    onChange={(e) => update("temporaryPassword", e.target.value)}
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => update("temporaryPassword", generateTemporaryPassword())}
                                >
                                    Generate
                                </Button>
                            </div>
                            {fieldError("temporaryPassword")}
                        </div>

                        {error &&
                        !["name", "handle", "email", "bandOrArtistName", "temporaryPassword"].includes(
                            error.field ?? "",
                        ) ? (
                            <p className="text-sm text-red-600">{error.message}</p>
                        ) : null}
                        {gmailWarning ? (
                            <div className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                                <p>{gmailWarning}</p>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={isSubmitting}
                                    onClick={() => submit(true)}
                                >
                                    Create anyway
                                </Button>
                            </div>
                        ) : null}

                        <DialogFooter>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Creating…" : "Create account"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

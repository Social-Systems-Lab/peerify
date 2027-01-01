"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { submitContactFormAction } from "./actions";
import { CONTACT_REASON_VALUES, CONTACT_REASONS, type ContactReason } from "./constants";

const contactFormSchema = z.object({
    name: z.string().trim().min(1, "Please enter your name"),
    email: z.string().trim().email("Enter a valid email address"),
    reason: z.enum(CONTACT_REASON_VALUES, { errorMap: () => ({ message: "Please choose a reason" }) }),
    message: z.string().trim().min(1, "Please enter a message"),
    company: z.string().optional(),
});

type ContactFormData = z.infer<typeof contactFormSchema>;

const INK = "#181512";
const INK_MUTED = "#6b6153";
const MUSTARD = "#e8720c";

const bodyFont = { fontFamily: "'Raleway', sans-serif" };
const headingFont = { fontFamily: "'Playfair Display', serif" };

interface PeerifyContactDialogProps {
    trigger: ReactNode;
    // Pre-selects the Reason dropdown; without it the field starts on "Choose one".
    defaultReason?: ContactReason;
    // Opens the dialog when the address ends in #<openOnHash>: on page load (a link from another page,
    // such as /faq's "get in touch", to /#get-in-touch) and on a same-page link to it (hashchange).
    // The hash is then taken off the address, so the same link opens the dialog again next time.
    openOnHash?: string;
}

// The FAQ answers link here (lib/peerify/faq.ts, "How can I help?"); the landing page's dialog opens.
export const CONTACT_DIALOG_HASH = "get-in-touch";

export default function PeerifyContactDialog({ trigger, defaultReason, openOnHash }: PeerifyContactDialogProps) {
    const [open, setOpen] = useState(false);
    // Opened from a link: on close, focus goes back to that link (or stays put after a page load),
    // not to the trigger button further down the page.
    const openedByLink = useRef(false);
    const returnFocusTo = useRef<HTMLElement | null>(null);

    useEffect(() => {
        if (!openOnHash) return;
        const openIfHash = () => {
            if (window.location.hash !== `#${openOnHash}`) return;
            const active = document.activeElement;
            returnFocusTo.current = active instanceof HTMLElement && active !== document.body ? active : null;
            openedByLink.current = true;
            window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
            setOpen(true);
        };
        openIfHash();
        window.addEventListener("hashchange", openIfHash);
        return () => window.removeEventListener("hashchange", openIfHash);
    }, [openOnHash]);
    const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<ContactFormData>({
        resolver: zodResolver(contactFormSchema),
        defaultValues: { name: "", email: "", reason: defaultReason, message: "", company: "" },
    });

    const onSubmit = async (data: ContactFormData) => {
        setIsSubmitting(true);
        setErrorMessage("");
        try {
            const result = await submitContactFormAction(data);
            if (result.success) {
                setStatus("success");
            } else {
                setStatus("error");
                setErrorMessage(result.message);
            }
        } catch (error) {
            setStatus("error");
            setErrorMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (!nextOpen) {
            // Wait out the close animation before resetting so the form/success state
            // doesn't visibly flash back to blank while the dialog is fading out.
            setTimeout(() => {
                form.reset();
                setStatus("idle");
                setErrorMessage("");
            }, 200);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent
                className="rounded-[15px] border-[#e3d8ca] bg-[#fcfbf8] p-8 sm:max-w-[480px]"
                style={bodyFont}
                onCloseAutoFocus={(event) => {
                    if (!openedByLink.current) return;
                    event.preventDefault();
                    returnFocusTo.current?.focus({ preventScroll: true });
                    openedByLink.current = false;
                    returnFocusTo.current = null;
                }}
            >
                {status === "success" ? (
                    <div className="flex flex-col items-center py-10 text-center">
                        <div
                            className="flex h-12 w-12 items-center justify-center rounded-full"
                            style={{ backgroundColor: "rgba(232,114,12,0.12)" }}
                            aria-hidden="true"
                        >
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={MUSTARD} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                            </svg>
                        </div>
                        <DialogTitle className="mt-5 text-2xl font-bold" style={{ ...headingFont, color: INK }}>
                            Message sent
                        </DialogTitle>
                        <div className="mt-4 h-[3px] w-10 rounded-full" style={{ backgroundColor: MUSTARD }} />
                        <p className="mt-4 text-sm" style={{ color: INK_MUTED }}>
                            Thanks — we&apos;ll get back to you soon.
                        </p>
                    </div>
                ) : (
                    <>
                        <DialogHeader>
                            <DialogTitle className="text-2xl font-bold" style={{ ...headingFont, color: INK }}>
                                Get in touch
                            </DialogTitle>
                            <DialogDescription className="text-sm" style={{ color: INK_MUTED }}>
                                Tell us a bit about yourself and what you&apos;re after — we read every message.
                            </DialogDescription>
                        </DialogHeader>
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="mt-2 space-y-4">
                                <FormField
                                    control={form.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel
                                                className="text-xs font-bold uppercase tracking-wide"
                                                style={{ color: INK_MUTED }}
                                            >
                                                Name
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    placeholder="Your name"
                                                    autoComplete="name"
                                                    className="border-[#e3d8ca] bg-white focus-visible:ring-[#e8720c]"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="email"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel
                                                className="text-xs font-bold uppercase tracking-wide"
                                                style={{ color: INK_MUTED }}
                                            >
                                                Email
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="email"
                                                    placeholder="you@example.com"
                                                    autoComplete="email"
                                                    className="border-[#e3d8ca] bg-white focus-visible:ring-[#e8720c]"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="reason"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel
                                                className="text-xs font-bold uppercase tracking-wide"
                                                style={{ color: INK_MUTED }}
                                            >
                                                Reason
                                            </FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger className="border-[#e3d8ca] bg-white focus:ring-[#e8720c]">
                                                        <SelectValue placeholder="Choose one" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {CONTACT_REASONS.map((option) => (
                                                        <SelectItem key={option.value} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="message"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel
                                                className="text-xs font-bold uppercase tracking-wide"
                                                style={{ color: INK_MUTED }}
                                            >
                                                Message
                                            </FormLabel>
                                            <FormControl>
                                                <Textarea
                                                    placeholder="What's on your mind?"
                                                    rows={4}
                                                    className="border-[#e3d8ca] bg-white focus-visible:ring-[#e8720c]"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                {/* Honeypot: left visually and semantically hidden for real users; bots that
                                    fill every field in the raw form will trip it. */}
                                <div
                                    className="pointer-events-none absolute -left-[9999px] top-auto h-px w-px overflow-hidden opacity-0"
                                    aria-hidden="true"
                                >
                                    <label htmlFor="contact-company">Company</label>
                                    <input
                                        id="contact-company"
                                        type="text"
                                        tabIndex={-1}
                                        autoComplete="off"
                                        {...form.register("company")}
                                    />
                                </div>
                                {status === "error" && <p className="text-sm text-red-600">{errorMessage}</p>}
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full rounded-md px-6 py-3 text-sm font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                                    style={{ backgroundColor: MUSTARD }}
                                    onMouseEnter={(e) => {
                                        if (!isSubmitting) e.currentTarget.style.backgroundColor = "#ff8c2a";
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = MUSTARD;
                                    }}
                                >
                                    {isSubmitting ? "Sending..." : "Send message"}
                                </button>
                            </form>
                        </Form>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { useSetAtom } from "jotai";
import { TbMessage } from "react-icons/tb";
import { Circle } from "@/models/models";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
    confirmEventGuestAction,
    getEventGuestsAction,
    markEventGuestAttendanceAction,
    sendEventReviewPromptAction,
    unconfirmEventGuestAction,
    type EventGuestsResult,
} from "@/app/circles/[handle]/events/actions";
import { useToast } from "@/components/ui/use-toast";
import { contentPreviewAtom } from "@/lib/data/atoms";
import { formatEventPlacesLeft } from "@/lib/events/guest-capacity";
import MessageGuestDialog from "./message-guest-dialog";
import { PERSONAL_SETUP_PATH } from "@/lib/verification-readiness";

// An event's guest list (event guests, part 1, 2026-11-20): everyone who clicked Attend or
// Interested, for the event's organisers only (canSeeEventGuests: the creator, platform admins and
// "See and manage guests", admins and moderators by default). Each row has a Message button that
// starts a DM from the organiser's own profile. Everyone else sees nothing here: their own reply
// already shows in the RSVP box, and the public sees the count.
// Part 2: organisers confirm people who clicked Attend (e.g. paid), up to the event's capacity, and
// can undo a confirmation. Interested people can be messaged, not confirmed (D8).
// Attendance (reviews, step 1, 2026-12-07): once the event has started, Confirm and Undo give way to
// an "Attended" tick on everyone who clicked Attend. Confirmed guests start ticked; unticking marks a
// no-show; ticking an unconfirmed guest confirms them (no capacity cap after the start).
// "Ask guests to review" (2026-12-09): after the show, while reviews are open, organisers can send
// "Review this show" once per event, to whoever may review it and hasn't been asked or reviewed. The
// hourly prompt counts as that once (lib/data/event-review-prompts.ts).

export const GUESTS_NEED_PROFILE_TEXT =
    "To see who's coming, complete your profile: a picture, a short About text and the Community Guidelines.";

type Guest = EventGuestsResult["guests"][number];

type ViewProps = {
    result: EventGuestsResult;
    viewerDid?: string;
    onMessage: (guest: Circle) => void;
    onOpenProfile: (guest: Circle) => void;
    onConfirm?: (guestDid: string) => void;
    onUnconfirm?: (guestDid: string) => void;
    onMarkAttendance?: (guestDid: string, attended: boolean) => void;
    // The guest whose confirmation is being saved, if any.
    busyDid?: string | null;
    onAskToReview?: () => void;
    askingToReview?: boolean;
};

type RowActions = Omit<ViewProps, "result" | "onAskToReview" | "askingToReview"> & {
    noPlacesLeft: boolean;
    eventStarted: boolean;
};

const peopleCount = (count: number) => `${count} ${count === 1 ? "person" : "people"}`;

type ReviewPromptState = NonNullable<EventGuestsResult["reviewPrompt"]>;

// Who came but isn't asked now, and why. Counts only, never names (Tim, 2026-12-09).
export const reviewPromptLeftOutLines = (leftOut: ReviewPromptState["leftOut"]): string[] => {
    const lines: string[] = [];
    const add = (count: number, text: (count: number) => string) => {
        if (count > 0) lines.push(text(count));
    };
    add(leftOut.incompleteProfile, (n) => `${n} can't review yet: their profile isn't complete`);
    add(
        leftOut.ownArtist,
        (n) =>
            `${n} ${n === 1 ? "is an organiser or artist admin" : "are organisers or artist admins"}: they can't review their own artist`,
    );
    add(leftOut.noArtist, (n) => `${n} can't review: there's no artist on the bill`);
    add(leftOut.reviewed, (n) => `${n} already reviewed`);
    add(leftOut.asked, (n) => `${n} ${n === 1 ? "was" : "were"} already asked`);
    add(leftOut.crewAskedOnce, (n) => `${n} crew: crew are asked only with the first prompt`);
    add(leftOut.other, (n) => `${n} can't review for another reason`);
    return lines;
};

function ReviewPromptLeftOut({ leftOut }: { leftOut: ReviewPromptState["leftOut"] }) {
    const lines = reviewPromptLeftOutLines(leftOut);
    if (!lines.length) return null;
    return (
        <div className="text-xs text-muted-foreground" data-testid="review-prompt-left-out">
            <p className="m-0">Not asked now:</p>
            <ul className="m-0 list-disc pl-5">
                {lines.map((line) => (
                    <li key={line}>{line}</li>
                ))}
            </ul>
            {leftOut.incompleteProfile > 0 && (
                <p className="m-0">You can ask them once they&apos;ve completed their profile.</p>
            )}
        </div>
    );
}

export function AskToReview({ state, onAsk, busy }: { state: ReviewPromptState; onAsk?: () => void; busy?: boolean }) {
    const lastAsked = state.lastAskedAt ? format(new Date(state.lastAskedAt), "d MMM yyyy") : null;
    if (state.recipients < 1) {
        return (
            <div className="mb-3 space-y-1">
                {lastAsked ? (
                    <p className="m-0 text-xs text-muted-foreground" data-testid="review-prompt-sent">
                        Guests were last asked to review this show on {lastAsked}.
                    </p>
                ) : (
                    <p className="m-0 text-xs text-muted-foreground" data-testid="review-prompt-nobody">
                        Nobody to ask to review yet: tick who came, and they&apos;re asked when you do.
                    </p>
                )}
                <ReviewPromptLeftOut leftOut={state.leftOut} />
            </div>
        );
    }
    return (
        <div className="mb-3 flex flex-wrap items-center gap-2">
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button size="sm" variant="outline" disabled={busy || !onAsk} data-testid="ask-to-review">
                        Ask guests to review
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Ask guests to review?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {peopleCount(state.recipients)} who came and haven&apos;t been asked yet will get
                            &ldquo;Review this show&rdquo;. Each person is asked only once.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <ReviewPromptLeftOut leftOut={state.leftOut} />
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={onAsk}>Send</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <span className="text-xs text-muted-foreground" data-testid="review-prompt-count">
                {lastAsked
                    ? `Last asked on ${lastAsked}. ${state.recipients} more ${state.recipients === 1 ? "person" : "people"} can be asked now.`
                    : `${peopleCount(state.recipients)} can be asked now.`}
            </span>
        </div>
    );
}

export const attendedCountText = (guests: Guest[]): string =>
    `${guests.filter((guest) => guest.attended).length} attended`;

// The header's counts. With a capacity, both counts and what's left (2026-11-22, D1: the outside
// count shows even when 0): "8 confirmed here · 5 outside Peerify · 7 places left".
export const guestCountsSummary = (
    confirmedCount: number,
    capacity?: number,
    placesTakenOutside = 0,
    ticketed = false,
): string => {
    const placesLeft = formatEventPlacesLeft({
        capacity,
        placesTaken: confirmedCount + placesTakenOutside,
        metadata: { peerify: { ticketed } },
    });
    if (!placesLeft) return `${confirmedCount} confirmed`;
    return `${confirmedCount} confirmed here · ${placesTakenOutside} outside Peerify · ${placesLeft.text}`;
};

const formatSince = (since?: Date | string) => (since ? format(new Date(since), "d MMM yyyy") : null);

function GuestRow({
    guest,
    viewerDid,
    onMessage,
    onOpenProfile,
    onConfirm,
    onUnconfirm,
    onMarkAttendance,
    busyDid,
    noPlacesLeft,
    eventStarted,
}: { guest: Guest } & RowActions) {
    const { user, message, since, confirmed } = guest;
    const busy = !!busyDid && busyDid === user.did;
    const sinceText = formatSince(since);
    // Stacked, so it fits the event page's narrow right column and a phone (2026-11-21): the person
    // on the first line, their note below, then the buttons on their own line.
    return (
        <li className="flex min-w-0 flex-col gap-1 rounded-md p-1">
            <button
                type="button"
                onClick={() => onOpenProfile(user)}
                className="flex min-w-0 items-center gap-2 text-left hover:opacity-80"
            >
                <Avatar className="h-8 w-8 shrink-0">
                    <AvatarImage src={user.picture?.url} />
                    <AvatarFallback>{user.name?.[0]}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 truncate font-semibold">{user.name}</span>
                {user.handle ? (
                    <span className="min-w-0 shrink truncate text-xs text-muted-foreground">@{user.handle}</span>
                ) : null}
                {confirmed ? (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                        Confirmed
                    </span>
                ) : null}
            </button>
            {message ? <p className="m-0 break-words text-sm italic text-muted-foreground">“{message}”</p> : null}
            <div className="flex flex-wrap items-center gap-2">
                {eventStarted && guest.status === "going" && user.did && onMarkAttendance ? (
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox
                            checked={!!guest.attended}
                            disabled={busy}
                            aria-label={`${user.name ?? "Guest"} attended`}
                            onCheckedChange={(checked) => onMarkAttendance(user.did!, checked === true)}
                        />
                        Attended
                    </label>
                ) : !eventStarted && guest.status === "going" && user.did && onConfirm && onUnconfirm ? (
                    confirmed ? (
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => onUnconfirm(user.did!)}
                        >
                            Undo
                        </Button>
                    ) : (
                        <Button
                            type="button"
                            size="sm"
                            disabled={busy || noPlacesLeft}
                            title={noPlacesLeft ? "No places left" : undefined}
                            onClick={() => onConfirm(user.did!)}
                        >
                            Confirm
                        </Button>
                    )
                ) : null}
                {user.did && user.did !== viewerDid ? (
                    <Button type="button" size="sm" variant="outline" onClick={() => onMessage(user)}>
                        <TbMessage className="mr-1 h-4 w-4" />
                        Message
                    </Button>
                ) : null}
                {sinceText ? (
                    <span className="ml-auto text-xs text-muted-foreground">{`since ${sinceText}`}</span>
                ) : null}
            </div>
        </li>
    );
}

function GuestGroup({ title, guests, ...rowProps }: { title: string; guests: Guest[] } & RowActions) {
    return (
        <div>
            <div className="mb-1 text-sm font-medium">
                {title} ({guests.length})
            </div>
            {guests.length === 0 ? (
                <p className="m-0 text-sm text-muted-foreground">Nobody yet.</p>
            ) : (
                <ul className="m-0 list-none space-y-2 p-0">
                    {guests.map((guest) => (
                        <GuestRow key={guest.user.did} guest={guest} {...rowProps} />
                    ))}
                </ul>
            )}
        </div>
    );
}

export function EventGuestListView({ result, onAskToReview, askingToReview, ...rowProps }: ViewProps) {
    if (result.needsProfileToSeeGuests) {
        return (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                {GUESTS_NEED_PROFILE_TEXT}{" "}
                <Link href={PERSONAL_SETUP_PATH} className="font-medium underline">
                    Complete your profile
                </Link>
            </div>
        );
    }
    if (!result.canSeeGuests) return null;

    const attending = result.guests.filter((guest) => guest.status === "going");
    const interested = result.guests.filter((guest) => guest.status === "interested");
    const confirmedCount = result.confirmedCount ?? result.guests.filter((guest) => guest.confirmed).length;
    const placesTakenOutside = result.placesTakenOutside ?? 0;
    const noPlacesLeft = typeof result.capacity === "number" && confirmedCount + placesTakenOutside >= result.capacity;
    const eventStarted = result.eventStarted === true;
    return (
        <div className="rounded-md border p-4">
            <div className="mb-1 font-semibold">Guests</div>
            <p className="mb-3 mt-0 text-xs text-muted-foreground">
                Only the organisers see this list.{" "}
                {guestCountsSummary(confirmedCount, result.capacity, placesTakenOutside, result.ticketed)}
                {eventStarted ? ` · ${attendedCountText(attending)}` : ""}.
            </p>
            {eventStarted ? (
                <p className="mb-3 mt-0 text-xs text-muted-foreground">
                    Tick who came. Confirmed guests are ticked unless you untick them.
                </p>
            ) : null}
            {result.reviewPrompt ? (
                <AskToReview state={result.reviewPrompt} onAsk={onAskToReview} busy={askingToReview} />
            ) : null}
            <div className="space-y-4">
                <GuestGroup
                    title="Attending"
                    guests={attending}
                    noPlacesLeft={noPlacesLeft}
                    eventStarted={eventStarted}
                    {...rowProps}
                />
                <GuestGroup
                    title="Interested"
                    guests={interested}
                    noPlacesLeft={noPlacesLeft}
                    eventStarted={eventStarted}
                    {...rowProps}
                />
            </div>
        </div>
    );
}

type Props = {
    circleHandle: string;
    // The circle hosting the event (event.circleId): the Message button's grant names it.
    circleId: string;
    eventId: string;
    viewerDid?: string;
};

export default function AttendeesList({ circleHandle, circleId, eventId, viewerDid }: Props) {
    const [result, setResult] = useState<EventGuestsResult | null>(null);
    const [messaging, setMessaging] = useState<Circle | null>(null);
    const [busyDid, setBusyDid] = useState<string | null>(null);
    const [askingToReview, setAskingToReview] = useState(false);
    const setContentPreview = useSetAtom(contentPreviewAtom);
    const router = useRouter();
    const { toast } = useToast();

    const load = useCallback(async () => {
        try {
            setResult(await getEventGuestsAction(circleHandle, eventId));
        } catch (error) {
            console.error("Failed to load event guests:", error);
        }
    }, [circleHandle, eventId]);

    useEffect(() => {
        void load();
    }, [load, viewerDid]);

    const changeConfirmation = async (guestDid: string, confirm: boolean) => {
        setBusyDid(guestDid);
        try {
            const res = confirm
                ? await confirmEventGuestAction(circleHandle, eventId, guestDid)
                : await unconfirmEventGuestAction(circleHandle, eventId, guestDid);
            if (!res.success) {
                toast({ title: "Not saved", description: res.message, variant: "destructive" });
            }
            await load();
            // The page's "N tickets left" comes with the event.
            router.refresh();
        } finally {
            setBusyDid(null);
        }
    };

    const markAttendance = async (guestDid: string, attended: boolean) => {
        setBusyDid(guestDid);
        try {
            const res = await markEventGuestAttendanceAction(circleHandle, eventId, guestDid, attended);
            if (!res.success) {
                toast({ title: "Not saved", description: res.message, variant: "destructive" });
            }
            await load();
            router.refresh();
        } finally {
            setBusyDid(null);
        }
    };

    const askToReview = async () => {
        setAskingToReview(true);
        try {
            const res = await sendEventReviewPromptAction(circleHandle, eventId);
            toast(
                res.success
                    ? { title: res.message }
                    : { title: "Not sent", description: res.message, variant: "destructive" },
            );
            await load();
        } finally {
            setAskingToReview(false);
        }
    };

    if (!result) return null;

    return (
        <>
            <EventGuestListView
                result={result}
                viewerDid={viewerDid}
                onMessage={setMessaging}
                onOpenProfile={(guest) => setContentPreview({ type: "user", content: guest })}
                onConfirm={(guestDid) => changeConfirmation(guestDid, true)}
                onUnconfirm={(guestDid) => changeConfirmation(guestDid, false)}
                onMarkAttendance={markAttendance}
                busyDid={busyDid}
                onAskToReview={askToReview}
                askingToReview={askingToReview}
            />
            <MessageGuestDialog
                guest={messaging}
                circleId={circleId}
                eventId={eventId}
                onClose={() => setMessaging(null)}
            />
        </>
    );
}

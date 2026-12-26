"use client";

// Event host v1 (2026-12-26): "Hosted by <name> at <venue>" on the event page, the invited person's
// Accept/Decline banner, and the managers' "Add host" / "Remove host". Everything shown comes from
// EventDisplay.hostedBy / hostInvite (name, handle, picture only); the server decides who gets them.
// Edit access (2026-12-26): the venue side's switch next to an accepted host (canSetHostEditAccess).
// While an invitation is pending, a manager's page refreshes its data when they come back to the tab
// or window (no polling). router.refresh() keeps client state, so open forms and typed text stay.

import React, { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { EventDisplay, EventHostIdentity } from "@/models/models";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { getHostRefusal } from "@/lib/events/event-host-rules";
import { listenForReturn } from "@/lib/events/refresh-on-return";
import { callOrFallback, UNREACHABLE_MESSAGE } from "@/lib/events/call-or-unreachable";
import {
    addEventHostAction,
    getEventHostCandidatesAction,
    removeEventHostAction,
    respondEventHostAction,
    setEventHostEditAccessAction,
} from "@/app/circles/[handle]/events/host-actions";

type Props = {
    circleHandle: string;
    eventId: string;
    event: EventDisplay;
    venueName?: string;
    canManage: boolean;
    // The page shown as a visitor would see it: no controls.
    isVisitorPreview?: boolean;
};

const HostAvatar = ({ host, size = "h-6 w-6" }: { host: EventHostIdentity; size?: string }) => (
    <Avatar className={size}>
        {host.picture?.url && <AvatarImage src={host.picture.url} alt={host.name} />}
        <AvatarFallback>{host.name.charAt(0).toUpperCase()}</AvatarFallback>
    </Avatar>
);

const HostName = ({ host }: { host: EventHostIdentity }) => (
    <Link href={`/circles/${host.handle}`} className="inline-flex items-center gap-1.5 font-medium text-foreground hover:underline">
        <HostAvatar host={host} />
        {host.name}
    </Link>
);

export default function EventHostSection({
    circleHandle,
    eventId,
    event,
    venueName,
    canManage,
    isVisitorPreview,
}: Props) {
    const { toast } = useToast();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [pickerOpen, setPickerOpen] = useState(false);
    const [candidates, setCandidates] = useState<EventHostIdentity[] | null>(null);
    const [pickerMessage, setPickerMessage] = useState<string | undefined>();
    const [selected, setSelected] = useState<string>("");

    const hostedBy = event.hostedBy;
    const invite = event.hostInvite;
    const canAdd = canManage && !hostedBy && !invite && !getHostRefusal(event);
    const canSetEditAccess = !!hostedBy && event.canSetHostEditAccess === true && !isVisitorPreview;
    const editAccessSwitchId = `event-host-edit-access-${eventId}`;

    // A manager waiting for the invited person's answer: refresh when they come back to the page.
    const waitingForAnswer = !!invite && !invite.forViewer && canManage;
    const busy = useRef(false);
    busy.current = isPending;
    useEffect(() => {
        if (!waitingForAnswer) return;
        return listenForReturn(window, document, () => router.refresh(), { isBusy: () => busy.current });
    }, [waitingForAnswer, router]);

    // A server action that can't reach the server (offline, a deploy in between) rejects: say so
    // instead of letting it crash the page.
    const run = (action: () => Promise<{ success: boolean; message?: string }>, onDone?: () => void) =>
        startTransition(async () => {
            const result = await callOrFallback(action, { success: false, message: UNREACHABLE_MESSAGE });
            toast({
                title: result.success ? result.message || "Done" : "Couldn't do that",
                description: result.success ? undefined : result.message,
                variant: result.success ? undefined : "destructive",
            });
            if (result.success) {
                onDone?.();
                router.refresh();
            }
        });

    const openPicker = () => {
        setPickerOpen(true);
        setSelected("");
        startTransition(async () => {
            const result = await callOrFallback(() => getEventHostCandidatesAction(circleHandle, eventId), {
                candidates: [] as EventHostIdentity[],
                message: UNREACHABLE_MESSAGE,
            });
            setCandidates(result.candidates);
            setPickerMessage(result.message);
        });
    };

    if (!hostedBy && !invite && !canAdd) return null;

    return (
        <div className="mt-2 space-y-2 text-sm text-muted-foreground">
            {hostedBy && (
                <div className="flex flex-wrap items-center gap-1.5">
                    <span>Hosted by</span>
                    <HostName host={hostedBy} />
                    {venueName && <span>at {venueName}</span>}
                    {(canManage || event.viewerIsHost) && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            disabled={isPending}
                            onClick={() => run(() => removeEventHostAction(circleHandle, eventId))}
                        >
                            Remove host
                        </Button>
                    )}
                </div>
            )}

            {canSetEditAccess && hostedBy && (
                <div className="flex items-start gap-3 rounded-lg border p-3 text-foreground">
                    <Switch
                        id={editAccessSwitchId}
                        checked={event.hostEditAccess === true}
                        disabled={isPending}
                        onCheckedChange={(checked) =>
                            run(() => setEventHostEditAccessAction(circleHandle, eventId, hostedBy.handle, checked))
                        }
                    />
                    <div>
                        <label htmlFor={editAccessSwitchId} className="cursor-pointer font-medium">
                            Give the host edit access to this event
                        </label>
                        <p className="text-muted-foreground">
                            They can edit the event, see the address and guest note, and invite people. They
                            can&apos;t see the guest list.
                        </p>
                    </div>
                </div>
            )}

            {event.viewerIsHost && event.hostEditAccess === true && !canSetEditAccess && !isVisitorPreview && (
                <p>You have edit access to this event.</p>
            )}

            {invite?.forViewer && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-foreground">
                    <p>
                        {venueName || "The venue"} invited you to host this event. If you accept, the event page
                        shows &quot;Hosted by {invite.host.name}&quot; with your picture, to everyone who can see the
                        event. The venue can choose to give you edit access to this event.
                    </p>
                    <div className="mt-2 flex gap-2">
                        <Button
                            size="sm"
                            disabled={isPending}
                            onClick={() => run(() => respondEventHostAction(circleHandle, eventId, true))}
                        >
                            Accept
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => run(() => respondEventHostAction(circleHandle, eventId, false))}
                        >
                            Decline
                        </Button>
                    </div>
                </div>
            )}

            {invite && !invite.forViewer && canManage && (
                <div className="flex flex-wrap items-center gap-1.5">
                    <span>Host invited:</span>
                    <HostName host={invite.host} />
                    <span>(waiting for an answer)</span>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2"
                        disabled={isPending}
                        onClick={() => run(() => removeEventHostAction(circleHandle, eventId))}
                    >
                        Remove host
                    </Button>
                </div>
            )}

            {canAdd && !pickerOpen && (
                <Button variant="outline" size="sm" disabled={isPending} onClick={openPicker}>
                    Add host
                </Button>
            )}

            {canAdd && pickerOpen && (
                <div className="space-y-2 rounded-lg border p-3 text-foreground">
                    <p className="text-muted-foreground">
                        Choose a person you&apos;re connected with. They&apos;ll get a notification from{" "}
                        {venueName || "the venue"} and can accept or decline.
                    </p>
                    {candidates === null ? (
                        <p className="text-muted-foreground">Loading your connections…</p>
                    ) : candidates.length === 0 ? (
                        <p>{pickerMessage}</p>
                    ) : (
                        <div className="max-h-60 space-y-1 overflow-y-auto">
                            {candidates.map((candidate) => (
                                <label
                                    key={candidate.handle}
                                    className="flex cursor-pointer items-center gap-2 rounded-md p-1.5 hover:bg-gray-50"
                                >
                                    <input
                                        type="radio"
                                        name="event-host"
                                        value={candidate.handle}
                                        checked={selected === candidate.handle}
                                        onChange={() => setSelected(candidate.handle)}
                                    />
                                    <HostAvatar host={candidate} size="h-7 w-7" />
                                    <span>{candidate.name}</span>
                                </label>
                            ))}
                        </div>
                    )}
                    <div className="flex gap-2">
                        {!!candidates?.length && (
                            <Button
                                size="sm"
                                disabled={isPending || !selected}
                                onClick={() =>
                                    run(
                                        () => addEventHostAction(circleHandle, eventId, selected),
                                        () => setPickerOpen(false),
                                    )
                                }
                            >
                                Add host
                            </Button>
                        )}
                        <Button size="sm" variant="ghost" disabled={isPending} onClick={() => setPickerOpen(false)}>
                            Cancel
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}

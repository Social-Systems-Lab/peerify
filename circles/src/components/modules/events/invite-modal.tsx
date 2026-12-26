"use client";

import React, { useState, useTransition, useEffect } from "react";
import { Circle } from "@/models/models";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import UserPicker from "@/components/forms/user-picker";
import { useToast } from "@/components/ui/use-toast";
import { inviteUsersToEventAction, getInvitedUsersAction } from "@/app/circles/[handle]/events/actions";

type Props = {
    circleHandle: string;
    eventId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export default function InviteModal({ circleHandle, eventId, open, onOpenChange }: Props) {
    const { toast } = useToast();
    const [isPending, startTransition] = useTransition();
    const [selectedUsers, setSelectedUsers] = useState<Circle[]>([]);
    const [invitedUsers, setInvitedUsers] = useState<Circle[]>([]);
    // Edit access on this event only: how many are invited, never who (getInvitedUsersAction).
    const [invitedCount, setInvitedCount] = useState<number | undefined>(undefined);

    useEffect(() => {
        if (!open) return;
        (async () => {
            try {
                const { users, count } = await getInvitedUsersAction(circleHandle, eventId);
                setInvitedUsers(users || []);
                setInvitedCount(count);
            } catch (e) {
                console.error("Failed to fetch invited users:", e);
                setInvitedUsers([]);
                setInvitedCount(undefined);
            }
        })();
    }, [open, circleHandle, eventId]);

    const handleInvite = () => {
        if (selectedUsers.length === 0) {
            toast({ title: "No users selected", variant: "destructive" });
            return;
        }

        startTransition(async () => {
            const userDids = selectedUsers.map((u) => u.did!);
            const result = await inviteUsersToEventAction(circleHandle, eventId, userDids);
            if (!result.success) {
                toast({ title: "Error", description: result.message, variant: "destructive" });
                return;
            }

            const invitation = result.invitation;
            const skippedDids = invitation?.skippedDids ?? [];
            if (!invitation || skippedDids.length === 0) {
                toast({ title: "Invitations sent" });
                onOpenChange(false);
                return;
            }

            // Some people weren't invited: say who and why. Keep the modal open if nobody was.
            const invitedCount = invitation.invitedDids.length;
            const skippedNames = formatNames(
                selectedUsers.filter((u) => u.did && skippedDids.includes(u.did)).map((u) => u.name || "Someone"),
            );
            const reason =
                invitation.skippedReason === "not_connected"
                    ? "You can only invite your own connections."
                    : "They can't see this circle's events.";
            toast({
                title:
                    invitedCount > 0
                        ? `${invitedCount} ${invitedCount === 1 ? "invitation" : "invitations"} sent`
                        : "No invitations sent",
                description: `Not invited: ${skippedNames}. ${reason}`,
                variant: invitedCount > 0 ? "default" : "destructive",
            });
            if (invitedCount > 0) {
                onOpenChange(false);
            }
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Invite Users</DialogTitle>
                </DialogHeader>
                <UserPicker
                    onSelectionChange={setSelectedUsers}
                    circleHandle={circleHandle}
                    eventId={eventId}
                    excludeDids={invitedUsers.map((u) => u.did!).filter(Boolean)}
                />
                {invitedUsers.length > 0 && (
                    <p
                        className="mt-2 text-xs text-muted-foreground"
                        title={invitedUsers
                            .map((u) => u.name)
                            .filter(Boolean)
                            .join(", ")}
                    >
                        Previously invited:{" "}
                        {(() => {
                            const names = invitedUsers.map((u) => u.name).filter(Boolean);
                            const shown = names.slice(0, 3).join(", ");
                            const remaining = names.length - 3;
                            return remaining > 0 ? `${shown}, and ${remaining} more` : shown;
                        })()}
                    </p>
                )}
                {typeof invitedCount === "number" && invitedCount > 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                        Already invited: {invitedCount} {invitedCount === 1 ? "person" : "people"}
                    </p>
                )}
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button onClick={handleInvite} disabled={isPending}>
                        {isPending ? "Sending..." : "Send Invitations"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const formatNames = (names: string[]): string => {
    const shown = names.slice(0, 3).join(", ");
    const remaining = names.length - 3;
    return remaining > 0 ? `${shown} and ${remaining} more` : shown;
};

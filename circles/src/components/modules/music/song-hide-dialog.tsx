"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import {
    HIDE_NOTE_LABEL,
    HIDE_REASON_LABEL,
    HIDE_REASON_WARNING,
    TAKEDOWN_NOTE_MAX_LENGTH,
    TAKEDOWN_REASON_MAX_LENGTH,
} from "@/lib/peerify/song-takedown";
import { hideSongAction } from "./song-takedown-actions";
import { useSetSongJustHidden } from "./just-hidden-songs";

type SongHideDialogProps = {
    trackId: string;
    title: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

// "Hide this song?" (BACKLOG 101, part 1), from the song's ⋯ menu, for superadmins only (the server checks
// again). Two texts: the reason the artist sees, and a private note for superadmins. Stays open while
// hiding.
export const SongHideDialog: React.FC<SongHideDialogProps> = ({ trackId, title, open, onOpenChange }) => {
    const { toast } = useToast();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [reason, setReason] = useState("");
    const [note, setNote] = useState("");
    const setJustHidden = useSetSongJustHidden();

    const handleHide = () => {
        startTransition(async () => {
            const result = await hideSongAction(trackId, reason, note);
            if (result.success) {
                toast({ title: "Song hidden", description: result.message });
                setReason("");
                setNote("");
                onOpenChange(false);
                // Gone from every song list on this page at once; the refresh catches up the rest.
                setJustHidden(trackId, true);
                router.refresh();
            } else {
                toast({
                    title: "Couldn't hide the song",
                    description: result.message || "Something went wrong.",
                    variant: "destructive",
                });
            }
        });
    };

    return (
        <AlertDialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
            <AlertDialogContent className="w-full max-w-md">
                <AlertDialogHeader>
                    <AlertDialogTitle>Hide this song?</AlertDialogTitle>
                    <AlertDialogDescription>
                        &ldquo;{title}&rdquo; will disappear everywhere on Peerify and can&apos;t be played. Nothing is
                        deleted. The artist&apos;s admins get a notification and an email. You can restore it from Admin
                        → Hidden songs.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="flex flex-col gap-2">
                    <Label htmlFor={`hide-reason-${trackId}`}>{HIDE_REASON_LABEL}</Label>
                    <Textarea
                        id={`hide-reason-${trackId}`}
                        value={reason}
                        maxLength={TAKEDOWN_REASON_MAX_LENGTH}
                        onChange={(e) => setReason(e.target.value)}
                        disabled={isPending}
                        rows={3}
                    />
                    <p className="m-0 rounded-md bg-amber-50 p-2 text-xs font-medium text-amber-800" role="note">
                        {HIDE_REASON_WARNING}
                    </p>
                    <Label htmlFor={`hide-note-${trackId}`} className="mt-2">
                        {HIDE_NOTE_LABEL}
                    </Label>
                    <Textarea
                        id={`hide-note-${trackId}`}
                        value={note}
                        maxLength={TAKEDOWN_NOTE_MAX_LENGTH}
                        onChange={(e) => setNote(e.target.value)}
                        disabled={isPending}
                        rows={3}
                    />
                </div>
                <AlertDialogFooter className="gap-2">
                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={handleHide}
                        disabled={isPending || reason.trim().length === 0}
                    >
                        {isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                        Hide song
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};

export default SongHideDialog;

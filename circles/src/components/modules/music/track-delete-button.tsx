"use client";

import React, { useTransition } from "react";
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
import { useToast } from "@/components/ui/use-toast";
import { deleteTrackAction } from "./actions";

type TrackDeleteDialogProps = {
    trackId: string;
    title: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

// "Delete this song?", opened from a song row's ⋯ menu on the Music tab (the artist's admins only; the
// server checks again). Stays open while deleting.
export const TrackDeleteDialog: React.FC<TrackDeleteDialogProps> = ({ trackId, title, open, onOpenChange }) => {
    const { toast } = useToast();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const handleDelete = () => {
        startTransition(async () => {
            const result = await deleteTrackAction(trackId);
            if (result.success) {
                toast({ title: "Song deleted", description: `"${title}" was removed.` });
                onOpenChange(false);
                router.refresh();
            } else {
                toast({
                    title: "Delete failed",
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
                    <AlertDialogTitle>Delete this song?</AlertDialogTitle>
                    <AlertDialogDescription>
                        &ldquo;{title}&rdquo; and its audio will be removed. This can&apos;t be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button type="button" variant="destructive" onClick={handleDelete} disabled={isPending}>
                        {isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                        Yes, delete
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};

export default TrackDeleteDialog;

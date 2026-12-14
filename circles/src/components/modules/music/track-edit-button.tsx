"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { updateSongDetailsAction } from "./actions";
import { AlbumInput } from "./track-upload-form";

type TrackEditButtonProps = {
    trackId: string;
    title: string;
    album?: string;
    // The artist's album names, suggested in the album field.
    albums: string[];
};

// Item 72: "Edit" on a song row (the artist's admins only; the server checks again). Title and album.
export const TrackEditButton: React.FC<TrackEditButtonProps> = ({ trackId, title, album, albums }) => {
    const { toast } = useToast();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [open, setOpen] = useState(false);
    const [draftTitle, setDraftTitle] = useState(title);
    const [draftAlbum, setDraftAlbum] = useState(album ?? "");

    const openDialog = () => {
        setDraftTitle(title);
        setDraftAlbum(album ?? "");
        setOpen(true);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!draftTitle.trim()) {
            toast({ title: "Error", description: "Please enter a title.", variant: "destructive" });
            return;
        }
        startTransition(async () => {
            const result = await updateSongDetailsAction(trackId, { title: draftTitle, album: draftAlbum });
            if (result.success) {
                toast({ title: "Song updated" });
                setOpen(false);
                router.refresh();
            } else {
                toast({
                    title: "Couldn't update the song",
                    description: result.message || "Something went wrong.",
                    variant: "destructive",
                });
            }
        });
    };

    return (
        <>
            <Button type="button" variant="ghost" size="sm" className="self-start text-gray-600" onClick={openDialog}>
                <Pencil className="mr-1.5 h-4 w-4" />
                Edit
            </Button>
            <Dialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
                <DialogContent className="w-full max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit song</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSave} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor={`edit-title-${trackId}`}>Title</Label>
                            <Input
                                id={`edit-title-${trackId}`}
                                value={draftTitle}
                                onChange={(e) => setDraftTitle(e.target.value)}
                                maxLength={200}
                                disabled={isPending}
                            />
                        </div>
                        <AlbumInput
                            id={`edit-album-${trackId}`}
                            value={draftAlbum}
                            onChange={setDraftAlbum}
                            albums={albums}
                            disabled={isPending}
                        />
                        <DialogFooter className="gap-2">
                            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={isPending}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isPending}>
                                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default TrackEditButton;

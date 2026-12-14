"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { MAX_FEATURED_SONGS } from "@/lib/peerify/music-limits";
import { setFeaturedSongsAction } from "./actions";

type FeaturedSongsButtonProps = {
    circleId: string;
    songs: { id: string; title: string; album?: string }[];
    // What shows now (resolveSongSections), so the dialog opens on the current state.
    featuredIds: string[];
    mainId: string | null;
};

// Item 72: one button on the Music tab (the artist's admins only) that opens a list of every song
// with a Featured tick (up to 3) and, on ticked songs, a Main choice. Everything is saved at once,
// so there are never half-saved states. The Main song's tick is locked: pick another Main first.
export const FeaturedSongsButton: React.FC<FeaturedSongsButtonProps> = ({ circleId, songs, featuredIds, mainId }) => {
    const { toast } = useToast();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [open, setOpen] = useState(false);
    const [picked, setPicked] = useState<string[]>(featuredIds);
    const [main, setMain] = useState<string | null>(mainId);

    if (songs.length === 0) return null;

    const openDialog = () => {
        setPicked(featuredIds);
        setMain(mainId);
        setOpen(true);
    };

    const toggle = (id: string, checked: boolean) => {
        if (checked) {
            if (picked.includes(id) || picked.length >= MAX_FEATURED_SONGS) return;
            setPicked([...picked, id]);
            if (!main) setMain(id);
        } else {
            if (id === main) return;
            setPicked(picked.filter((p) => p !== id));
        }
    };

    const handleSave = () => {
        if (!main || !picked.includes(main)) {
            toast({ title: "Pick a Main song", variant: "destructive" });
            return;
        }
        startTransition(async () => {
            const result = await setFeaturedSongsAction(circleId, picked, main);
            if (result.success) {
                toast({ title: "Featured songs saved" });
                setOpen(false);
                router.refresh();
            } else {
                toast({
                    title: "Couldn't save the featured songs",
                    description: result.message || "Something went wrong.",
                    variant: "destructive",
                });
            }
        });
    };

    const full = picked.length >= MAX_FEATURED_SONGS;

    return (
        <>
            <Button type="button" variant="outline" size="sm" className="self-start" onClick={openDialog}>
                <Star className="mr-1.5 h-4 w-4" />
                Choose featured songs
            </Button>
            <Dialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
                <DialogContent className="flex max-h-[90vh] w-full max-w-md flex-col">
                    <DialogHeader>
                        <DialogTitle>Featured songs</DialogTitle>
                        <DialogDescription>
                            Tick up to {MAX_FEATURED_SONGS} songs to show at the top of your profile. The Main song
                            plays first wherever one song stands for you.
                        </DialogDescription>
                    </DialogHeader>
                    <ul className="-mx-1 flex-1 overflow-y-auto px-1">
                        {songs.map((song) => {
                            const isPicked = picked.includes(song.id);
                            const isMain = song.id === main;
                            return (
                                <li key={song.id} className="flex items-center gap-3 border-b py-3 last:border-b-0">
                                    <Checkbox
                                        id={`featured-${song.id}`}
                                        checked={isPicked}
                                        disabled={isPending || isMain || (!isPicked && full)}
                                        onCheckedChange={(checked) => toggle(song.id, checked === true)}
                                        aria-label={`Feature ${song.title}`}
                                        className="h-5 w-5"
                                    />
                                    <label htmlFor={`featured-${song.id}`} className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-medium">{song.title}</span>
                                        {song.album && (
                                            <span className="block truncate text-xs text-gray-500">{song.album}</span>
                                        )}
                                        {isMain && (
                                            <span className="block text-xs text-gray-500">
                                                This is your Main song: pick another Main first
                                            </span>
                                        )}
                                    </label>
                                    {isPicked && (
                                        <label className="flex shrink-0 items-center gap-1.5 text-sm">
                                            <input
                                                type="radio"
                                                name="main-song"
                                                checked={isMain}
                                                onChange={() => setMain(song.id)}
                                                disabled={isPending}
                                                className="h-4 w-4 accent-orange-500"
                                            />
                                            Main
                                        </label>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                    {full && (
                        <p className="text-xs text-gray-500">
                            {MAX_FEATURED_SONGS} songs picked. Untick one to pick another.
                        </p>
                    )}
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={isPending}>
                            Cancel
                        </Button>
                        <Button type="button" onClick={handleSave} disabled={isPending}>
                            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default FeaturedSongsButton;

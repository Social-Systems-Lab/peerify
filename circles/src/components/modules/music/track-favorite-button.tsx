"use client";

// Peerify: the song star (item 73). Adds the song to the person's Playlist, or takes it out. Only
// rendered when the server said this viewer may favourite these songs (signed in, the songs are
// playable for them, not an admin of the artist). No count, for anyone.

import React, { useEffect, useState, useTransition } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";
import { setTrackFavoriteAction } from "./favorite-actions";

type TrackFavoriteButtonProps = {
    trackId: string;
    title: string;
    initialIsFavorite: boolean;
    className?: string;
    // Shows "Favorite" / "Favorited" next to the star where there is room (Music tab, About page).
    showLabel?: boolean;
    // Called after the server confirmed the change (the Playlist uses it to drop the row).
    onChange?: (isFavorite: boolean, hasFavoriteTracks: boolean) => void;
};

export const TrackFavoriteButton: React.FC<TrackFavoriteButtonProps> = ({
    trackId,
    title,
    initialIsFavorite,
    className,
    showLabel,
    onChange,
}) => {
    const { toast } = useToast();
    const [isFavorite, setIsFavorite] = useState(initialIsFavorite);
    const [isPending, startTransition] = useTransition();

    useEffect(() => setIsFavorite(initialIsFavorite), [initialIsFavorite]);

    const onClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        const next = !isFavorite;
        setIsFavorite(next); // optimistic
        startTransition(async () => {
            const result = await setTrackFavoriteAction(trackId, next);
            if (!result.success) {
                setIsFavorite(!next);
                toast({ title: "Error", description: result.message, variant: "destructive" });
                return;
            }
            setIsFavorite(result.isFavorite);
            onChange?.(result.isFavorite, result.hasFavoriteTracks);
            toast({
                title: result.isFavorite ? "Added to your Playlist" : "Removed from your Playlist",
                description: title,
            });
        });
    };

    const label = isFavorite ? "Favorited" : "Favorite";
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={isPending}
            aria-pressed={isFavorite}
            aria-label={`${label}: ${title}`}
            title={isFavorite ? "Favorited. Tap to remove from your Playlist" : "Favorite: add to your Playlist"}
            className={cn(
                "flex h-7 flex-shrink-0 items-center justify-center gap-1 text-gray-500 transition-colors hover:text-[#FE801B] disabled:opacity-60",
                showLabel ? "px-2" : "w-7",
                className,
            )}
        >
            <Star className={cn("h-4 w-4", isFavorite && "fill-[#FE801B] text-[#FE801B]")} />
            {showLabel && <span className="text-xs">{label}</span>}
        </button>
    );
};

export default TrackFavoriteButton;

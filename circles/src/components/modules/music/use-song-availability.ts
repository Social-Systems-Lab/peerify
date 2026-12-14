"use client";

import { RefObject, useEffect, useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { SONG_UNAVAILABLE_TOAST, watchSongAvailability } from "@/lib/peerify/song-availability";

// Whether this <audio> couldn't load its song; a toast when that happens after a tap on play.
export const useSongAvailability = (audioRef: RefObject<HTMLAudioElement | null>) => {
    const { toast } = useToast();
    const [isUnavailable, setIsUnavailable] = useState(false);

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        return watchSongAvailability(el, (afterPlay) => {
            setIsUnavailable(true);
            if (afterPlay) toast({ ...SONG_UNAVAILABLE_TOAST, variant: "destructive" });
        });
    }, [audioRef, toast]);

    return isUnavailable;
};

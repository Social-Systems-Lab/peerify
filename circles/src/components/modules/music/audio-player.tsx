"use client";

// Peerify spike: minimal native HTML5 audio player. Playback in the map popup /
// side-panel player is a later session — this is intentionally just <audio controls>.

import React from "react";
import { Play } from "lucide-react";
import { useExclusiveAudio } from "@/lib/audio/use-exclusive-audio";
import { SONG_UNAVAILABLE_LABEL } from "@/lib/peerify/song-availability";
import { useSongAvailability } from "./use-song-availability";

type AudioPlayerProps = {
    src: string;
    durationSec?: number;
};

const formatDuration = (durationSec?: number): string | null => {
    if (!durationSec || durationSec <= 0) return null;
    const mins = Math.floor(durationSec / 60);
    const secs = Math.floor(durationSec % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ src, durationSec }) => {
    const duration = formatDuration(durationSec);
    const audioRef = useExclusiveAudio();
    // The audio won't load (e.g. its file is missing): say so as the Playlist does, instead of the
    // browser's own player error. The <audio> stays (hidden) so the shared player still knows it.
    const isUnavailable = useSongAvailability(audioRef);
    return (
        <div className="flex flex-col gap-1">
            {isUnavailable && (
                <div className="flex items-center gap-3 opacity-60">
                    <button
                        type="button"
                        disabled
                        aria-label="This song isn't available"
                        className="flex h-10 w-10 flex-shrink-0 cursor-not-allowed items-center justify-center rounded-full bg-gray-400 text-white"
                    >
                        <Play className="h-4 w-4 pl-0.5" />
                    </button>
                    <span className="text-sm text-gray-500">
                        {[duration, SONG_UNAVAILABLE_LABEL].filter(Boolean).join(" · ")}
                    </span>
                </div>
            )}
            <audio
                ref={audioRef}
                controls
                controlsList="nodownload noplaybackrate"
                onContextMenu={(e) => e.preventDefault()}
                preload="metadata"
                src={src}
                className={isUnavailable ? "hidden" : "w-full"}
            >
                Your browser does not support the audio element.
            </audio>
            {duration && !isUnavailable && <span className="text-xs text-gray-500">{duration}</span>}
        </div>
    );
};

export default AudioPlayer;

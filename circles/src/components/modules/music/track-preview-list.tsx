"use client";

import React, { useEffect, useState } from "react";
import { getTracksForCirclePreviewAction, TrackPreview } from "@/components/modules/circles/map-explorer-actions";
import { TrackPreviewRow } from "./track-preview-row";
import { useJustHiddenSongs } from "./just-hidden-songs";
import { Circle, UserPrivate } from "@/models/models";

type TrackPreviewListProps = {
    circle: Circle;
    user: UserPrivate | null;
};

export const TrackPreviewList: React.FC<TrackPreviewListProps> = ({ circle, user }) => {
    const [tracks, setTracks] = useState<TrackPreview[] | null>(null);
    const circleId = circle._id!.toString();
    // Loaded once per open card: a song a superadmin hides here leaves this list at once
    // (just-hidden-songs.ts), and the heading goes with the last one.
    const justHidden = useJustHiddenSongs();

    useEffect(() => {
        let cancelled = false;
        setTracks(null);
        getTracksForCirclePreviewAction(circleId).then((result) => {
            if (!cancelled) setTracks(result);
        });
        return () => {
            cancelled = true;
        };
    }, [circleId]);

    const shown = tracks?.filter((track) => !justHidden.has(track.id)) ?? [];
    if (shown.length === 0) return null;

    return (
        <div className="mt-4">
            <h3 className="mb-1.5 text-xs font-medium uppercase text-gray-500">Songs</h3>
            <ul className="flex flex-col gap-0.5">
                {shown.map((track) => (
                    <TrackPreviewRow
                        key={track.id}
                        trackId={track.id}
                        title={track.title}
                        durationSec={track.durationSec}
                        streamUrl={track.streamUrl}
                        commentCount={track.commentCount}
                        canFavorite={track.canFavorite}
                        isFavorite={track.isFavorite}
                        circle={circle}
                        user={user}
                    />
                ))}
            </ul>
        </div>
    );
};

export default TrackPreviewList;

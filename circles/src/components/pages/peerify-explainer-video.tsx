"use client";

import { useEffect, useRef, useState } from "react";

// Landing page explainer video, self-hosted from public/peerify. The file names carry a version
// (-v1): a new cut gets a new name, so no browser or proxy keeps serving an old one from cache.
// Captions are burned into the picture, so there is no <track>. preload="none": nothing is
// downloaded until the visitor presses play. Styled by peerify-landing-page.css.
export const EXPLAINER_VIDEO_SRC = "/peerify/peerify-explainer-v1.mp4";
export const EXPLAINER_POSTER_SRC = "/peerify/peerify-explainer-poster-v1.jpg";

export default function PeerifyExplainerVideo() {
    const videoRef = useRef<HTMLVideoElement>(null);
    // Set by our button, and stays true. Until then the native controls are hidden, so the poster
    // shows only our button (no second play button, and none drawn by iPhone Safari under ours).
    const [started, setStarted] = useState(false);

    const handlePlayClick = () => {
        // started and play() in the same click handler, so iPhones count it as the visitor's own
        // action and allow sound. If play() fails, started is already true: the native controls
        // show, and the visitor can start it from there.
        setStarted(true);
        videoRef.current?.play().catch((error) => console.error("Explainer video could not start", error));
    };

    // The button is gone and the controls are in: keep keyboard focus on the player (Space then
    // pauses). Only after the controls appear, because a <video> without them can't take focus.
    // preventScroll: a plain focus() can scroll the page by itself.
    useEffect(() => {
        if (started) videoRef.current?.focus({ preventScroll: true });
    }, [started]);

    return (
        <div className={"videoFrame"}>
            <video
                ref={videoRef}
                className={"videoEl"}
                src={EXPLAINER_VIDEO_SRC}
                poster={EXPLAINER_POSTER_SRC}
                controls={started}
                playsInline
                preload="none"
                aria-label="Peerify explainer video, 1 minute 43 seconds, with captions"
                // Playback started some other way (a media key, say): hand over to the native controls.
                onPlay={() => setStarted(true)}
            />
            {!started && (
                <button
                    type="button"
                    className={"videoPlay"}
                    aria-label="Play the Peerify video"
                    onClick={handlePlayClick}
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <polygon points="7,4.5 7,19.5 19.5,12" fill="currentColor" />
                    </svg>
                </button>
            )}
        </div>
    );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Landing page explainer video, self-hosted from public/peerify. The file names carry a version
// (-v2): a new cut gets a new name, so no browser or proxy keeps serving an old one from cache.
// The -v1 files stay in public/peerify for now, for pages still open or cached on the old cut.
// Captions are burned into the picture, so there is no <track>. preload="none": nothing is
// downloaded until the visitor presses play. Styled by peerify-landing-page.css.
export const EXPLAINER_VIDEO_SRC = "/peerify/peerify-explainer-v2.mp4";
export const EXPLAINER_POSTER_SRC = "/peerify/peerify-explainer-poster-v2.jpg";

type WebkitVideo = HTMLVideoElement & { webkitDisplayingFullscreen?: boolean; webkitExitFullscreen?: () => void };
type WebkitDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };

// Leave fullscreen, so the end buttons can be seen. Standard API first, then older desktop Safari,
// then iPhone Safari (which plays the <video> itself in its own fullscreen player). Where none of
// this exists, or the browser refuses, nothing happens and nothing is logged.
function leaveFullscreen(video: HTMLVideoElement | null) {
    try {
        const doc = document as WebkitDocument;
        if (doc.fullscreenElement && doc.exitFullscreen) {
            doc.exitFullscreen().catch(() => {});
        } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
            doc.webkitExitFullscreen();
        }
        const webkitVideo = video as WebkitVideo | null;
        if (webkitVideo?.webkitDisplayingFullscreen && webkitVideo.webkitExitFullscreen) {
            webkitVideo.webkitExitFullscreen();
        }
    } catch {
        // Not supported here: the visitor leaves fullscreen themselves.
    }
}

type Props = {
    // Where "Join for free" goes at the end: the page's own sign-up route. Left out for logged-in
    // visitors, who then only get "Watch again".
    signUpHref?: string;
};

export default function PeerifyExplainerVideo({ signUpHref }: Props) {
    const videoRef = useRef<HTMLVideoElement>(null);
    // Set by our button, and stays true. Until then the native controls are hidden, so the poster
    // shows only our button (no second play button, and none drawn by iPhone Safari under ours).
    const [started, setStarted] = useState(false);
    // The video has played to the end: the end buttons show, and the native controls step aside so
    // the two don't overlap. The last picture stays: nothing here calls load() or changes src, which
    // would bring the poster back.
    const [ended, setEnded] = useState(false);
    // Set by "Watch again": once the controls are back, focus goes to the player (see below).
    const focusAfterReplay = useRef(false);

    const handlePlayClick = () => {
        // started and play() in the same click handler, so iPhones count it as the visitor's own
        // action and allow sound. If play() fails, started is already true: the native controls
        // show, and the visitor can start it from there.
        setStarted(true);
        videoRef.current?.play().catch((error) => console.error("Explainer video could not start", error));
    };

    const handleEnded = () => {
        setEnded(true);
        leaveFullscreen(videoRef.current);
    };

    const handleWatchAgain = () => {
        const video = videoRef.current;
        setEnded(false);
        if (!video) return;
        video.currentTime = 0;
        video.play().catch((error) => console.error("Explainer video could not restart", error));
        focusAfterReplay.current = true;
    };

    // The button is gone and the controls are in: keep keyboard focus on the player (Space then
    // pauses). Only after the controls appear, because a <video> without them can't take focus.
    // preventScroll: a plain focus() can scroll the page by itself.
    useEffect(() => {
        if (started) videoRef.current?.focus({ preventScroll: true });
    }, [started]);

    // "Watch again" was pressed and has gone: keep focus on the player instead of losing it to the
    // page. After the render that brings the controls back, for the same reason as above.
    useEffect(() => {
        if (ended || !focusAfterReplay.current) return;
        focusAfterReplay.current = false;
        videoRef.current?.focus({ preventScroll: true });
    }, [ended]);

    return (
        <div className={"videoPlayer"}>
            <div className={"videoFrame"}>
                <video
                    ref={videoRef}
                    className={"videoEl"}
                    src={EXPLAINER_VIDEO_SRC}
                    poster={EXPLAINER_POSTER_SRC}
                    controls={started && !ended}
                    playsInline
                    preload="none"
                    aria-label="Peerify explainer video, 1 minute 45 seconds, with captions"
                    // Playback started some other way (a media key, say): hand over to the native
                    // controls. Playing again also takes the end buttons away.
                    onPlay={() => {
                        setStarted(true);
                        setEnded(false);
                    }}
                    // Moved back from the end: the end buttons go.
                    onSeeking={() => setEnded(false)}
                    onEnded={handleEnded}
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
            {/* Over the bottom of the picture on wide screens, under the video on narrow ones
                (peerify-landing-page.css). Focus is not moved here: the visitor tabs to them. */}
            {ended && (
                <div className={"videoEnd"}>
                    {signUpHref && (
                        <Link href={signUpHref} className={"videoEndJoin"}>
                            Join for free
                        </Link>
                    )}
                    <button type="button" className={"videoEndReplay"} onClick={handleWatchAgain}>
                        Watch again
                    </button>
                </div>
            )}
        </div>
    );
}

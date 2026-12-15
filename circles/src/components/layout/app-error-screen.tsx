"use client";

// What a crash shows instead of Next.js's white "Application error" page (offline crash, Tim's
// iPhone, 2026-12-15): used by app/error.tsx (a crash inside a page) and app/global-error.tsx (a
// crash in the shared layout, where the Noticeboard's post window lives). No error text or stack is
// shown to people; the error goes to the browser console only.

import { useEffect, useState } from "react";

export const APP_ERROR_OFFLINE_TITLE = "You seem to be offline.";
export const APP_ERROR_TITLE = "Something went wrong.";
export const APP_ERROR_MESSAGE = "You seem to be offline, or something went wrong. Try again.";
export const APP_ERROR_OFFLINE_MESSAGE = "Check your connection, then try again.";

type AppErrorScreenProps = {
    error: Error & { digest?: string };
    reset: () => void;
};

export function AppErrorScreen({ error, reset }: AppErrorScreenProps) {
    // Read after mounting: the server has no navigator. Starts as "unknown" (the general wording).
    const [offline, setOffline] = useState(false);

    useEffect(() => {
        console.error("Page error:", error);
    }, [error]);

    useEffect(() => {
        const update = () => setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
        update();
        window.addEventListener("online", update);
        window.addEventListener("offline", update);
        return () => {
            window.removeEventListener("online", update);
            window.removeEventListener("offline", update);
        };
    }, []);

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7f2ea] px-6 text-center">
            <div className="w-full max-w-md rounded-xl border border-[#e3d5c2] bg-[#faf6ef] px-8 py-10 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#e8720c]">Peerify</p>
                <h1 className="mt-4 text-3xl font-semibold text-[#181512]">
                    {offline ? APP_ERROR_OFFLINE_TITLE : APP_ERROR_TITLE}
                </h1>
                <p className="mt-4 text-[#6b5f52]">{offline ? APP_ERROR_OFFLINE_MESSAGE : APP_ERROR_MESSAGE}</p>
                <div className="mt-8 flex flex-col items-center gap-3">
                    <button
                        type="button"
                        onClick={() => reset()}
                        className="rounded-full bg-[#e8720c] px-6 py-3 text-sm font-semibold text-[#181512] hover:bg-[#ff8c2a]"
                    >
                        Try again
                    </button>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="text-sm text-[#6b5f52] underline underline-offset-4 hover:text-[#181512]"
                    >
                        Reload page
                    </button>
                </div>
            </div>
        </div>
    );
}

"use client";

// A crash in the root layout itself (the navigation, the Noticeboard's post window and the other
// parts every page shares): it replaces the whole page, so it draws its own <html> and <body>, as
// Next.js requires. Same screen as app/error.tsx (AppErrorScreen).

import "@app/globals.css";
import { AppErrorScreen } from "@/components/layout/app-error-screen";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <html lang="en">
            <body>
                <AppErrorScreen error={error} reset={reset} />
            </body>
        </html>
    );
}

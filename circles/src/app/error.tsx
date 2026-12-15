"use client";

// A crash inside a page: the Peerify error screen instead of a white page, with the top bar and
// menu kept (see AppErrorScreen). Segments with their own error.tsx (onboarding) keep theirs.

import { AppErrorScreen } from "@/components/layout/app-error-screen";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return <AppErrorScreen error={error} reset={reset} />;
}

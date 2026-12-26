// Calls onReturn when the person comes back to the page: the window gets focus or the tab becomes
// visible again (event host, 2026-12-26: a manager waiting for an invited person's answer). No timer
// and no polling: nothing runs while they're away. Focus and visibility often fire together, so at most
// one call per gapMs; none while isBusy() (an action of theirs is still running). Returns the cleanup.

type Listenable = Pick<EventTarget, "addEventListener" | "removeEventListener">;

export const listenForReturn = (
    win: Listenable,
    doc: Listenable & { visibilityState: string },
    onReturn: () => void,
    options: { gapMs?: number; isBusy?: () => boolean; now?: () => number } = {},
): (() => void) => {
    const gapMs = options.gapMs ?? 3000;
    const now = options.now ?? Date.now;
    let last = -Infinity;
    const handle = () => {
        if (doc.visibilityState !== "visible" || options.isBusy?.()) return;
        const at = now();
        if (at - last < gapMs) return;
        last = at;
        onReturn();
    };
    win.addEventListener("focus", handle);
    doc.addEventListener("visibilitychange", handle);
    return () => {
        win.removeEventListener("focus", handle);
        doc.removeEventListener("visibilitychange", handle);
    };
};

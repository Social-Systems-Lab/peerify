// A server action called from the browser rejects when it can't reach the server (offline, a deploy in
// between). Event host controls (2026-12-26) show a message instead of letting that crash the page.

export const UNREACHABLE_MESSAGE = "Couldn't reach Peerify. Check your connection and try again.";

export const callOrFallback = async <T>(action: () => Promise<T>, fallback: T): Promise<T> => {
    try {
        return await action();
    } catch (error) {
        console.error("Server action failed:", error);
        return fallback;
    }
};

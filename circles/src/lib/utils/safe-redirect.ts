// Where a ?redirectTo= may send someone after logging in or signing up (Tim, 2026-11-15). Only a
// path on this site: a single leading "/". Not a full URL ("https://elsewhere"), not
// protocol-relative ("//elsewhere", or "/\elsewhere", which browsers read the same way), not
// "javascript:", and nothing with spaces or control characters (browsers drop tabs and newlines, so
// "/\t/elsewhere" would become "//elsewhere"). Anything else gives the fallback, the normal start
// page.

const LOCAL_BASE = "https://peerify.invalid";

export const isSafeRedirectPath = (value: unknown): value is string => {
    if (typeof value !== "string" || value.length === 0) return false;
    if (value[0] !== "/" || value[1] === "/" || value[1] === "\\") return false;
    // Whitespace, control characters and backslashes have no place in our own paths.
    if (/[\s\u0000-\u001f\u007f\\]/.test(value)) return false;
    try {
        return new URL(value, LOCAL_BASE).origin === LOCAL_BASE;
    } catch {
        return false;
    }
};

export const safeRedirectPath = (value: string | null | undefined, fallback: string): string =>
    isSafeRedirectPath(value) ? value : fallback;

// Where a password login goes (F21, Tim 2026-12-01): the requested page when there is a safe one,
// otherwise the person's profile home. "/" (the landing page) counts as no request: the header's
// "Log in" button used to send it whenever the page had no redirectTo of its own.
export const getPostLoginPath = (redirectTo: string | null | undefined, handle: string | null | undefined): string => {
    const home = handle ? `/circles/${handle}/home` : "/";
    if (redirectTo === "/") return home;
    return safeRedirectPath(redirectTo, home);
};

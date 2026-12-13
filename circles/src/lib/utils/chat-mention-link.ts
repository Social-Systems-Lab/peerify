// Chat @mentions link by the account's id, not its handle (Tim, 2026-12-13). A handle is freed when
// an account is deleted and can be taken by someone new, so "[Name](/circles/<handle>)" in an old
// message could point at another person; an id is never reused. New mentions are stored as
// "[Name](/circles/<id>)", the same markup posts and comments use, and open through
// /api/profile-link/<id>, which goes to the profile at its current handle. Older mentions stored the
// handle and keep linking to /circles/<handle> as before. Handles are at most 20 characters
// (handleSchema), so a 24-character id can never be mistaken for one.

export const PROFILE_ID_PATTERN = /^[0-9a-f]{24}$/i;

type MentionCandidate = { _id?: unknown; handle?: string; did?: string };

/** What a new chat mention stores after /circles/: the id; the handle only if there is no id. */
export const chatMentionTarget = (candidate: MentionCandidate): string | undefined => {
    const id = candidate?._id ? String(candidate._id) : "";
    if (PROFILE_ID_PATTERN.test(id)) return id;
    return candidate?.handle || undefined;
};

/** The link a stored chat mention opens: by id through /api/profile-link, or the old handle link. */
export const chatMentionHref = (href: string | undefined): string | undefined => {
    const match = href ? /^\/circles\/([^/?#]+)$/.exec(href) : null;
    return match && PROFILE_ID_PATTERN.test(match[1]) ? `/api/profile-link/${match[1]}` : href;
};

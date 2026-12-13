// Peerify: a link to a song's comments with one comment in view (2026-12-13), e.g. from the bell when
// the artist replied to or reacted to your comment: /circles/<artist>/music?track=<id>&comment=<id>.
// The Music page reads it back with readSongCommentTarget and opens that song's comments.

const OBJECT_ID = /^[0-9a-f]{24}$/i;

export const getSongCommentPath = (artistHandle: string, trackId: string, commentId?: string): string => {
    const params = new URLSearchParams({ track: trackId });
    if (commentId) params.set("comment", commentId);
    return `/circles/${encodeURIComponent(artistHandle)}/music?${params.toString()}`;
};

type SearchParams = Record<string, string | string[] | undefined> | undefined;

const single = (value: string | string[] | undefined): string | undefined =>
    typeof value === "string" && OBJECT_ID.test(value) ? value : undefined;

/** The song (and comment) a link points at; anything that isn't an id is ignored. */
export const readSongCommentTarget = (searchParams: SearchParams): { trackId?: string; commentId?: string } => {
    const trackId = single(searchParams?.track);
    return trackId ? { trackId, commentId: single(searchParams?.comment) } : {};
};

// Whose posts are listed and can be opened (BACKLOG 92, 2026-12-16): one rule for the feed list
// queries (getPosts, getPostsFromMultipleFeeds) and the single-post check (canUserViewPost), so the
// two can't drift apart again. A post is shown only if its author is verified, a member, a band
// (a Peerify managed identity, which only a verified admin can post as), or the viewer.
// Until 16 Dec 2026 canUserViewPost lacked the band clause that the lists got on 2026-07-20
// (b5b108d1): band posts showed on the Noticeboard but their own page said "Access denied".
// The author's own access rules (userGroups, the module permission) are checked separately.

type PostAuthor = {
    did?: string;
    isVerified?: boolean;
    isMember?: boolean;
    metadata?: { peerify?: { managedIdentity?: unknown } } | Record<string, any>;
};

// For a post's author record, as canUserViewPost loads it. No author (the profile is gone): false.
export const isListedPostAuthor = (
    author: PostAuthor | null | undefined,
    postCreatedBy: string | undefined,
    viewerDid: string | undefined,
): boolean => {
    if (!author) return false;
    if (author.isVerified === true || author.isMember === true) return true;
    if ((author.metadata as any)?.peerify?.managedIdentity === true) return true;
    return !!viewerDid && postCreatedBy === viewerDid;
};

// The same rule as a $match on a pipeline that has looked the author up as "authorDetails".
export const listedPostAuthorMatch = (viewerDid: string | undefined) => ({
    $or: [
        { "authorDetails.isVerified": true },
        { "authorDetails.isMember": true },
        { "authorDetails.metadata.peerify.managedIdentity": true },
        // Only for a signed-in viewer: { createdBy: undefined } would match posts with no author field.
        ...(viewerDid ? [{ createdBy: viewerDid }] : []),
    ],
});

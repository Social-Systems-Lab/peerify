// Run: IS_BUILD=true bun test "src/app/circles/[handle]/post/[postId]/post-page-band-author.test.ts"
// BACKLOG 92 (2026-12-16): posts made while acting as a band showed on the Noticeboard and in the
// laptop popup, but their own page (/circles/<handle>/post/<id>, what a phone tap and shared links
// open) said "Access denied", even to the band's admins. canUserViewPost accepted an author only if
// verified, a member or the viewer; band identities are none of these. The lists have accepted bands
// since 2026-07-20. Now one rule (post-author-rule.ts) serves both. The same check gates shared-post
// previews and @mention bells. The database is in-memory fakes; session and module permission stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";
import { matchesFilter } from "@/lib/testing/fake-collection";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async () => true, // the module permission isn't what's tested here
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
class Redirected extends Error {
    constructor(readonly url: string) {
        super(`redirect ${url}`);
    }
}
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    redirect: (url: string) => {
        throw new Redirected(url);
    },
    notFound: () => {
        throw new Error("notFound");
    },
}));

const { default: SinglePostPage } = await import("./page");
const { canUserViewPost, getShareablePostPreview } = await import("@/lib/data/feed");
const { notifyPostMentions, notifyCommentMentions } = await import("@/lib/data/notifications");
const { isListedPostAuthor, listedPostAuthorMatch } = await import("@/lib/data/post-author-rule");

// tim-solo: the band's profile is also the identity its admins post as.
const BAND_CIRCLE = "64f600000000000000000001";
const BAND_DID = "did:test:band";
const FEED = "64f6000000000000000000f1";
const ADMIN = "did:test:admin"; // verified, admin of the band
const FOLLOWER = "did:test:follower"; // verified, follows the band, not an admin
const OTHER = "did:test:other"; // verified, no tie to the band
const UNVERIFIED = "did:test:unverified"; // a personal account with an incomplete profile
const GONE = "did:test:gone"; // a deleted account: no record left

const BAND_PUBLIC = "64f6000000000000000000a1";
const BAND_ADMINS_ONLY = "64f6000000000000000000a2";
const UNVERIFIED_POST = "64f6000000000000000000a3";
const GONE_POST = "64f6000000000000000000a4";

const person = (id: string, did: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(id),
    did,
    handle: did.split(":")[2],
    name: did.split(":")[2],
    circleType: "user",
    ...extra,
});
const AUTHORS: Record<string, Record<string, unknown> | null> = {
    band: {
        _id: new ObjectId(BAND_CIRCLE),
        did: BAND_DID,
        handle: "tim-solo",
        name: "Tim Solo",
        circleType: "circle",
        publishStatus: "published",
        metadata: { peerify: { managedIdentity: true, identityType: "artist" } },
    },
    verified: person("64f6000000000000000000b1", ADMIN, { isVerified: true }),
    member: person("64f6000000000000000000b2", "did:test:member", { isMember: true }),
    unverified: person("64f6000000000000000000b3", UNVERIFIED),
    gone: null,
};
const post = (id: string, createdBy: string, userGroups: string[]) => ({
    _id: new ObjectId(id),
    feedId: FEED,
    createdBy,
    createdAt: new Date("2026-12-13T10:00:00Z"),
    content: `post ${id}`,
    postType: "post",
    userGroups,
    comments: 0,
    reactions: {},
});

beforeEach(() => {
    sessionDid = undefined;
    fakeDb.reset({
        Circles: [
            AUTHORS.band!,
            AUTHORS.verified!,
            AUTHORS.member!,
            AUTHORS.unverified!,
            person("64f6000000000000000000b4", FOLLOWER, { isVerified: true }),
            person("64f6000000000000000000b5", OTHER, { isVerified: true }),
        ],
        Feeds: [{ _id: new ObjectId(FEED), circleId: BAND_CIRCLE, handle: "default", name: "Noticeboard" }],
        Posts: [
            post(BAND_PUBLIC, BAND_DID, ["everyone"]),
            post(BAND_ADMINS_ONLY, BAND_DID, ["admins"]),
            post(UNVERIFIED_POST, UNVERIFIED, ["everyone"]),
            post(GONE_POST, GONE, ["everyone"]),
        ],
        Members: [
            { userDid: ADMIN, circleId: BAND_CIRCLE, userGroups: ["admins", "moderators", "members"] },
            { userDid: FOLLOWER, circleId: BAND_CIRCLE, userGroups: ["members"] },
        ],
        Comments: [],
    });
});

const openPostPage = async (postId: string, viewer: string | undefined) => {
    sessionDid = viewer;
    try {
        await SinglePostPage({ params: Promise.resolve({ handle: "tim-solo", postId }) });
        return "rendered";
    } catch (error) {
        if (error instanceof Redirected) return error.url.includes("access-denied") ? "access denied" : error.url;
        throw error;
    }
};
const storedPost = async (id: string) => {
    const doc = await (fakeDb.module as any).Posts.findOne({ _id: new ObjectId(id) });
    return { ...doc, _id: id } as any;
};

describe("a band's public post", () => {
    test("opens on its own page for the band's admin, another person and a signed-out visitor", async () => {
        for (const viewer of [ADMIN, OTHER, undefined]) {
            expect({ viewer, page: await openPostPage(BAND_PUBLIC, viewer) }).toEqual({ viewer, page: "rendered" });
        }
    });

    test("its shared-post preview is there", async () => {
        expect((await getShareablePostPreview(BAND_PUBLIC, OTHER))?.content).toBe(`post ${BAND_PUBLIC}`);
        expect((await getShareablePostPreview(BAND_PUBLIC, undefined))?.content).toBe(`post ${BAND_PUBLIC}`);
    });
});

describe("a band's post for admins only", () => {
    test("the band's admin can open it", async () => {
        expect(await openPostPage(BAND_ADMINS_ONLY, ADMIN)).toBe("rendered");
    });

    test("a follower who isn't an admin, another person and a signed-out visitor are refused", async () => {
        for (const viewer of [FOLLOWER, OTHER, undefined]) {
            expect({ viewer, page: await openPostPage(BAND_ADMINS_ONLY, viewer) }).toEqual({
                viewer,
                page: "access denied",
            });
        }
        expect(await getShareablePostPreview(BAND_ADMINS_ONLY, FOLLOWER)).toBeNull();
    });
});

describe("the spam check is kept", () => {
    test("a post by an unverified personal account: refused for others, allowed for its author", async () => {
        expect(await openPostPage(UNVERIFIED_POST, OTHER)).toBe("access denied");
        expect(await openPostPage(UNVERIFIED_POST, undefined)).toBe("access denied");
        expect(await canUserViewPost(await storedPost(UNVERIFIED_POST), UNVERIFIED)).toBe(true);
    });

    test("a post whose author is gone is refused", async () => {
        for (const viewer of [ADMIN, OTHER, undefined]) {
            expect(await canUserViewPost(await storedPost(GONE_POST), viewer)).toBe(false);
        }
    });
});

describe("the list and the page agree", () => {
    // The list looks the author up as authorDetails and drops a post without one ($unwind).
    const listShows = (author: Record<string, unknown> | null, createdBy: string, viewer: string | undefined) =>
        author !== null && matchesFilter({ createdBy, authorDetails: author }, listedPostAuthorMatch(viewer));

    test("for every kind of author and viewer", () => {
        for (const [kind, author] of Object.entries(AUTHORS)) {
            const createdBy = (author?.did as string) ?? GONE;
            for (const viewer of [ADMIN, OTHER, UNVERIFIED, createdBy, undefined]) {
                const list = listShows(author, createdBy, viewer);
                const page = isListedPostAuthor(author as any, createdBy, viewer);
                expect({ kind, viewer, list }).toEqual({ kind, viewer, list: page });
            }
        }
    });

    test("bands, verified and member authors are shown to everyone; the others only to themselves", () => {
        expect(isListedPostAuthor(AUTHORS.band as any, BAND_DID, undefined)).toBe(true);
        expect(isListedPostAuthor(AUTHORS.verified as any, ADMIN, undefined)).toBe(true);
        expect(isListedPostAuthor(AUTHORS.member as any, "did:test:member", undefined)).toBe(true);
        expect(isListedPostAuthor(AUTHORS.unverified as any, UNVERIFIED, OTHER)).toBe(false);
        expect(isListedPostAuthor(AUTHORS.unverified as any, UNVERIFIED, UNVERIFIED)).toBe(true);
        expect(isListedPostAuthor(null, GONE, GONE)).toBe(false);
    });

    test("signed out, the list's rule has no 'createdBy' clause (it would match posts with no author field)", () => {
        const signedOut = listedPostAuthorMatch(undefined).$or;
        expect(signedOut.some((clause) => "createdBy" in clause)).toBe(false);
        expect(listedPostAuthorMatch(ADMIN).$or.some((clause) => (clause as any).createdBy === ADMIN)).toBe(true);
    });
});

describe("@mention bells in band posts", () => {
    const bellsFor = () => fakeDb.col("Notifications").docs.map((d) => d.userId);
    const bandAuthor = { did: BAND_DID, name: "Tim Solo" } as any;

    test("a mention in a band's public post: the mentioned person gets a bell", async () => {
        await notifyPostMentions(await storedPost(BAND_PUBLIC), bandAuthor, [{ did: OTHER } as any]);
        expect(bellsFor()).toEqual([OTHER]);
    });

    test("a mention in a band's admins-only post: only someone who can see it gets a bell", async () => {
        await notifyPostMentions(await storedPost(BAND_ADMINS_ONLY), bandAuthor, [
            { did: FOLLOWER } as any,
            { did: ADMIN } as any,
        ]);
        expect(bellsFor()).toEqual([ADMIN]);
    });

    test("a mention in a comment on a band's post: the mentioned person gets a bell", async () => {
        const comment = { _id: "64f6000000000000000000c1", postId: BAND_PUBLIC, createdBy: FOLLOWER, content: "hi" };
        const commenter = { did: FOLLOWER, name: "follower" } as any;
        await notifyCommentMentions(comment as any, await storedPost(BAND_PUBLIC), commenter, [{ did: OTHER } as any]);
        expect(bellsFor()).toEqual([OTHER]);
    });
});

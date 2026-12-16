// \feeds\actions.ts - server actions for feed related operations
"use server";

import {
    createPost,
    createComment,
    likeContent,
    unlikeContent,
    getReactions,
    checkIfLiked,
    getFeed,
    getFeedByHandle,
    updatePost,
    getPost,
    deletePost,
    pinPost,
    getComment,
    getAllComments,
    getPosts,
    updateComment,
    deleteComment,
    extractMentions,
    getPostsWithMetrics,
    getPostsFromMultipleFeeds,
    getAccessibleFeedIdsForUser,
    getPostsFromMultipleFeedsWithMetrics,
    getPublicFeeds,
    getPublicUserFeed, // Added getPublicUserFeed
    createFeed,
    createDefaultFeed,
    createCommunityFeed,
    createCrewFeed,
    getShareablePostPreview,
    getInternalPreviewForViewer,
} from "@/lib/data/feed";
import { saveFile, isFile } from "@/lib/data/storage";
import { resolveActingAuthor, canActAsAuthor } from "@/lib/data/acting-identity";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import {
    features,
    getPostCreateFeature,
    getPostModerateFeature,
    getPostViewFeature,
    getPostCommentFeature,
    getFeedViewFeature,
} from "@/lib/data/constants";
import { sdgs } from "@/lib/data/sdgs";
import {
    Media,
    ProposalDisplay,
    IssueDisplay,
    FundingAskDisplay,
    Post,
    postSchema,
    Comment,
    commentSchema,
    Circle,
    PostDisplay,
    CommentDisplay,
    SortingOptions,
    Feed,
    FileInfo, // Added FileInfo
} from "@/models/models";
import { revalidatePath } from "next/cache";
import { getCircleById, getCirclePath } from "@/lib/data/circle";
import { getPreviewFromContent } from "link-preview-js";
import { safeFetchHtml } from "@/lib/net/safe-fetch";
import { getUserByDid, getUserById, getUserPrivate, getVerificationStatus } from "@/lib/data/user";
import { redirect } from "next/navigation";
import {
    notifyPostComment,
    notifyCommentReply,
    notifyCommentLike,
    notifyPostLike,
    notifyPostMentions,
    notifyCommentMentions,
} from "@/lib/data/notifications";
import { ensureModuleIsEnabledOnCircle } from "@/lib/data/circle"; // Added
import {
    canPerformRestrictedAction,
    getRestrictedActionMessage,
    isVerifiedUser,
    UNVERIFIED_PROFILE_EXPLAINER,
} from "@/lib/auth/verification";
import { searchMentionableUsersForUserDid, validateMentionPermissions } from "@/lib/data/chat";

// Page size for the feed actions below. Clamped because limit/skip come straight from the client:
// one request must not pull a whole feed, and a tab loaded before these actions dropped their
// userDid parameter still sends a DID in the first slot (shifting every argument) — it gets a
// bounded, possibly odd page instead of an error until it reloads.
const MAX_FEED_PAGE_SIZE = 50;
const DEFAULT_FEED_PAGE_SIZE = 20;
const toFeedPage = (limit: unknown, skip: unknown): { limit: number; skip: number } => ({
    limit:
        typeof limit === "number" && Number.isFinite(limit)
            ? Math.min(Math.max(Math.floor(limit), 1), MAX_FEED_PAGE_SIZE)
            : DEFAULT_FEED_PAGE_SIZE,
    skip: typeof skip === "number" && Number.isFinite(skip) ? Math.max(Math.floor(skip), 0) : 0,
});

// Global posts: posts from all public feeds. The viewer is always the session user (logged out =
// public-only view); it used to be a client-supplied userDid, so anyone could read another
// user's view — their members-only posts, and every exact location when that DID was an admin's.
export async function getGlobalPostsAction(
    limit: number,
    skip: number,
    sortingOptions?: SortingOptions,
    sdgHandles?: string[],
): Promise<PostDisplay[]> {
    const userDid = await getAuthenticatedUserDid();
    const page = toFeedPage(limit, skip);

    // Get all public feeds
    const publicFeeds = await getPublicFeeds();
    if (publicFeeds.length === 0) return [];

    // Map the public feeds to their IDs
    const publicFeedIds = publicFeeds.map((feed) => feed._id.toString());

    // Use your existing function to get posts across multiple feeds with metrics
    if (userDid) {
        return getPostsFromMultipleFeedsWithMetrics(
            publicFeedIds,
            userDid,
            page.limit,
            page.skip,
            sortingOptions,
            sdgHandles,
        );
    }
    return getPostsFromMultipleFeeds(publicFeedIds, undefined, page.limit, page.skip, sortingOptions, sdgHandles);
}

// The session user's "following" feed; see getGlobalPostsAction for why the viewer isn't a parameter.
export async function getAggregatePostsAction(
    limit: number,
    skip: number,
    sortingOptions?: SortingOptions,
    sdgHandles?: string[],
    circleHandle?: string,
    postType?: string,
): Promise<PostDisplay[]> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return getGlobalPostsAction(limit, skip, sortingOptions, sdgHandles);
    }
    const page = toFeedPage(limit, skip);

    const accessibleFeeds = await getAccessibleFeedIdsForUser(userDid, circleHandle);

    if (accessibleFeeds.length === 0) {
        return [];
    }

    // Get posts from all accessible feeds
    const posts = await getPostsFromMultipleFeedsWithMetrics(
        accessibleFeeds,
        userDid,
        page.limit,
        page.skip,
        sortingOptions,
        sdgHandles,
        postType,
    );
    return posts;
}

// --- Add Link Preview Action ---
// Define a more specific type for the expected preview data
type ExpectedPreview = {
    url: string;
    title?: string;
    description?: string;
    image?: string; // We'll extract the first image
    mediaType?: string;
    contentType?: string;
    favicons?: string[];
};

// Same result for every failure (logged out, blocked target, timeout, oversized, non-HTML, no
// metadata), so the response can't be used to learn what the server can reach.
const NO_LINK_PREVIEW = { success: false, error: "No preview available." } as const;

export async function getLinkPreviewAction(url: string): Promise<{
    success: boolean;
    preview?: ExpectedPreview; // Use the refined type
    error?: string;
}> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid || typeof url !== "string") return NO_LINK_PREVIEW;

        // Our own SSRF-checked fetch (see safe-fetch.ts); link-preview-js only parses the HTML.
        const page = await safeFetchHtml(url, {
            headers: {
                "User-Agent": "KamooniBot/1.0 (+https://kamooni.org/bot)", // Identify the bot
                "Accept-Language": "en-US,en;q=0.9", // Prefer English content
            },
        });
        if (!page) return NO_LINK_PREVIEW;

        // Cast to 'any' to bypass strict type checking for this library
        const previewData: any = await getPreviewFromContent({
            url: page.url,
            status: page.status,
            headers: page.headers,
            data: page.body,
        });

        // Check if previewData is valid and has a URL
        if (!previewData?.url) return NO_LINK_PREVIEW;

        let image = previewData.images?.[0]; // Take the first image

        // Ensure image URL is absolute
        if (image && !image.startsWith("http")) {
            try {
                image = new URL(image, previewData.url).toString();
            } catch {
                image = undefined; // Remove invalid relative image
            }
        }

        // Construct the result object safely checking each property
        const resultPreview: ExpectedPreview = {
            url: previewData.url,
            title: typeof previewData.title === "string" ? previewData.title : undefined,
            description: typeof previewData.description === "string" ? previewData.description : undefined,
            image: image, // Use the potentially resolved absolute image URL
            mediaType: typeof previewData.mediaType === "string" ? previewData.mediaType : undefined,
            contentType: typeof previewData.contentType === "string" ? previewData.contentType : undefined,
            favicons: Array.isArray(previewData.favicons) ? previewData.favicons : undefined,
        };

        // Ensure at least one core piece of metadata exists besides the URL
        if (resultPreview.title || resultPreview.description || resultPreview.image) {
            return { success: true, preview: resultPreview };
        }
        return NO_LINK_PREVIEW;
    } catch {
        return NO_LINK_PREVIEW;
    }
}
// --- End Link Preview Action ---

// --- Internal Link Preview Action ---

export type InternalLinkPreviewResult =
    | { type: "circle"; data: Circle }
    | { type: "post"; data: PostDisplay }
    | { type: "proposal"; data: ProposalDisplay }
    | { type: "issue"; data: IssueDisplay }
    | { type: "funding"; data: FundingAskDisplay }
    | { error: string }; // For not found, unauthorized, or other errors

export async function getInternalLinkPreviewData(url: string): Promise<InternalLinkPreviewResult> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { error: "Unauthorized" };
    }

    try {
        const parsedUrl = new URL(url, "http://dummybase"); // Use a dummy base for relative URLs
        const pathname = parsedUrl.pathname;

        // Regex patterns for internal links
        const postRegex = /^\/circles\/([a-zA-Z0-9\-]+)\/post\/([a-zA-Z0-9]+)$/;
        const proposalRegex = /^\/circles\/([a-zA-Z0-9\-]+)\/proposals\/([a-zA-Z0-9]+)$/;
        const issueRegex = /^\/circles\/([a-zA-Z0-9\-]+)\/issues\/([a-zA-Z0-9]+)$/;
        const fundingRegex = /^\/circles\/([a-zA-Z0-9\-]+)\/funding\/([a-zA-Z0-9]+)$/;
        const circleRegex = /^\/circles\/([a-zA-Z0-9\-]+)(?:\/.*)?$/; // Matches base circle URL and subpaths

        const postMatch = pathname.match(postRegex);
        const proposalMatch = pathname.match(proposalRegex);
        const issueMatch = pathname.match(issueRegex);
        const fundingMatch = pathname.match(fundingRegex);
        const circleMatch = pathname.match(circleRegex);

        // Every target goes through the feed's preview gate (getInternalPreviewForViewer): the
        // viewer must be allowed to see it under the target's own rules (its own circle, not the
        // one in the URL), and only the fields the preview cards render come back.
        const preview = async (type: "circle" | "post" | "proposal" | "issue" | "funding", id: string) => {
            const data = await getInternalPreviewForViewer(type, id, userDid);
            return data ? ({ type, data } as InternalLinkPreviewResult) : { error: "Not found" };
        };

        if (postMatch) {
            return preview("post", postMatch[2]);
        } else if (proposalMatch) {
            return preview("proposal", proposalMatch[2]);
        } else if (issueMatch) {
            return preview("issue", issueMatch[2]);
        } else if (fundingMatch) {
            return preview("funding", fundingMatch[2]);
        } else if (circleMatch) {
            return preview("circle", circleMatch[1]);
        } else {
            return { error: "Invalid internal link" };
        }
    } catch (error: any) {
        console.error("Error fetching internal link preview data:", url, error);
        return { error: "Failed to fetch preview data" };
    }
}
// --- End Internal Link Preview Action ---

export async function getPostsAction(
    feedId: string,
    circleId: string,
    limit: number,
    skip: number,
    sortingOptions?: SortingOptions,
    sdgHandles?: string[],
    postType?: string,
): Promise<PostDisplay[]> {
    let userDid = await getAuthenticatedUserDid();
    const feed = await getFeed(feedId);
    if (!feed) {
        redirect("/not-found");
    }

    // The feed's own circle, never the circleId the client sends: with another circle's id, a
    // restricted feed's posts could be read (leak round 3, M8). circleId stays for older callers.
    const authorized = await isAuthorized(userDid, feed.circleId, getFeedViewFeature(feed.handle));
    if (!authorized) {
        redirect("/unauthorized");
    }

    // get posts for feed
    // getPostsWithMetrics defaults to postType "post"/undefined-only when
    // postType isn't passed (see getPosts' matchStage) — Community posts have
    // postType: "community", so this call must pass it through explicitly or
    // Community's feed would silently return zero posts despite the feedId
    // being correct. Feed callers (Noticeboard) omit this and are unaffected.
    const posts = await getPostsWithMetrics(feedId, userDid, limit, skip, sortingOptions, sdgHandles, postType);
    return posts;
}

export async function createPostAction(
    formData: FormData,
): Promise<{ success: boolean; message?: string; post?: Post }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to create a post" };
    }
    const currentUser = await getUserPrivate(userDid);
    if (!canPerformRestrictedAction(currentUser)) {
        return { success: false, message: getRestrictedActionMessage("create posts") };
    }

    try {
        const content = formData.get("content") as string;
        const title = (formData.get("title") as string) || "";
        const circleId = formData.get("circleId") as string;
        const postAsCircleId = (formData.get("postAsCircleId") as string) || undefined;
        const sharedPostId = (formData.get("sharedPostId") as string) || undefined;
        const locationStr = formData.get("location") as string;
        const postType = (formData.get("postType") as string) || undefined;
        const location = locationStr ? JSON.parse(locationStr) : undefined;

        // Get user groups from form data
        const userGroups = formData.getAll("userGroups") as string[];

        // Title is required for normal posts, but shares can be comment-only, and
        // Community/Crew posts are text-body-first per the agreed MVP field set (no title).
        if (!sharedPostId && postType !== "community" && postType !== "crew" && (!title || !title.trim())) {
            return { success: false, message: "Title is required" };
        }

        // --- Add Link Preview Data Extraction ---
        const linkPreviewUrl = formData.get("linkPreviewUrl") as string | undefined;
        const linkPreviewTitle = formData.get("linkPreviewTitle") as string | undefined;
        const linkPreviewDescription = formData.get("linkPreviewDescription") as string | undefined;
        const linkPreviewImageUrl = formData.get("linkPreviewImageUrl") as string | undefined;
        // --- End Link Preview Data Extraction ---
        // +++ Internal Link Preview Data Extraction +++
        const internalPreviewType = formData.get("internalPreviewType") as
            | "circle"
            | "post"
            | "proposal"
            | "issue"
            | "task" // Added task type
            | undefined;
        const internalPreviewId = formData.get("internalPreviewId") as string | undefined;
        const internalPreviewUrl = formData.get("internalPreviewUrl") as string | undefined;
        // +++ End Internal Link Preview Data Extraction +++
        const sdgsStr = formData.get("sdgs") as string;
        const sdgs = sdgsStr ? JSON.parse(sdgsStr) : undefined;

        const targetCircle = await getCircleById(circleId);
        if (!targetCircle) {
            return { success: false, message: "Target circle not found" };
        }

        const isOwnProfileFeed = targetCircle.circleType === "user" && targetCircle._id === currentUser._id;
        if (targetCircle.circleType === "user" && !isOwnProfileFeed) {
            return { success: false, message: "You are not authorized to create posts on this profile" };
        }

        // Community and Crew posts each live in their own lazily-created, handle-scoped feed;
        // every other postType continues to use the circle's single default feed.
        const isCommunityPost = postType === "community";
        const isCrewPost = postType === "crew";
        const feedHandle = isCommunityPost ? "community" : isCrewPost ? "crew" : "default";
        let feed = await getFeedByHandle(circleId, feedHandle); // Changed to let

        if (!feed) {
            // Create the feed lazily if it doesn't exist yet — no backfill script.
            console.log(`${feedHandle} feed not found for circle ${circleId}, creating one.`);
            feed = isCommunityPost
                ? await createCommunityFeed(circleId)
                : isCrewPost
                  ? await createCrewFeed(circleId)
                  : await createDefaultFeed(circleId);
            if (!feed) {
                return { success: false, message: `Failed to create ${feedHandle} feed for this circle` };
            }
        }

        console.log("Creating post in feed", feed._id, "for circle", circleId, "by user", userDid);

        const feedId = feed._id.toString();
        const authorized = isOwnProfileFeed
            ? true
            : await isAuthorized(userDid, circleId, getPostCreateFeature(postType as Post["postType"]));
        if (!authorized) {
            return {
                success: false,
                message: isCommunityPost
                    ? "You are not authorized to create posts in this community"
                    : "You are not authorized to create posts on the noticeboard",
            };
        }

        if (sharedPostId) {
            const shareablePost = await getShareablePostPreview(sharedPostId, userDid);
            if (!shareablePost) {
                return { success: false, message: "Original post unavailable." };
            }
        }

        // Attribute the post to whichever persona the composer says is currently active
        // (your own profile, or a managed identity you administer) — re-verified server-side,
        // never trusted blindly. Authorization to post into circleId above is still evaluated
        // against the underlying account (userDid): personas have no independent membership
        // of circles other than their own.
        const acting = await resolveActingAuthor(userDid, postAsCircleId);
        if (!acting.ok) {
            return { success: false, message: acting.message };
        }
        const { authorDid } = acting;
        // Acting as a band you may post on any Noticeboard you could post on yourself, as the band
        // (2026-12-14) — but not on your own personal profile: a band's post there would show who
        // runs it.
        if (isOwnProfileFeed && authorDid !== userDid) {
            return {
                success: false,
                message: `You're acting as ${acting.actingCircle?.name ?? "another profile"}. Switch to your own profile to post on it.`,
            };
        }

        let post: Post = {
            title: title.trim() || undefined,
            content,
            feedId,
            createdBy: authorDid,
            createdAt: new Date(),
            reactions: {},
            comments: 0,
            location,
            sharedPostId,
            userGroups: userGroups.length > 0 ? userGroups : ["everyone"], // Use provided user groups or default to everyone
            // --- Add Link Preview Fields ---
            linkPreviewUrl: linkPreviewUrl || undefined,
            linkPreviewTitle: linkPreviewTitle || undefined,
            linkPreviewDescription: linkPreviewDescription || undefined,
            linkPreviewImage: linkPreviewImageUrl ? { url: linkPreviewImageUrl } : undefined,
            // --- End Link Preview Fields ---
            // +++ Add Internal Link Preview Fields +++
            internalPreviewType: internalPreviewType || undefined,
            internalPreviewId: internalPreviewId || undefined,
            internalPreviewUrl: internalPreviewUrl || undefined,
            // +++ End Internal Link Preview Fields +++
            sdgs: sdgs || undefined,
        };

        if (postType) {
            post.postType = postType as any;
        }

        // console.log("creating post", JSON.stringify(post.location)); // Reduced logging
        await postSchema.parseAsync(post);

        // parse mentions in the comment content
        const mentions = extractMentions(post.content);
        await validateMentionPermissions(userDid, mentions);
        post.mentions = mentions;
        let newPost = await createPost(post);

        try {
            const savedMedia: Media[] = [];
            const images = formData.getAll("media") as File[];
            let imageIndex = 0;
            for (const image of images) {
                if (isFile(image)) {
                    const savedImage = await saveFile(
                        image,
                        `feeds/${feed._id}/${newPost._id}/post-image-${imageIndex}`,
                        circleId,
                        true,
                    );
                    savedMedia.push({ name: image.name, type: image.type, fileInfo: savedImage });
                }
                ++imageIndex;
            }

            if (savedMedia.length > 0) {
                newPost.media = savedMedia;
                await updatePost(newPost);
            }
        } catch (error) {
            console.log("Failed to save post media", error);
        }

        // Send notifications for mentions
        try {
            if (mentions && mentions.length > 0) {
                const user = await getUserByDid(userDid);

                // Get the Circle objects for all mentioned circles
                const mentionedCircles = await Promise.all(
                    mentions.map(async (mention) => {
                        return await getCircleById(mention.id);
                    }),
                );

                // Filter out any null results
                const validMentionedCircles = mentionedCircles.filter((circle) => circle !== null);
                if (validMentionedCircles.length > 0) {
                    await notifyPostMentions(newPost, user, validMentionedCircles);
                }
            }
        } catch (notificationError) {
            console.error("Failed to send mention notifications:", notificationError);
        }

        let circlePath = await getCirclePath({ _id: circleId } as Circle);
        revalidatePath(`${circlePath}feed`);

        // Ensure 'feed' module is enabled if posting to user's own circle
        try {
            if (isOwnProfileFeed) {
                await ensureModuleIsEnabledOnCircle(circleId, "feed", userDid);
            }
        } catch (moduleEnableError) {
            console.error("Failed to ensure feed module is enabled on user circle:", moduleEnableError);
            // Non-critical, so don't fail the post creation
        }

        return { success: true, message: "Post created successfully", post: newPost };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to create post." };
    }
}

export async function updatePostAction(
    formData: FormData,
): Promise<{ success: boolean; message?: string; post?: Post }> {
    const userDid = await getAuthenticatedUserDid();

    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit a post" };
    }

    try {
        const postId = formData.get("postId") as string;
        const content = formData.get("content") as string;
        const title = formData.get("title") as string | null;
        const circleId = formData.get("circleId") as string;
        const locationStr = formData.get("location") as string;
        const location = locationStr ? JSON.parse(locationStr) : undefined;

        // Get user groups from form data
        const userGroups = formData.getAll("userGroups") as string[];

        // --- Add Link Preview Data Extraction ---
        const linkPreviewUrl = formData.get("linkPreviewUrl") as string | undefined;
        const linkPreviewTitle = formData.get("linkPreviewTitle") as string | undefined;
        const linkPreviewDescription = formData.get("linkPreviewDescription") as string | undefined;
        const linkPreviewImageUrl = formData.get("linkPreviewImageUrl") as string | undefined;
        // --- End Link Preview Data Extraction ---
        // +++ Internal Link Preview Data Extraction +++
        const internalPreviewType = formData.get("internalPreviewType") as
            | "circle"
            | "post"
            | "proposal"
            | "issue"
            | "task" // Added task type
            | undefined;
        const internalPreviewId = formData.get("internalPreviewId") as string | undefined;
        const internalPreviewUrl = formData.get("internalPreviewUrl") as string | undefined;
        // +++ End Internal Link Preview Data Extraction +++
        const sdgsStr = formData.get("sdgs") as string;
        const sdgs = sdgsStr ? JSON.parse(sdgsStr) : undefined;

        const post = await getPost(postId);
        if (!post) {
            return { success: false, message: "Post not found" };
        }
        if (!(await canActAsAuthor(userDid, post.createdBy))) {
            return { success: false, message: "You are not authorized to edit this post" };
        }

        if ((!post.title || post.title.trim() === "") && (!title || !title.toString().trim())) {
            return { success: false, message: "Title is required" };
        }
        let feedId = post.feedId;
        const updatedPost: Partial<Post> = {
            _id: postId,
            title: title && title.toString().trim() ? title.toString().trim() : undefined,
            content,
            editedAt: new Date(),
            location,
            userGroups: userGroups.length > 0 ? userGroups : ["everyone"],
            // --- Add Link Preview Fields ---
            linkPreviewUrl: linkPreviewUrl || undefined,
            linkPreviewTitle: linkPreviewTitle || undefined,
            linkPreviewDescription: linkPreviewDescription || undefined,
            linkPreviewImage: linkPreviewImageUrl ? { url: linkPreviewImageUrl } : undefined,
            // --- End Link Preview Fields ---
            // +++ Add Internal Link Preview Fields +++
            internalPreviewType: internalPreviewType || undefined,
            internalPreviewId: internalPreviewId || undefined,
            internalPreviewUrl: internalPreviewUrl || undefined,
            // +++ End Internal Link Preview Fields +++
            sdgs: sdgs || undefined,
        };

        // console.log("Updating post", JSON.stringify(updatedPost.location)); // Reduced logging
        updatedPost.mentions = extractMentions(content);
        await validateMentionPermissions(userDid, updatedPost.mentions);
        let existingMedia: Media[] = [];
        let mediaStr = formData.getAll("existingMedia") as string[];
        if (mediaStr) {
            for (const media of mediaStr) {
                existingMedia.push(JSON.parse(media));
            }
        }
        const newMedia: Media[] = [];
        const images = formData.getAll("media") as File[];
        let imageIndex = existingMedia.length;
        for (const image of images) {
            if (isFile(image)) {
                const savedImage = await saveFile(
                    image,
                    `feeds/${feedId}/${postId}/post-image-${imageIndex}`,
                    circleId,
                    true,
                );
                newMedia.push({ name: image.name, type: image.type, fileInfo: savedImage });
                imageIndex++;
            }
        }

        updatedPost.media = [...existingMedia, ...newMedia];
        await updatePost(updatedPost);

        // Send notifications for new mentions
        try {
            if (updatedPost.mentions && updatedPost.mentions.length > 0) {
                const user = await getUserByDid(userDid);

                // Get previous mentions to avoid duplicate notifications
                const previousMentions = post.mentions?.map((m) => m.id) || [];

                // Filter to only new mentions
                const newMentions = updatedPost.mentions.filter((mention) => !previousMentions.includes(mention.id));
                if (newMentions.length > 0) {
                    // Get the Circle objects for all newly mentioned circles
                    const mentionedCircles = await Promise.all(
                        newMentions.map(async (mention) => {
                            return await getCircleById(mention.id);
                        }),
                    );

                    // Filter out any null results
                    const validMentionedCircles = mentionedCircles.filter((circle) => circle !== null);

                    if (validMentionedCircles.length > 0) {
                        // Use the existing post with updated mentions
                        const mergedPost = { ...post, ...updatedPost };
                        await notifyPostMentions(mergedPost, user, validMentionedCircles);
                    }
                }
            }
        } catch (notificationError) {
            console.error("Failed to send mention notifications:", notificationError);
        }

        let circlePath = await getCirclePath({ _id: circleId } as Circle);
        revalidatePath(`${circlePath}feed`);

        return { success: true, message: "Post updated successfully" };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to update post." };
    }
}

export async function deletePostAction(postId: string): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to delete a post" };
    }

    try {
        const post = await getPost(postId);
        if (!post) {
            return { success: false, message: "Post not found" };
        }

        const feed = await getFeed(post.feedId);
        let canModerate = false;
        if (feed) {
            canModerate = await isAuthorized(userDid, feed.circleId, getPostModerateFeature(post.postType));
        }

        // check if user can moderate feed or is creator of the post
        if (post.createdBy !== userDid && !canModerate) {
            return { success: false, message: "You are not authorized to delete this post" };
        }

        // delete post
        await deletePost(postId);

        if (feed) {
            let circlePath = await getCirclePath({ _id: feed.circleId } as Circle);
            revalidatePath(`${circlePath}feed`);
        }

        return { success: true, message: "Post deleted successfully" };
    } catch (error) {
        console.error("Error deleting post:", error);
        return { success: false, message: "An error occurred while deleting the post" };
    }
}

// Moderator-only, unlike deletePostAction which also allows the post's own author — pinning is
// a feed-curation action, not something an author does to their own post. No enforced
// single-pin-per-feed: multiple pinned posts are allowed, and ordering among them is left to
// createdAt.
export async function pinPostAction(postId: string, pinned: boolean): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to pin a post" };
    }

    try {
        const post = await getPost(postId);
        if (!post) {
            return { success: false, message: "Post not found" };
        }

        const feed = await getFeed(post.feedId);
        if (!feed) {
            return { success: false, message: "Feed not found" };
        }

        const canModerate = await isAuthorized(userDid, feed.circleId, getPostModerateFeature(post.postType));
        if (!canModerate) {
            return { success: false, message: "You are not authorized to pin this post" };
        }

        await pinPost(postId, pinned);

        let circlePath = await getCirclePath({ _id: feed.circleId } as Circle);
        revalidatePath(`${circlePath}feed`);

        return { success: true, message: pinned ? "Post pinned" : "Post unpinned" };
    } catch (error) {
        console.error("Error pinning post:", error);
        return { success: false, message: "An error occurred while pinning the post" };
    }
}

export async function createCommentAction(
    postId: string,
    parentCommentId: string | null,
    content: string,
    postAsCircleId?: string,
): Promise<{ success: boolean; message?: string; comment?: CommentDisplay }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to create a comment" };
    }

    try {
        console.log("🐞 [ACTION] Creating comment action start:", {
            postId,
            contentPreview: content.substring(0, 30),
        });

        const post = await getPost(postId);
        if (!post) {
            console.log("🐞 [ACTION] Post not found:", postId);
            return { success: false, message: "Post not found" };
        }

        // check if user is authorized to comment
        const feed = await getFeed(post.feedId);
        if (!feed) {
            console.log("🐞 [ACTION] Feed not found:", post.feedId);
            return { success: false, message: "Feed not found" };
        }

        const authorized = await isAuthorized(userDid, feed.circleId, getPostCommentFeature(post.postType));
        if (!authorized) {
            console.log("🐞 [ACTION] User not authorized:", { userDid });
            return { success: false, message: "You are not authorized to comment on this post" };
        }

        const user = await getUserByDid(userDid);
        if (!user) {
            console.log("🐞 [ACTION] User not found:", userDid);
            return { success: false, message: "User not found" };
        }

        // Attribute to whichever persona the client says is currently active — re-verified
        // server-side, never trusted blindly (see resolveActingAuthor).
        const acting = await resolveActingAuthor(userDid, postAsCircleId);
        if (!acting.ok) {
            return { success: false, message: acting.message };
        }
        const { authorDid, actingCircle } = acting;
        const author = actingCircle ?? user;

        let comment: CommentDisplay = {
            postId: postId,
            parentCommentId: parentCommentId,
            content: content,
            createdBy: authorDid,
            createdAt: new Date(),
            reactions: {},
            replies: 0,
            author,
        };

        console.log("🐞 [ACTION] Creating comment:", {
            postId,
            parentCommentId,
            contentPreview: content.substring(0, 50) + (content.length > 50 ? "..." : ""),
            authorDid,
            authorName: author?.name,
            feedId: post.feedId,
            feedHandle: feed.handle,
            postAuthorDid: post.createdBy,
        });

        // parse mentions in the comment content
        const mentions = extractMentions(comment.content);
        await validateMentionPermissions(userDid, mentions);
        comment.mentions = mentions;

        try {
            await commentSchema.parseAsync(comment);
        } catch (validationError) {
            console.error("🐞 [ACTION] Comment validation failed:", validationError);
            return { success: false, message: "Invalid comment data" };
        }

        // Create the comment in the database
        let newComment;
        try {
            newComment = await createComment(comment);
            comment._id = newComment._id;
            console.log("🐞 [ACTION] Comment created successfully:", newComment._id);
        } catch (dbError) {
            console.error("🐞 [ACTION] Database error creating comment:", dbError);
            return { success: false, message: "Database error creating comment" };
        }

        // Send notifications directly without setTimeout, but still don't block on them. They name
        // whoever the comment is shown as (the artist when posted as the artist), never the admin
        // behind it, and never notify that admin (2026-12-13).
        try {
            console.log("🐞 [ACTION] Sending notifications for comment:", newComment._id);

            // 1. If it's a direct comment on a post, notify the post author
            if (!parentCommentId) {
                // Use Promise.resolve to avoid blocking, but still within current process
                console.log("🐞 [ACTION] Post comment notification sent to author:", post.createdBy);
                await notifyPostComment(post, newComment, author, userDid);
            }

            // 2. If it's a reply to another comment, notify the parent comment author
            else {
                const parentComment = await getComment(parentCommentId);
                if (parentComment) {
                    await notifyCommentReply(post, parentComment, newComment, author, userDid);
                    console.log("🐞 [ACTION] Comment reply notification sent to:", parentComment.createdBy);
                }
            }

            // 3. If the comment has mentions, notify mentioned users
            if (mentions && mentions.length > 0) {
                // Get the Circle objects for all mentioned circles
                const mentionedCircles = await Promise.all(
                    mentions.map(async (mention) => {
                        return await getCircleById(mention.id);
                    }),
                );

                // Filter out any null results
                const validMentionedCircles = mentionedCircles.filter((circle) => circle !== null);

                if (validMentionedCircles.length > 0) {
                    await notifyCommentMentions(newComment, post, author, validMentionedCircles, userDid);
                    console.log(
                        "🐞 [ACTION] Mention notifications sent to:",
                        validMentionedCircles.map((c) => c.name).join(", "),
                    );
                }
            }

            console.log("🐞 [ACTION] Notifications sent successfully for comment:", newComment._id);
        } catch (notificationError) {
            // Log but don't fail the comment creation if notifications fail
            console.error("🐞 [ACTION] Failed to send notifications:", notificationError);
        }

        return { success: true, message: "Comment created successfully", comment };
    } catch (error) {
        console.error("🐞 [ACTION] Unhandled error in createCommentAction:", error);
        return { success: false, message: error instanceof Error ? error.message : "Failed to create comment." };
    }
}

export async function getAllCommentsAction(
    postId: string,
): Promise<{ success: boolean; comments?: CommentDisplay[]; message?: string }> {
    let userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to view comments" };
    }

    try {
        let post = await getPost(postId);
        if (!post) {
            return { success: false, message: "Post not found" };
        }

        const feed = await getFeed(post.feedId);
        if (!feed) {
            return { success: false, message: "Noticeboard not found" };
        }

        const authorized = await isAuthorized(userDid, feed.circleId, getPostViewFeature(post.postType));
        if (!authorized) {
            return { success: false, message: "You are not authorized to view comments on this post" };
        }

        const comments = await getAllComments(postId, userDid);
        return { success: true, comments };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to get comments." };
    }
}

export async function editCommentAction(
    commentId: string,
    updatedContent: string,
): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit a comment" };
    }

    try {
        const comment = await getComment(commentId);

        if (!comment) {
            return { success: false, message: "Comment not found" };
        }

        if (comment.createdBy !== userDid) {
            return { success: false, message: "You are not authorized to edit this comment" };
        }

        const updatedMentions = extractMentions(updatedContent);
        await validateMentionPermissions(userDid, updatedMentions);
        await updateComment(commentId, updatedContent, updatedMentions);

        // Send notifications for new mentions

        try {
            const post = await getPost(comment.postId!);
            if (post && updatedMentions && updatedMentions.length > 0) {
                const user = await getUserByDid(userDid);
                // Get previous mentions to avoid duplicate notifications
                const previousMentions = comment.mentions?.map((m) => m.id) || [];
                // Filter to only new mentions
                const newMentions = updatedMentions.filter((mention) => !previousMentions.includes(mention.id));

                if (newMentions.length > 0) {
                    // Get the Circle objects for all newly mentioned circles
                    const mentionedCircles = await Promise.all(
                        newMentions.map(async (mention) => {
                            return await getCircleById(mention.id);
                        }),
                    );

                    // Filter out any null results
                    const validMentionedCircles = mentionedCircles.filter((circle) => circle !== null);
                    if (validMentionedCircles.length > 0) {
                        // Use the updated comment
                        const updatedCommentObj = {
                            ...comment,
                            content: updatedContent,
                            mentions: updatedMentions,
                        };

                        await notifyCommentMentions(updatedCommentObj, post, user, validMentionedCircles);
                    }
                }
            }
        } catch (notificationError) {
            console.error("Failed to send mention notifications:", notificationError);
        }

        return { success: true, message: "Comment edited successfully" };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to edit comment." };
    }
}

export async function deleteCommentAction(commentId: string): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to delete a comment" };
    }

    try {
        const comment = await getComment(commentId);

        if (!comment) {
            return { success: false, message: "Comment not found" };
        }

        const post = await getPost(comment.postId!);
        if (!post) {
            return { success: false, message: "Post not found" };
        }

        const feed = await getFeed(post.feedId);
        if (!feed) {
            return { success: false, message: "Noticeboard not found" };
        }

        const canModerate = await isAuthorized(userDid, feed.circleId, getPostModerateFeature(post.postType));

        if (comment.createdBy !== userDid && !canModerate) {
            return { success: false, message: "You are not authorized to delete this comment" };
        }

        await deleteComment(commentId);

        return { success: true, message: "Comment deleted successfully" };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to delete comment." };
    }
}

// Reactions on posts and comments are likes only (2026-11-22). reactionType becomes a field name
// (reactions.<type>), so anything else from the client would create arbitrary counters on a post.
const isLikeOnPostOrComment = (contentType: unknown, reactionType: unknown): boolean =>
    reactionType === "like" && (contentType === "post" || contentType === "comment");

export async function likeContentAction(
    contentId: string,
    contentType: "post" | "comment",
    reactionType: string = "like",
    postAsCircleId?: string,
): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to like content" };
    }
    if (!isLikeOnPostOrComment(contentType, reactionType)) {
        return { success: false, message: "Only likes are supported" };
    }

    try {
        let postId: string | undefined = contentId;
        let comment: Comment | null = null;
        if (contentType === "comment") {
            comment = await getComment(contentId);
            if (!comment) {
                return { success: false, message: "Comment not found" };
            }
            postId = comment.postId!;
        }

        const post = await getPost(postId);
        if (!post) {
            return { success: false, message: "Post not found" };
        }

        // Liking needs what commenting needs, a verified profile included (2026-11-22). It used to
        // check only the view permission, and skipped even that when the feed was missing.
        const feed = await getFeed(post.feedId);
        if (!feed) {
            return { success: false, message: "You are not authorized to react to this content" };
        }
        const canReact = await isAuthorized(userDid, feed.circleId, getPostCommentFeature(post.postType));
        if (!canReact) {
            // An unverified profile gets the comment box's explanation, which the like buttons show.
            const reactor = await getUserByDid(userDid);
            const message = isVerifiedUser(reactor)
                ? "You are not authorized to react to this content"
                : UNVERIFIED_PROFILE_EXPLAINER;
            return { success: false, message };
        }

        // Attribute the reaction to whichever persona the client says is currently active —
        // re-verified server-side, never trusted blindly (see resolveActingAuthor).
        const acting = await resolveActingAuthor(userDid, postAsCircleId);
        if (!acting.ok) {
            return { success: false, message: acting.message };
        }
        const { authorDid, actingCircle } = acting;

        await likeContent(contentId, contentType, authorDid, reactionType);

        // Send notification
        try {
            const reactor = actingCircle ?? (await getUserByDid(authorDid));

            if (contentType === "post") {
                await notifyPostLike(contentId, reactor, reactionType);
            } else if (comment) {
                await notifyCommentLike(comment, post, reactor, reactionType);
            }
        } catch (notificationError) {
            console.error("Failed to send like notification:", notificationError);
        }

        return { success: true, message: "Content liked successfully" };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to like content." };
    }
}

export async function unlikeContentAction(
    contentId: string,
    contentType: "post" | "comment",
    reactionType: string = "like",
    postAsCircleId?: string,
): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to unlike content" };
    }
    if (!isLikeOnPostOrComment(contentType, reactionType)) {
        return { success: false, message: "Only likes are supported" };
    }

    try {
        // Must match whichever identity actually recorded the reaction (see likeContentAction).
        // Only removes this identity's own reaction; without one, nothing changes (the count used to
        // drop anyway, so anyone could push any post's count down, below zero too).
        const acting = await resolveActingAuthor(userDid, postAsCircleId);
        if (!acting.ok) {
            return { success: false, message: acting.message };
        }
        const removed = await unlikeContent(contentId, contentType, acting.authorDid, reactionType);
        if (!removed) {
            return { success: false, message: "You haven't liked this" };
        }
        return { success: true, message: "Content unliked successfully" };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to unlike content." };
    }
}

export async function getReactionsAction(
    contentId: string,
    contentType: "post" | "comment",
): Promise<{ success: boolean; reactions?: any[]; message?: string }> {
    // Checked at run time, not just by the type: this action can be called directly with any value,
    // and "track" listed the fans who ovated a song, which nobody may see (2026-12-11).
    if (contentType !== "post" && contentType !== "comment") {
        return { success: false, message: "Only posts and comments have a likers list" };
    }
    try {
        const viewerDid = await getAuthenticatedUserDid();
        const reactions = await getReactions(contentId, contentType, viewerDid);

        return { success: true, reactions };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to get reactions." };
    }
}

export async function checkIfLikedAction(
    contentId: string,
    contentType: "post" | "comment",
    postAsCircleId?: string,
): Promise<{ success: boolean; isLiked?: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to check if liked" };
    }

    try {
        // Check under whichever identity would actually record the reaction (see likeContentAction).
        // Read-only, but still never answers for the person when asked about a circle.
        const acting = await resolveActingAuthor(userDid, postAsCircleId);
        if (!acting.ok) {
            return { success: false, message: acting.message };
        }
        const isLiked = await checkIfLiked(contentId, contentType, acting.authorDid);

        return { success: true, isLiked };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to check if liked." };
    }
}

export async function searchCirclesAction(
    query: string,
): Promise<{ success: boolean; circles?: Circle[]; message?: string }> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) {
            return { success: true, circles: [] };
        }

        const circles = await searchMentionableUsersForUserDid(userDid, decodeURIComponent(query), 10);
        return { success: true, circles };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : "Failed to search circles." };
    }
}

/**
 * Get a post by ID
 */
export async function getPostAction(postId: string): Promise<Post | null> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) return null;

    try {
        const post = await getPost(postId);
        if (!post) return null;

        const feed = await getFeed(post.feedId);
        if (!feed) return null;

        // Check if user has permission to view the feed
        const authorized = await isAuthorized(userDid, feed.circleId, features.feed.view);
        if (!authorized) return null;

        return post;
    } catch (error) {
        console.error("Error getting post:", error);
        return null;
    }
}

/**
 * Get a feed by handle and circle ID
 */
export async function getFeedByHandleAction(circleId: string, feedHandle: string): Promise<Feed | null> {
    // Signed-out visitors too: the feed's own access rule decides below (a Noticeboard is open to
    // "everyone" by default; Crew isn't). Refusing them here left a profile's Noticeboard on
    // "Feed loading…" for anyone signed out. getPostsAction applies the same rule to the posts.
    const userDid = await getAuthenticatedUserDid();

    try {
        const feed = await getFeedByHandle(circleId, feedHandle);
        if (!feed) return null;

        // Check if user has permission to view the feed
        const authorized = await isAuthorized(userDid, circleId, getFeedViewFeature(feed.handle));
        if (!authorized) return null;

        return feed;
    } catch (error) {
        console.error("Error getting feed by handle:", error);
        return null;
    }
}

export async function getPublicUserFeedAction(userDid: string): Promise<Feed | null> {
    try {
        const feed = await getPublicUserFeed(userDid);
        return feed;
    } catch (error) {
        console.error("Error in getPublicUserFeedAction:", error);
        return null;
    }
}

export async function getVerificationStatusAction(): Promise<"verified" | "pending" | "unverified"> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        // Return "unverified" for guests or unauthenticated users
        return "unverified";
    }
    // getVerificationStatus is already available from user.ts and handles the logic
    return await getVerificationStatus(userDid);
}

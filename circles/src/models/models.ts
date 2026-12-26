import { Toast } from "@/components/ui/use-toast";
import type { ChatAttachment } from "@/lib/chat/mongo-types";
import type { SystemMessageMetadata } from "@/lib/chat/system-messages";
import { COMMUNITY_GUIDELINE_RULE_IDS } from "@/lib/community-guidelines";
import {
    EVENT_TAG_ACCESSIBILITY_OPTIONS,
    EVENT_TAG_AGE_OPTIONS,
    EVENT_TAG_ALCOHOL_OPTIONS,
    EVENT_TAG_FOOD_OPTIONS,
    EVENT_TAG_SEATING_OPTIONS,
    EVENT_TAG_SETTING_OPTIONS,
    EVENT_TAG_VENUE_TYPE_OPTIONS,
} from "@/lib/peerify/event-tags";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { ReadonlyURLSearchParams } from "next/navigation";
import { z } from "zod";

export const didSchema = z.string(); //.regex(/^[0-9a-fA-F]{64}$/, "DID must be a 64-character hexadecimal string");
export const passwordSchema = z.string().min(8, { message: "Password must be at least 8 characters long" });
export const handleSchema = z
    .string()
    .max(20, { message: "Handle can't be more than 20 characters long" })
    .regex(/^[a-zA-Z0-9\-]*$/, { message: "Handle can only contain letters, numbers and hyphens (-)." });

export const accountTypeSchema = z.enum(["user", "organization"]);
export const circleTypeSchema = z.enum(["user", "circle", "project"]);
export const circleLevelSchema = z.enum(["profile_child", "top_level"]);
export const circlePublishStatusSchema = z.enum(["draft", "pending_verification", "published"]);
export const verificationStatusSchema = z.enum(["unverified", "pending", "verified"]);
export const accountStatusSchema = z.enum(["pending_verification", "active", "rejected"]);
export const humanityVerificationLevelSchema = z.enum(["real_person", "met_in_real_life"]);
export const emailSchema = z.string().email({ message: "Enter valid email" });

const DEFAULT_MAX_IMAGE_FILE_SIZE = 5000000; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export const getImageSchema = (maxSize?: number) => {
    let maxImageSize = maxSize ?? DEFAULT_MAX_IMAGE_FILE_SIZE;
    return z
        .any()
        .refine(
            (file) => !file?.size || file?.size <= maxImageSize,
            `Max image size is ${maxImageSize / 1000 / 1000}MB.`,
        )
        .refine(
            (file) => !file?.type || ACCEPTED_IMAGE_TYPES.includes(file?.type),
            "Only .jpg, .jpeg, .png and .webp image formats are supported.",
        );
};

// originalName/fileName are nullable, not just optional — a lot of persisted FileInfo records
// (Circle.images especially, 33 circles' worth on prod as of 2026-09) store an explicit `null`
// here rather than omitting the field. That's the real historical shape this data has, not a
// one-off glitch, so the schema should accept it rather than every save path having to normalize
// null -> undefined before validating.
export const fileInfoSchema = z.object({
    originalName: z.string().nullable().optional(),
    fileName: z.string().nullable().optional(),
    url: z.string(),
});

export type FileInfo = z.infer<typeof fileInfoSchema>;

export const registryInfoSchema = z.object({
    registeredAt: z.date().optional(),
    registryUrl: z.string().optional(),
});

export const lngLatSchema = z.object({
    lng: z.number(),
    lat: z.number(),
});

export type LngLat = z.infer<typeof lngLatSchema>;

export const locationSchema = z.object({
    precision: z.number(),
    country: z.string().optional(),
    // ISO 3166-1 alpha-2 (e.g. "SE") — Mapbox's geocoding response already includes this as
    // `short_code` on the country context entry; captured alongside the display name so callers
    // can do a reliable country->currency lookup instead of matching on the free-text name.
    countryCode: z.string().optional(),
    region: z.string().optional(),
    city: z.string().optional(),
    street: z.string().optional(),
    lngLat: lngLatSchema.optional(),
    // Set when the owner ticks "Show my exact location publicly" in LocationPicker. Without it a
    // precision-4 location is shown publicly at city level with a coarse pin (lib/utils.ts,
    // hasConfirmedExactLocation).
    exactConfirmedAt: z.coerce.date().optional(),
    // Artist, band, DJ and producer profiles only (2026-11-30): set when the owner picks the public
    // spot for their map pin with the artist picker. The public then sees the pin exactly there,
    // labelled with the city, without the street name (lib/artist-map-spot.ts). Stripped on save for
    // any other circle (updateCircle/createCircle).
    publicSpotAt: z.coerce.date().optional(),
});

export type Location = z.infer<typeof locationSchema>;

export type RegistryInfo = z.infer<typeof registryInfoSchema>;

export type AccountType = z.infer<typeof accountTypeSchema>;

export type CircleType = z.infer<typeof circleTypeSchema>;
export type CircleLevel = z.infer<typeof circleLevelSchema>;
export type CirclePublishStatus = z.infer<typeof circlePublishStatusSchema>;
export type HumanityVerificationLevel = z.infer<typeof humanityVerificationLevelSchema>;

export const memberSchema = z.object({
    _id: z.any().optional(),
    userDid: z.string(),
    circleId: z.string(),
    userGroups: z.array(z.string()).optional(),
    joinedAt: z.date().optional(),
    questionnaireAnswers: z.record(z.string(), z.string()).optional(),
    // Per-membership Crew privacy toggle — scoped to this circle's Crew, not the account-wide
    // mapVisible/searchable flags (see isSuppressedCrewMember). Defaults to visible: Crew is a
    // small, curated group ("opt out if you want privacy"), not a discovery surface where
    // opt-in-only makes sense.
    crewVisible: z.boolean().default(true).optional(),
    // Team card on the circle's About page (2026-11-07): an admin or moderator appears on it only
    // after switching this on themself. Per person, per circle; off by default.
    teamCardVisible: z.boolean().optional(),
});

export type Member = z.infer<typeof memberSchema>;

export type Membership = {
    circleId: string;
    userGroups: string[];
    joinedAt: Date;
    circle: Circle;
    questionnaireAnswers?: Record<string, string>;
    teamCardVisible?: boolean;
};

export type ChatRoomMembership = ChatRoomMember & {
    chatRoom: ChatRoomDisplay;
};

export interface UserPrivate extends Circle {
    memberships: Membership[];
    friends: Membership[]; // followers
    pendingRequests: MembershipRequest[];
    chatRoomMemberships: ChatRoomMembership[];
    matrixUrl?: string;
    fullMatrixName?: string;
    ignoredCircles?: string[]; // IDs of circles the user has chosen to ignore
    notificationSettings?: GroupedNotificationSettings;
    notificationPauseConfig?: {
        allUntil?: Date; // For "Pause All"
        categoryUntil?: Record<string, Date>; // For "Pause Category", key is category/module handle
    };
}

export type Partial<T> = {
    [P in keyof T]?: T[P];
};

export interface MemberDisplay extends Member {
    name: string;
    picture: FileInfo;
    cover?: FileInfo;
    location?: Location;
    description?: string;
    members?: number;
    circleType?: CircleType;
    handle?: string;
    metrics?: Metrics;
    searchable?: boolean;
    mapVisible?: boolean;
}

export const membershipRequestSchema = z.object({
    _id: z.any().optional(),
    userDid: didSchema,
    circleId: z.string(),
    status: z.enum(["pending", "approved", "rejected"]),
    requestedAt: z.date(),
    rejectedAt: z.date().optional(),
    approvedAt: z.date().optional(),
    name: z.string().optional(),
    handle: z.string().optional(),
    email: z.string().optional(),
    picture: z.string().optional(),
    questionnaireAnswers: z.record(z.string(), z.string()).optional(),
});

export type MembershipRequest = z.infer<typeof membershipRequestSchema>;

export const crewApplicationSchema = z.object({
    _id: z.any().optional(),
    userDid: didSchema,
    circleId: z.string(),
    status: z.enum(["pending", "approved", "rejected"]),
    requestedAt: z.date(),
    rejectedAt: z.date().optional(),
    approvedAt: z.date().optional(),
    name: z.string().optional(),
    handle: z.string().optional(),
    email: z.string().optional(),
    picture: z.string().optional(),
    message: z.string(),
});

export type CrewApplication = z.infer<typeof crewApplicationSchema>;

/**
 * A pending invitation for an existing circle admin to grant a role (e.g. Admin, Moderator) to
 * someone who is not yet a follower of the circle. No Member doc is created until the invitee
 * accepts — Members is keyed by (userDid, circleId), so there's nowhere to store a role before
 * that. Modeled on eventHostChangeRequestSchema's pending/decided shape.
 */
export const adminInvitationSchema = z.object({
    _id: z.any().optional(),
    circleId: z.string(),
    invitedUserDid: didSchema,
    invitedByUserDid: didSchema,
    userGroups: z.array(z.string()),
    status: z.enum(["pending", "accepted", "declined", "cancelled"]),
    createdAt: z.date(),
    respondedAt: z.date().optional(),
    cancelledAt: z.date().optional(),
    // When the invitee was last successfully notified; gates re-notifying on a duplicate invite.
    // Only ever $set to a real Date, but nullable so docs with a stray null still parse.
    lastNotifiedAt: z.date().nullable().optional(),
});
export type AdminInvitation = z.infer<typeof adminInvitationSchema>;

// Admin invitations only ever offer admin-level roles, never Follower/Crew - kept here (not in
// src/lib/data/admin-invitations.ts) so client components like the invite picker can import it
// without pulling in that server-only data module's own imports (auth/cookies/etc).
export const ADMIN_INVITATION_ALLOWED_USER_GROUPS = ["admins", "moderators"] as const;

// Groups only the owner may hold on a personal profile (circleType "user"). Anyone in them gets
// the owner's settings, full unredacted profile and delete rights, so nobody else is granted them.
// Kept here (not in member.ts) so client components can hide these options too.
export const USER_CIRCLE_OWNER_ONLY_USER_GROUPS = ["admins", "moderators"] as const;

export const userGroupSchema = z.object({
    name: z.string(),
    handle: handleSchema,
    title: z.string(),
    description: z.string(),
    accessLevel: z.number(),
    readOnly: z.boolean().optional(),
});

export type UserGroup = z.infer<typeof userGroupSchema>;

export const featureSchema = z.object({
    name: z.string(),
    module: z.string(),
    handle: handleSchema,
    description: z.string(),
    defaultUserGroups: z.array(z.string()).optional(),
    needsToBeVerified: z.boolean().optional(),
    // Signed-out visitors are refused, whatever the access rules say (e.g. "everyone"). Tim, 2026-12-17.
    needsSignIn: z.boolean().optional(),
});

export type Feature = z.infer<typeof featureSchema>;

export const moduleSchema = z.object({
    name: z.string(),
    handle: handleSchema,
    description: z.string(),
    component: z.any(),
    layoutComponent: z.any().optional(),
    excludeFromMenu: z.boolean().optional(),
    defaultIcon: z.string().optional(),
});

export type Module = z.infer<typeof moduleSchema>;

export const feedSchema = z.object({
    _id: z.any().optional(),
    name: z.string(),
    handle: handleSchema,
    circleId: z.string(),
    createdAt: z.date(),
    userGroups: z.array(z.string()).default([]),
});

export type Feed = z.infer<typeof feedSchema>;

export const mediaSchema = z.object({
    name: z.string(),
    type: z.string(),
    fileInfo: fileInfoSchema,
});

export type Media = z.infer<typeof mediaSchema>;

// Peerify: an uploaded audio track belonging to an artist profile (a circle).
// We deliberately store storage *keys* (not public URLs) so that delivery can be
// gated / signed at request time — this keeps purchased/gated playback possible
// later without a data migration.
export const trackSchema = z.object({
    _id: z.any().optional(),
    artistProfileId: z.string(), // circle _id of the artist/band this track belongs to
    title: z.string(),
    // Optional album name (item 72): plain text, normalised by lib/peerify/song-albums.ts; absent = none.
    album: z.string().optional(),
    originalKey: z.string(), // private storage key for the uploaded original (never served publicly)
    previewKey: z.string(), // private storage key for the generated web-playable MP3 derivative
    durationSec: z.number().optional(), // best-effort, read from ffmpeg if cheap
    originalMimeType: z.string().optional(),
    rightsConfirmed: z.literal(true), // artist confirmed they own/control the rights
    rightsConfirmedAt: z.date(),
    // Which rights statement was ticked, and its full text (see lib/peerify/track-rights.ts).
    // Missing on tracks uploaded before 2026-10-27: those agreed to version "2026-06-26".
    rightsAttestationVersion: z.string().optional(),
    rightsAttestationText: z.string().optional(),
    createdAt: z.date(),
    createdBy: didSchema,
    commentCount: z.number().default(0), // denormalized count, public (shown next to the track)
    // Hidden by a superadmin (BACKLOG 101, part 1; lib/data/track-takedown.ts). Every read in
    // lib/data/track.ts and track-favorites.ts leaves hidden songs out unless it asks for them. The
    // reason is shown to the artist's admins; the superadmin's private note is only in trackTakedowns.
    hiddenAt: z.date().optional(),
    hiddenBy: z.string().optional(), // the superadmin's DID; never sent to a browser
    hiddenReason: z.string().optional(),
});

export type Track = z.infer<typeof trackSchema>;

// One hide or restore of a song by a superadmin (BACKLOG 101, part 1): append-only, never shown to the
// artist. reason is what the artist was shown (hide only); note is private to superadmins.
// source "emergency-script": moved over from tracksTakenDown by migrate-emergency-takedowns.
export const trackTakedownSchema = z.object({
    _id: z.any().optional(),
    trackId: z.string(),
    artistProfileId: z.string(),
    title: z.string(),
    action: z.enum(["hide", "restore"]),
    by: z.string(),
    at: z.date(),
    reason: z.string().optional(),
    note: z.string().optional(),
    source: z.enum(["app", "emergency-script"]).optional(),
});

export type TrackTakedown = z.infer<typeof trackTakedownSchema>;

export const mentionSchema = z.object({
    type: z.enum(["circle"]),
    id: z.string(),
});

export type Mention = z.infer<typeof mentionSchema>;

export interface MentionDisplay extends Mention {
    circle?: Circle;
}

export const postSchema = z.object({
    _id: z.any().optional(),
    feedId: z.string(),
    createdBy: didSchema,
    createdAt: z.date(),
    editedAt: z.date().optional(),
    content: z.string(),
    title: z.string().optional(),
    reactions: z.record(z.string(), z.number()).default({}),
    location: locationSchema.optional(),
    media: z.array(mediaSchema).optional(),
    highlightedCommentId: z.string().optional(),
    comments: z.number().default(0),
    mentions: z.array(mentionSchema).optional(),
    // This post is a share/repost of another post (quote-share mechanic) — the
    // referencing post carries this, pointing back at the post it reshares.
    sharedPostId: z.string().optional(),
    // Forward pointer set on a Community post once it's promoted to the circle's
    // Noticeboard: points at the mirror Post created on the Noticeboard feed.
    // Same "source entity -> spawned noticeboard post" convention as
    // taskSchema/eventSchema/funding-ask's noticeboardPostId, just applied to Post
    // itself. Distinct from sharedPostId above: sharedPostId is *this* post
    // referencing another it reshares; noticeboardPostId is the reverse
    // direction — the mirror Post this (Community) post spawned, not one it shares.
    noticeboardPostId: z.string().optional(),
    postType: z.enum(["post", "goal", "task", "issue", "proposal", "event", "discussion", "community", "crew"]).optional(), // Added discussion, community, crew
    userGroups: z.array(z.string()).default([]), // User groups that can see this post
    parentItemId: z.string().optional(), // ID of the parent Goal, Task, Issue, or Proposal for shadow posts
    parentItemType: z.enum(["goal", "task", "issue", "proposal", "event"]).optional(), // Type of the parent item
    // Link Preview Fields
    linkPreviewUrl: z.string().url().optional(),
    linkPreviewTitle: z.string().optional(),
    linkPreviewDescription: z.string().optional(),
    linkPreviewImage: fileInfoSchema.optional(),
    // Internal Link Preview Fields
    internalPreviewType: z.enum(["circle", "post", "proposal", "issue", "task", "goal", "event", "funding"]).optional(),
    internalPreviewId: z.string().optional(), // Handle for circle, ID for others
    internalPreviewUrl: z.string().url().optional(),
    sdgs: z.array(z.string()).optional(),
    // pinned started as Discussion-only but is a generic
    // per-post flag usable by any postType's moderate action — Crew's pinPostAction reuses it
    // directly, no schema change needed. closed remains Discussion-specific.
    pinned: z.boolean().default(false).optional(),
    closed: z.boolean().default(false).optional(),
    // Set only by broadcastToCrewAction, on posts it creates on an artist's behalf — distinct
    // from "authored by the circle + pinned", which can also happen via ordinary composer use
    // (an admin posting as the circle, then pinning it) and isn't a reliable signal on its own.
    isCrewMessage: z.boolean().optional(),
    lastActivityAt: z.date().optional(),
    // Community-specific fields
    // Soft-hide flag mirroring commentSchema.isDeleted, used for self-service
    // moderation on postType: "community" (artist/venue hides their own circle's
    // posts without a hard delete, preserving thread integrity for replies).
    // Noticeboard/Discussion posts are unaffected and continue to use hard
    // delete via deletePost().
    isDeleted: z.boolean().optional(),
});

export type Post = z.infer<typeof postSchema>;

export interface PostDisplay extends WithMetric<Omit<Post, "sdgs">> {
    author: Circle;
    highlightedComment?: CommentDisplay;
    circleType: "post";
    userReaction?: string;
    mentionsDisplay?: MentionDisplay[];
    handle?: string;
    circle?: Circle;
    feed?: Feed;
    // Populated internal preview data
    internalPreviewData?:
        | Circle
        | PostDisplay
        | TaskDisplay
        | ProposalDisplay
        | IssueDisplay
        | GoalDisplay
        | EventDisplay
        | FundingAskDisplay
        | null;
    sharedPostData?: PostDisplay | null;
    sdgs?: Cause[];
}

// Peerify: the artist's answer to a comment on one of its songs (2026-12-13). Only admins of the
// song's artist circle give them, always as the artist; nothing stores which admin did. A small fixed
// set of reactions, kept on the comment itself: never rows in `reactions`, so they can't reach the
// ovation, like, favourite or likers code.
export const ARTIST_COMMENT_REACTIONS = ["heart", "pray", "fire", "laugh"] as const;
export const artistCommentReactionSchema = z.enum(ARTIST_COMMENT_REACTIONS);
export type ArtistCommentReaction = z.infer<typeof artistCommentReactionSchema>;
// Stored as these keys, never as the glyph, so changing an emoji changes it everywhere at once. The
// heart was the black ♥ until 2026-12-13, now the red ❤️ (Tim).
export const ARTIST_REACTION_EMOJI: Record<ArtistCommentReaction, string> = {
    heart: "❤️",
    pray: "🙏",
    fire: "🔥",
    laugh: "😂",
};
export const ARTIST_REPLY_MAX_LENGTH = 1000;

// One plain-text reply per comment, shown with the artist's name and picture.
export const artistReplySchema = z.object({
    content: z.string(),
    createdAt: z.date(),
    editedAt: z.date().optional(),
});
export type ArtistReply = z.infer<typeof artistReplySchema>;

export const commentSchema = z.object({
    _id: z.any().optional(),
    postId: z.string().optional(), // Present for post comments; mutually exclusive with trackId
    trackId: z.string().optional(), // Present for song comments; mutually exclusive with postId
    parentCommentId: z.string().nullable(), // Null for root-level comments
    // Old song comments only: set when a comment was written with "Quote & reply", which was
    // removed on song comments on 2026-12-13. Never set any more; nothing reads it.
    quotedCommentId: z.string().optional(),
    content: z.string(),
    createdBy: didSchema,
    createdAt: z.date(),
    reactions: z.record(z.string(), z.number()).default({}),
    replies: z.number().default(0),
    isDeleted: z.boolean().optional(),
    mentions: z.array(mentionSchema).optional(),
    // Song comments only (see ARTIST_COMMENT_REACTIONS above).
    artistReply: artistReplySchema.optional(),
    artistReactions: z.array(artistCommentReactionSchema).optional(),
});

export type Comment = z.infer<typeof commentSchema>;

export interface CommentDisplay extends Comment {
    author: Circle;
    userReaction?: string;
    rootParentId?: string;
    mentionsDisplay?: MentionDisplay[];
}

export const reactionSchema = z.object({
    _id: z.any().optional(),
    contentId: z.string(), // ID of the post, comment, proposal, or track
    contentType: z.enum(["post", "comment", "chatMessage", "proposal", "track"]),
    userDid: didSchema,
    reactionType: z.string(),
    // Number of times this reaction has been given by this user on this content.
    // Used by repeatable reactions (e.g. "ovation" claps on a track), where a single
    // (userDid, contentId, reactionType) doc is upserted and incremented per tap
    // rather than inserting one row per tap. Toggle-style reactions (e.g. "like")
    // ignore this field and stay at the default of 1.
    count: z.number().default(1),
    createdAt: z.date(),
});

export type Reaction = z.infer<typeof reactionSchema>;

export const chatRoomSchema = z.object({
    _id: z.any().optional(),
    matrixRoomId: z.string().optional(),
    name: z.string(),
    description: z.string().optional(),
    handle: handleSchema,
    circleId: z.string().optional(),
    createdAt: z.date(),
    userGroups: z.array(z.string()).default([]),
    picture: fileInfoSchema.optional(),
    isDirect: z.boolean().optional(),
    dmParticipants: z.array(z.string()).optional(),
    archived: z.boolean().optional(),
    metadata: z.record(z.string(), z.any()).optional(),
});

export type ChatRoom = z.infer<typeof chatRoomSchema>;

export type ChatRoomDisplay = ChatRoom & {
    circle?: Circle;
    unreadCount?: number;
    // The other person in this one-to-one chat has no account any more ("Deleted account").
    otherAccountDeleted?: boolean;
};

export type MatrixMessageContent =
    | {
          msgtype: "m.text";
          body: string;
          format?: string;
          formatted_body?: string;
      }
    | {
          msgtype: "m.image" | "m.file" | "m.audio" | "m.video";
          body: string;
          url: string;
          info?: Record<string, any>;
      }
    | {
          msgtype: "m.notice" | "m.emote";
          body: string;
          format?: string;
          formatted_body?: string;
      }
    | Record<string, unknown>; // Catch-all for other message types.

export interface ChatMessage {
    id: string; // Message/event ID
    roomId: string; // Conversation ID
    createdBy: string; // Sender DID
    createdAt: Date; // Message timestamp
    content: MatrixMessageContent; // Message content payload
    type: string; // Message type
    stateKey?: string; // Optional for state events
    unsigned?: Record<string, unknown>; // Optional extra event metadata
    author: Circle; // User data from your database
    attachments?: ChatAttachment[];
    replyTo?: Partial<ChatMessage>; // The message this is a reply to
    reactions?: Record<string, ReactionAggregation[]>; // { [emoji]: [{sender, eventId}, ...] }
    isRedacted?: boolean;
    status?: "pending" | "sent" | "failed";
    errorMessage?: string;
    system?: SystemMessageMetadata;

}

export type ReactionAggregation = {
    sender: string;
    eventId: string;
};

export const causeSchema = z.object({
    _id: z.any().optional(),
    handle: handleSchema,
    name: z.string(),
    picture: fileInfoSchema,
    description: z.string(),
    users: z.number().optional(),
});

export type Cause = z.infer<typeof causeSchema>;

export const skillSchema = z.object({
    _id: z.any().optional(),
    handle: handleSchema,
    name: z.string(),
    picture: fileInfoSchema,
    description: z.string(),
    users: z.number().optional(),
});

export type Skill = z.infer<typeof skillSchema>;

export type WithMetric<T> = T & {
    metrics?: Metrics;
};

export type Metrics = {
    rank?: number;
    similarity?: number;
    distance?: number;
    proximity?: number;
    popularity?: number;
    recentness?: number;
    activity?: number;
    searchRank?: number; // Added for search results
};

export type Weights = {
    similarity: number;
    proximity: number;
    popularity: number;
    recentness: number;
    activity: number;
};

// Define the schema for module-specific access rules (feature -> user groups)
export const moduleAccessRulesSchema = z.record(z.string(), z.array(z.string()));

// Define the schema for the entire access rules structure
export const accessRulesSchema = z.record(z.string(), moduleAccessRulesSchema);

export type QuestionType = "text" | "yesno";

export const questionSchema = z.object({
    question: z.string(),
    type: z.enum(["text", "yesno"]),
});

export type Question = z.infer<typeof questionSchema>;

export const visibilitySchema = z.enum(["public", "private", "members"]);

export const offersSchema = z.object({
    text: z.string().max(600).optional(),
    skills: z.array(z.string()).optional(),
    visibility: visibilitySchema.default("public"),
});

export const engagementSchema = z.object({
    text: z.string().max(600).optional(),
    interests: z.array(z.string()).optional(),
    visibility: visibilitySchema.default("public"),
    inviteEnabled: z.boolean().default(true),
});

export const needsSchema = z.object({
    text: z.string().max(600).optional(),
    tags: z.array(z.string()).optional(),
    visibility: visibilitySchema.default("public"),
    offerHelpEnabled: z.boolean().default(true),
});

export const tourTeamOfferingTypes = [
    "spare_room",
    "hosting_show",
    "local_transport",
    "city_guide",
    "home_cooked_meal",
    "sound_equipment_help",
    "promotion",
] as const;

// Sub-types for the "spare_room" (displayed as "Accommodation") offering type.
export const accommodationSubTypes = ["room", "couch", "other"] as const;

// Sub-types for the "hosting_show" (displayed as "Show space") offering type — is this a home, or
// a non-public/private venue (an office meeting room, a private hall)? Deliberately a flat
// two-option distinction, not a venue-type taxonomy.
export const hostingShowSpaceTypes = ["home", "private_venue"] as const;

// Structured detail per offering type, added for the "Create an offer" modal's Step 2 form.
// Deliberately its own discriminant vocabulary (accommodation/hostingShow/meal/transport/
// promotion) rather than reusing tourTeamOfferingTypes' legacy snake_case values verbatim —
// this union only covers the 5 types with a real Step 2 form; offering.type stays the source of
// truth for which of the two it maps to:
//   spare_room -> accommodation, hosting_show -> hostingShow, home_cooked_meal -> meal,
//   local_transport -> transport, promotion -> promotion.
// city_guide/sound_equipment_help and the custom ("Other") type never carry `details` — they
// stay generic/type-less, same as before this field existed.
// "hostingShow" is a pitch/contact mechanism only — it does NOT link to or create a Home Show
// event (no linkedEventId, no event-creation handoff). UI copy calls this type "Show space" to
// avoid confusion with the Home Shows event feature; the enum values (both here and on
// offering.type, "hosting_show") are unchanged.
// maxStayNights/checkInFlexible/checkInTime/usageDetails are intentionally freeform/simple
// fields, not structured date-availability modeling — that's a separate future task.
// Shared cap for every freeform offer "notes" field (detail, spaceDescription, dietaryNotes,
// usageDetails) — exported so the CreateOfferModal/offers-step UI's maxLength attributes and
// character counters read the same number this schema enforces server-side.
export const OFFER_NOTES_MAX_LENGTH = 1000;

export const offerDetailsAccommodationSchema = z.object({
    type: z.literal("accommodation"),
    maxStayNights: z.number().int().positive().optional(),
    checkInFlexible: z.boolean().optional(),
    guestCapacity: z.number().int().positive().optional(),
    // Short free text ("After 3pm", "3-6pm"), not a structured time/range picker — no such
    // pattern exists elsewhere in this form yet, matches the short-phrase treatment of fields
    // like Meal's `cuisine` (a capped single-line Input, not a Textarea/notes field).
    checkInTime: z.string().max(100).optional(),
});

export const offerDetailsHostingShowSchema = z.object({
    type: z.literal("hostingShow"),
    capacity: z.number().int().positive().optional(),
    spaceDescription: z.string().max(OFFER_NOTES_MAX_LENGTH).optional(),
    spaceType: z.enum(hostingShowSpaceTypes).optional(),
});

export const offerDetailsMealSchema = z.object({
    type: z.literal("meal"),
    cuisine: z.string().max(100).optional(),
    dietaryNotes: z.string().max(OFFER_NOTES_MAX_LENGTH).optional(),
});

export const offerDetailsTransportSchema = z.object({
    type: z.literal("transport"),
    // Renamed from `routeNotes` (2026-09-10) — label changed from "Route notes" to "Usage
    // details" to more clearly prompt for range limits, borrowing rules, and driver-included vs.
    // self-drive, not just routes. No existing offer data to migrate (only one account had posted
    // offers at the time of this rename), so the schema field itself was renamed to match rather
    // than leaving an internal name mismatched with its label.
    usageDetails: z.string().max(OFFER_NOTES_MAX_LENGTH).optional(),
});

export const promotionChannels = ["social_media", "radio", "press", "flyering", "newsletter", "other"] as const;

// `notes` (2026-09-10) removed — it duplicated the universal `detail` field on
// tourTeamOfferingSchema ("Tell people more about this offer"), which every offering already has
// regardless of type. Channels stays the only promotion-specific structured field.
export const offerDetailsPromotionSchema = z.object({
    type: z.literal("promotion"),
    channels: z.array(z.enum(promotionChannels)).optional(),
});

export const offerDetailsSchema = z.discriminatedUnion("type", [
    offerDetailsAccommodationSchema,
    offerDetailsHostingShowSchema,
    offerDetailsMealSchema,
    offerDetailsTransportSchema,
    offerDetailsPromotionSchema,
]);

export type OfferDetails = z.infer<typeof offerDetailsSchema>;

export const tourTeamOfferingSchema = z.object({
    id: z.string(),
    type: z.enum([...tourTeamOfferingTypes, "custom"]),
    label: z.string().max(60).optional(), // required (enforced in UI) when type === "custom"
    detail: z.string().max(OFFER_NOTES_MAX_LENGTH).optional(),
    accommodationType: z.enum(accommodationSubTypes).optional(), // only meaningful when type === "spare_room"
    // Optional and absent on every existing (demo) offering — legacy/undefined `details` must
    // parse cleanly and render bare-bones until the owner edits the offering via the new modal.
    // See offerDetailsSchema above for the type-mapping and hostingShow/"Show space" note.
    details: offerDetailsSchema.optional(),
    // Reuses the same embedded FileInfo shape as Event.images/Circle.images (no separate
    // "photo document with an id" concept exists anywhere in this codebase to reference by id).
    photos: z.array(fileInfoSchema).max(10).optional(),
});

export type TourTeamOffering = z.infer<typeof tourTeamOfferingSchema>;

export const socialLinkSchema = z.object({
    platform: z.string(),
    url: z.string().url(),
});

export type SocialLink = z.infer<typeof socialLinkSchema>;

export const communityGuidelineRuleIdSchema = z.enum(COMMUNITY_GUIDELINE_RULE_IDS);

export const communityGuidelineAgreementSchema = z.object({
    accepted: z.boolean(),
    acceptedAt: z.date().nullable(),
});

export const communityGuidelineAgreementStateSchema = z.object({
    truth: communityGuidelineAgreementSchema,
    constructive: communityGuidelineAgreementSchema,
    respect: communityGuidelineAgreementSchema,
    privacy: communityGuidelineAgreementSchema,
    responsibility: communityGuidelineAgreementSchema,
});

// Fixed-enum venue/event feature-icon tags. Shared shape for Circle.defaultEventTags (the
// per-circle default, editable in Circle settings) and Event.tags (a value snapshot copied
// from defaultEventTags at event-creation time, then independently overridable per event).
// Option lists live in src/lib/peerify/event-tags.ts, the single source of truth also used by
// normalizeEventTags and (eventually) UI selectors.
export const eventTagAgeSchema = z.enum(EVENT_TAG_AGE_OPTIONS);
export const eventTagAlcoholSchema = z.enum(EVENT_TAG_ALCOHOL_OPTIONS);
export const eventTagVenueTypeSchema = z.enum(EVENT_TAG_VENUE_TYPE_OPTIONS);
export const eventTagFoodSchema = z.enum(EVENT_TAG_FOOD_OPTIONS);
export const eventTagSeatingSchema = z.enum(EVENT_TAG_SEATING_OPTIONS);
export const eventTagSettingSchema = z.enum(EVENT_TAG_SETTING_OPTIONS);
export const eventTagAccessibilitySchema = z.enum(EVENT_TAG_ACCESSIBILITY_OPTIONS);

export const eventTagsSchema = z.object({
    age: eventTagAgeSchema.optional(),
    alcohol: eventTagAlcoholSchema.optional(),
    venueType: eventTagVenueTypeSchema.optional(),
    food: z.array(eventTagFoodSchema).optional(),
    seating: z.array(eventTagSeatingSchema).optional(),
    setting: z.array(eventTagSettingSchema).optional(),
    accessibility: eventTagAccessibilitySchema.optional(),
});

export type EventTags = z.infer<typeof eventTagsSchema>;

// Spaces (collection "spaces", lib/data/space.ts): places a person offers for shows that aren't venue
// circles. "popup" is a business or room that hosts now and then (a café after closing, a shop), so
// its location is kept as entered; "private" is a home or other private place, and only its rough
// area is ever stored (lib/spaces/space-rules.ts rounds the location before anything is saved).
// A private space whose owner turns on publiclyListed goes on the map: its stored point is then the
// point the owner picked, moved by the owner's circle offerPinOffset (the same 200–400 m shift as
// their offer pins), and mapPinPlacedAt says when. Without mapPinPlacedAt the stored point is the
// rounded area (every space saved before 2026-10-28), which is never shown.
// A pop-up whose owner turns on publiclyListed goes on the map too. Its stored location stays the
// exact one as entered; the pin is worked out when the map loads (getSpaceMapPins). By default the
// pin is that point moved by the space's own pinOffset (200–400 m, server-only); with
// pinAtExactAddress it sits at the point itself, and only then may showNameOnMap put the name on
// the pin. A pop-up gets its own offset, not the owner's offerPinOffset: a pop-up moved from
// "near" to "exact" shows both the moved and the real point, which gives its offset away, and the
// owner's would then unlock their home's pin. For the same reason pinOffset is dropped when a
// pop-up goes to "exact", and a new one is made if it goes back to "near".
// Setting and step-free access reuse the event tags' vocabularies (indoor/outdoor, accessible/
// stairs involved/not specified) so the words match what hosts already see on events.
export const SPACE_TYPES = ["popup", "private"] as const;
export const SPACE_DEAL_PREFERENCES = ["takings_share", "fixed_fee", "food_drinks", "none"] as const;
export const SPACE_AMPLIFICATION_OPTIONS = ["acoustic_only", "amplified_ok"] as const;
export const SPACE_NAME_MAX_LENGTH = 80;
export const SPACE_TEXT_MAX_LENGTH = 500;
export const SPACE_SHORT_TEXT_MAX_LENGTH = 100;
export const SPACE_NOTES_MAX_LENGTH = 1000;
export const SPACE_CAPACITY_MAX = 5000;

const spaceCommonInputFields = {
    capacity: z.number().int().positive().max(SPACE_CAPACITY_MAX),
    // Several may be picked; "none" stands alone (checked in parseSpaceInput).
    dealPreferences: z.array(z.enum(SPACE_DEAL_PREFERENCES)).min(1),
    listeningRuleAccepted: z.literal(true),
    hostResponsibilityAccepted: z.literal(true),
};

export const popupSpaceInputSchema = z.object({
    type: z.literal("popup"),
    name: z.string().trim().min(1).max(SPACE_NAME_MAX_LENGTH),
    location: locationSchema,
    showTimes: z.string().trim().min(1).max(SPACE_TEXT_MAX_LENGTH),
    noiseLimits: z.string().trim().max(SPACE_TEXT_MAX_LENGTH).optional(),
    powerAvailable: z.boolean(),
    paAvailable: z.boolean(),
    // Off unless the owner turns it on, like a private space's.
    publiclyListed: z.boolean().optional(),
    // "Pin at the exact address" (for businesses and public places); otherwise the pin is moved.
    pinAtExactAddress: z.boolean().optional(),
    // Only with pinAtExactAddress (parseSpaceInput drops it otherwise).
    showNameOnMap: z.boolean().optional(),
    ...spaceCommonInputFields,
});

export const privateSpaceInputSchema = z.object({
    type: z.literal("private"),
    location: locationSchema,
    setting: z.array(eventTagSettingSchema).min(1),
    amplification: z.enum(SPACE_AMPLIFICATION_OPTIONS),
    noiseCurfew: z.string().trim().max(SPACE_SHORT_TEXT_MAX_LENGTH).optional(),
    stepFreeAccess: eventTagAccessibilitySchema,
    // Read by platform admins only; the form asks people not to put an address here.
    notesForPeerify: z.string().trim().max(SPACE_NOTES_MAX_LENGTH).optional(),
    // Off unless the owner turns it on: spaces saved before this existed were saved as "only you
    // and the Peerify team can see this".
    publiclyListed: z.boolean().optional(),
    ...spaceCommonInputFields,
});

// What a client may send. Anything else (ownerDid, _id, dates) is dropped by zod's default strip.
export const spaceInputSchema = z.discriminatedUnion("type", [popupSpaceInputSchema, privateSpaceInputSchema]);
export type SpaceInput = z.infer<typeof spaceInputSchema>;
export type SpaceType = SpaceInput["type"];
export type SpaceDealPreference = (typeof SPACE_DEAL_PREFERENCES)[number];

type StoredSpaceFields<T> = Omit<T, "listeningRuleAccepted" | "hostResponsibilityAccepted"> & {
    _id?: any;
    ownerDid: string;
    // When the owner ticked the two checkboxes; kept from the first save.
    listeningRuleAcceptedAt: Date;
    hostResponsibilityAcceptedAt: Date;
    createdAt: Date;
    updatedAt: Date;
};
export type SpaceDoc =
    | (StoredSpaceFields<z.infer<typeof popupSpaceInputSchema>> & {
          // Server-only, never sent to a browser (see the Spaces comment above). Set while the
          // pop-up's pin is a moved one.
          pinOffset?: { bearingDeg: number; distanceM: number };
      })
    | (StoredSpaceFields<z.infer<typeof privateSpaceInputSchema>> & {
          mapPinPlacedAt?: Date;
          // Their /api/space-photo addresses (lib/media/space-photo.ts); never in the client input
          // schema, the spaces actions resolve uploads into these.
          photos?: FileInfo[];
      });

export const circleSchema = z.object({
    _id: z.any().optional(),
    did: didSchema.optional(),
    publicKey: z.string().optional(),
    name: z.string().optional(),
    type: accountTypeSchema.default("user").optional(),
    email: z.string().email().optional(),
    handle: handleSchema.optional(),
    picture: fileInfoSchema.optional(),
    images: z.array(mediaSchema).optional(),
    description: z.string().optional(),
    content: z.string().optional(),
    mission: z.string().optional(),
    // The artist's Main song (item 72): a Track._id that plays first wherever one song stands for the
    // artist (Discover's play button) and leads the Featured songs. Kept under its pre-item-72 name,
    // which always meant "plays first". null/absent, or a song that isn't Featured or no longer exists,
    // both mean "the newest Featured song" (lib/peerify/song-sections.ts).
    featuredTrackId: z.string().nullable().optional(),
    // The artist's chosen Featured songs (item 72): 1 to 3 Track._ids. Absent = never chosen, and then
    // the 3 oldest songs are Featured (lib/peerify/song-sections.ts), so profiles from before item 72
    // look as they did without any stored change. Written only by setFeaturedSongsAction and the upload
    // action (a new song joins while there's room); deleting a song removes its id.
    featuredTrackIds: z.array(z.string()).nullable().optional(),
    // Shown to fans in join-crew-dialog.tsx before they apply to Crew. Falls back to a generic
    // default message when unset — see JOIN_CREW_DEFAULT_WELCOME_MESSAGE.
    crewWelcomeMessage: z.string().optional(),
    // Artist-controlled visibility gate for the whole Crew feature on this circle. Defaults to
    // true (missing/true = enabled) so existing circles are unaffected. Pure visibility gate —
    // toggling this off never touches Members docs, "crew" userGroup tags, or Post documents.
    crewEnabled: z.boolean().default(true).optional(),
    // Set the first time a public review switched the Reviews module on (reviews, B4). Once set, the
    // module is never switched on automatically again, so an artist who turns it off keeps it off.
    // Server-only: not in any circle projection.
    reviewsAutoEnabledAt: z.date().optional(),
    // Artist's own on/off switch for Pledges (PledgesEnabledToggle), like crewEnabled: absent or
    // true means on. Off hides the Pledge button and refuses new pledges; existing pledges are
    // kept and stay on the Pledges dashboard.
    pledgesEnabled: z.boolean().default(true).optional(),
    isPublic: z.boolean().optional(),
    showAdminsPublicly: z.boolean().optional(),
    // The Team card's note (2026-11-07): one short plain-text note an admin posts, public. Not in
    // SAFE_CIRCLE_PROJECTION: read only through getTeamCard (lib/data/team-card.ts).
    teamNote: z
        .object({ text: z.string(), authorDid: z.string(), updatedAt: z.date() })
        .optional(),
    mapVisible: z.boolean().optional(),
    searchable: z.boolean().optional(),
    // Independent from mapVisible/searchable — a user can show offer pins on the public map
    // while otherwise fully private (no profile pin, not searchable). Offer pins carry zero
    // identity of the offering circle (see OfferMapPin below), so this consent gate is
    // deliberately its own thing, not reused from either existing flag. See getOfferMapPins.
    // No schema .default() (matches mapVisible/searchable) — the real default lives in
    // createCircle (lib/data/circle.ts): false for new personal profiles since 2026-10-29 (Tim:
    // map display is opt-in; the first Create an offer asks "Show this on the map?" and the answer
    // sets it). It was true for profiles created before that, and those keep what they have.
    // Circles without the field stay excluded from getOfferMapPins (its query is an exact match on
    // offersVisible: true, so an absent field never matches) until their owner turns it on.
    offersVisible: z.boolean().optional(),
    // Server-only, never sent to a browser: the offer pin is the real point moved by this offset,
    // so the offset plus a pin gives the address back. Set once by ensureOfferPinOffset
    // (lib/data/circle.ts), never changed, and stripped from client input by createCircle and
    // updateCircle. Not in SAFE_CIRCLE_PROJECTION or the public allow-lists.
    offerPinOffset: z.object({ bearingDeg: z.number(), distanceM: z.number() }).optional(),
    // Personal profiles' offer spot (Tim, 2026-12-18): a public spot the owner picks for all their
    // offer pins (a park, corner, shop or landmark, not their home), shown exactly on the Offers map
    // with its short label. Only the point and the label: no street, no offset, no grid. Server-only
    // apart from that pin: not in SAFE_CIRCLE_PROJECTION or the public allow-lists, so a profile is
    // never linked to its anonymous offer pins. Written only by setOfferSpot (lib/data/offer-spot.ts);
    // createCircle and updateCircle strip it from client input. See lib/offer-spot.ts.
    offerSpot: z
        .object({
            lngLat: z.object({ lng: z.number(), lat: z.number() }),
            label: z.string(),
            setAt: z.date(),
        })
        .optional(),
    userGroups: z.array(userGroupSchema).default([]).optional(),
    enabledModules: z.array(z.string()).default([]).optional(),
    accessRules: accessRulesSchema.optional(),
    members: z.number().default(0).optional(),
    questionnaire: z.array(questionSchema).default([]).optional(),
    parentCircleId: z.string().optional(),
    circleLevel: circleLevelSchema.optional(),
    createdBy: didSchema.optional(),
    createdAt: z.date().optional(),
    circleType: circleTypeSchema.optional(),
    publishStatus: circlePublishStatusSchema.optional(),
    interests: z.array(z.string()).optional(),
    offers_needs: z.array(z.string()).optional(),
    location: locationSchema.optional(),
    causes: z.array(z.string()).optional(),
    skills: z.array(z.string()).optional(),
    primaryGenres: z.array(z.string()).max(3).optional(),
    primaryGenreOther: z.string().optional(),
    // Default venue/event feature-icon tags, snapshotted (copied, not referenced) onto each
    // new Event created under this circle; overridable per event after creation.
    defaultEventTags: eventTagsSchema.optional(),
    offers: offersSchema.optional(),
    engagements: engagementSchema.optional(),
    needs: needsSchema.optional(),
    tourTeamOfferings: z.array(tourTeamOfferingSchema).optional(),
    socialLinks: z.array(socialLinkSchema).optional(),
    websiteUrl: z.string().url().optional(),
    representsOrganization: z.boolean().optional(),
    organizationName: z.string().optional(),
    officialEmail: z.string().email().optional(),
    // Written by unpublishCircleAction: the name and handle a published circle had when it went
    // back to draft. An independent (verification-flow) circle whose name and handle still match
    // can be published again without a new verification request. Owner/admin-only, so it's not
    // in SAFE_CIRCLE_PROJECTION; read it with getCircleUnpublishedIdentity.
    unpublishedIdentity: z
        .object({ name: z.string().optional(), handle: z.string().optional(), unpublishedAt: z.date() })
        .optional(),
    completedOnboardingSteps: z.array(z.string()).optional(),
    matrixAccessToken: z.string().optional(),
    matrixUsername: z.string().optional(),
    matrixPassword: z.string().optional(),
    matrixNotificationsRoomId: z.string().optional(),
    isAdmin: z.boolean().optional(),
    ignoredCircles: z.array(z.string()).optional(),
    bookmarkedCircles: z.array(z.string()).optional(),
    pinnedCircles: z.array(z.string()).optional(),
    hiddenCancelledEventIds: z.array(z.string()).optional(),
    agreedToTos: z.boolean().optional(),
    agreedToEmailUpdates: z.boolean().optional(),
    emailMissedMessages: z.boolean().optional(),
    emailTaskAssigned: z.boolean().optional(),
    emailTaskUpdates: z.boolean().optional(),
    emailVerificationUpdates: z.boolean().optional(),
    lastActionableEmailDigestAt: z.date().optional(),
    // Web push category preferences (mirrors the emailX fields above). One boolean per
    // PushNotificationCategory in src/lib/data/notifications.ts — adding a future category
    // is a new optional field here, no migration needed (same as the email fields).
    pushMessages: z.boolean().optional(),
    pushEvents: z.boolean().optional(),
    pushVerification: z.boolean().optional(),
    pushCommunity: z.boolean().optional(),
    communityGuidelinesAcceptance: communityGuidelineAgreementStateSchema.optional(),
    communityGuidelinesAcceptedAt: z.date().optional(),
    // Captured once, at pilot-signup onboarding (Frame F3 in the fan path) — "maybe" is kept
    // distinct from "no" so a future ~30-day-active check-in nudge can target it without a
    // data migration. That reminder job itself is not built yet.
    contributionInterest: z.enum(["yes", "maybe", "no"]).optional(),
    metadata: z.record(z.string(), z.any()).optional(), // For storing additional data like commentPostId
    // Password Reset Fields
    passwordResetToken: z.string().nullable().optional(),
    passwordResetTokenExpiry: z.date().nullable().optional(),
    // Reset-link send limit (requestPasswordResetAction), same shape as the login-link fields.
    passwordResetLastSentAt: z.date().nullable().optional(),
    passwordResetSendWindowStart: z.date().nullable().optional(),
    passwordResetSendCount24h: z.number().optional(),
    // Email Verification Fields
    isEmailVerified: z.boolean().optional(),
    emailVerificationToken: z.string().nullable().optional(),
    emailVerificationTokenExpiry: z.date().nullable().optional(),
    // Resend rate limit (see evaluateVerificationResend in src/lib/auth/verification-email.ts).
    // LastSentAt covers the signup send too; the 24h count covers resends only.
    emailVerificationLastSentAt: z.date().nullable().optional(),
    emailVerificationSendWindowStart: z.date().nullable().optional(),
    emailVerificationSendCount24h: z.number().optional(),
    // Login Link Fields (passwordless magic-link login, e.g. for pilot-signup accounts
    // whose password is a random value nobody knows)
    // Session version (src/lib/auth/session-version.ts): raised to log the account out on every device.
    // Absent means 0. Login cookies carry the version they were issued at.
    sessionVersion: z.number().int().nonnegative().optional(),
    // Set when the person sets a password with the logged-in Settings form; a reset clears it
    // (src/lib/auth/password-status.ts).
    passwordChosenAt: z.date().optional(),
    // "Not now" on the optional "Set a password" card.
    setPasswordPromptDismissedAt: z.date().optional(),
    loginLinkToken: z.string().nullable().optional(),
    loginLinkTokenExpiry: z.date().nullable().optional(),
    // Login-link send limit (requestLoginLinkAction), same shape as the verification resend fields.
    loginLinkLastSentAt: z.date().nullable().optional(),
    loginLinkSendWindowStart: z.date().nullable().optional(),
    loginLinkSendCount24h: z.number().optional(),
    // Platform-level verification
    isVerified: z.boolean().optional(),
    isMember: z.boolean().optional(),
    verificationStatus: verificationStatusSchema.optional(),
    verifiedAt: z.date().optional(),
    verifiedBy: didSchema.optional(),
    donationIntent: z
        .object({
            amount: z.number().nullable(),
            volunteering: z.boolean(),
            skipped: z.boolean(),
            updatedAt: z.date(),
        })
        .optional(),
    // Subscription fields
    subscription: z
        .object({
            provider: z.enum(["donorbox", "stripe"]).optional(),
            donorboxPlanId: z.string().optional(),
            donorboxSubscriptionId: z.string().optional(),
            donorboxDonationId: z.string().optional(),
            donorboxDonorId: z.string().optional(),
            stripeCustomerId: z.string().optional(),
            stripeSubscriptionId: z.string().optional(),
            stripePriceId: z.string().optional(),
            stripeCheckoutSessionId: z.string().optional(),
            status: z.enum(["active", "inactive", "cancelled", "past_due", "unpaid", "trialing"]).optional(),
            membershipState: z
                .enum(["inactive", "active", "grace_period", "cancelled", "past_due", "unpaid"])
                .optional(),
            membershipSource: z.enum(["donorbox", "stripe", "manual", "admin"]).optional(),
            endsAt: z.date().optional(),
            membershipExpiresAt: z.date().optional(),
            membershipGraceUntil: z.date().optional(),
            stripeCurrentPeriodEnd: z.date().optional(),
            cancelAtPeriodEnd: z.boolean().optional(),
            amount: z.number().optional(),
            currency: z.string().optional(),
            interval: z.enum(["month", "year"]).optional(),
            startDate: z.date().optional(),
            lastPaymentDate: z.date().optional(),
            lastWebhookEventId: z.string().optional(),
        })
        .optional(),
    manualMember: z.boolean().optional(),
    // Account lifecycle
    accountStatus: accountStatusSchema.optional(),
    signupOrder: z.number().optional(),
    isFoundingMember: z.boolean().optional(),
    foundingMemberNumber: z.number().optional(),
    foundingMemberGrantedAt: z.date().optional(),
});

export type Circle = z.infer<typeof circleSchema>;
export type VerificationStatus = z.infer<typeof verificationStatusSchema>;
export type AccountStatus = z.infer<typeof accountStatusSchema>;

export const platformSettingsSchema = z.object({
    _id: z.string().optional(),
    foundingMemberWindowOpen: z.boolean().optional(),
    foundingMemberCap: z.number().optional(),
    signupOrderCounter: z.number().optional(),
    foundingMemberCounter: z.number().optional(),
});
export type PlatformSettings = z.infer<typeof platformSettingsSchema>;
export type DonationIntent = NonNullable<Circle["donationIntent"]>;

export const verificationRequestStatusSchema = z.enum([
    "pending",
    "submitted",
    "awaiting_admin",
    "awaiting_applicant",
    "approved",
    "rejected",
]);
export const verificationRequestTypeSchema = z.enum(["profile", "independent_circle"]);
export const verificationMessageSenderRoleSchema = z.enum(["admin", "applicant"]);

export const verificationRequestSchema = z.object({
    _id: z.any().optional(),
    userDid: didSchema,
    requestType: verificationRequestTypeSchema.optional(),
    targetCircleId: z.string().optional(),
    status: verificationRequestStatusSchema.default("submitted"),
    requestedAt: z.date().optional(), // Legacy field retained for older records.
    submittedAt: z.date().optional(),
    updatedAt: z.date().optional(),
    latestMessageAt: z.date().optional(),
    reviewedAt: z.date().optional(),
    reviewedBy: didSchema.optional(), // Admin who reviewed the request
    decisionReason: z.string().optional(),
});

export type VerificationRequest = z.infer<typeof verificationRequestSchema>;
export type VerificationRequestStatus = z.infer<typeof verificationRequestStatusSchema>;
export type VerificationRequestType = z.infer<typeof verificationRequestTypeSchema>;

// A verification attachment in the private bucket (savePrivateFile): stored by key, never by URL.
// Viewers get a signed 15-minute link at serialise time (serializeVerificationMessage). movedFrom
// is the old public /storage URL while scripts/move-verification-attachments-private.ts is between
// its copy and delete phases. Attachments saved before the move are plain FileInfo ({ url }).
export const privateVerificationAttachmentSchema = z.object({
    key: z.string(),
    originalName: z.string(),
    contentType: z.string(),
    size: z.number(),
    movedFrom: z.string().optional(),
});
export type PrivateVerificationAttachment = z.infer<typeof privateVerificationAttachmentSchema>;

export const verificationMessageSchema = z.object({
    _id: z.any().optional(),
    requestId: z.string(),
    senderDid: didSchema,
    senderRole: verificationMessageSenderRoleSchema,
    body: z.string(),
    attachments: z.array(z.union([privateVerificationAttachmentSchema, fileInfoSchema])).optional(),
    createdAt: z.date(),
});

export type VerificationMessage = z.infer<typeof verificationMessageSchema>;
export type VerificationMessageSenderRole = z.infer<typeof verificationMessageSenderRoleSchema>;

export const detachCircleRequestStatusSchema = z.enum(["pending", "approved", "declined", "cancelled"]);

export const detachCircleRequestSchema = z.object({
    _id: z.any().optional(),
    circleId: z.string(),
    parentCircleId: z.string(),
    requestedByDid: didSchema,
    requiredAdminDids: z.array(didSchema),
    approvedByDids: z.array(didSchema).default([]),
    status: detachCircleRequestStatusSchema.default("pending"),
    createdAt: z.date(),
    updatedAt: z.date(),
    decidedAt: z.date().optional(),
});

export type DetachCircleRequest = z.infer<typeof detachCircleRequestSchema>;
export type DetachCircleRequestStatus = z.infer<typeof detachCircleRequestStatusSchema>;

export const adminRoleRemovalRequestStatusSchema = z.enum(["pending", "approved", "declined", "cancelled"]);

export const adminRoleRemovalRequestSchema = z.object({
    _id: z.any().optional(),
    circleId: z.string(),
    targetUserDid: didSchema,
    requestedByDid: didSchema,
    status: adminRoleRemovalRequestStatusSchema.default("pending"),
    createdAt: z.date(),
    updatedAt: z.date(),
    decidedAt: z.date().optional(),
});

export type AdminRoleRemovalRequest = z.infer<typeof adminRoleRemovalRequestSchema>;
export type AdminRoleRemovalRequestStatus = z.infer<typeof adminRoleRemovalRequestStatusSchema>;

export const attachCircleRequestStatusSchema = z.enum(["pending", "approved", "declined", "cancelled"]);

export const attachCircleRequestSchema = z.object({
    _id: z.any().optional(),
    circleId: z.string(),
    fromParentCircleId: z.string().nullable().optional(),
    toParentCircleId: z.string(),
    requestedByDid: didSchema,
    approvedByDid: didSchema.optional(),
    status: attachCircleRequestStatusSchema.default("pending"),
    createdAt: z.date(),
    updatedAt: z.date(),
    decidedAt: z.date().optional(),
});

export type AttachCircleRequest = z.infer<typeof attachCircleRequestSchema>;
export type AttachCircleRequestStatus = z.infer<typeof attachCircleRequestStatusSchema>;

export const serverSettingsSchema = z.object({
    _id: z.any().optional(),
    name: z.string().optional(),
    description: z.string().optional(),
    did: didSchema.optional(),
    defaultCircleId: z.string().optional(),
    mapboxKey: z.string().optional(),
    openaiKey: z.string().optional(),
    url: z.string().optional(),
    registryUrl: z.string().optional(),
    activeRegistryInfo: registryInfoSchema.optional(),
    jwtSecret: z.string().optional(),
    serverInfo: registryInfoSchema.optional(),
    questionnaire: z.string().optional(),
    serverVersion: z.string().optional(),
    matrixAdminAccessToken: z.string().optional(),
});

export type ServerSettings = z.infer<typeof serverSettingsSchema>;

// A single flattened Crew Offer for map display — one per offer, not one per circle. Anonymous
// by default (no did/name/handle/picture/circleType/offersVisible) — offers are meant to be
// browsable before any Crew/artist relationship exists, and an individual host's identity stays
// hidden until they choose to reveal it via a reply (see the anonymized-contact-thread design,
// not yet built). _id is a stable per-pin key (`${circleId}:${offeringId}`), not a real document
// id. location is NOT the same viewer-precision-redacted Location other map pins use — it's
// deliberately not viewer-aware at all: the real coordinate only for a confirmed exact location
// (e.g. a venue with a public address), otherwise the real point moved 200–400 m by the circle's
// stored offerPinOffset (or the ~5 km grid until it has one), so a pin always renders regardless
// of what precision the profile happens to have set for unrelated purposes. See
// getOfferPinLocation (lib/utils.ts).
// Consent to appear on the map at all is gated by offersVisible — a field independent of
// mapVisible/searchable, so a circle can show offer pins while otherwise fully private.
// Exception: pins sourced from a venue circle (metadata.peerify.identityType === "venue") DO
// carry identity — circleName/circleHandle/circlePicture are populated for those rows only (see
// getOfferMapPins). Anonymity exists to protect individuals; a venue is already a public business
// listing, and an anonymous "hosting a show somewhere nearby" pin isn't actionable for booking
// purposes. Every other offer-pin consumer (map.tsx, crew-offer-map-preview.tsx) must treat these
// fields as optional and branch on their presence — an absent circleHandle still means "fully
// anonymous, individual host" and must render exactly as before.
export type OfferMapPin = {
    _id: string;
    location?: Location;
    offerType: TourTeamOffering["type"];
    offerLabel?: string;
    circleName?: string;
    circleHandle?: string;
    circlePicture?: FileInfo;
    // A personal profile's chosen offer spot (lib/offer-spot.ts): the owner's own label for the
    // spot, shown instead of the town. Only on pins that sit exactly on a chosen spot.
    spotLabel?: string;
    // Client-computed only (map-explorer.tsx's groupIdentityOfferPins) — never set by
    // getOfferMapPins/the server. Populated for every identity-bearing (circleHandle-present)
    // pin, always including this pin's own offerType/offerLabel as one entry, so consumers can
    // check `groupedOfferings.length > 1` uniformly instead of treating "absent" and "length 1"
    // as different cases. Anonymous pins never carry this field — they stay one-pin-per-offering
    // with individual jitter, exactly as before. See map.tsx (marker count badge) and
    // crew-offer-map-preview.tsx (offer list) for the two consumers.
    groupedOfferings?: Array<{ offerType: TourTeamOffering["type"]; offerLabel?: string }>;
};

// Fetched on demand (getOfferDetailsForMember, single-offer-by-id, never bulk) once a member
// opens an OfferMapPin's full slider panel — this is deliberately everything OfferMapPin leaves
// out (photos, description, type-specific detail) and nothing OfferMapPin already carries
// (location, circle identity), so the client merges this onto the pin it already has rather than
// re-fetching it. `_id` matches the pin's own `_id` (`${circleId}:${offeringId}`) one-for-one.
export type OfferMemberDetails = {
    _id: string;
    offerType: TourTeamOffering["type"];
    offerLabel?: string;
    detail?: string;
    details?: OfferDetails;
    accommodationType?: TourTeamOffering["accommodationType"];
    photos: FileInfo[];
};

// A space on the map (getSpaceMapPins, lib/data/space.ts): the space's own _id, its kind, the area
// names and the pin point, nothing else. No owner and no space details; a name only for a pop-up
// pinned at its exact address whose owner chose to show it. Duck-typed on spaceKind, which nothing
// else in the Content union has.
export type SpaceMapPin = {
    _id: string;
    spaceKind: SpaceType;
    location: Location;
    // A pop-up pinned at its exact address (its owner's choice); every other pin is moved.
    atExactAddress?: true;
    name?: string;
};

// Fetched by a signed-in viewer who opens a space pin (getSpaceDetailsForMember). Still nothing
// about the owner, never notesForPeerify (meant for the Peerify team only), and a pop-up's name
// only when its pin shows it anyway.
export type SpaceMemberDetails = {
    _id: string;
    capacity: number;
    dealPreferences: SpaceDealPreference[];
    photos: FileInfo[];
} & (
    | {
          spaceKind: "private";
          setting: z.infer<typeof eventTagSettingSchema>[];
          amplification: (typeof SPACE_AMPLIFICATION_OPTIONS)[number];
          noiseCurfew?: string;
          stepFreeAccess: z.infer<typeof eventTagAccessibilitySchema>;
      }
    | {
          spaceKind: "popup";
          name?: string;
          showTimes: string;
          noiseLimits?: string;
          powerAvailable: boolean;
          paAvailable: boolean;
      }
);

export type Content = Circle | MemberDisplay | PostDisplay | EventDisplay | OfferMapPin | SpaceMapPin;

// Define Permissions type based on what IssuesModule passes
export type IssuePermissions = {
    canModerate: boolean;
    canReview: boolean;
    canAssign: boolean;
    canResolve: boolean;
    canComment: boolean;
};

// Define Permissions type for Tasks (mirroring IssuePermissions)
export type TaskPermissions = {
    canModerate: boolean;
    canReview: boolean;
    canAssign: boolean;
    canResolve: boolean;
    canComment: boolean;
    // A shift: the access rules give Assign Tasks (confirm, decline) or Moderate Tasks (also
    // attendance) but the profile isn't verified, so isAuthorized refuses it; the page says
    // "complete your profile" (2026-11-19).
    assignNeedsVerifiedProfile?: boolean;
    moderateNeedsVerifiedProfile?: boolean;
};

/**
 * Define Permissions type for Events (mirroring IssuePermissions, without assign/resolve)
 */
export type EventPermissions = {
    canModerate: boolean;
    canReview: boolean;
    canComment: boolean;
    canCreate: boolean;
    canRSVP: boolean;
};

// Define Permissions type for Goals (mirroring IssuePermissions)
export type GoalPermissions = {
    canModerate: boolean;
    canReview: boolean;
    canResolve: boolean;
    canComment: boolean;
    canCreateTask: boolean;
};

export type SortingOptions = "similarity" | "near" | "pop" | "new" | "top" | "custom" | "activity";

export type PostItemProps = {
    post: PostDisplay;
    circle: Circle;
    feed: Feed;
    inPreview?: boolean;
    initialComments?: CommentDisplay[];
    initialShowAllComments?: boolean;
    isAggregateFeed?: boolean;
    hideContent?: boolean;
    embedded?: boolean;
    disableComments?: boolean;
    isDetailView?: boolean;
    // Called after a successful pin/unpin so a client-fetched feed (e.g. Crew) can refetch to
    // reflect the new pinned-first order. Undefined for callers that don't need it (Community,
    // Noticeboard) — pin/unpin still works there, it just won't reorder until the next natural
    // refetch.
    onPostChanged?: () => void;
};

export type ContentPreviewData =
    | { type: "post"; content: PostDisplay; props: PostItemProps }
    | { type: "member"; content: MemberDisplay; props?: never }
    | { type: "user"; content: Circle; props?: { source?: "map" | "search" } }
    | { type: "circle"; content: Circle; props?: { source?: "map" | "search" } }
    // Offer map pins — one per individual offer, content carries zero identity of the offering
    // circle (see OfferMapPin above), rendered by CrewOfferMapPreview, never CirclePreview (whose
    // Offers section is deliberately gated to the owner/a circle admin).
    | { type: "crewOffer"; content: OfferMapPin; props?: never }
    // A pop-up or private space pin (SpaceMapPin), rendered by SpaceMapPreview.
    | { type: "space"; content: SpaceMapPin; props?: never }
    | { type: "proposal"; content: ProposalDisplay; props: { circle: Circle } }
    | { type: "issue"; content: IssueDisplay; props: { circle: Circle; permissions: IssuePermissions } }
    | { type: "task"; content: TaskDisplay; props: { circle: Circle; permissions: TaskPermissions } }
    | {
          type: "event";
          content: EventDisplay;
          props: {
              circleHandle: string;
              canEdit?: boolean;
              canReview?: boolean;
              canModerate?: boolean;
              isAuthor?: boolean;
          };
      }
    | { type: "goal"; content: GoalDisplay; props: { circle: Circle; permissions: GoalPermissions } }
    | {
          type: "default";
          content: Content | ProposalDisplay | IssueDisplay | TaskDisplay;
          props?: Record<string, unknown>;
      }; // Added TaskDisplay

// server setup form wizard

export const serverSetupDataSchema = z.object({
    openaiKey: z.string().trim(),
    mapboxKey: z.string().trim(),
});

export type ServerSetupData = z.infer<typeof serverSetupDataSchema>;

export const openAIFormSchema = z.object({
    openaiKey: z.string().trim().min(8, { message: "Enter valid OpenAI API key" }),
});

export type OpenAIFormType = z.infer<typeof openAIFormSchema>;

export const mapboxFormSchema = z.object({
    mapboxKey: z.string().trim().min(8, { message: "Enter valid Mapbox API key" }),
});

export type MapboxFormType = z.infer<typeof mapboxFormSchema>;

// login form wizard

export const loginDataSchema = z.object({
    email: z.string().email({
        message: "Enter valid email",
    }),
    aiEnabled: z.boolean().default(false),
    password: passwordSchema.optional(),
});

export type LoginData = z.infer<typeof loginDataSchema>;

export const emailFormSchema = z.object({
    email: z.string().email({
        message: "Enter valid email",
    }),
});

export type EmailFormType = z.infer<typeof emailFormSchema>;

export const passwordFormSchema = z.object({
    password: passwordSchema,
});

export type PasswordFormType = z.infer<typeof passwordFormSchema>;

type AiCoreMessageLike = {
    role: string;
    content: unknown;
};

export type Message = {
    coreMessage: AiCoreMessageLike;
    inputProvider?: InputProvider;
    toolCall?: boolean;
    suggestion?: string;
};

export type InputProvider = {
    type: "input-provider";
    inputType: "suggestions" | "none";
    //data: MultipleChoiceData | PasswordData | TextData | DatePickerData | FileUploadData;
    data?: any;
};

export type FormData = {
    type: "form-data";
    data: any;
};

export type SwitchContext = {
    type: "switch-context";
    contextId: string;
};

export type AddedMessages = {
    type: "added-messages";
    messages: Message[];
};

export type AuthData = {
    type: "auth-data";
    user: Circle;
    token: string;
};

export type StreamableValue = string | InputProvider | FormData | SwitchContext | AddedMessages | AuthData;

export type AvailableContext = {
    id: string;
    switchReason: string;
};

export type ContextInfo = {
    currentContextId: string;
    contextId: string;
    formData: any;
    context: AiContext;
    stream: any;
    messages: Message[];
};

export type AiContext = {
    id: string;
    title: string;
    intent: string;
    description: string;
    formSchema?: string;
    defaultStep?: number;
    instructions?: string;
    prompt?: string;
    steps: AiStep[];
    availableContexts: AvailableContext[];
    icon: string;
};

export type AiContextTool = (c: ContextInfo) => any;

export type AiStep = {
    stepNumber: number;
    description: string;
    instructions?: string;
    prompt?: string;
    nextStep?: number;
    inputProvider?: InputProvider;
    generateInputProviderInstructions?: string;
};

// dynamic-forms

export type FormFieldOption = {
    value: string;
    label: string;
};

export type FormFieldType =
    | "text"
    | "number"
    | "textarea"
    | "switch"
    | "image"
    | "array"
    | "table"
    | "hidden"
    | "email"
    | "password"
    | "select"
    | "handle"
    | "access-rules"
    | "registry-info"
    | "questionnaire"
    | "tags"
    | "location"
    | "sdgs"
    | "skills"
    | "auto-handle";

export type FormField = {
    name: string;
    label: string | UserAndCircleInfo;
    type: FormFieldType;
    placeholder?: string;
    autoComplete?: string;
    description?: string | UserAndCircleInfo;
    options?: FormFieldOption[];
    minLength?: number;
    maxLength?: number;
    required?: boolean;
    validationMessage?: string;
    imageMaxSize?: number;
    imagePreviewWidth?: number;
    imagePreviewHeight?: number;
    itemSchema?: FormSchema;
    showInHeader?: boolean;
    ensureUniqueField?: string;
    defaultValue?: any;
    disabled?: boolean;
    component?: string; // For custom field components
};

export type UserAndCircleInfo = {
    user: string;
    circle: string;
};

export type FormSchema = {
    id: string;
    title: string | UserAndCircleInfo;
    description: string | UserAndCircleInfo;
    footer?: {
        text: string;
        link: { href: string; text: string };
    };
    button: {
        text: string;
    };
    fields: FormField[];
};

export type FormSubmitResponse = {
    message?: string;
    success: boolean;
    data?: any;
    newHandle?: string; // Added for redirect after handle change
};

export type FormAction = {
    id: string;
    onSubmit: (values: Record<string, any>) => Promise<FormSubmitResponse>;
};

export type FormActionHandler = {
    id: string;
    onHandleSubmit: (
        response: FormSubmitResponse,
        router: AppRouterInstance,
        tools: FormTools,
    ) => Promise<FormSubmitResponse>;
};

export type FormTools = {
    user?: Circle;
    setUser: (user: UserPrivate) => void;
    searchParams: ReadonlyURLSearchParams;
    toast: ({ ...props }: Toast) => void;
    setAuthenticated: (authenticated: boolean) => void;
};

export type PlatformMetrics = {
    circles: number;
    users: number;
};

export type MissionDisplay = {
    name: string;
    mission: string;
    picture: string;
};

export type UserToolboxTab =
    | "chat"
    | "notifications"
    | "profile"
    | "circles"
    | "crews"
    | "bookmarks"
    | "connections"
    | "tasks"
    | "events"
    | "account"
    | undefined;
export type UserToolboxData = {
    tab: UserToolboxTab;
};

export const chatRoomMemberSchema = z.object({
    _id: z.any().optional(),
    userDid: didSchema,
    chatRoomId: z.string(),
    circleId: z.string().optional(),
    joinedAt: z.date(),
    role: z.enum(["admin", "member"]).default("member"),
});

export const challengeSchema = z.object({
    _id: z.any().optional(),
    publicKey: z.string().optional(),
    challenge: z.string(),
    createdAt: z.date(),
    expiresAt: z.date(),
    verified: z.boolean().optional(),
});
export type Challenge = z.infer<typeof challengeSchema>;

export type ChatRoomMember = z.infer<typeof chatRoomMemberSchema>;

export const goalMemberSchema = z.object({
    _id: z.any().optional(),
    userId: z.string(), // Points to User._id
    goalId: z.string(),
    circleId: z.string(),
    joinedAt: z.date().optional(),
});

export type GoalMember = z.infer<typeof goalMemberSchema>;

export type Account = {
    did: string;
    publicKey: string;
    name: string;
    handle: string;
    picture: string;
    requireAuthentication: boolean;
};

export type AccountAndPrivateKey = Partial<Account> & {
    privateKey: string;
};

export type AuthInfo = {
    authStatus: "loading" | "authenticated" | "unauthenticated" | "createAccount";
};

export type TabOptions = "following" | "discover";

export type UserSettings = {
    feedTab: TabOptions;
    circlesTab: TabOptions;
};

export type NotificationType =
    | "follow_request" // Someone requests to follow a circle - sent to users with permissions to approve requests
    | "new_follower" // A circle has a new follower - for non-user circles notifications are sent to all followers of the circle
    | "follow_accepted" // Someone's request to follow a circle has been accepted - sent to user being accepted
    | "crew_application" // Someone applied to join a circle's Crew - sent to users with permissions to approve crew applications
    | "crew_application_approved" // A circle's admins approved a Crew application - sent to the applicant
    | "crew_broadcast" // A circle's admins sent an announcement to all approved Crew members - sent to every Crew member
    | "admin_invitation_received" // A circle admin invited this user to become Admin/Moderator/etc - sent to the invitee
    | "admin_invitation_decided" // The invitee accepted or declined an admin invitation - sent to the inviter
    | "post_comment" // Someone commented on a post - sent to post author
    | "comment_reply" // Someone replied to a comment - sent to comment author and post author
    | "post_like" // Someone liked a post - sent to post author
    | "comment_like" // Someone liked a comment - sent to comment author
    | "post_mention" // Someone mentioned a user in a post - sent to user mentioned
    | "comment_mention" // Someone mentioned as user in a comment - sent to user mentioned
    | "track_comment" // Someone commented on a song - sent to the artist circle's admins
    | "track_comment_artist_reply" // The artist replied to your comment on its song - sent to the commenter
    | "track_comment_artist_reaction" // The artist reacted to your comment on its song - sent to the commenter
    // Proposal Notifications
    | "proposal_submitted_for_review" // Proposal submitted for review - sent to users with review permissions
    | "proposal_moved_to_voting" // Proposal moved to voting stage - sent to users with voting permissions
    | "proposal_approved_for_voting" // Proposal approved for voting - sent to proposal author
    | "proposal_resolved" // Proposal resolved - sent to proposal author (message adapts to outcome/stage)
    | "proposal_resolved_voter" // Proposal resolved - sent to voters (message adapts to outcome/stage)
    | "proposal_vote" // Someone voted on a proposal - sent to proposal author
    // Issue Notifications
    | "issue_submitted_for_review" // Issue submitted for review - sent to users with review permissions
    | "issue_approved" // Issue approved (moved to Open) - sent to issue author
    | "issue_assigned" // Issue assigned to a user - sent to the assignee
    | "issue_status_changed" // Issue status changed (e.g., Open -> In Progress, In Progress -> Resolved) - sent to author/assignee
    // Task Notifications (mirroring Issue Notifications)
    | "task_submitted_for_review"
    | "task_changes_requested"
    | "task_verified"
    | "task_approved"
    | "task_assigned"
    | "task_accepted"
    | "task_shift_signup"
    | "task_shift_confirmed"
    | "task_shift_declined"
    | "task_shift_attendance_verified"
    | "task_status_changed"
    | "task_claim_submitted"
    | "task_claim_approved"
    | "task_claim_declined"
    // Goal Notifications
    | "goal_submitted_for_review"
    | "goal_approved"
    | "goal_status_changed"
    | "goal_completed" // A goal has been marked as completed
    | "proposal_to_goal" // A proposal has been converted to a goal
    // Event Notifications
    | "event_submitted_for_review"
    | "event_approved"
    | "event_status_changed"
    | "event_invitation"
    | "event_artist_added" // A circle was added as an additional artist/band on an event
    | "event_host_invited" // A venue invited a person to be named host of an event (from the venue, no admin named)
    | "event_host_change_requested" // A circle's admins are asked to approve an event moving to them
    | "event_host_change_decided" // The requester is told whether their host-change request was approved/rejected
    | "event_guest_confirmed" // An organiser confirmed someone who clicked Attend (event guests, D3)
    | "review_reply_received" // The artist replied to your review (reviews, step 8)
    | "event_review_prompt" // "How was ⟨event⟩? Review this show", a day after it ends (reviews, step 11)
    | "event_attendance_prompt" // To organisers: guests said they're going but nobody is ticked as came (step 11, G9)
    | "review_hidden_pending" // Your review is hidden while Peerify looks at it (an artist admin flagged it; step 12)
    | "review_removed" // A superadmin removed your review (step 13)
    | "review_restored" // A superadmin restored your hidden review (step 13)
    | "song_hidden" // To the artist's admins: Peerify hid one of your songs (BACKLOG 101)
    | "song_restored" // To the artist's admins: a hidden song of yours is back (BACKLOG 101)
    // Ranking Notifications
    | "ranking_stale_reminder" // User's ranking list is stale, reminder sent
    | "ranking_grace_period_ended" // User's ranking list is past grace period
    // User management notifications
    | "user_verified" // User has been verified by an admin
    | "user_verification_request" // User has requested verification
    | "user_verification_clarification_requested" // Admin requested more verification information
    | "user_verification_reply_received" // Applicant replied in verification workflow
    | "user_verification_rejected" // User has requested verification - REJECTED
    | "user_becomes_member" // User becomes a platform member
    | "proof_of_humanity_verified" // A user received a public proof of humanity verification
    | "pm_received" // A private message has been received
    | "contact_request_received" // A user received a contact request
    | "contact_request_accepted" // A user's contact request was accepted - sent to the requester
    // Consolidated Summary Notification Types
    | "COMMUNITY_FOLLOW_REQUEST" // Replaces follow_request
    | "COMMUNITY_NEW_FOLLOWER" // Replaces new_follower
    // follow_accepted is not configurable by user
    | "POSTS_ALL" // Covers all post and comment notifications (post_comment, comment_reply, post_like, comment_like, post_mention, comment_mention)
    | "PROPOSALS_ALL" // Covers all proposal notifications
    | "ISSUES_ALL" // Covers all issue notifications
    | "TASKS_ALL" // Covers all task notifications AND ranking_stale_reminder, ranking_grace_period_ended
    | "GOALS_ALL" // Covers all goal notifications
    | "ACCOUNT_ALL";

// Helper array for NotificationType values
// Note: Granular types are kept for backend sending logic, but UI will use summary types.
// The schema should include ALL possible types that can be stored.
// For the UI settings, we will filter down to the summary types.
export const notificationTypeValues = [
    // Granular (still needed for backend sending logic and potentially direct storage if ever needed)
    "follow_request",
    "new_follower",
    "follow_accepted", // Not configurable by user, but still a type
    "crew_application",
    "crew_application_approved",
    "crew_broadcast",
    "admin_invitation_received",
    "admin_invitation_decided",
    "post_comment",
    "comment_reply",
    "post_like",
    "comment_like",
    "post_mention",
    "comment_mention",
    "track_comment",
    "track_comment_artist_reply",
    "track_comment_artist_reaction",
    "proposal_submitted_for_review",
    "proposal_moved_to_voting",
    "proposal_approved_for_voting",
    "proposal_resolved",
    "proposal_resolved_voter",
    "proposal_vote",
    "issue_submitted_for_review",
    "issue_approved",
    "issue_assigned",
    "issue_status_changed",
    "task_submitted_for_review",
    "task_changes_requested",
    "task_verified",
    "task_approved",
    "task_assigned",
    "task_accepted",
    "task_shift_signup",
    "task_shift_confirmed",
    "task_shift_declined",
    "task_shift_attendance_verified",
    "task_status_changed",
    "task_claim_submitted",
    "task_claim_approved",
    "task_claim_declined",
    "goal_submitted_for_review",
    "goal_approved",
    "goal_status_changed",
    "goal_completed",
    "proposal_to_goal",
    // Event Notifications
    "event_submitted_for_review",
    "event_approved",
    "event_status_changed",
    "event_invitation",
    "event_artist_added",
    "event_host_invited",
    "event_host_change_requested",
    "event_host_change_decided",
    "event_guest_confirmed",
    "review_reply_received",
    "event_review_prompt",
    "event_attendance_prompt",
    "review_hidden_pending",
    "review_removed",
    "review_restored",
    "song_hidden",
    "song_restored",
    "ranking_stale_reminder",
    "ranking_grace_period_ended",
    "user_verified",
    "user_verification_request",
    "user_verification_clarification_requested",
    "user_verification_reply_received",
    "user_verification_rejected",
    "user_becomes_member",
    "proof_of_humanity_verified",
    "pm_received",
    "contact_request_received",
    "contact_request_accepted",
    // Summary Types (for user configuration)
    "COMMUNITY_FOLLOW_REQUEST",
    "COMMUNITY_NEW_FOLLOWER",
    "POSTS_ALL",
    "PROPOSALS_ALL",
    "ISSUES_ALL",
    "TASKS_ALL",
    "GOALS_ALL",
    "ACCOUNT_ALL",
] as const;

export const notificationTypeSchema = z.enum(notificationTypeValues);

// Define which notification types are summary types for UI configuration
export const summaryNotificationTypes = [
    "COMMUNITY_FOLLOW_REQUEST",
    "COMMUNITY_NEW_FOLLOWER",
    "POSTS_ALL",
    "PROPOSALS_ALL",
    "ISSUES_ALL",
    "TASKS_ALL",
    "GOALS_ALL",
    "ACCOUNT_ALL",
] as const;
export type SummaryNotificationType = (typeof summaryNotificationTypes)[number];

export const summaryNotificationTypeDetails: Record<
    SummaryNotificationType,
    { label: string; moduleHandle?: string; mapsTo?: NotificationType[] }
> = {
    COMMUNITY_FOLLOW_REQUEST: { label: "Follow Request", moduleHandle: "members", mapsTo: ["follow_request"] }, // Technically 'members' or 'general'
    COMMUNITY_NEW_FOLLOWER: { label: "New Follower", moduleHandle: "members", mapsTo: ["new_follower"] }, // Technically 'members' or 'general'
    POSTS_ALL: {
        label: "Noticeboard",
        moduleHandle: "feed",
        mapsTo: ["post_comment", "comment_reply", "post_like", "comment_like", "post_mention", "comment_mention"],
    },
    PROPOSALS_ALL: {
        label: "Proposals",
        moduleHandle: "proposals",
        mapsTo: [
            "proposal_submitted_for_review",
            "proposal_moved_to_voting",
            "proposal_approved_for_voting",
            "proposal_resolved",
            "proposal_resolved_voter",
            "proposal_vote",
        ],
    },
    ISSUES_ALL: {
        label: "Issues",
        moduleHandle: "issues",
        mapsTo: ["issue_submitted_for_review", "issue_approved", "issue_assigned", "issue_status_changed"],
    },
    TASKS_ALL: {
        label: "Tasks", // Changed label
        moduleHandle: "tasks", // Tasks module might also handle ranking notifications
        mapsTo: [
            "task_submitted_for_review",
            "task_changes_requested",
            "task_verified",
            "task_approved",
            "task_assigned",
            "task_accepted",
            "task_shift_signup",
            "task_shift_confirmed",
            "task_shift_declined",
            "task_shift_attendance_verified",
            "task_status_changed",
            "task_claim_submitted",
            "task_claim_approved",
            "task_claim_declined",
            "ranking_stale_reminder",
            "ranking_grace_period_ended",
        ],
    },
    GOALS_ALL: {
        label: "Goals",
        moduleHandle: "goals",
        mapsTo: [
            "goal_submitted_for_review",
            "goal_approved",
            "goal_status_changed",
            "goal_completed",
            "proposal_to_goal",
        ],
    },
    ACCOUNT_ALL: {
        label: "Account",
        moduleHandle: "account",
        mapsTo: ["user_verified"],
    },
};

export const entityTypeSchema = z.enum([
    "CIRCLE",
    "POST",
    "COMMENT",
    "PROPOSAL",
    "ISSUE",
    "TASK",
    "GOAL",
    "USER", // For user-level notifications not tied to a specific sub-entity instance
]);
export type EntityType = z.infer<typeof entityTypeSchema>;

export const userNotificationSettingSchema = z.object({
    _id: z.any().optional(),
    userId: didSchema, // User's identifier
    entityId: z.string(), // ID of the specific entity instance (e.g., circleId, postId). Could be userId if entityType is USER.
    entityType: entityTypeSchema,
    notificationType: notificationTypeSchema,
    isEnabled: z.boolean(),
    pausedUntil: z.date().optional(), // For pausing individual notification types
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});
export type UserNotificationSetting = z.infer<typeof userNotificationSettingSchema>;

export const defaultNotificationSettingSchema = z.object({
    _id: z.any().optional(),
    entityType: entityTypeSchema,
    notificationType: notificationTypeSchema,
    defaultIsEnabled: z.boolean(),
    requiredPermission: z.string().optional(), // Key for a permission check, e.g., "CAN_APPROVE_MEMBERSHIP_REQUESTS"
});
export type DefaultNotificationSetting = z.infer<typeof defaultNotificationSettingSchema>;

// Type for the structured notification settings used by the frontend and getPrivateUser
export type GroupedNotificationSettings = Record<
    EntityType,
    Record<string, Record<NotificationType, { isEnabled: boolean; isConfigurable: boolean }>>
>;

// Define all onboarding steps in a single place for consistency
export const ONBOARDING_STEPS = [
    "welcome",
    "terms",
    "member",
    "mission",
    "profile",
    "location",
    // "sdgs",
    // "skills",
    "final",
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export type ModuleInfo = {
    handle: string;
    name: string;
    description: string;
    readOnly?: boolean;
};

// Proposal stages
export const proposalStageSchema = z.enum(["draft", "review", "voting", "accepted", "implemented", "rejected"]);

export type ProposalStage = z.infer<typeof proposalStageSchema>;

// Proposal outcome (when resolved)
export const proposalOutcomeSchema = z.enum(["accepted", "rejected"]);

export type ProposalOutcome = z.infer<typeof proposalOutcomeSchema>;

// Proposal model
export const proposalSchema = z.object({
    _id: z.any().optional(),
    circleId: z.string(),
    createdBy: didSchema,
    createdAt: z.date(),
    editedAt: z.date().optional(),
    name: z.string(),
    background: z.string(), // Context, rationale, history
    decisionText: z.string(), // The specific action/request being decided
    images: z.array(mediaSchema).optional(), // Images for the background section
    stage: proposalStageSchema.default("draft"),
    outcome: proposalOutcomeSchema.optional(),
    outcomeReason: z.string().optional(),
    resolvedAtStage: proposalStageSchema.optional(), // Stage when the proposal was resolved
    votingDeadline: z.date().optional(),
    reactions: z.record(z.string(), z.number()).default({}), // For "likes" in voting stage
    userGroups: z.array(z.string()).default([]), // User groups that can see this proposal
    location: locationSchema.optional(), // Added location field
    commentPostId: z.string().optional(), // Optional link to a shadow post for comments
    goalId: z.string().optional(), // Optional link to a goal created from this proposal
});

export type Proposal = z.infer<typeof proposalSchema>;

// Display type with author information
export interface ProposalDisplay extends Proposal {
    author: Circle;
    userReaction?: string; // Current user's reaction
    circle?: Circle;
    location?: Location; // Added location field
    rank?: number; // Aggregated rank
    userRank?: number; // User's specific rank
    totalRankers?: number; // Total users who have ranked proposals in this context
    hasUserRanked?: boolean; // Whether the current user has a valid ranking for proposals
    unrankedCount?: number; // Number of 'accepted' proposals the user hasn't ranked yet
    linkedGoal?: GoalDisplay; // Optional linked goal details
}

// Issue stages
export const issueStageSchema = z.enum(["review", "open", "inProgress", "resolved"]);
export type IssueStage = z.infer<typeof issueStageSchema>;
export const issueUrgencySchema = z.enum(["low", "medium", "high", "critical"]);
export type IssueUrgency = z.infer<typeof issueUrgencySchema>;

// Issue model
export const issueSchema = z.object({
    _id: z.any().optional(),
    circleId: z.string(),
    createdBy: didSchema,
    createdAt: z.date(),
    updatedAt: z.date().optional(), // Track updates
    resolvedAt: z.date().optional(), // Track resolution time
    title: z.string(),
    description: z.string(),
    stage: issueStageSchema.default("review"),
    assignedTo: didSchema.optional(), // User DID of the assignee
    userGroups: z.array(z.string()).default([]), // User groups that can see this issue
    location: locationSchema.optional(),
    commentPostId: z.string().optional(), // Optional link to a shadow post for comments
    images: z.array(mediaSchema).optional(), // Optional images/media attached to the issue
    targetDate: z.date().nullable().optional(), // Target date for issue (optional)
    urgency: issueUrgencySchema.optional(),
});

export type Issue = z.infer<typeof issueSchema>;

// Display type with author and assignee information
export interface IssueDisplay extends Issue {
    author: Circle; // Creator's details
    assignee?: Circle; // Assignee's details (optional)
    circle?: Circle; // Circle details
}

// Ranked List for prioritization
export const rankedListSchema = z.object({
    _id: z.any().optional(),
    entityId: z.string(), // ID of the circle or other entity
    type: z.enum(["tasks", "goals", "issues", "proposals", "poll"]), // Added "issues", "proposals"
    userId: z.string(), // User's _id who submitted this ranking
    list: z.array(z.string()), // Ordered array of item IDs
    createdAt: z.date(),
    updatedAt: z.date(),
    isValid: z.boolean().default(true), // Flag to mark if the list is current and usable for aggregation
    becameStaleAt: z.date().optional(), // When the list first became incomplete relative to active items
    lastStaleReminderSentAt: z.date().nullable().optional(), // Track when the stale reminder was last sent
    lastGracePeriodEndedSentAt: z.date().nullable().optional(), // Track when the grace period ended notification was last sent
});

export type RankedList = z.infer<typeof rankedListSchema>;

// Task stages (mirroring Issue stages for now)
export const taskStageSchema = z.enum(["review", "open", "inProgress", "resolved"]);
export type TaskStage = z.infer<typeof taskStageSchema>;
export const taskPrioritySchema = z.enum(["low", "medium", "high", "critical"]);
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export const taskTypeSchema = z.enum(["outcome", "shift"]);
export type TaskType = z.infer<typeof taskTypeSchema>;
export const taskParticipantAttendanceStatusSchema = z.enum(["attended", "did_not_attend"]);
export type TaskParticipantAttendanceStatus = z.infer<typeof taskParticipantAttendanceStatusSchema>;
export const taskClaimStatusSchema = z.enum(["pending", "approved", "declined", "withdrawn", "closed"]);
export type TaskClaimStatus = z.infer<typeof taskClaimStatusSchema>;
export const taskClaimSchema = z.object({
    claimId: z.string(),
    claimantDid: didSchema,
    status: taskClaimStatusSchema,
    createdAt: z.date(),
    reviewedAt: z.date().optional(),
    reviewedBy: didSchema.optional(),
    note: z.string().optional(),
});
export type TaskClaim = z.infer<typeof taskClaimSchema>;
export const taskParticipantSchema = z.object({
    userDid: didSchema,
    joinedAt: z.date(),
    verifiedAt: z.date().optional(),
    verifiedBy: didSchema.optional(),
    attendanceStatus: taskParticipantAttendanceStatusSchema.optional(),
    attendanceVerifiedAt: z.date().optional(),
    attendanceVerifiedBy: didSchema.optional(),
    attendanceNote: z.string().optional(),
});
export type TaskParticipant = z.infer<typeof taskParticipantSchema>;

// Task model (mirroring Issue model)
export const taskSchema = z.object({
    _id: z.any().optional(),
    circleId: z.string(),
    createdBy: didSchema,
    createdAt: z.date(),
    updatedAt: z.date().optional(), // Track updates
    resolvedAt: z.date().optional(), // Track resolution time
    title: z.string(),
    description: z.string(),
    stage: taskStageSchema.default("review"),
    assignedTo: didSchema.optional(), // User DID of the assignee
    acceptedAt: z.date().optional(),
    acceptedBy: didSchema.optional(),
    submittedForReviewAt: z.date().optional(),
    submittedForReviewBy: didSchema.optional(),
    reviewRequestedChangesAt: z.date().optional(),
    reviewRequestedChangesBy: didSchema.optional(),
    reviewRequestedChangesNote: z.string().optional(),
    claims: z.array(taskClaimSchema).optional(),
    claimApprovedAt: z.date().optional(),
    claimApprovedBy: didSchema.optional(),
    verifiedAt: z.date().optional(),
    verifiedBy: didSchema.optional(),
    taskType: taskTypeSchema.optional(),
    slots: z.number().int().positive().optional(),
    shiftStartTime: z.string().optional(),
    shiftDurationMinutes: z.number().int().positive().optional(),
    participants: z.array(taskParticipantSchema).optional(),
    participantNotes: z.string().optional(),
    userGroups: z.array(z.string()).default([]), // User groups that can see this task
    location: locationSchema.optional(),
    commentPostId: z.string().optional(), // Optional link to a shadow post for comments
    noticeboardPostId: z.string().optional(), // Optional link to a promoted noticeboard post
    images: z.array(mediaSchema).optional(), // Optional images/media attached to the task
    targetDate: z.date().nullable().optional(), // Target date for task (optional)
    goalId: z.string().optional(), // Optional link to a goal
    eventId: z.string().optional(), // Optional link to an event
    priority: taskPrioritySchema.optional(),
    taskGroup: z.string().optional(),
});

export type Task = z.infer<typeof taskSchema>;

// Display type with author and assignee information (mirroring IssueDisplay)
export interface TaskDisplay extends Task {
    author: Circle; // Creator's details
    assignee?: Circle; // Assignee's details (optional)
    circle?: Circle; // Circle details
    participantProfiles?: Circle[];
    verifier?: Circle;
    contributionNote?: string;
    rank?: number; // Aggregated task rank
    goal?: GoalDisplay; // Associated goal details
    event?: EventDisplay; // Associated event details
    // Set instead of participantNotes for viewers who aren't signed up (D3, shapeTaskNotesForViewer).
    participantNotesHidden?: boolean;
    // Set for viewers who don't manage the task (2026-11-16): their participants[] holds only confirmed
    // participants and their own entry, so the number of pending sign-ups (theirs included) comes here,
    // for "N pending" and "full" (getShiftPendingCount / getShiftSignedUpCount).
    pendingParticipantCount?: number;
}

export const fundingAskStatusSchema = z.enum(["draft", "open", "in_progress", "completed", "closed"]);
export type FundingAskStatus = z.infer<typeof fundingAskStatusSchema>;

export const fundingAskCategorySchema = z.enum([
    "materials",
    "transport",
    "clothing",
    "education",
    "tools",
    "household",
    "health",
    "other",
]);
export type FundingAskCategory = z.infer<typeof fundingAskCategorySchema>;

export const fundingAskTrustBadgeTypeSchema = z.enum(["circle_admin", "verified_member", "proxy_ask", "member_ask"]);
export type FundingAskTrustBadgeType = z.infer<typeof fundingAskTrustBadgeTypeSchema>;

export const fundingAskCurrencySchema = z.enum(["ZAR", "USD", "EUR"]);
export type FundingAskCurrency = z.infer<typeof fundingAskCurrencySchema>;

export const fundingAskBeneficiaryTypeSchema = z.enum(["self", "person", "family", "community", "group", "project", "other"]);
export type FundingAskBeneficiaryType = z.infer<typeof fundingAskBeneficiaryTypeSchema>;

export const fundingAskItemStatusSchema = z.enum(["draft", "open", "completed", "closed"]);
export type FundingAskItemStatus = z.infer<typeof fundingAskItemStatusSchema>;

export const fundingAskItemSchema = z.object({
    title: z.string().trim().min(1),
    category: fundingAskCategorySchema,
    price: z.number().nonnegative(),
    currency: fundingAskCurrencySchema,
    quantity: z.number().positive().optional(),
    unitLabel: z.string().max(80).optional(),
    note: z.string().max(280).optional(),
    status: fundingAskItemStatusSchema.default("open"),
    // Legacy field kept to normalize pre-reshape documents safely.
    name: z.string().trim().optional(),
});
export type FundingAskItem = z.infer<typeof fundingAskItemSchema>;

export const fundingAskSchema = z.object({
    _id: z.any().optional(),
    circleId: z.string(),
    circleHandleSnapshot: z.string(),
    createdByDid: didSchema,
    createdByHandleSnapshot: z.string().optional(),
    title: z.string(),
    shortStory: z.string(),
    description: z.string().optional(),
    category: fundingAskCategorySchema.optional(),
    amount: z.number().nonnegative().optional(),
    currency: fundingAskCurrencySchema.optional(),
    items: z.array(fundingAskItemSchema).default([]).optional(),
    quantity: z.number().positive().optional(),
    unitLabel: z.string().max(80).optional(),
    status: fundingAskStatusSchema.default("draft"),
    isProxy: z.boolean().default(false),
    beneficiaryType: fundingAskBeneficiaryTypeSchema.default("self"),
    beneficiaryName: z.string().optional(),
    beneficiaryDid: didSchema.optional(),
    proxyNote: z.string().optional(),
    completionPlan: z.string().optional(),
    completionNote: z.string().optional(),
    coverImage: fileInfoSchema.optional(),
    trustBadgeType: fundingAskTrustBadgeTypeSchema.default("member_ask"),
    activeSupporterDid: didSchema.optional(),
    activeSupporterHandleSnapshot: z.string().optional(),
    activeSupportStartedAt: z.date().optional(),
    noticeboardPostId: z.string().optional(),
    completedAt: z.date().optional(),
    closedAt: z.date().optional(),
    createdAt: z.date(),
    updatedAt: z.date(),
});

export type FundingAsk = z.infer<typeof fundingAskSchema>;

export interface FundingAskDisplay extends FundingAsk {
    circle?: Circle;
    creator?: Circle;
    activeSupporter?: Circle;
}

/**
 * Event stages
 */
export const eventStageSchema = z.enum(["draft", "review", "open", "cancelled"]);
export type EventStage = z.infer<typeof eventStageSchema>;

/**
 * Event visibility
 */
export const eventGuestAttendanceSchema = z.enum(["attended", "no_show"]);
export type EventGuestAttendance = z.infer<typeof eventGuestAttendanceSchema>;

export const eventVisibilitySchema = z.enum(["public", "private"]);
export type EventVisibility = z.infer<typeof eventVisibilitySchema>;

export const peerifyEventLocationDisclosureSchema = z.enum([
    "public",
    "approximate",
    "secret_after_acceptance",
    "to_be_disclosed",
]);
export type PeerifyEventLocationDisclosure = z.infer<typeof peerifyEventLocationDisclosureSchema>;

export const peerifyEventVenueDisclosureSchema = z.enum([
    "public",
    "venue_to_be_disclosed",
    "secret_after_acceptance",
    "one_off_location",
]);
export type PeerifyEventVenueDisclosure = z.infer<typeof peerifyEventVenueDisclosureSchema>;

export const peerifyEventAccessModeSchema = z.enum([
    "open_rsvp",
    "approval_required",
    "ticket_required",
    "invite_only",
]);
export type PeerifyEventAccessMode = z.infer<typeof peerifyEventAccessModeSchema>;

export const peerifyEventMetadataSchema = z.object({
    venueDisclosure: peerifyEventVenueDisclosureSchema.optional(),
    locationDisclosure: peerifyEventLocationDisclosureSchema.optional(),
    accessMode: peerifyEventAccessModeSchema.optional(),
    publicLocationLabel: z.string().optional(),
    privateLocationNote: z.string().optional(),
    // Event guests (2026-11-20): shown only to confirmed guests and the event's organisers (e.g. the
    // exact address or a door code). Never in the public metadata (sanitizePeerifyPublicEventMetadata
    // is an allowlist); confirmed guests get it from getEventGuestDetailsAction.
    guestNote: z.string().max(2000).optional(),
    // Places sold or given away outside Peerify (2026-11-22), counted against the capacity. For the
    // people who can edit the event only: left out of the public metadata like guestNote. Set from
    // the form's own "placesTakenOutside" field, never from this JSON (parsePeerifyEventMetadata).
    placesTakenOutside: z.number().int().min(0).optional(),
    publicMapLocation: locationSchema.optional(),
    publicMapDisplay: z.enum(["exact", "area"]).optional(),
    publicMapRadiusKm: z.number().positive().optional(),
    venueCircleId: z.string().optional(),
    // Informational only — no ticketing/payment processing wired to these. `ticketed` is the
    // sole determinant of whether price/currency/paymentInfo are ever persisted or displayed —
    // see parsePeerifyEventMetadata/mergePeerifyEventMetadata in events/actions.ts.
    ticketed: z.boolean().optional(),
    price: z.number().nonnegative().optional(),
    currency: z.string().optional(),
    paymentInfo: z.string().optional(),
});
export type PeerifyEventMetadata = z.infer<typeof peerifyEventMetadataSchema>;

/**
 * Recurrence model
 */
export const recurrenceSchema = z.object({
    frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
    interval: z.number().min(1).default(1),
    endDate: z.date().optional(),
    count: z.number().optional(),
});
export type Recurrence = z.infer<typeof recurrenceSchema>;

/**
 * Event model
 */
export const eventSchema = z.object({
    _id: z.any().optional(),
    circleId: z.string(),
    // Additional artist/band circles performing at this event (multi-artist support). circleId
    // above remains the primary/owning circle; these are supplemental.
    additionalArtistCircleIds: z.array(z.string()).optional(),
    // Subset of additionalArtistCircleIds whose circle admins have been granted full edit rights
    // on this event.
    artistAdminCircleIds: z.array(z.string()).optional(),
    createdBy: didSchema,
    createdAt: z.date(),
    updatedAt: z.date().optional(), // Track updates
    title: z.string(),
    description: z.string(),
    stage: eventStageSchema.default("draft"),
    visibility: eventVisibilitySchema.default("public"),
    userGroups: z.array(z.string()).default([]), // User groups that can see this event
    location: locationSchema.optional(),
    metadata: z
        .object({
            peerify: peerifyEventMetadataSchema.optional(),
        })
        .passthrough()
        .optional(),
    commentPostId: z.string().optional(), // Optional link to a shadow post for comments
    noticeboardPostId: z.string().optional(), // Optional link to a promoted noticeboard post
    // Host's intent to share this event on the Noticeboard, captured while the event may still be
    // draft/review. The linked post itself is only created/synced once the event transitions to
    // "open" (see changeEventStageAction) — this flag is what that transition checks.
    publishToNoticeboard: z.boolean().optional(),
    images: z.array(mediaSchema).optional(), // Optional images/media attached to the event
    // Format
    isVirtual: z.boolean().optional(),
    virtualUrl: z.string().url().optional(),
    isHybrid: z.boolean().optional(),
    // Schedule
    startAt: z.date(),
    endAt: z.date(),
    allDay: z.boolean().optional(),
    // Classification
    categories: z.array(z.string()).optional(),
    causes: z.array(z.string()).optional(),
    // Fixed-enum venue/event feature-icon tags, snapshotted from the host Circle's
    // defaultEventTags at creation time (see createEventAction) and independently overridable
    // per event thereafter.
    tags: eventTagsSchema.optional(),
    // Capacity
    capacity: z.number().optional(),
    // Guests an organiser confirmed among those who clicked Attend (event guests, 2026-11-20). Never
    // more than `capacity`. Server only: not in SAFE_EVENT_PROJECTION or PUBLIC_EVENT_PROJECTION;
    // pages get a count (EventDisplay.placesTaken) and the guest list action the names.
    // Attendance (reviews, step 1, 2026-12-07): once the event has started, organisers tick who came.
    // A confirmed guest counts as attended unless `attendance` is "no_show" (countsAsAttended).
    guestConfirmations: z
        .array(
            z.object({
                userDid: didSchema,
                confirmedAt: z.date(),
                confirmedBy: didSchema,
                attendance: eventGuestAttendanceSchema.optional(),
                attendanceMarkedAt: z.date().optional(),
                attendanceMarkedBy: didSchema.optional(),
                // When this guest got "Review this show" (reviews, step 11): set once, atomically, by the
                // hourly prompt or by an organiser ticking them as attended after the show. Never twice.
                reviewPromptedAt: z.date().optional(),
            }),
        )
        .optional(),
    // Invitations
    invitations: z.array(didSchema).optional(),
    // The person named as host of the event (event host v1, 2026-12-26), separate from the venue (the
    // event's circle), which keeps full control. Set by addEventHostAction as "pending", "accepted" by
    // that person only; declining or removing unsets it. Server only: in no event projection, and
    // stripped from every event a page or action sends (stripEventHost), for managers and platform
    // admins too. Pages get EventDisplay.hostedBy / hostInvite instead.
    // editAccess (2026-12-26): the venue gave the accepted host edit access to this event, the rights
    // an added artist's admins have (setEventHostEditAccessAction). Off unless true. Kept inside the
    // host record, so declining, removal or account deletion ends it with the record.
    host: z
        .object({
            userDid: didSchema,
            circleId: z.string(),
            status: z.enum(["pending", "accepted"]),
            invitedAt: z.date(),
            respondedAt: z.date().optional(),
            editAccess: z.boolean().optional(),
        })
        .optional(),
    // When the "Review this show" prompts went out (reviews, step 11): set once, atomically, by the
    // event-review-prompts cron before it notifies, so a show is never prompted twice. Server only: in
    // no event projection.
    reviewPromptSentAt: z.date().optional(),
    // Recurrence
    recurrence: z
        .object({
            frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
            interval: z.number().min(1).default(1),
            endDate: z.date().optional(),
            count: z.number().optional(),
        })
        .optional(),
});

export type Event = z.infer<typeof eventSchema>;

/**
 * Display type for Events
 */
export interface EventDisplay extends Event {
    author: Circle; // Creator's details
    circle?: Circle; // Circle details
    attendees?: number; // Aggregated RSVP count (e.g., 'going')
    // Places taken: confirmed guests + places taken outside Peerify (for "N tickets left"). Never who,
    // and never the two parts: the outside count is for organisers only (2026-11-22).
    placesTaken?: number;
    userRsvpStatus?: "going" | "interested" | "none"; // Current user RSVP status
    // Event host v1 (2026-12-26): built per viewer by loadEventHostView, never the raw `host`.
    // hostedBy: an accepted host, for everyone who may see the event. hostInvite: a pending
    // invitation, only for the invited person (forViewer) and the event's managers.
    hostedBy?: EventHostIdentity;
    hostInvite?: { host: EventHostIdentity; forViewer: boolean };
    viewerIsHost?: boolean;
    // Whether the accepted host has edit access to this event: for the venue side and the host only.
    hostEditAccess?: boolean;
    // The viewer may switch the host's edit access (the venue side: hasVenueSideEventAccess).
    canSetHostEditAccess?: boolean;
}

// The only host fields that ever reach a browser: no DID, id, location or anything else.
export type EventHostIdentity = { name: string; handle: string; picture?: { url: string } };

/**
 * Event RSVP model
 */
export const eventRsvpSchema = z.object({
    _id: z.any().optional(),
    eventId: z.string(),
    circleId: z.string(),
    userDid: didSchema,
    status: z.enum(["going", "interested", "cancelled", "waitlist"]),
    selectedRoles: z.array(z.string()).optional(), // Optional roles/chores
    isPublic: z.boolean().optional(), // Whether this RSVP is publicly visible
    message: z.string().max(500).optional(), // Optional public message to display
    createdAt: z.date(),
    updatedAt: z.date(),
});
export type EventRsvp = z.infer<typeof eventRsvpSchema>;

/**
 * Event Invitation model
 */
export const eventInvitationSchema = z.object({
    _id: z.any().optional(),
    eventId: z.string(),
    circleId: z.string(),
    userDid: didSchema,
    status: z.enum(["pending", "accepted", "declined"]),
    createdAt: z.date(),
    updatedAt: z.date(),
});
export type EventInvitation = z.infer<typeof eventInvitationSchema>;

/**
 * A request to change an event's host circle, created when the requesting user is not an admin
 * of the target circle (an admin of the target can reassign the host instantly, no request
 * needed — see requestEventHostChangeAction). Modeled on membershipRequestSchema's
 * pending/approved/rejected shape.
 */
export const eventHostChangeRequestSchema = z.object({
    _id: z.any().optional(),
    eventId: z.string(),
    fromCircleId: z.string(),
    toCircleId: z.string(),
    requestedBy: didSchema,
    status: z.enum(["pending", "approved", "rejected"]),
    requestedAt: z.date(),
    approvedAt: z.date().optional(),
    rejectedAt: z.date().optional(),
});
export type EventHostChangeRequest = z.infer<typeof eventHostChangeRequestSchema>;

// Goal stages
export const goalStageSchema = z.enum(["review", "open", "completed"]); // Replaced "resolved" with "completed"
export type GoalStage = z.infer<typeof goalStageSchema>;

// Goal model
export const goalSchema = z.object({
    _id: z.any().optional(),
    circleId: z.string(),
    createdBy: didSchema,
    createdAt: z.date(),
    updatedAt: z.date().optional(), // Track updates
    resolvedAt: z.date().optional(), // Track resolution time - consider renaming to completedAt or removing if stage 'completed' implies this
    completedAt: z.date().optional(), // Explicitly for completion
    title: z.string(),
    description: z.string(),
    stage: goalStageSchema.default("review"), // Use goalStageSchema
    targetDate: z.date().nullable().optional(), // Added targetDate
    userGroups: z.array(z.string()).default([]), // User groups that can see this goal
    location: locationSchema.optional(),
    commentPostId: z.string().optional(), // Optional link to a shadow post for comments
    images: z.array(mediaSchema).optional(), // Optional images/media attached to the goal
    proposalId: z.string().optional(), // Optional link to the proposal this goal was created from
    followers: z.array(didSchema).optional(), // Array of user DIDs following the goal
    // Fields for completed goal result
    resultSummary: z.string().optional(),
    resultImages: z.array(mediaSchema).optional(),
    resultPostId: z.string().optional(), // ID of the "victory" post associated with the completed goal
});

export type Goal = z.infer<typeof goalSchema>;

// Display type with author and assignee information (mirroring IssueDisplay)
export interface GoalDisplay extends Goal {
    author: Circle; // Creator's details
    circle?: Circle; // Circle details
    // Removed rank?: number;
    // Ensure new fields are available if needed for display
    // completedAt?: Date;
    // resultSummary?: string;
    // resultImages?: Media[];
    // resultPostId?: string;
}

export const humanityVerificationSchema = z.object({
    _id: z.any().optional(),
    verifierDid: didSchema,
    subjectDid: didSchema,
    level: humanityVerificationLevelSchema,
    note: z.string().optional(),
    createdAt: z.date(),
    updatedAt: z.date(),
    revokedAt: z.date().nullable().optional(),
});

export type HumanityVerification = z.infer<typeof humanityVerificationSchema>;

export interface HumanityVerificationDisplay extends HumanityVerification {
    verifier?: Circle | null;
}

// Reviews (reviews, step 3, 2026-12-07). Written text only, no ratings. An event review is written
// by an attended guest or crew; a member review needs no event. One per author per artist (and per
// event). Read publicly only through shapeReviewForPublic (lib/data/review.ts), which drops the author
// of an anonymous review. Host feedback (ratings, tags, the evening comment) lives elsewhere.
export const reviewKindSchema = z.enum(["event", "member"]);
export const reviewAuthorRoleSchema = z.enum(["guest", "crew", "member"]);
export const reviewVisibilitySchema = z.enum(["private", "public_anonymous", "public_named"]);
export const reviewHiddenReasonSchema = z.enum(["artist_flag", "superadmin"]);

export const reviewSchema = z.object({
    _id: z.any().optional(),
    kind: reviewKindSchema,
    subjectCircleId: z.string(),
    eventId: z.string().optional(),
    authorDid: didSchema,
    authorRole: reviewAuthorRoleSchema,
    text: z.string(),
    visibility: reviewVisibilitySchema,
    featuredAt: z.date().optional(),
    reply: z
        .object({
            text: z.string(),
            authorDid: didSchema,
            createdAt: z.date(),
            updatedAt: z.date(),
        })
        .optional(),
    hiddenAt: z.date().optional(),
    hiddenReason: reviewHiddenReasonSchema.optional(),
    removedAt: z.date().optional(),
    createdAt: z.date(),
    updatedAt: z.date(),
});

// Reports (reviews, step 12, 2026-12-08). Generic, so posts, comments and users can be added as target
// types later; reviews only for now. A report from an admin of the reviewed artist ("subject_admin")
// hides the review at once until a superadmin removes or restores it; anyone else's only queues it.
// Who reported is never shown to anyone, superadmins included. The "restored flags" count per artist
// is calculated from here (G6), never stored on the circle.
export const reportTargetTypeSchema = z.enum(["review"]);
export const reportReasonSchema = z.enum(["spam", "abusive", "not_genuine", "private_info", "other"]);
export const reportReporterRoleSchema = z.enum(["subject_admin", "user"]);
export const reportStatusSchema = z.enum(["open", "removed", "restored", "dismissed"]);
export const REPORT_NOTE_MAX_LENGTH = 500;

export const reportSchema = z.object({
    _id: z.any().optional(),
    targetType: reportTargetTypeSchema,
    targetId: z.string(),
    // The circle the target belongs to (for a review: the reviewed artist).
    subjectCircleId: z.string().optional(),
    reporterDid: z.string(),
    reporterRole: reportReporterRoleSchema,
    reason: reportReasonSchema,
    note: z.string().max(REPORT_NOTE_MAX_LENGTH).optional(),
    status: reportStatusSchema,
    resolvedBy: z.string().optional(),
    resolvedAt: z.date().optional(),
    createdAt: z.date(),
});

export type ReportReason = z.infer<typeof reportReasonSchema>;
export type ReportStatus = z.infer<typeof reportStatusSchema>;
export type Report = z.infer<typeof reportSchema>;

export type ReviewKind = z.infer<typeof reviewKindSchema>;
export type ReviewAuthorRole = z.infer<typeof reviewAuthorRoleSchema>;
export type ReviewVisibility = z.infer<typeof reviewVisibilitySchema>;
export type Review = z.infer<typeof reviewSchema>;

// Host feedback (reviews, step 6, 2026-12-07): a guest's private rating of the evening for the host.
// Only the event's guest-list managers read it (canReadHostFeedback: the creator and "See and manage
// guests" on the host circle; platform admins don't). It has no public projection, and no field of it
// is ever copied elsewhere.
export const HOST_FEEDBACK_TAGS = [
    "welcoming_host",
    "great_atmosphere",
    "good_sound",
    "comfortable_space",
    "easy_to_find",
    "matched_description",
] as const;
export const hostFeedbackTagSchema = z.enum(HOST_FEEDBACK_TAGS);
export type HostFeedbackTag = z.infer<typeof hostFeedbackTagSchema>;

export const hostFeedbackSchema = z.object({
    _id: z.any().optional(),
    eventId: z.string(),
    hostCircleId: z.string(),
    authorDid: didSchema,
    rating: z.number().int().min(1).max(5),
    tags: z.array(hostFeedbackTagSchema),
    note: z.string().optional(),
    eveningComment: z.string().optional(),
    createdAt: z.date(),
    updatedAt: z.date(),
});
export type HostFeedback = z.infer<typeof hostFeedbackSchema>;

export const notificationSchema = z.object({
    _id: z.any().optional(),
    userId: didSchema,
    type: notificationTypeSchema,
    content: z.any(),
    isRead: z.boolean().default(false),
    createdAt: z.date(),
    lastEmailedAt: z.date().optional(),
    // Top level, outside content, so it doesn't depend on what content embeds. Set on connection
    // request notifications: who sent the request, and how it ended once it's acted on.
    actorDid: didSchema.optional(),
    resolution: z.enum(["accepted", "declined", "withdrawn"]).optional(),
});

export type ConnectionRequestResolution = NonNullable<Notification["resolution"]>;

export type Notification = z.infer<typeof notificationSchema>;

// One doc per subscribed browser/device (a user can have several), unlike the single-value
// emailX/pushX preference booleans on circleSchema.
export const pushSubscriptionSchema = z.object({
    _id: z.any().optional(),
    userId: didSchema,
    endpoint: z.string(),
    keys: z.object({
        p256dh: z.string(),
        auth: z.string(),
    }),
    userAgent: z.string().optional(),
    createdAt: z.date(),
    lastSeenAt: z.date().optional(),
});

export type PushSubscriptionDoc = z.infer<typeof pushSubscriptionSchema>;

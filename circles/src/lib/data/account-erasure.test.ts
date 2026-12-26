// Run: bun test src/lib/data/account-erasure.test.ts
// The database is a set of in-memory fake collections, both storage buckets in-memory sets, the
// vector DB a spy and USERS_DIR a temp directory, so nothing real is touched.
//
// Alice (A) is erased. She has rows in every collection, an auto-created artist circle of her own
// (ART), and is co-admin of Bob's artist circle (CO). Bob (B) and Carol (C) have their own content,
// some of it pointing at Alice. After erasure no document may contain Alice's DID, email or circle
// ids (mention markup inside other people's text excepted), no file may remain under her prefixes,
// and everything of Bob's and Carol's that doesn't hang off Alice's content must be unchanged.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import fs from "fs";
import os from "os";
import path from "path";
import { ObjectId } from "mongodb";
import { createFakeCollection, type FakeCollection } from "@/lib/testing/fake-collection";

const NAMES = [
    "circles",
    "members",
    "membershipRequests",
    "crewApplications",
    "adminInvitations",
    "feeds",
    "posts",
    "comments",
    "reactions",
    "chatRooms",
    "chatRoomMembers",
    "proposals",
    "issues",
    "tasks",
    "tracks",
    "tracksTakenDown",
    "trackTakedowns",
    "fundingAsks",
    "goals",
    "events",
    "eventRsvps",
    "eventInvitations",
    "eventHostChangeRequests",
    "goalMembers",
    "rankedLists",
    "aggregateRanks",
    "userNotificationSettings",
    "notifications",
    "pushSubscriptions",
    "chatConversations",
    "chatMessageDocs",
    "chatReadStates",
    "messageEmailReminders",
    "userRelationships",
    "humanityVerifications",
    "reviews",
    "reports",
    "hostFeedback",
    "capturedEmails",
    "verifications",
    "verificationMessages",
    "adminRoleRemovalRequests",
    "detachCircleRequests",
    "attachCircleRequests",
    "peerify_pledges",
    "spaces",
    "audioDeletions",
] as const;
type Name = (typeof NAMES)[number];
let cols = {} as Record<Name, FakeCollection>;
const reset = () => {
    cols = Object.fromEntries(NAMES.map((n) => [n, createFakeCollection()])) as typeof cols;
};
reset();

const wrap = (n: Name) => ({
    find: (...a: any[]) => (cols[n] as any).find(...a),
    findOne: (...a: any[]) => (cols[n] as any).findOne(...a),
    countDocuments: (...a: any[]) => (cols[n] as any).countDocuments(...a),
    deleteMany: (...a: any[]) => (cols[n] as any).deleteMany(...a),
    deleteOne: (...a: any[]) => (cols[n] as any).deleteOne(...a),
    updateOne: (...a: any[]) => (cols[n] as any).updateOne(...a),
    updateMany: (...a: any[]) => (cols[n] as any).updateMany(...a),
});
// purge-unverified.ts uses the named exports (Circles, Members, …); account-erasure.ts uses
// db.collection(name). Both read the current fakes.
const dbProxy: Record<string, unknown> = {
    db: { collection: (n: Name) => wrap(n) },
    ...Object.fromEntries(NAMES.map((n) => [n[0].toUpperCase() + n.slice(1), wrap(n)])),
};
mock.module("./db", () => dbProxy);
mock.module("@/lib/data/db", () => dbProxy);

const vdbDeleted: string[] = [];
mock.module("./vdb", () => ({
    deleteVbdCircle: async (id: string) => void vdbDeleted.push(`circle:${id}`),
    deleteVbdPost: async (id: string) => void vdbDeleted.push(`post:${id}`),
}));

const buckets = { public: new Set<string>(), private: new Set<string>() };
mock.module("./storage", () => ({
    listObjectKeysByPrefix: async (bucket: "public" | "private", prefix: string) => {
        if (!prefix || !prefix.endsWith("/")) throw new Error(`bad prefix ${prefix}`);
        return [...buckets[bucket]].filter((k) => k.startsWith(prefix));
    },
    listPrivateObjectsByPrefix: async (prefix: string) => {
        if (!prefix || !prefix.endsWith("/")) throw new Error(`bad prefix ${prefix}`);
        return [...buckets.private].filter((k) => k.startsWith(prefix)).map((key) => ({ key }));
    },
    removeObjectKeys: async (bucket: "public" | "private", keys: string[]) => {
        const unique = [...new Set(keys)];
        if (bucket === "private" && audioFails && unique.some((k) => k.startsWith("audio/"))) {
            throw new Error("storage down");
        }
        for (const k of unique) buckets[bucket].delete(k);
        return unique.length;
    },
}));
let audioFails = false;

const USERS_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "erasure-users-"));
mock.module("../auth/auth", () => ({ USERS_DIR }));
mock.module("@/lib/auth/auth", () => ({ USERS_DIR }));

const { eraseAccount, planAccountErasure, DELETED_USER_DID } = await import("./account-erasure");
const { retryAudioDeletions } = await import("./audio-deletion");

const A = "did:alice:aaaaaaaaaaaa";
const ART_DID = "did:alice-artist:aaaaaaa";
const B = "did:bob:bbbbbbbbbbbbbb";
const C = "did:carol:cccccccccccc";
const EMAIL = "alice@example.test";

const oid = () => new ObjectId();
const A_ID = oid();
const ART_ID = oid();
const CO_ID = oid();
const B_ID = oid();
const V_ID = oid();
const ids = {} as Record<string, ObjectId>;
const id = (name: string) => (ids[name] ??= oid());
const s = (o: ObjectId) => String(o);

function seed() {
    reset();
    for (const k of Object.keys(ids)) delete ids[k];
    buckets.public.clear();
    buckets.private.clear();
    vdbDeleted.length = 0;
    fs.mkdirSync(path.join(USERS_DIR, A), { recursive: true });
    fs.mkdirSync(path.join(USERS_DIR, B), { recursive: true });

    const d = cols;
    d.circles.docs.push(
        {
            _id: A_ID,
            did: A,
            handle: "alice",
            name: "Alice",
            email: EMAIL,
            circleType: "user",
            picture: { url: `/storage/${s(A_ID)}/picture1700.png` },
            tourTeamOfferings: [{ title: "Sound", photos: [{ url: `/storage/${s(A_ID)}/offer1700.jpg` }] }],
        },
        {
            _id: ART_ID,
            did: ART_DID,
            handle: "alice-band",
            circleType: "circle",
            createdBy: A,
            metadata: { peerify: { autoProvisionedFromSignup: true } },
            picture: { url: `/storage/${s(ART_ID)}/picture1700.png` },
        },
        { _id: CO_ID, did: "did:co:1", handle: "bob-and-alice", circleType: "circle", createdBy: B, featuredTrackId: s(id("coTrack")), featuredTrackIds: [s(id("coTrack")), s(id("artTrack"))], members: 2 },
        { _id: B_ID, did: B, handle: "bob", email: "bob@example.test", circleType: "user", bookmarkedCircles: [s(A_ID), s(V_ID)], pinnedCircles: [s(A_ID)] },
        { _id: V_ID, did: "did:venue:1", handle: "venue", circleType: "circle", createdBy: B, verifiedBy: A, members: 3 },
    );
    d.members.docs.push(
        { _id: oid(), userDid: A, circleId: s(A_ID), userGroups: ["admins"] },
        { _id: oid(), userDid: A, circleId: s(ART_ID), userGroups: ["admins"] },
        { _id: oid(), userDid: A, circleId: s(CO_ID), userGroups: ["admins"] },
        { _id: oid(), userDid: B, circleId: s(CO_ID), userGroups: ["admins"] },
        { _id: oid(), userDid: A, circleId: s(V_ID), userGroups: ["members"] },
        { _id: oid(), userDid: B, circleId: s(V_ID), userGroups: ["admins"] },
        { _id: oid(), userDid: C, circleId: s(V_ID), userGroups: ["members"] },
        { _id: oid(), userDid: B, circleId: s(A_ID), userGroups: ["followers"] },
    );
    d.membershipRequests.docs.push({ _id: oid(), userDid: A, circleId: s(V_ID) }, { _id: id("cReq"), userDid: C, circleId: s(V_ID) });
    d.crewApplications.docs.push({ _id: oid(), userDid: A, circleId: s(V_ID), message: "hire me" });
    d.feeds.docs.push(
        { _id: id("aFeed"), circleId: s(A_ID) },
        { _id: id("artFeed"), circleId: s(ART_ID) },
        { _id: id("vFeed"), circleId: s(V_ID) },
    );

    // Events: Alice's own, one she created at the venue, and Bob's that invites her.
    d.events.docs.push(
        { _id: id("aEvent"), circleId: s(A_ID), createdBy: A, commentPostId: s(id("aEventShadow")), images: [{ fileInfo: { url: `/storage/${s(A_ID)}/event1700.png` } }] },
        { _id: id("aEventAtV"), circleId: s(V_ID), createdBy: A, images: [{ fileInfo: { url: `/storage/${s(V_ID)}/aliceevent1700.png` } }] },
        { _id: id("bEvent"), circleId: s(V_ID), createdBy: B, invitations: [A, B], additionalArtistCircleIds: [s(ART_ID), s(CO_ID)], metadata: { peerify: { venueCircleId: s(V_ID) } } },
        // Event guests: Alice confirmed as a guest and confirming Carol; an event that references her only there.
        { _id: id("guestEvent"), circleId: s(CO_ID), createdBy: B, guestConfirmations: [{ userDid: A, confirmedBy: B }, { userDid: C, confirmedBy: A, attendance: "attended", attendanceMarkedBy: A }] },
        // Attendance (2026-12-07): an event that references Alice only as the one who marked attendance.
        { _id: id("markEvent"), circleId: s(CO_ID), createdBy: B, guestConfirmations: [{ userDid: C, confirmedBy: B, attendance: "no_show", attendanceMarkedBy: A }] },
        // Event host v1 (2026-12-26): Bob's venue event with Alice as accepted host, one with her
        // invitation pending, and one with Carol as host (kept).
        { _id: id("hostEvent"), circleId: s(V_ID), createdBy: B, title: "Hosted", host: { userDid: A, circleId: s(A_ID), status: "accepted", invitedAt: new Date(), respondedAt: new Date(), editAccess: true } },
        { _id: id("hostPendingEvent"), circleId: s(V_ID), createdBy: B, title: "Pending", host: { userDid: A, circleId: s(A_ID), status: "pending", invitedAt: new Date() } },
        { _id: id("otherHostEvent"), circleId: s(V_ID), createdBy: B, title: "Carol hosts", host: { userDid: C, circleId: "64e0000000000000000000cc", status: "accepted", invitedAt: new Date() } },
    );
    d.eventRsvps.docs.push(
        { _id: oid(), eventId: s(id("aEvent")), userDid: B },
        { _id: oid(), eventId: s(id("bEvent")), userDid: A },
        { _id: id("cRsvp"), eventId: s(id("bEvent")), userDid: C },
    );
    d.eventInvitations.docs.push({ _id: oid(), eventId: s(id("bEvent")), userDid: A });
    d.eventHostChangeRequests.docs.push({ _id: oid(), eventId: s(id("bEvent")), requestedBy: A, fromCircleId: s(V_ID), toCircleId: s(CO_ID) });

    // Posts
    d.posts.docs.push(
        { _id: id("aPost"), feedId: s(id("aFeed")), createdBy: A, comments: 2, reactions: { like: 1 }, media: [{ fileInfo: { url: `/storage/${s(A_ID)}/feeds/x/img1700.png` } }] },
        { _id: id("aPostAtV"), feedId: s(id("vFeed")), createdBy: A, media: [{ fileInfo: { url: `/storage/${s(V_ID)}/feeds/y/alice1700.png` } }] },
        { _id: id("bPostInAFeed"), feedId: s(id("aFeed")), createdBy: B },
        { _id: id("aEventShadow"), feedId: s(id("vFeed")), createdBy: B, parentItemType: "event" },
        { _id: id("bPost"), feedId: s(id("vFeed")), createdBy: B, content: `hi [Alice](/circles/${s(A_ID)})`, mentions: [{ type: "circle", id: s(A_ID) }, { type: "circle", id: s(V_ID) }], comments: 3, reactions: { like: 1 }, highlightedCommentId: s(id("aComment")) },
        { _id: id("cPost"), feedId: s(id("vFeed")), createdBy: C, comments: 0, reactions: {} },
    );
    d.comments.docs.push(
        { _id: oid(), postId: s(id("aPost")), parentCommentId: null, createdBy: B },
        { _id: id("aComment"), postId: s(id("bPost")), parentCommentId: null, createdBy: A, reactions: { like: 2 }, replies: 1, author: { did: A, email: EMAIL } },
        { _id: id("bReplyToA"), postId: s(id("bPost")), parentCommentId: s(id("aComment")), createdBy: B, reactions: {} },
        { _id: id("bComment"), postId: s(id("bPost")), parentCommentId: null, createdBy: B, reactions: { like: 1 }, replies: 0 },
        { _id: oid(), trackId: s(id("coTrack")), parentCommentId: null, createdBy: A },
        { _id: id("cTrackComment"), trackId: s(id("coTrack")), parentCommentId: null, createdBy: C },
    );
    d.reactions.docs.push(
        { _id: oid(), contentType: "post", contentId: s(id("bPost")), userDid: A, reactionType: "like" },
        { _id: oid(), contentType: "post", contentId: s(id("aPost")), userDid: B, reactionType: "like" },
        { _id: oid(), contentType: "comment", contentId: s(id("bComment")), userDid: A, reactionType: "like" },
        { _id: oid(), contentType: "comment", contentId: s(id("aComment")), userDid: B, reactionType: "like" },
        { _id: oid(), contentType: "track", contentId: s(id("coTrack")), userDid: A, reactionType: "ovation", count: 5 },
        // Song favourites (the Playlist, 2026-12-11): Alice's own go; Carol's on Alice's deleted song go;
        // Carol's on the kept co-run song stays.
        { _id: id("aFavorite"), contentType: "track", contentId: s(id("coTrack")), userDid: A, reactionType: "favorite", count: 1 },
        { _id: id("cFavoriteArt"), contentType: "track", contentId: s(id("artTrack")), userDid: C, reactionType: "favorite", count: 1 },
        { _id: id("cFavoriteCo"), contentType: "track", contentId: s(id("coTrack")), userDid: C, reactionType: "favorite", count: 1 },
        { _id: oid(), contentType: "proposal", contentId: s(id("bProposal")), userDid: A, reactionType: "like" },
        { _id: id("cReaction"), contentType: "proposal", contentId: s(id("bProposal")), userDid: C, reactionType: "like" },
    );

    // Tracks: one in Alice's own artist circle (deleted), one in Bob's co-run circle (kept).
    d.tracks.docs.push(
        { _id: id("artTrack"), artistProfileId: s(ART_ID), createdBy: A, originalKey: `audio/${s(ART_ID)}/t1/original.mp3`, previewKey: `audio/${s(ART_ID)}/t1/preview.mp3` },
        { _id: id("coTrack"), artistProfileId: s(CO_ID), createdBy: A, originalKey: `audio/${s(CO_ID)}/t2/original.mp3`, previewKey: `audio/${s(CO_ID)}/t2/preview.mp3`, commentCount: 2 },
        // BACKLOG 101: a song of hers a superadmin hid (deleted with her circle), and a song in the co-run
        // circle that she, as a superadmin, hid (stays hidden; her DID replaced).
        { _id: id("artHidden"), artistProfileId: s(ART_ID), createdBy: A, originalKey: `audio/${s(ART_ID)}/t3/original.mp3`, previewKey: `audio/${s(ART_ID)}/t3/preview.mp3`, hiddenAt: new Date(), hiddenBy: B, hiddenReason: "rights" },
        { _id: id("coHidden"), artistProfileId: s(CO_ID), createdBy: B, originalKey: `audio/${s(CO_ID)}/t4/original.mp3`, previewKey: `audio/${s(CO_ID)}/t4/preview.mp3`, hiddenAt: new Date(), hiddenBy: A, hiddenReason: "rights" },
    );
    // A song of hers held aside by the emergency script, its files outside her folder (deleted by key).
    d.tracksTakenDown.docs.push({
        _id: id("artHeld"),
        track: { _id: id("artHeld"), artistProfileId: s(ART_ID), createdBy: A, originalKey: "audio/legacy/held-original.mp3", previewKey: "audio/legacy/held-preview.mp3" },
        hiddenAt: new Date(),
        hiddenBy: "Tim",
        hiddenReason: "private",
    });
    // The log of her hide as a superadmin: kept, her DID replaced.
    d.trackTakedowns.docs.push({ _id: id("logByAlice"), trackId: s(id("coHidden")), artistProfileId: s(CO_ID), title: "Co song", action: "hide", by: A, at: new Date(), reason: "rights" });

    // Chat
    d.chatConversations.docs.push(
        { _id: id("dm"), handle: "dm-x", participants: [A, B], dmGrants: [{ kind: "crew", grantedBy: A, circleId: s(V_ID) }, { kind: "crew", grantedBy: B, circleId: s(V_ID) }] },
        { _id: id("dmOnlyAlice"), handle: "dm-y", participants: [A, B] },
        { _id: id("booking"), handle: `peerify-booking-${s(V_ID)}-${A}-1`, participants: [A, B], metadata: { bookerDid: A, bookerName: "Alice" } },
        { _id: id("welcome"), handle: `welcome-${A}`, participants: [A] },
        { _id: id("group"), handle: "venue-group", circleId: s(V_ID), participants: [A, B, C], picture: { url: `/storage/${s(V_ID)}/group1700.png` } },
    );
    d.chatMessageDocs.docs.push(
        { _id: oid(), conversationId: s(id("dm")), senderDid: A, body: "hey", attachments: [{ url: `/storage/${s(A_ID)}/chat1700.png` }] },
        { _id: id("bDmMsg"), conversationId: s(id("dm")), senderDid: B, body: "hi", reactions: [{ emoji: "👍", userDid: A }, { emoji: "🎸", userDid: B }] },
        { _id: oid(), conversationId: s(id("dmOnlyAlice")), senderDid: A, body: "anyone?" },
        { _id: oid(), conversationId: s(id("booking")), senderDid: B, body: "sure, Friday" },
        { _id: oid(), conversationId: s(id("welcome")), senderDid: "did:system:1", body: "welcome" },
        { _id: id("aThread"), conversationId: s(id("group")), senderDid: A, body: "gig?", thread: { title: "gig", replyCount: 1 } },
        { _id: oid(), conversationId: s(id("group")), senderDid: B, body: "yes", threadId: s(id("aThread")) },
        { _id: id("bThread"), conversationId: s(id("group")), senderDid: B, body: "setlist", thread: { title: "setlist", replyCount: 2 } },
        { _id: oid(), conversationId: s(id("group")), senderDid: A, body: "song 1", threadId: s(id("bThread")) },
        { _id: id("cThreadReply"), conversationId: s(id("group")), senderDid: C, body: "song 2", threadId: s(id("bThread")) },
    );
    d.chatReadStates.docs.push(
        { _id: oid(), userDid: A, conversationId: s(id("dm")) },
        { _id: oid(), userDid: B, conversationId: s(id("dmOnlyAlice")) },
        { _id: id("bReadDm"), userDid: B, conversationId: s(id("dm")) },
    );
    d.chatRoomMembers.docs.push({ _id: oid(), userDid: A, chatRoomId: s(id("group")) });
    d.chatRooms.docs.push({ _id: oid(), handle: `dm-${A}-${B}`, dmParticipants: [A, B] });
    d.messageEmailReminders.docs.push({ _id: oid(), senderDid: A, recipientDid: B, conversationId: s(id("dm")) });

    // Tasks, issues, goals, proposals, rankings, funding
    d.tasks.docs.push(
        { _id: oid(), circleId: s(V_ID), createdBy: A, images: [{ fileInfo: { url: `/storage/${s(V_ID)}/task1700.png` } }] },
        {
            _id: id("bTask"),
            circleId: s(V_ID),
            createdBy: B,
            assignedTo: A,
            verifiedBy: A,
            claims: [{ claimantDid: A }, { claimantDid: C, reviewedBy: A }],
            participants: [{ userDid: A }, { userDid: C, verifiedBy: A }],
        },
    );
    d.issues.docs.push({ _id: oid(), circleId: s(V_ID), createdBy: A }, { _id: id("bIssue"), circleId: s(V_ID), createdBy: B, assignedTo: A });
    d.goals.docs.push({ _id: id("aGoal"), circleId: s(V_ID), createdBy: A }, { _id: id("bGoal"), circleId: s(V_ID), createdBy: B, followers: [A, B] });
    d.goalMembers.docs.push({ _id: oid(), userId: s(A_ID), goalId: s(id("bGoal")) }, { _id: oid(), userId: s(B_ID), goalId: s(id("aGoal")) });
    d.proposals.docs.push({ _id: oid(), circleId: s(V_ID), createdBy: A }, { _id: id("bProposal"), circleId: s(V_ID), createdBy: B, reactions: { like: 2 } });
    d.rankedLists.docs.push({ _id: oid(), userId: s(A_ID), entityId: s(V_ID), list: [] }, { _id: id("bList"), userId: s(B_ID), entityId: s(CO_ID), list: [] });
    d.aggregateRanks.docs.push({ _id: oid(), entityId: s(V_ID), rankMap: {} }, { _id: id("coRank"), entityId: s(CO_ID), rankMap: {} });
    d.fundingAsks.docs.push({ _id: oid(), circleId: s(V_ID), createdByDid: A, createdByHandleSnapshot: "alice", coverImage: { url: `/storage/${s(V_ID)}/funding1700.png` } });

    // Notifications and settings
    d.notifications.docs.push(
        { _id: oid(), userId: A, type: "x" },
        { _id: oid(), userId: B, actorDid: A, type: "follow" },
        { _id: oid(), userId: B, type: "legacy", content: { user: { did: A, name: "Alice" } } },
        { _id: oid(), userId: C, type: "comment", content: { postId: s(id("aPost")) } },
        { _id: id("cNotif"), userId: B, actorDid: C, type: "comment", content: { postId: s(id("bPost")) } },
    );
    d.pushSubscriptions.docs.push({ _id: oid(), userId: A, endpoint: "https://push.example/a" });
    d.userNotificationSettings.docs.push({ _id: oid(), userId: A, entityId: s(V_ID) }, { _id: oid(), userId: B, entityId: s(A_ID), entityType: "USER" });
    d.userRelationships.docs.push({ _id: oid(), fromDid: A, toDid: B }, { _id: oid(), fromDid: C, toDid: A }, { _id: id("bcRel"), fromDid: B, toDid: C });
    d.humanityVerifications.docs.push({ _id: oid(), subjectDid: A, verifierDid: B }, { _id: id("bVouchedByA"), subjectDid: B, verifierDid: A });
    const OTHER_ARTIST = s(id("otherArtist"));
    const review = (extra: Record<string, unknown>) => ({ kind: "event", authorRole: "guest", text: "Great", visibility: "public_named", ...extra });
    d.reviews.docs.push(
        { _id: id("aReview"), ...review({ authorDid: A, subjectCircleId: OTHER_ARTIST }) },
        { _id: id("artReview"), ...review({ authorDid: B, subjectCircleId: s(ART_ID) }) },
        { _id: id("aReplied"), ...review({ authorDid: C, subjectCircleId: OTHER_ARTIST, reply: { text: "Thanks", authorDid: A } }) },
        { _id: id("cReview"), ...review({ authorDid: C, subjectCircleId: OTHER_ARTIST }) },
    );
    const report = (extra: Record<string, unknown>) => ({ targetType: "review", reporterRole: "user", reason: "spam", status: "open", createdAt: new Date(), ...extra });
    d.reports.docs.push(
        { _id: id("aReportsC"), ...report({ targetId: s(id("cReview")), subjectCircleId: OTHER_ARTIST, reporterDid: A }) },
        { _id: id("aDecided"), ...report({ targetId: s(id("cReview")), subjectCircleId: OTHER_ARTIST, reporterDid: B, status: "restored", resolvedBy: A }) },
        { _id: id("onAReview"), ...report({ targetId: s(id("aReview")), subjectCircleId: OTHER_ARTIST, reporterDid: C }) },
        { _id: id("onArtReview"), ...report({ targetId: s(id("artReview")), subjectCircleId: s(ART_ID), reporterDid: C, reporterRole: "subject_admin" }) },
        { _id: id("cReportsC"), ...report({ targetId: s(id("cReview")), subjectCircleId: OTHER_ARTIST, reporterDid: C }) },
    );
    const feedback = (extra: Record<string, unknown>) => ({ rating: 4, tags: [], createdAt: new Date(), updatedAt: new Date(), ...extra });
    d.hostFeedback.docs.push(
        { _id: id("aFeedback"), ...feedback({ authorDid: A, eventId: s(id("otherEvent")), hostCircleId: s(id("otherHost")) }) },
        { _id: id("artFeedback"), ...feedback({ authorDid: C, eventId: s(id("otherEvent2")), hostCircleId: s(ART_ID) }) },
        { _id: id("aEventFeedback"), ...feedback({ authorDid: C, eventId: s(id("aEventAtV")), hostCircleId: s(V_ID) }) },
        { _id: id("cFeedback"), ...feedback({ authorDid: C, eventId: s(id("otherEvent")), hostCircleId: s(id("otherHost")) }) },
    );
    d.verifications.docs.push({ _id: id("aVerif"), userDid: A, targetCircleId: s(A_ID) }, { _id: id("cVerif"), userDid: C, reviewedBy: A });
    d.verificationMessages.docs.push(
        { _id: oid(), requestId: s(id("aVerif")), senderDid: B, attachments: [{ url: `/storage/${s(A_ID)}/proof1700.pdf` }] },
        // Private attachments (savePrivateFile): one moved from the public bucket, not yet deleted there.
        {
            _id: oid(),
            requestId: s(id("aVerif")),
            senderDid: A,
            attachments: [
                { key: `verification/${s(A_ID)}/id-front.png`, originalName: "id.png", contentType: "image/png", size: 3 },
                {
                    key: `verification/${s(A_ID)}/moved.pdf`,
                    originalName: "old.pdf",
                    contentType: "application/pdf",
                    size: 3,
                    movedFrom: `/storage/${s(A_ID)}/verification-attachment1700.pdf`,
                },
            ],
        },
        { _id: oid(), requestId: s(id("cVerif")), senderDid: A, body: "looks good" },
        {
            _id: id("cVerifMsg"),
            requestId: s(id("cVerif")),
            senderDid: C,
            body: "thanks",
            attachments: [{ key: "verification/carol-circle/proof.png", originalName: "p.png", contentType: "image/png", size: 3 }],
        },
    );
    d.adminInvitations.docs.push({ _id: oid(), invitedUserDid: A, invitedByUserDid: B, circleId: s(V_ID) });
    d.adminRoleRemovalRequests.docs.push({ _id: oid(), targetUserDid: A, requestedByDid: B, circleId: s(CO_ID) });
    d.detachCircleRequests.docs.push({ _id: id("detach"), circleId: s(CO_ID), parentCircleId: s(V_ID), requestedByDid: B, requiredAdminDids: [A, B], approvedByDids: [A] });
    d.attachCircleRequests.docs.push({ _id: id("attach"), circleId: s(CO_ID), requestedByDid: B, approvedByDid: A });
    d.peerify_pledges.docs.push({ _id: oid(), pledgerDid: A, pledgerName: "Alice", artistCircleId: s(CO_ID) });
    d.capturedEmails.docs.push({ _id: oid(), to: EMAIL, templateModel: { name: "Alice" } }, { _id: id("bobMail"), to: "bob@example.test" });
    d.spaces.docs.push(
        { _id: id("aliceSpace"), ownerDid: A, type: "private", location: { precision: 2, city: "Lund", lngLat: { lng: 13.2, lat: 55.7 } }, notesForPeerify: "Alice's home" },
        { _id: oid(), ownerDid: A, type: "popup", name: "Alice's café" },
        { _id: id("bobSpace"), ownerDid: B, type: "popup", name: "Bob's café" },
    );

    for (const key of [
        `${s(A_ID)}/picture1700.png`,
        `${s(A_ID)}/offer1700.jpg`,
        `${s(A_ID)}/feeds/x/img1700.png`,
        `${s(A_ID)}/chat1700.png`,
        `${s(A_ID)}/event1700.png`,
        `${s(A_ID)}/proof1700.pdf`,
        `${s(A_ID)}/verification-attachment1700.pdf`,
        `${s(A_ID)}/stray-no-row.png`,
        `${s(ART_ID)}/picture1700.png`,
        `${s(V_ID)}/feeds/y/alice1700.png`,
        `${s(V_ID)}/aliceevent1700.png`,
        `${s(V_ID)}/task1700.png`,
        `${s(V_ID)}/funding1700.png`,
        `${s(V_ID)}/group1700.png`,
        `${s(V_ID)}/bob1700.png`,
        `${s(B_ID)}/picture1700.png`,
    ]) {
        buckets.public.add(key);
    }
    for (const key of [
        `audio/${s(ART_ID)}/t1/original.mp3`,
        `audio/${s(ART_ID)}/t1/preview.mp3`,
        `audio/${s(CO_ID)}/t2/original.mp3`,
        `audio/${s(CO_ID)}/t2/preview.mp3`,
        `audio/${s(ART_ID)}/t3/original.mp3`,
        `audio/${s(ART_ID)}/t3/preview.mp3`,
        `audio/${s(CO_ID)}/t4/original.mp3`,
        `audio/${s(CO_ID)}/t4/preview.mp3`,
        "audio/legacy/held-original.mp3",
        "audio/legacy/held-preview.mp3",
        `verification/${s(A_ID)}/id-front.png`,
        `verification/${s(A_ID)}/moved.pdf`,
        `verification/${s(A_ID)}/stray-no-row.png`,
        "verification/carol-circle/proof.png",
        `offer-photos/${s(A_ID)}/0123456789abcdef0123456789abcdef.jpg`,
        `offer-photos/${s(ART_ID)}/0123456789abcdef0123456789abcdee.png`,
        `offer-photos/${s(B_ID)}/0123456789abcdef0123456789abcded.jpg`,
        `space-photos/${s(id("aliceSpace"))}/0123456789abcdef0123456789abcdec.jpg`,
        `space-photos/${s(id("bobSpace"))}/0123456789abcdef0123456789abcdeb.jpg`,
    ]) {
        buckets.private.add(key);
    }
}

// Every string in every document, with mention markup in other people's text removed.
const allStrings = (): { where: string; value: string }[] => {
    const out: { where: string; value: string }[] = [];
    const walk = (value: unknown, where: string) => {
        if (value instanceof ObjectId) out.push({ where, value: String(value) });
        else if (typeof value === "string") out.push({ where, value: value.replace(/\]\(\/circles\/[0-9a-f]{24}\)/g, "]()") });
        else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${where}[${i}]`));
        else if (value && typeof value === "object" && !(value instanceof Date)) {
            for (const [k, v] of Object.entries(value)) walk(v, `${where}.${k}`);
        }
    };
    for (const n of NAMES) for (const doc of cols[n].docs) walk(doc, `${n}/${String(doc._id)}`);
    return out;
};
const ALICE_MARKS = [A, ART_DID, EMAIL, s(A_ID), s(ART_ID)];
const find = (n: Name, oid_: ObjectId) => cols[n].docs.find((d) => String(d._id) === String(oid_));
const snapshot = () => JSON.stringify(NAMES.map((n) => cols[n].docs));

describe("eraseAccount", () => {
    beforeEach(() => {
        audioFails = false;
        seed();
    });

    // Leftover audio (2026-12-25): a storage failure on her audio doesn't stop the erasure. Her songs
    // are gone at once; the files are recorded and the hourly retry removes them later.
    test("audio storage down: the account and her songs go at once, the audio is recorded and retried", async () => {
        audioFails = true;
        await eraseAccount(A);
        expect(find("circles", A_ID)).toBeUndefined();
        expect(find("tracks", id("artTrack"))).toBeUndefined();
        expect(find("tracks", id("artHidden"))).toBeUndefined();
        expect(find("tracksTakenDown", id("artHeld"))).toBeUndefined();
        expect(buckets.private.has(`audio/${s(ART_ID)}/t1/preview.mp3`)).toBe(true);
        // Her account's own folder is empty, so it was done at once; the artist folder wasn't.
        const rows = cols.audioDeletions.docs;
        expect(rows.map((r) => r.key ?? r.prefix).sort()).toEqual(
            [
                `audio/${s(ART_ID)}/`,
                `audio/${s(ART_ID)}/t1/original.mp3`,
                `audio/${s(ART_ID)}/t1/preview.mp3`,
                `audio/${s(ART_ID)}/t3/original.mp3`,
                `audio/${s(ART_ID)}/t3/preview.mp3`,
                "audio/legacy/held-original.mp3",
                "audio/legacy/held-preview.mp3",
            ].sort(),
        );
        for (const r of rows) {
            expect([r.source, r.attempts, r.lastError]).toEqual(["account", 1, "storage down"]);
        }
        // Non-audio files went as usual; the songs of Bob's circle she co-runs are untouched.
        expect(buckets.private.has(`verification/${s(A_ID)}/id-front.png`)).toBe(false);
        expect(buckets.private.has(`audio/${s(CO_ID)}/t2/preview.mp3`)).toBe(true);

        audioFails = false;
        const later = new Date(Date.now() + 60 * 60 * 1000);
        const result = await retryAudioDeletions({ now: later, sendAlert: async () => true });
        expect(result.failed).toBe(0);
        expect(cols.audioDeletions.docs).toHaveLength(0);
        const isHers = (k: string) => k.startsWith(`audio/${s(ART_ID)}/`) || k.startsWith("audio/legacy/");
        const hers = [...buckets.private].filter(isHers);
        expect(hers).toEqual([]);
        expect(buckets.private.has(`audio/${s(CO_ID)}/t2/preview.mp3`)).toBe(true);
        expect(buckets.private.has(`audio/${s(CO_ID)}/t4/preview.mp3`)).toBe(true);
    });

    // BACKLOG 101, part 1 (2026-12-24): the app's "leave hidden songs out" filter must not make erasure
    // miss her hidden or held-aside songs; songs she hid as a superadmin stay hidden, her DID replaced.
    test("hidden and held-aside songs: hers are deleted with their files; her hides as a superadmin stay", async () => {
        await eraseAccount(A);
        expect(find("tracks", id("artHidden"))).toBeUndefined();
        expect(find("tracksTakenDown", id("artHeld"))).toBeUndefined();
        expect(buckets.private.has("audio/legacy/held-original.mp3")).toBe(false);
        expect(buckets.private.has("audio/legacy/held-preview.mp3")).toBe(false);
        expect(buckets.private.has(`audio/${s(ART_ID)}/t3/preview.mp3`)).toBe(false);
        const coHidden = find("tracks", id("coHidden"))!;
        expect(coHidden.hiddenBy).toBe(DELETED_USER_DID);
        expect(coHidden.hiddenAt instanceof Date).toBe(true);
        expect(coHidden.hiddenReason).toBe("rights");
        expect(find("trackTakedowns", id("logByAlice"))!.by).toBe(DELETED_USER_DID);
    });

    test("the takedown log of her own song is kept (Tim's Q4, pending legal advice)", async () => {
        cols.trackTakedowns.docs.push({ _id: id("logOfArt"), trackId: s(id("artHidden")), artistProfileId: s(ART_ID), title: "Her song", action: "hide", by: B, at: new Date(), reason: "rights" });
        await eraseAccount(A);
        expect(find("trackTakedowns", id("logOfArt"))!.title).toBe("Her song");
    });

    test("nothing anywhere references Alice afterwards, and no file is left under her prefixes", async () => {
        const result = await eraseAccount(A);
        expect(result.found).toBe(true);

        const leaks = allStrings().filter(({ value }) => ALICE_MARKS.some((m) => value.includes(m)));
        expect(leaks).toEqual([]);

        const publicLeft = [...buckets.public];
        expect(publicLeft.filter((k) => k.startsWith(`${s(A_ID)}/`) || k.startsWith(`${s(ART_ID)}/`))).toEqual([]);
        // Files of Alice's content stored under the venue's prefix go too; Bob's stay.
        expect(publicLeft.sort()).toEqual(
            [`${s(V_ID)}/bob1700.png`, `${s(V_ID)}/group1700.png`, `${s(B_ID)}/picture1700.png`].sort(),
        );
        // Audio of her own artist circle is gone; the co-run circle's song stays. Her private
        // verification files and offer photos go (by key and by her folders); Carol's and Bob's stay.
        expect([...buckets.private].sort()).toEqual(
            [
                `audio/${s(CO_ID)}/t2/original.mp3`,
                `audio/${s(CO_ID)}/t2/preview.mp3`,
                `audio/${s(CO_ID)}/t4/original.mp3`,
                `audio/${s(CO_ID)}/t4/preview.mp3`,
                "verification/carol-circle/proof.png",
                `offer-photos/${s(B_ID)}/0123456789abcdef0123456789abcded.jpg`,
                `space-photos/${s(id("bobSpace"))}/0123456789abcdef0123456789abcdeb.jpg`,
            ].sort(),
        );
        expect(fs.existsSync(path.join(USERS_DIR, A))).toBe(false);
        expect(fs.existsSync(path.join(USERS_DIR, B))).toBe(true);
        expect(vdbDeleted).toContain(`circle:${s(A_ID)}`);
        expect(vdbDeleted).toContain(`circle:${s(ART_ID)}`);
        expect(vdbDeleted).toContain(`post:${s(id("aPost"))}`);
    });

    test("her spaces are deleted outright; Bob's stays", async () => {
        await eraseAccount(A);
        expect(cols.spaces.docs.map((d) => d.ownerDid)).toEqual([B]);
    });

    test("other people's content is kept, cleaned of references to her, with counters recounted", async () => {
        await eraseAccount(A);

        // Kept as-is (nothing of Alice's in them, nothing hanging off her content).
        for (const [n, key] of [
            ["membershipRequests", "cReq"],
            ["eventRsvps", "cRsvp"],
            ["reactions", "cReaction"],
            ["chatMessageDocs", "cThreadReply"],
            ["chatReadStates", "bReadDm"],
            ["rankedLists", "bList"],
            ["aggregateRanks", "coRank"],
            ["notifications", "cNotif"],
            ["userRelationships", "bcRel"],
            ["verificationMessages", "cVerifMsg"],
            ["capturedEmails", "bobMail"],
            ["spaces", "bobSpace"],
            ["comments", "cTrackComment"],
            ["posts", "cPost"],
        ] as [Name, string][]) {
            expect(find(n, id(key))).not.toBeUndefined();
        }

        // Bob's post: Alice's comment, the reply under it and her like are gone; counters follow.
        const bPost = find("posts", id("bPost"))!;
        expect(bPost.comments).toBe(1);
        expect(bPost.reactions).toEqual({});
        expect(bPost.highlightedCommentId).toBe(s(id("bComment")));
        expect(bPost.mentions).toEqual([{ type: "circle", id: s(V_ID) }]);
        expect(bPost.content).toBe(`hi [Alice](/circles/${s(A_ID)})`); // mention text left (Tim: default 6)
        expect(find("comments", id("bReplyToA"))).toBeUndefined();
        expect(find("comments", id("bComment"))!.reactions).toEqual({});
        expect(find("proposals", id("bProposal"))!.reactions).toEqual({ like: 1 });

        // The co-run circle's song stays, uploader replaced; its comment count drops to Carol's one.
        const coTrack = find("tracks", id("coTrack"))!;
        expect(coTrack.createdBy).toBe(DELETED_USER_DID);
        expect(coTrack.commentCount).toBe(1);
        expect(find("tracks", id("artTrack"))).toBeUndefined();
        // Song favourites: Alice's own and every favourite on her deleted song are gone.
        expect(find("reactions", id("aFavorite"))).toBeUndefined();
        expect(find("reactions", id("cFavoriteArt"))).toBeUndefined();
        expect(find("reactions", id("cFavoriteCo"))).not.toBeUndefined();
        expect(find("circles", CO_ID)!.featuredTrackId).toBe(s(id("coTrack")));
        // Featured songs (item 72): the deleted song drops out of the list, the kept one stays.
        expect(find("circles", CO_ID)!.featuredTrackIds).toEqual([s(id("coTrack"))]);

        // Chat: the DM with other messages stays without her; her reaction and grant go.
        const dm = find("chatConversations", id("dm"))!;
        expect(dm.participants).toEqual([B]);
        expect(dm.dmGrants).toEqual([{ kind: "crew", grantedBy: B, circleId: s(V_ID) }]);
        expect(find("chatMessageDocs", id("bDmMsg"))!.reactions).toEqual([{ emoji: "🎸", userDid: B }]);
        for (const gone of ["dmOnlyAlice", "booking", "welcome"]) expect(find("chatConversations", id(gone))).toBeUndefined();
        expect(find("chatConversations", id("group"))!.participants).toEqual([B, C]);
        expect(find("chatMessageDocs", id("aThread"))).toBeUndefined();
        expect(find("chatMessageDocs", id("bThread"))!.thread.replyCount).toBe(1);

        // Events, tasks, issues, goals: references removed, audit fields marked.
        const bEvent = find("events", id("bEvent"))!;
        expect(bEvent.invitations).toEqual([B]);
        expect(bEvent.additionalArtistCircleIds).toEqual([s(CO_ID)]);
        expect(find("events", id("guestEvent"))!.guestConfirmations).toEqual([
            { userDid: C, confirmedBy: DELETED_USER_DID, attendance: "attended", attendanceMarkedBy: DELETED_USER_DID },
        ]);
        expect(find("events", id("markEvent"))!.guestConfirmations).toEqual([
            { userDid: C, confirmedBy: B, attendance: "no_show", attendanceMarkedBy: DELETED_USER_DID },
        ]);
        expect(find("events", id("aEventAtV"))).toBeUndefined();
        // Event host v1: Alice is no longer host (accepted or pending); the events stay; Carol stays host.
        // Alice's edit access as host (hostEvent) goes with the host record.
        for (const name of ["hostEvent", "hostPendingEvent"]) {
            const hosted = find("events", id(name))!;
            expect(hosted).not.toBeUndefined();
            expect("host" in hosted).toBe(false);
        }
        expect(find("events", id("otherHostEvent"))!.host.userDid).toBe(C);
        const bTask = find("tasks", id("bTask"))!;
        expect(bTask.assignedTo).toBeUndefined();
        expect(bTask.verifiedBy).toBe(DELETED_USER_DID);
        expect(bTask.claims).toEqual([{ claimantDid: C, reviewedBy: DELETED_USER_DID }]);
        expect(bTask.participants).toEqual([{ userDid: C, verifiedBy: DELETED_USER_DID }]);
        expect(find("issues", id("bIssue"))!.assignedTo).toBeUndefined();
        expect(find("goals", id("bGoal"))!.followers).toEqual([B]);

        // Verification and requests.
        expect(find("humanityVerifications", id("bVouchedByA"))!.verifierDid).toBe(DELETED_USER_DID);
        // Host feedback: hers, on her circles and on her deleted events goes; others' stays.
        expect(find("hostFeedback", id("aFeedback"))).toBeUndefined();
        expect(find("hostFeedback", id("artFeedback"))).toBeUndefined();
        expect(find("hostFeedback", id("aEventFeedback"))).toBeUndefined();
        expect(find("hostFeedback", id("cFeedback"))).not.toBeUndefined();
        // Reviews: hers and those of her artist go; her reply on someone else's review is dropped.
        expect(find("reviews", id("aReview"))).toBeUndefined();
        expect(find("reviews", id("artReview"))).toBeUndefined();
        expect(find("reviews", id("aReplied"))!.reply).toBeUndefined();
        expect(find("reviews", id("aReplied"))!.text).toBe("Great");
        expect(find("reviews", id("cReview"))).not.toBeUndefined();
        // Reports: those about her reviews or her artist's go; elsewhere she is anonymised.
        expect(find("reports", id("onAReview"))).toBeUndefined();
        expect(find("reports", id("onArtReview"))).toBeUndefined();
        expect(find("reports", id("aReportsC"))!.reporterDid).toBe(DELETED_USER_DID);
        expect(find("reports", id("aDecided"))!.resolvedBy).toBe(DELETED_USER_DID);
        expect(find("reports", id("aDecided"))!.reporterDid).toBe(B);
        expect(find("reports", id("cReportsC"))!.reporterDid).toBe(C);
        expect(find("verifications", id("cVerif"))!.reviewedBy).toBe(DELETED_USER_DID);
        const detach = find("detachCircleRequests", id("detach"))!;
        expect(detach.requiredAdminDids).toEqual([B]);
        expect(detach.approvedByDids).toEqual([]);
        expect(find("attachCircleRequests", id("attach"))!.approvedByDid).toBe(DELETED_USER_DID);

        // Circles: Bob's bookmarks/pins lose her; the venue's verifier is marked and its count recounted.
        const bob = find("circles", B_ID)!;
        expect(bob.bookmarkedCircles).toEqual([s(V_ID)]);
        expect(bob.pinnedCircles).toEqual([]);
        expect(find("circles", V_ID)!.verifiedBy).toBe(DELETED_USER_DID);
        expect(find("circles", V_ID)!.members).toBe(2);
        expect(find("circles", CO_ID)!.members).toBe(1);
        expect(find("circles", A_ID)).toBeUndefined();
        expect(find("circles", ART_ID)).toBeUndefined();
    });

    test("a second run finds nothing and changes nothing", async () => {
        await eraseAccount(A);
        const before = snapshot();
        const publicBefore = [...buckets.public].sort();
        const again = await eraseAccount(A);
        expect(again.found).toBe(false);
        expect(again.deleted).toEqual({});
        expect(again.files).toEqual({ public: 0, private: 0 });
        expect(snapshot()).toBe(before);
        expect([...buckets.public].sort()).toEqual(publicBefore);
    });

    test("a run that stopped halfway is finished by running it again, counters included", async () => {
        // Fail the first posts delete: files, references, reactions and comments are done by then.
        const realDeleteMany = cols.posts.deleteMany;
        let failed = false;
        cols.posts.deleteMany = async (filter: any) => {
            if (!failed) {
                failed = true;
                throw new Error("simulated crash");
            }
            return realDeleteMany(filter);
        };
        let threw = false;
        try {
            await eraseAccount(A);
        } catch {
            threw = true;
        }
        expect(threw).toBe(true);
        expect(find("circles", A_ID)).not.toBeUndefined(); // the account row is still there to rerun from
        expect(find("comments", id("aComment"))).toBeUndefined();

        const again = await eraseAccount(A);
        expect(again.found).toBe(true);
        expect(allStrings().filter(({ value }) => ALICE_MARKS.some((m) => value.includes(m)))).toEqual([]);
        expect(find("posts", id("bPost"))!.comments).toBe(1);
        expect(find("posts", id("bPost"))!.highlightedCommentId).toBe(s(id("bComment")));
        expect(find("chatMessageDocs", id("bThread"))!.thread.replyCount).toBe(1);
        expect(find("circles", V_ID)!.members).toBe(2);
    });

    test("Bob and Carol's own unrelated content is byte-for-byte unchanged", async () => {
        const untouched = (n: Name, key: string) => JSON.stringify(find(n, id(key)));
        const keys: [Name, string][] = [
            ["posts", "cPost"],
            ["notifications", "cNotif"],
            ["userRelationships", "bcRel"],
            ["membershipRequests", "cReq"],
            ["chatMessageDocs", "cThreadReply"],
            ["verificationMessages", "cVerifMsg"],
            ["capturedEmails", "bobMail"],
        ];
        const before = keys.map(([n, k]) => untouched(n, k));
        await eraseAccount(A);
        expect(keys.map(([n, k]) => untouched(n, k))).toEqual(before);
    });

    test("an unknown did does nothing; a malformed one or the marker is refused", async () => {
        const before = snapshot();
        const r = await eraseAccount("did:nobody:zzzzzzzz");
        expect(r.found).toBe(false);
        expect(snapshot()).toBe(before);
        for (const bad of ["x", DELETED_USER_DID]) {
            let refused = false;
            try {
                await planAccountErasure(bad);
            } catch {
                refused = true;
            }
            expect(refused).toBe(true);
        }
    });
});

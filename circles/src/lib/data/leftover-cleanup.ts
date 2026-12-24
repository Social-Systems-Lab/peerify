// Cleanup of what accounts and artist circles that no longer exist have left behind (2026-12-12):
// the same rows full account erasure (account-erasure.ts) and deleteCircle would have removed, had
// they run. Tim's rules for this one cleanup (chat-bugs-1212, Update 6):
//   A1  messages sent by accounts that no longer exist, with replies in threads they started;
//   A2  chats nobody is left in, with all their messages, membership rows and read markers;
//   A3  their ids pulled from the participant lists (and DM grants) of chats that are kept;
//   A4  their chat membership rows;           A5  their read markers;
//   A6  their circle memberships (member counters recounted);
//   A7  circle chats of profiles that no longer exist, with their messages. Contact threads and
//       booking enquiries about a deleted profile are KEPT (Tim, 2026-12-12);
//   A8  their emoji reactions on other people's messages, and reactions on deleted messages;
//   B1–B4  songs of artist circles that no longer exist, with comments, replies and reactions, their
//       audio files, and the audio folders of deleted circles (the same code deleteCircle uses);
//   B5  files in existing circles' audio folders that no song uses: listed for review, never deleted.
// Erasure's planner can't be pointed at these: it starts from the account row, which is gone.
//
// No app imports (only the mongodb package), so scripts/cleanup-run.ts can run it from /tmp against
// a server whose deployed code is older. The database and storage come in as small interfaces.
// Two steps, like erasure: planLeftoverCleanup reads only; applyLeftoverCleanup deletes by the _ids
// the plan found (never by a broad filter), files first, then references, then rows children-first,
// then recounts. Rerunnable: a second plan finds only what is still there.

import { ObjectId } from "mongodb";

export type Doc = Record<string, any> & { _id: any };
export type Col = {
    find: (filter: object, options?: { projection?: Record<string, unknown> }) => { toArray: () => Promise<Doc[]> };
    countDocuments: (filter: object) => Promise<number>;
    deleteMany: (filter: object) => Promise<{ deletedCount?: number }>;
    updateOne: (filter: object, update: object) => Promise<unknown>;
};
export type Store = (collection: string) => Col;
export type StoredFile = { key: string; size: number; lastModified?: Date };
export type FileStore = {
    listPrivate: (prefix: string) => Promise<StoredFile[]>;
    removePrivate: (keys: string[]) => Promise<number>;
    removePublic: (keys: string[]) => Promise<number>;
};

const str = (id: unknown) => String(id);
const strs = (docs: Doc[]) => docs.map((d) => str(d._id));
// Ids are stored as strings in some fields and ObjectIds in others; match both (as erasure does).
export const idVariants = (ids: Iterable<string>): (string | ObjectId)[] => {
    const out: (string | ObjectId)[] = [];
    for (const id of ids) {
        out.push(id);
        if (ObjectId.isValid(id) && String(new ObjectId(id)) === id) out.push(new ObjectId(id));
    }
    return out;
};
const uniqueById = (docs: Doc[]) => [...new Map(docs.map((d) => [str(d._id), d])).values()];
const STORAGE_URL_PREFIX = "/storage/";
const storageKeyFromUrl = (url: unknown): string | null => {
    if (typeof url !== "string") return null;
    const i = url.indexOf(STORAGE_URL_PREFIX);
    if (i === -1) return null;
    const key = url.substring(i + STORAGE_URL_PREFIX.length).split(/[?#]/)[0];
    return key ? decodeURIComponent(key) : null;
};
const attachmentKeys = (m: Doc): string[] =>
    (Array.isArray(m.attachments) ? m.attachments : [])
        .map((a: any) => storageKeyFromUrl(a?.url))
        .filter((k: string | null): k is string => !!k);

// Ids that are never an account: the erasure placeholder and system senders.
export const isPlaceholderDid = (did: unknown): boolean =>
    typeof did !== "string" || did === "deleted-user" || did.startsWith("system:");

export const conversationKind = (c: Record<string, any>) => {
    const source = c.metadata?.source;
    if (source === "system_welcome") return "Welcome";
    if (c.type === "announcement") return "Announcements";
    if (c.type === "dm") return "DM";
    if (source === "circle_contact") return "contact thread";
    if (source === "peerify_booking_enquiry") return "booking enquiry";
    return c.circleId ? "circle chat" : "group chat";
};

// ---------------------------------------------------------------------------------------------------
// Songs of a circle: shared with deleteCircle (circle.ts), so both remove exactly the same things.
// ---------------------------------------------------------------------------------------------------

export type SongsPlan = {
    circleIds: string[];
    tracks: Doc[];
    // Rows the emergency takedown script moved aside (tracksTakenDown, BACKLOG 101): { _id, track }, the
    // song row kept whole. They go with their circle like any song, files included.
    held: Doc[];
    comments: Doc[];
    reactions: Doc[];
    privateKeys: string[];
    bytes: number;
    listErrors: string[];
};

/** Songs (tracks.artistProfileId) of these circles, with their comments, replies under those,
 *  reactions on the songs and on those comments, and the audio files: each song's own two keys plus
 *  everything in the circle's "audio/<id>/" folder. Reads only. A folder that can't be listed is
 *  reported in listErrors; the songs' own keys are still planned. */
export const planCircleSongs = async (store: Store, files: FileStore, circleIds: string[]): Promise<SongsPlan> => {
    const ids = [...new Set(circleIds.filter(Boolean))];
    const plan: SongsPlan = { circleIds: ids, tracks: [], held: [], comments: [], reactions: [], privateKeys: [], bytes: 0, listErrors: [] };
    if (ids.length === 0) return plan;
    plan.tracks = await store("tracks")
        .find(
            { artistProfileId: { $in: idVariants(ids) } },
            { projection: { _id: 1, artistProfileId: 1, originalKey: 1, previewKey: 1, createdAt: 1 } },
        )
        .toArray();
    // Hidden songs (hiddenAt, BACKLOG 101) are found above like any other: this reads the collection
    // directly, without track.ts's NOT_HIDDEN filter. Held-aside rows are in their own collection.
    plan.held = await store("tracksTakenDown")
        .find({ "track.artistProfileId": { $in: idVariants(ids) } }, { projection: { _id: 1, track: 1 } })
        .toArray();
    const trackIds = [...strs(plan.tracks), ...strs(plan.held)];
    if (trackIds.length > 0) {
        let frontier = await store("comments")
            .find({ trackId: { $in: idVariants(trackIds) } }, { projection: { _id: 1 } })
            .toArray();
        const all: Doc[] = [];
        while (frontier.length > 0) {
            const fresh = frontier.filter((c) => !all.some((a) => str(a._id) === str(c._id)));
            all.push(...fresh);
            frontier = fresh.length
                ? await store("comments")
                      .find({ parentCommentId: { $in: idVariants(strs(fresh)) } }, { projection: { _id: 1 } })
                      .toArray()
                : [];
        }
        plan.comments = all;
        plan.reactions = await store("reactions")
            .find(
                {
                    $or: [
                        { contentType: "track", contentId: { $in: idVariants(trackIds) } },
                        { contentType: "comment", contentId: { $in: idVariants(strs(all)) } },
                    ],
                },
                { projection: { _id: 1 } },
            )
            .toArray();
    }
    const sizes = new Map<string, number>();
    for (const t of [...plan.tracks, ...plan.held.map((h) => h.track ?? {})]) {
        for (const k of [t.originalKey, t.previewKey]) if (typeof k === "string" && k) sizes.set(k, sizes.get(k) ?? 0);
    }
    for (const id of ids) {
        try {
            for (const f of await files.listPrivate(`audio/${id}/`)) sizes.set(f.key, f.size);
        } catch (error) {
            plan.listErrors.push(error instanceof Error ? error.message : String(error));
        }
    }
    plan.privateKeys = [...sizes.keys()];
    plan.bytes = [...sizes.values()].reduce((a, b) => a + b, 0);
    return plan;
};

export type SongsResult = { tracks: number; held: number; comments: number; reactions: number; files: number; fileError?: string };

/** Files first; a storage failure is reported (fileError) and the rows are still deleted, as
 *  deleteCircle has always done (a song row pointing at nothing is worse than an unused file). */
export const applyCircleSongs = async (store: Store, files: FileStore, plan: SongsPlan): Promise<SongsResult> => {
    const result: SongsResult = { tracks: 0, held: 0, comments: 0, reactions: 0, files: 0 };
    try {
        result.files = await files.removePrivate(plan.privateKeys);
    } catch (error) {
        result.fileError = error instanceof Error ? error.message : String(error);
    }
    const byIds = async (name: string, docs: Doc[]) =>
        docs.length ? ((await store(name).deleteMany({ _id: { $in: docs.map((d) => d._id) } })).deletedCount ?? 0) : 0;
    result.reactions = await byIds("reactions", plan.reactions);
    result.comments = await byIds("comments", plan.comments);
    result.tracks = await byIds("tracks", plan.tracks);
    result.held = await byIds("tracksTakenDown", plan.held);
    return result;
};

// ---------------------------------------------------------------------------------------------------
// The whole cleanup
// ---------------------------------------------------------------------------------------------------

export type Range = { first?: Date; last?: Date };
const rangeOf = (dates: unknown[]): Range =>
    dates.reduce<Range>((r, d) => {
        if (!(d instanceof Date) || Number.isNaN(d.getTime())) return r;
        return { first: !r.first || d < r.first ? d : r.first, last: !r.last || d > r.last ? d : r.last };
    }, {});

export type UnusedAudioFile = { circleHandle: string; circleName: string; size: number; lastModified?: Date };

export type CleanupPlan = {
    accountsLoaded: number;
    goneIds: string[];
    deletes: {
        chatMessageDocs: Doc[];
        chatConversations: Doc[];
        chatRoomMembers: Doc[];
        chatReadStates: Doc[];
        messageEmailReminders: Doc[];
        chatReactions: Doc[]; // reactions rows on deleted messages
        members: Doc[];
    };
    // Counts by line, for the printout (messages: A1 = sent by them, plus everything in deleted chats).
    lines: {
        a1Messages: number;
        a1ThreadReplies: number;
        a2Chats: Doc[];
        a2Messages: number;
        a3Chats: Doc[];
        a3Entries: number;
        a7Chats: Doc[];
        a7Messages: number;
        a7KeptThreads: number;
        a8MessagesWithTheirReactions: Doc[];
    };
    participantPulls: Doc[]; // conversations (kept) that list them
    reactionPulls: Doc[]; // messages (kept) with their emoji reactions
    threadStarterIds: string[]; // kept thread starters whose reply count changes
    memberCircleIds: string[]; // circles whose members counter is recounted
    publicKeys: string[]; // attachments of deleted messages that no kept message uses
    songs: SongsPlan;
    songDeletedCircles: number;
    songFolderOnlyCircles: number;
    unusedAudio: UnusedAudioFile[] | { error: string };
};

const MESSAGE_FIELDS = { _id: 1, conversationId: 1, senderDid: 1, threadId: 1, thread: 1, attachments: 1, createdAt: 1 };

/** Reads only. Accounts and circles are loaded LAST, so an account created while this runs is in
 *  the list and its rows are never taken for leftovers. */
export const planLeftoverCleanup = async (store: Store, files: FileStore): Promise<CleanupPlan> => {
    const conversations = await store("chatConversations")
        .find(
            {},
            { projection: { _id: 1, type: 1, "metadata.source": 1, circleId: 1, participants: 1, dmGrants: 1, createdAt: 1 } },
        )
        .toArray();
    const messages = await store("chatMessageDocs").find({}, { projection: MESSAGE_FIELDS }).toArray();
    const withReactions = await store("chatMessageDocs")
        .find({ reactions: { $exists: true } }, { projection: { _id: 1, reactions: 1 } })
        .toArray();
    const chatMembers = await store("chatRoomMembers").find({}, { projection: { _id: 1, userDid: 1, chatRoomId: 1 } }).toArray();
    const readStates = await store("chatReadStates").find({}, { projection: { _id: 1, userDid: 1, conversationId: 1 } }).toArray();
    const reminders = await store("messageEmailReminders")
        .find({}, { projection: { _id: 1, senderDid: 1, recipientDid: 1, messageId: 1, conversationId: 1 } })
        .toArray();
    const circleMembers = await store("members").find({}, { projection: { _id: 1, userDid: 1, circleId: 1 } }).toArray();
    const tracks = await store("tracks").find({}, { projection: { _id: 1, artistProfileId: 1, originalKey: 1, previewKey: 1 } }).toArray();
    // Held-aside songs (tracksTakenDown, BACKLOG 101) count as songs: their circle's leftovers are
    // planned, and their files aren't listed as unused.
    const heldTracks = (await store("tracksTakenDown").find({}, { projection: { _id: 1, track: 1 } }).toArray())
        .map((h) => h.track)
        .filter((t): t is Doc => !!t && typeof t === "object");
    let audioFiles: StoredFile[] | { error: string };
    try {
        audioFiles = await files.listPrivate("audio/");
    } catch (error) {
        audioFiles = { error: error instanceof Error ? error.message : String(error) };
    }
    // Last: who and what exists.
    const circles = await store("circles").find({}, { projection: { _id: 1, did: 1, handle: 1, name: 1 } }).toArray();

    const accounts = new Set(circles.map((c) => c.did).filter((d): d is string => typeof d === "string" && !!d));
    const circleById = new Map(circles.map((c) => [str(c._id), c]));
    const gone = (did: unknown): did is string => !isPlaceholderDid(did) && !accounts.has(did as string);
    const goneIds = new Set<string>();
    const note = (did: unknown) => {
        if (gone(did)) goneIds.add(did);
        return gone(did);
    };
    const real = (c: Doc): string[] => [...new Set<string>((c.participants ?? []).filter((p: unknown) => !isPlaceholderDid(p)))];

    // --- Chats to delete: nobody left (A2), circle chats of deleted profiles (A7) ----------------
    const a2Chats = conversations.filter((c) => real(c).length > 0 && real(c).every(note));
    const a2Set = new Set(strs(a2Chats));
    const aboutGoneProfile = conversations.filter((c) => c.circleId && !circleById.has(str(c.circleId)));
    const a7Chats = aboutGoneProfile.filter((c) => conversationKind(c) === "circle chat" && !a2Set.has(str(c._id)));
    const a7KeptThreads = aboutGoneProfile.filter((c) =>
        ["contact thread", "booking enquiry"].includes(conversationKind(c)),
    ).length;
    const deletedChats = [...a2Chats, ...a7Chats];
    const deletedChatSet = new Set(strs(deletedChats));

    // --- Messages: theirs (A1), replies in threads they started, everything in deleted chats -----
    const inDeletedChat = (m: Doc) => deletedChatSet.has(str(m.conversationId));
    const theirs = messages.filter((m) => note(m.senderDid));
    const deleted = new Map<string, Doc>(theirs.map((m) => [str(m._id), m]));
    let frontier = theirs.filter((m) => m.thread);
    let threadReplies = 0;
    while (frontier.length > 0) {
        const starters = new Set(strs(frontier));
        const replies = messages.filter((m) => m.threadId && starters.has(str(m.threadId)) && !deleted.has(str(m._id)));
        replies.forEach((m) => deleted.set(str(m._id), m));
        threadReplies += replies.filter((m) => !inDeletedChat(m)).length;
        frontier = replies.filter((m) => m.thread);
    }
    const a1Count = theirs.filter((m) => !inDeletedChat(m)).length;
    const a2Messages = messages.filter((m) => a2Set.has(str(m.conversationId))).length;
    const a7Set = new Set(strs(a7Chats));
    const a7Messages = messages.filter((m) => a7Set.has(str(m.conversationId))).length;
    messages.filter(inDeletedChat).forEach((m) => deleted.set(str(m._id), m));
    const deletedMessages = [...deleted.values()];
    const deletedMessageSet = new Set(deleted.keys());
    const threadStarterIds = [
        ...new Set(deletedMessages.map((m) => m.threadId).filter(Boolean).map(str)),
    ].filter((id) => !deletedMessageSet.has(id) && messages.some((m) => str(m._id) === id));

    // Public attachment files of deleted messages, unless a kept message uses the same file.
    const keptKeys = new Set(messages.filter((m) => !deletedMessageSet.has(str(m._id))).flatMap(attachmentKeys));
    const publicKeys = [...new Set(deletedMessages.flatMap(attachmentKeys))].filter((k) => !keptKeys.has(k));

    // --- References in kept chats and messages (A3, A8) ---------------------------------------
    const a3Chats = conversations.filter((c) => !deletedChatSet.has(str(c._id)) && real(c).some(note));
    const a3Entries = a3Chats.reduce((n, c) => n + real(c).filter(gone).length, 0);
    const reactionPulls = withReactions.filter(
        (m) => !deletedMessageSet.has(str(m._id)) && (Array.isArray(m.reactions) ? m.reactions : []).some((r: any) => note(r?.userDid)),
    );

    // --- Rows of theirs and rows of deleted chats (A4, A5, A6) ---------------------------------
    const chatRoomMembers = chatMembers.filter((r) => note(r.userDid) || deletedChatSet.has(str(r.chatRoomId)));
    const chatReadStates = readStates.filter((r) => note(r.userDid) || deletedChatSet.has(str(r.conversationId)));
    const messageEmailReminders = reminders.filter(
        (r) =>
            note(r.senderDid) ||
            note(r.recipientDid) ||
            deletedMessageSet.has(str(r.messageId)) ||
            deletedChatSet.has(str(r.conversationId)),
    );
    const members = circleMembers.filter((r) => note(r.userDid));
    const memberCircleIds = [...new Set(members.map((r) => str(r.circleId)))].filter((id) => circleById.has(id));
    const chatReactions = deletedMessages.length
        ? await store("reactions")
              .find(
                  { contentType: "chatMessage", contentId: { $in: idVariants(deletedMessageSet) } },
                  { projection: { _id: 1 } },
              )
              .toArray()
        : [];

    // --- Songs (B1–B4) and files no song uses (B5) ---------------------------------------------
    const folderOf = (key: string) => key.split("/")[1] ?? "";
    const songCircles = new Set([...tracks, ...heldTracks].map((t) => str(t.artistProfileId)).filter((id) => id && !circleById.has(id)));
    const folderOnly = new Set<string>();
    if (!("error" in audioFiles)) {
        for (const f of audioFiles) {
            const id = folderOf(f.key);
            if (id && !circleById.has(id) && !songCircles.has(id)) folderOnly.add(id);
        }
    }
    const songs = await planCircleSongs(store, files, [...songCircles, ...folderOnly]);
    let unusedAudio: CleanupPlan["unusedAudio"];
    if ("error" in audioFiles) {
        unusedAudio = { error: audioFiles.error };
    } else {
        const used = new Set([...tracks, ...heldTracks].flatMap((t) => [t.originalKey, t.previewKey]).filter(Boolean));
        unusedAudio = audioFiles
            .filter((f) => !used.has(f.key) && circleById.has(folderOf(f.key)))
            .map((f) => {
                const c = circleById.get(folderOf(f.key))!;
                return {
                    circleHandle: String(c.handle ?? "(no handle)"),
                    circleName: String(c.name ?? ""),
                    size: f.size,
                    lastModified: f.lastModified,
                };
            });
    }

    return {
        accountsLoaded: accounts.size,
        goneIds: [...goneIds],
        deletes: {
            chatMessageDocs: deletedMessages,
            chatConversations: uniqueById(deletedChats),
            chatRoomMembers,
            chatReadStates,
            messageEmailReminders,
            chatReactions,
            members,
        },
        lines: {
            a1Messages: a1Count,
            a1ThreadReplies: threadReplies,
            a2Chats,
            a2Messages,
            a3Chats,
            a3Entries,
            a7Chats,
            a7Messages,
            a7KeptThreads,
            a8MessagesWithTheirReactions: reactionPulls,
        },
        participantPulls: a3Chats,
        reactionPulls,
        threadStarterIds,
        memberCircleIds,
        publicKeys,
        songs,
        songDeletedCircles: songCircles.size,
        songFolderOnlyCircles: folderOnly.size,
        unusedAudio,
    };
};

/** Everything the run would delete or change, as one number: rows deleted + documents updated +
 *  files removed. The real run must be given this number from the dry run (EXPECT_TOTAL). */
export const planTotal = (p: CleanupPlan): number =>
    Object.values(p.deletes).reduce((n, docs) => n + docs.length, 0) +
    p.participantPulls.length +
    p.reactionPulls.length +
    p.threadStarterIds.length +
    p.memberCircleIds.length +
    p.publicKeys.length +
    p.songs.tracks.length +
    p.songs.held.length +
    p.songs.comments.length +
    p.songs.reactions.length +
    p.songs.privateKeys.length;

export type CleanupResult = {
    deleted: Record<string, number>;
    updated: Record<string, number>;
    files: { public: number; private: number };
    errors: string[];
};

/** Does it. Files first: a storage failure stops the run before any row is gone (as in erasure),
 *  so a rerun still finds the keys. Then references, then rows children-first, then recounts. */
export const applyLeftoverCleanup = async (store: Store, files: FileStore, plan: CleanupPlan): Promise<CleanupResult> => {
    const result: CleanupResult = { deleted: {}, updated: {}, files: { public: 0, private: 0 }, errors: [] };
    const gone = plan.goneIds;

    result.files.public = await files.removePublic(plan.publicKeys);
    result.files.private = await files.removePrivate(plan.songs.privateKeys);

    for (const c of plan.participantPulls) {
        await store("chatConversations").updateOne(
            { _id: c._id },
            { $pull: { participants: { $in: gone }, dmGrants: { grantedBy: { $in: gone } } } },
        );
    }
    result.updated.chatConversations = plan.participantPulls.length;
    for (const m of plan.reactionPulls) {
        await store("chatMessageDocs").updateOne({ _id: m._id }, { $pull: { reactions: { userDid: { $in: gone } } } });
    }
    result.updated.chatMessageDocs = plan.reactionPulls.length;

    const byIds = async (collection: string, label: string, docs: Doc[]) => {
        if (docs.length === 0) return;
        const res = await store(collection).deleteMany({ _id: { $in: docs.map((d) => d._id) } });
        result.deleted[label] = (result.deleted[label] ?? 0) + (res.deletedCount ?? 0);
    };
    const d = plan.deletes;
    await byIds("reactions", "reactions", [...d.chatReactions, ...plan.songs.reactions]);
    await byIds("comments", "comments", plan.songs.comments);
    await byIds("chatReadStates", "chatReadStates", d.chatReadStates);
    await byIds("chatRoomMembers", "chatRoomMembers", d.chatRoomMembers);
    await byIds("messageEmailReminders", "messageEmailReminders", d.messageEmailReminders);
    await byIds("chatMessageDocs", "chatMessageDocs", d.chatMessageDocs);
    await byIds("chatConversations", "chatConversations", d.chatConversations);
    await byIds("tracks", "tracks", plan.songs.tracks);
    await byIds("tracksTakenDown", "tracksTakenDown", plan.songs.held);
    await byIds("members", "members", d.members);

    for (const id of plan.threadStarterIds) {
        const replyCount = await store("chatMessageDocs").countDocuments({ threadId: { $in: idVariants([id]) } });
        await store("chatMessageDocs").updateOne({ _id: { $in: idVariants([id]) } }, { $set: { "thread.replyCount": replyCount } });
    }
    result.updated.threadStarters = plan.threadStarterIds.length;
    for (const id of plan.memberCircleIds) {
        const members = await store("members").countDocuments({ circleId: id });
        await store("circles").updateOne({ _id: { $in: idVariants([id]) } }, { $set: { members } });
    }
    result.updated.circleMemberCounts = plan.memberCircleIds.length;
    return result;
};

// ---------------------------------------------------------------------------------------------------
// Printing: counts, sizes and dates only. B5 names the existing circle (handle and name, as its
// public page shows), as Tim asked, so he can review those files.
// ---------------------------------------------------------------------------------------------------

const day = (d?: Date) => (d ? d.toISOString().slice(0, 10) : "-");
const range = (r: Range) => (r.first ? `${day(r.first)} → ${day(r.last)}` : "no dates");
const size = (bytes: number) =>
    bytes >= 1024 ** 3
        ? `${(bytes / 1024 ** 3).toFixed(2)} GB`
        : bytes >= 1024 ** 2
          ? `${(bytes / 1024 ** 2).toFixed(1)} MB`
          : `${Math.round(bytes / 1024)} KB`;
const kinds = (chats: Doc[]) =>
    Object.entries(
        chats.reduce<Record<string, number>>((acc, c) => ((acc[conversationKind(c)] = (acc[conversationKind(c)] ?? 0) + 1), acc), {}),
    )
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => `${n} ${k}`)
        .join(", ") || "none";

export const formatPlan = (p: CleanupPlan, mode: "dry run" | "deleted"): string => {
    const verb = mode === "dry run" ? "would" : "did";
    const L = p.lines;
    const d = p.deletes;
    const songs = p.songs;
    const b5 = p.unusedAudio;
    return [
        `Accounts and profiles loaded: ${p.accountsLoaded}. Accounts that no longer exist, found in leftovers: ${p.goneIds.length}.`,
        "",
        `=== What this run ${verb} delete or change ===`,
        `A1 Messages they sent: ${L.a1Messages}, plus ${L.a1ThreadReplies} replies in threads they started (sent ${range(rangeOf(d.chatMessageDocs.map((m) => m.createdAt)))})`,
        `A2 Chats nobody is left in: ${L.a2Chats.length} (${kinds(L.a2Chats)}), with ${L.a2Messages} messages`,
        `A3 Chats that keep going without them: ${L.a3Chats.length} (${kinds(L.a3Chats)}); ${L.a3Entries} ids pulled from participant lists`,
        `A4 Chat membership rows: ${d.chatRoomMembers.length} (theirs, and those of deleted chats)`,
        `A5 Read markers: ${d.chatReadStates.length} (theirs, and those of deleted chats)`,
        `A6 Circle memberships: ${d.members.length}; member counts recounted on ${p.memberCircleIds.length} circle(s)`,
        `A7 Circle chats of deleted profiles: ${L.a7Chats.length}, with ${L.a7Messages} messages. Kept: ${L.a7KeptThreads} contact threads and booking enquiries`,
        `A8 Their emoji reactions removed from ${L.a8MessagesWithTheirReactions.length} message(s); ${d.chatReactions.length} reaction rows on deleted messages`,
        `   Also: ${d.messageEmailReminders.length} message email reminders; ${p.threadStarterIds.length} thread reply counts recounted; ${p.publicKeys.length} attachment file(s) of deleted messages`,
        `   Messages deleted in all (A1 + A2 + A7 + replies): ${d.chatMessageDocs.length}; chats deleted (A2 + A7): ${d.chatConversations.length}`,
        `B1 Songs of deleted artist circles: ${songs.tracks.length} from ${p.songDeletedCircles} circle(s) (uploaded ${range(rangeOf(songs.tracks.map((t) => t.createdAt)))})` +
            (songs.held.length ? `; plus ${songs.held.length} held aside by the emergency takedown script` : ""),
        `B2 On those songs: ${songs.comments.length} comments and replies, ${songs.reactions.length} reactions`,
        `B3+B4 Audio files: ${songs.privateKeys.length} (${size(songs.bytes)}), including the folders of ${p.songFolderOnlyCircles} deleted circle(s) with no song row` +
            (songs.listErrors.length ? `; ${songs.listErrors.length} folder(s) could not be listed: ${songs.listErrors[0]}` : ""),
        "",
        `TOTAL ${planTotal(p)} (rows deleted + documents changed + files removed)`,
        "",
        "=== B5 Not deleted: files in existing circles' audio folders that no song uses (for review) ===",
        ...("error" in b5
            ? [`  not checked: ${b5.error}`]
            : b5.length === 0
              ? ["  none"]
              : b5
                    .slice()
                    .sort((a, b) => a.circleHandle.localeCompare(b.circleHandle) || (a.lastModified?.getTime() ?? 0) - (b.lastModified?.getTime() ?? 0))
                    .map((f) => `  ${f.circleHandle}  "${f.circleName}"  ${size(f.size)}  stored ${day(f.lastModified)}`)),
    ].join("\n");
};

// ---------------------------------------------------------------------------------------------------
// One run: dry run (default) or delete. Used by scripts/cleanup-run.ts and the tests.
// ---------------------------------------------------------------------------------------------------

export type RunOptions = { mode: "dry run" } | { mode: "delete"; expectTotal: number };
export type RunOutcome = { ok: boolean; text: string; plan: CleanupPlan; result?: CleanupResult };

export const runLeftoverCleanup = async (store: Store, files: FileStore, options: RunOptions): Promise<RunOutcome> => {
    const plan = await planLeftoverCleanup(store, files);
    if (plan.accountsLoaded <= 1) {
        return {
            ok: false,
            plan,
            text: `Refusing to run: only ${plan.accountsLoaded} account(s) loaded, so everyone would look deleted. Nothing was changed.`,
        };
    }
    if (options.mode === "dry run") {
        return {
            ok: true,
            plan,
            text: [
                "DRY RUN: nothing was deleted or changed.",
                formatPlan(plan, "dry run"),
                "",
                `To really delete, rerun with --delete and EXPECT_TOTAL=${planTotal(plan)}.`,
            ].join("\n"),
        };
    }
    const total = planTotal(plan);
    if (total !== options.expectTotal) {
        return {
            ok: false,
            plan,
            text: `Refusing to delete: the total is now ${total}, not EXPECT_TOTAL ${options.expectTotal}. Something changed since the dry run: run the dry run again. Nothing was changed.`,
        };
    }
    if (total === 0) return { ok: true, plan, text: "Nothing to delete." };
    const result = await applyLeftoverCleanup(store, files, plan);
    const counts = (r: Record<string, number>) =>
        Object.entries(r)
            .filter(([, n]) => n > 0)
            .map(([k, n]) => `${k}=${n}`)
            .join(" ") || "nothing";
    return {
        ok: true,
        plan,
        result,
        text: [
            "DELETED.",
            formatPlan(plan, "deleted"),
            "",
            `Rows deleted: ${counts(result.deleted)}`,
            `Documents changed: ${counts(result.updated)}`,
            `Files removed: public=${result.files.public} private=${result.files.private}`,
        ].join("\n"),
    };
};

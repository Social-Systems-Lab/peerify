// Run: IS_BUILD=true bun test src/lib/data/leftover-cleanup.test.ts
// The leftover cleanup (2026-12-12): what accounts and artist circles that no longer exist left
// behind, removed the way erasure and deleteCircle would have (Tim's rules, chat-bugs-1212 Update 6).
// Dry run writes nothing; --delete needs the dry run's TOTAL and deletes exactly that; contact
// threads and booking enquiries of deleted profiles are kept; unused files in existing circles'
// folders are only listed. The database and storage are in-memory fakes.

import { beforeEach, describe, expect, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeCollection, type FakeCollection } from "@/lib/testing/fake-collection";
import { planTotal, runLeftoverCleanup, type Col, type FileStore, type Store } from "./leftover-cleanup";

const did = (n: number) => n.toString(16).padStart(64, "0");
const ME = did(1);
const BOB = did(2);
const GONE = did(0xa1); // deleted through the old admin path: rows left everywhere
const GONE2 = did(0xa2);
const ARTIST = new ObjectId();
const DELETED_ARTIST = new ObjectId();
const NO_ROW_ARTIST = new ObjectId(); // deleted circle with only an audio folder left
const oid = () => new ObjectId();
const at = (s: string) => new Date(`${s}T12:00:00Z`);

// Conversations
const C_ANN_GONE = oid(); // GONE's own Announcements: nobody left (A2)
const C_WELCOME_GONE = oid(); // GONE2's Welcome: nobody left (A2)
const C_DM = oid(); // ME + GONE: kept, GONE pulled (A3)
const C_CONTACT_GONE_PROFILE = oid(); // contact thread about DELETED_ARTIST: KEPT
const C_BOOKING_GONE_PROFILE = oid(); // booking enquiry about DELETED_ARTIST: KEPT
const C_CIRCLE_CHAT_GONE_PROFILE = oid(); // circle chat of DELETED_ARTIST: deleted (A7)
const C_ME_BOB = oid(); // untouched
const C_MY_ANN = oid(); // ME's Announcements: untouched
// Messages
const M_GONE_IN_DM = oid();
const M_ME_IN_DM = oid();
const M_GONE_THREAD = oid(); // GONE's thread starter in ME+BOB? no: in C_DM
const M_BOB_REPLY = oid(); // BOB's reply in GONE's thread: goes with it
const M_ME_STARTER = oid(); // ME's thread starter with a reply from GONE: kept, recounted
const M_GONE_REPLY = oid();
const M_IN_ANN = oid();
const M_IN_CIRCLE_CHAT = oid();
const M_IN_CONTACT = oid(); // BOB's message in the kept contact thread: kept
const M_ME_BOB = oid();
const T_GONE = oid();
const T_LIVE = oid();
const COMMENT = oid();
const REPLY = oid();

const NAMES = [
    "circles",
    "chatConversations",
    "chatMessageDocs",
    "chatRoomMembers",
    "chatReadStates",
    "messageEmailReminders",
    "members",
    "tracks",
    "tracksTakenDown",
    "comments",
    "reactions",
] as const;
let cols: Record<string, FakeCollection>;
let writes: string[];
let bucket: Map<string, { size: number; lastModified: Date }>;
let publicBucket: Set<string>;
let failRemove = false;

const store: Store = (name) => {
    const c = cols[name];
    if (!c) throw new Error(`unknown collection ${name}`);
    const spy = (op: string, fn: (...a: any[]) => any) => (...a: any[]) => {
        writes.push(`${name}.${op}`);
        return fn(...a);
    };
    return {
        find: (f: object, o?: any) => (c as any).find(f, o),
        countDocuments: (f: object) => (c as any).countDocuments(f),
        deleteMany: spy("deleteMany", (f: object) => (c as any).deleteMany(f)),
        updateOne: spy("updateOne", (f: object, u: object) => (c as any).updateOne(f, u)),
    } as Col;
};
const files: FileStore = {
    listPrivate: async (prefix) =>
        [...bucket.entries()].filter(([k]) => k.startsWith(prefix)).map(([key, v]) => ({ key, ...v })),
    removePrivate: async (keys) => {
        if (keys.length) writes.push("private.remove");
        if (failRemove) throw new Error("storage down");
        keys.forEach((k) => bucket.delete(k));
        return new Set(keys).size;
    },
    removePublic: async (keys) => {
        if (keys.length) writes.push("public.remove");
        if (failRemove) throw new Error("storage down");
        keys.forEach((k) => publicBucket.delete(k));
        return new Set(keys).size;
    },
};
const ids = (name: string) => cols[name].docs.map((d: any) => String(d._id));
const has = (name: string, id: ObjectId) => ids(name).includes(String(id));
const audio = (circle: ObjectId, sub: string) => `audio/${circle}/${sub}`;

beforeEach(() => {
    writes = [];
    failRemove = false;
    const conv = (_id: ObjectId, participants: string[], extra: Record<string, unknown> = {}) => ({
        _id,
        type: "group",
        participants,
        createdAt: at("2026-08-08"),
        ...extra,
    });
    const msg = (_id: ObjectId, conversationId: ObjectId, senderDid: string, extra: Record<string, unknown> = {}) => ({
        _id,
        conversationId: String(conversationId),
        senderDid,
        body: "text that must never be printed",
        createdAt: at("2026-10-07"),
        ...extra,
    });
    cols = Object.fromEntries(NAMES.map((n) => [n, createFakeCollection([])]));
    cols.circles = createFakeCollection([
        { _id: oid(), did: ME, circleType: "user", handle: "me", name: "Me" },
        { _id: oid(), did: BOB, circleType: "user", handle: "bob", name: "Bob" },
        { _id: ARTIST, did: "did:artist", circleType: "circle", handle: "tim-solo", name: "Tim Solo", members: 9 },
    ]);
    cols.chatConversations = createFakeCollection([
        conv(C_ANN_GONE, [GONE, "system:kamooni"], { type: "announcement" }),
        conv(C_WELCOME_GONE, [GONE2], { type: "dm", metadata: { source: "system_welcome" } }),
        conv(C_DM, [ME, GONE], { type: "dm", dmGrants: [{ grantedBy: GONE }, { grantedBy: ME }] }),
        conv(C_CONTACT_GONE_PROFILE, [BOB, ME], { circleId: String(DELETED_ARTIST), metadata: { source: "circle_contact" } }),
        conv(C_BOOKING_GONE_PROFILE, [BOB, ME], { circleId: String(DELETED_ARTIST), metadata: { source: "peerify_booking_enquiry" } }),
        conv(C_CIRCLE_CHAT_GONE_PROFILE, [ME, BOB], { circleId: String(DELETED_ARTIST) }),
        conv(C_ME_BOB, [ME, BOB]),
        conv(C_MY_ANN, [ME, "system:kamooni"], { type: "announcement" }),
    ]);
    cols.chatMessageDocs = createFakeCollection([
        msg(M_GONE_IN_DM, C_DM, GONE, { attachments: [{ url: "/storage/gone-user-circle/photo.jpg" }] }),
        msg(M_ME_IN_DM, C_DM, ME, { reactions: [{ userDid: GONE, emoji: "👍" }, { userDid: BOB, emoji: "👍" }] }),
        msg(M_GONE_THREAD, C_ME_BOB, GONE, { thread: { replyCount: 1 } }),
        msg(M_BOB_REPLY, C_ME_BOB, BOB, { threadId: String(M_GONE_THREAD) }),
        msg(M_ME_STARTER, C_ME_BOB, ME, { thread: { replyCount: 1 } }),
        msg(M_GONE_REPLY, C_ME_BOB, GONE, { threadId: String(M_ME_STARTER) }),
        msg(M_IN_ANN, C_ANN_GONE, "system:kamooni"),
        msg(M_IN_CIRCLE_CHAT, C_CIRCLE_CHAT_GONE_PROFILE, BOB, { attachments: [{ url: "/storage/shared/x.png" }] }),
        msg(M_IN_CONTACT, C_CONTACT_GONE_PROFILE, BOB),
        msg(M_ME_BOB, C_ME_BOB, ME, { attachments: [{ url: "/storage/shared/x.png" }] }), // same file: kept
    ]);
    cols.chatRoomMembers = createFakeCollection([
        { _id: oid(), userDid: GONE, chatRoomId: String(C_DM) },
        { _id: oid(), userDid: ME, chatRoomId: String(C_CIRCLE_CHAT_GONE_PROFILE) }, // deleted chat's row
        { _id: oid(), userDid: ME, chatRoomId: String(C_ME_BOB) },
    ]);
    cols.chatReadStates = createFakeCollection([
        { _id: oid(), userDid: GONE2, conversationId: String(C_WELCOME_GONE) },
        { _id: oid(), userDid: ME, conversationId: String(C_ME_BOB) },
    ]);
    cols.messageEmailReminders = createFakeCollection([
        { _id: oid(), recipientDid: GONE, senderDid: ME, conversationId: String(C_DM) },
        { _id: oid(), recipientDid: BOB, senderDid: ME, conversationId: String(C_ME_BOB) },
    ]);
    cols.members = createFakeCollection([
        { _id: oid(), userDid: GONE, circleId: String(ARTIST) },
        { _id: oid(), userDid: ME, circleId: String(ARTIST) },
        { _id: oid(), userDid: "deleted-user", circleId: String(ARTIST) },
    ]);
    cols.tracks = createFakeCollection([
        { _id: T_GONE, artistProfileId: String(DELETED_ARTIST), originalKey: audio(DELETED_ARTIST, "a/original.wav"), previewKey: audio(DELETED_ARTIST, "a/preview.mp3"), createdAt: at("2026-09-02") },
        { _id: T_LIVE, artistProfileId: String(ARTIST), originalKey: audio(ARTIST, "b/original.mp3"), previewKey: audio(ARTIST, "b/preview.mp3") },
    ]);
    cols.comments = createFakeCollection([
        { _id: COMMENT, trackId: String(T_GONE) },
        { _id: REPLY, parentCommentId: String(COMMENT) },
        { _id: oid(), trackId: String(T_LIVE) },
    ]);
    cols.reactions = createFakeCollection([
        { _id: oid(), contentType: "track", contentId: String(T_GONE), reactionType: "ovation" },
        { _id: oid(), contentType: "comment", contentId: String(REPLY), reactionType: "like" },
        { _id: oid(), contentType: "chatMessage", contentId: String(M_IN_CIRCLE_CHAT), reactionType: "like" },
        { _id: oid(), contentType: "track", contentId: String(T_LIVE), reactionType: "favorite" },
    ]);
    bucket = new Map([
        [audio(DELETED_ARTIST, "a/original.wav"), { size: 30_000_000, lastModified: at("2026-09-02") }],
        [audio(DELETED_ARTIST, "a/preview.mp3"), { size: 3_000_000, lastModified: at("2026-09-02") }],
        [audio(NO_ROW_ARTIST, "c/original.mp3"), { size: 4_000_000, lastModified: at("2026-05-05") }],
        [audio(ARTIST, "b/original.mp3"), { size: 5_000_000, lastModified: at("2026-09-01") }],
        [audio(ARTIST, "b/preview.mp3"), { size: 1_000_000, lastModified: at("2026-09-01") }],
        [audio(ARTIST, "z/original.mp3"), { size: 2_000_000, lastModified: at("2026-11-11") }], // B5
    ]);
    publicBucket = new Set(["gone-user-circle/photo.jpg", "shared/x.png"]);
});

const dryRun = () => runLeftoverCleanup(store, files, { mode: "dry run" });

describe("dry run (the default)", () => {
    test("writes nothing, and counts every line", async () => {
        const out = await dryRun();
        expect(out.ok).toBe(true);
        expect(writes).toEqual([]);
        const p = out.plan;
        expect(p.lines.a1Messages).toBe(3); // GONE's 3 messages outside deleted chats
        expect(p.lines.a1ThreadReplies).toBe(1); // BOB's reply in GONE's thread
        expect(p.lines.a2Chats.length).toBe(2);
        expect(p.lines.a3Chats.map((c) => String(c._id))).toEqual([String(C_DM)]);
        expect(p.lines.a7Chats.map((c) => String(c._id))).toEqual([String(C_CIRCLE_CHAT_GONE_PROFILE)]);
        expect(p.lines.a7KeptThreads).toBe(2);
        expect(p.deletes.chatMessageDocs.length).toBe(6); // 3 + 1 reply + 1 Announcements + 1 circle chat
        expect(p.deletes.chatRoomMembers.length).toBe(2);
        expect(p.deletes.chatReadStates.length).toBe(1);
        expect(p.deletes.messageEmailReminders.length).toBe(1);
        expect(p.deletes.members.length).toBe(1);
        expect(p.threadStarterIds).toEqual([String(M_ME_STARTER)]);
        expect(p.publicKeys).toEqual(["gone-user-circle/photo.jpg"]); // shared/x.png is still used
        expect(p.songs.tracks.length).toBe(1);
        expect(p.songs.comments.length).toBe(2);
        expect(p.songs.reactions.length).toBe(2);
        expect(p.songs.privateKeys.sort()).toEqual(
            [audio(DELETED_ARTIST, "a/original.wav"), audio(DELETED_ARTIST, "a/preview.mp3"), audio(NO_ROW_ARTIST, "c/original.mp3")].sort(),
        );
        expect(p.songFolderOnlyCircles).toBe(1);
    });

    test("prints counts and dates, the TOTAL, and B5 for review; no ids, keys or message text", async () => {
        const out = await dryRun();
        expect(out.text.startsWith("DRY RUN: nothing was deleted or changed.")).toBe(true);
        expect(out.text.includes(`TOTAL ${planTotal(out.plan)}`)).toBe(true);
        expect(out.text.includes(`EXPECT_TOTAL=${planTotal(out.plan)}`)).toBe(true);
        expect(out.text.includes('tim-solo  "Tim Solo"  1.9 MB  stored 2026-11-11')).toBe(true);
        for (const secret of [GONE, GONE2, ME, String(C_DM), String(DELETED_ARTIST), "audio/", "photo.jpg", "must never be printed"]) {
            expect(out.text.includes(secret)).toBe(false);
        }
    });

    test("refuses when 0 or 1 accounts are loaded", async () => {
        cols.circles = createFakeCollection([{ _id: oid(), did: ME }]);
        const out = await dryRun();
        expect(out.ok).toBe(false);
        expect(out.text.startsWith("Refusing to run: only 1 account(s) loaded")).toBe(true);
        expect(writes).toEqual([]);
    });
});

describe("--delete", () => {
    test("refuses unless EXPECT_TOTAL is the dry run's TOTAL; writes nothing", async () => {
        const total = planTotal((await dryRun()).plan);
        const out = await runLeftoverCleanup(store, files, { mode: "delete", expectTotal: total + 1 });
        expect(out.ok).toBe(false);
        expect(out.text.startsWith(`Refusing to delete: the total is now ${total}`)).toBe(true);
        expect(writes).toEqual([]);
    });

    test("deletes exactly the planned rows and files, keeps everything else, recounts", async () => {
        const total = planTotal((await dryRun()).plan);
        const out = await runLeftoverCleanup(store, files, { mode: "delete", expectTotal: total });
        expect(out.ok).toBe(true);
        expect(out.text.startsWith("DELETED.")).toBe(true);

        // A2, A7 gone; contact thread and booking enquiry of the deleted profile kept; others kept.
        expect(ids("chatConversations").sort()).toEqual(
            [C_DM, C_CONTACT_GONE_PROFILE, C_BOOKING_GONE_PROFILE, C_ME_BOB, C_MY_ANN].map(String).sort(),
        );
        // A3: GONE pulled from the DM and its grants.
        const dm = cols.chatConversations.docs.find((c: any) => String(c._id) === String(C_DM)) as any;
        expect(dm.participants).toEqual([ME]);
        expect(dm.dmGrants).toEqual([{ grantedBy: ME }]);
        // A1: GONE's messages and the reply in their thread gone; other people's kept.
        expect(ids("chatMessageDocs").sort()).toEqual([M_ME_IN_DM, M_ME_STARTER, M_IN_CONTACT, M_ME_BOB].map(String).sort());
        // A8: GONE's reaction pulled, BOB's kept; thread reply count recounted.
        const mine = cols.chatMessageDocs.docs.find((m: any) => String(m._id) === String(M_ME_IN_DM)) as any;
        expect(mine.reactions).toEqual([{ userDid: BOB, emoji: "👍" }]);
        const starter = cols.chatMessageDocs.docs.find((m: any) => String(m._id) === String(M_ME_STARTER)) as any;
        expect(starter.thread.replyCount).toBe(0);
        // A4, A5, A6 and reminders.
        expect(cols.chatRoomMembers.docs.map((r: any) => r.chatRoomId)).toEqual([String(C_ME_BOB)]);
        expect(cols.chatReadStates.docs.map((r: any) => r.userDid)).toEqual([ME]);
        expect(cols.messageEmailReminders.docs.map((r: any) => r.recipientDid)).toEqual([BOB]);
        expect(cols.members.docs.map((r: any) => r.userDid).sort()).toEqual(["deleted-user", ME].sort());
        expect((cols.circles.docs.find((c: any) => String(c._id) === String(ARTIST)) as any).members).toBe(2);
        // B1–B4 gone; the living circle's song, comment, reaction and files kept; B5 file kept.
        expect(ids("tracks")).toEqual([String(T_LIVE)]);
        expect(cols.comments.docs.length).toBe(1);
        expect(cols.reactions.docs.map((r: any) => r.contentId)).toEqual([String(T_LIVE)]);
        expect([...bucket.keys()].sort()).toEqual(
            [audio(ARTIST, "b/original.mp3"), audio(ARTIST, "b/preview.mp3"), audio(ARTIST, "z/original.mp3")].sort(),
        );
        expect([...publicBucket]).toEqual(["shared/x.png"]);
        expect(has("chatMessageDocs", M_IN_CONTACT)).toBe(true);

        // Rerunnable: a second dry run finds nothing left.
        writes = [];
        const again = await dryRun();
        expect(planTotal(again.plan)).toBe(0);
        expect(writes).toEqual([]);
    });

    test("a storage failure stops the run before any row is deleted", async () => {
        const total = planTotal((await dryRun()).plan);
        failRemove = true;
        const error = await runLeftoverCleanup(store, files, { mode: "delete", expectTotal: total }).then(
            () => null,
            (e) => e,
        );
        expect(error?.message).toBe("storage down");
        expect(writes.filter((w) => !w.endsWith(".remove"))).toEqual([]);
        expect(ids("chatMessageDocs").length).toBe(10);
    });
});

// BACKLOG 101 (2026-12-24): songs the emergency takedown script held aside (tracksTakenDown, { _id, track })
// count as songs: a deleted circle's held song goes with its files; a living circle's held song stays, and
// its files are not listed as unused (B5).
describe("held-aside songs", () => {
    test("a deleted circle's held song and files go; a living circle's stay and aren't listed as unused", async () => {
        const HELD_GONE = oid();
        const HELD_LIVE = oid();
        cols.tracksTakenDown.docs.push(
            { _id: HELD_GONE, track: { _id: HELD_GONE, artistProfileId: String(DELETED_ARTIST), previewKey: audio(DELETED_ARTIST, "h/preview.mp3") } },
            { _id: HELD_LIVE, track: { _id: HELD_LIVE, artistProfileId: String(ARTIST), previewKey: audio(ARTIST, "h/preview.mp3") } },
        );
        bucket.set(audio(DELETED_ARTIST, "h/preview.mp3"), { size: 1, lastModified: at("2026-12-01") });
        bucket.set(audio(ARTIST, "h/preview.mp3"), { size: 1, lastModified: at("2026-12-01") });
        const plan = (await dryRun()).plan;
        expect(plan.songs.held.map((h: any) => String(h._id))).toEqual([String(HELD_GONE)]);
        const unused = plan.unusedAudio as { circleHandle: string }[];
        expect(unused.length).toBe(1); // only z/original.mp3, as before
        const out = await runLeftoverCleanup(store, files, { mode: "delete", expectTotal: planTotal(plan) });
        expect(out.ok).toBe(true);
        expect(ids("tracksTakenDown")).toEqual([String(HELD_LIVE)]);
        expect(bucket.has(audio(DELETED_ARTIST, "h/preview.mp3"))).toBe(false);
        expect(bucket.has(audio(ARTIST, "h/preview.mp3"))).toBe(true);
    });
});

describe("runs outside the app", () => {
    test("imports only the mongodb package, so the script can run from /tmp against older deployed code", async () => {
        const { readFileSync } = await import("fs");
        const source = readFileSync(new URL("./leftover-cleanup.ts", import.meta.url), "utf8");
        const imports = Array.from(source.matchAll(/^import .* from "([^"]+)";$/gm), (m) => m[1]);
        expect(imports).toEqual(["mongodb"]);
    });
});

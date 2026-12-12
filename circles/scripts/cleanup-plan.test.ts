// Run: IS_BUILD=true bun test scripts/cleanup-plan.test.ts
// The cleanup plan (2026-12-12) only reads, prints counts, sizes and dates (never an id, name or
// text), and sorts leftovers the way a cleanup would treat them. No database or MinIO here: the pure
// parts and the source.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import { buildPlan, formatPlan, kindOf, type PlanInput } from "./cleanup-plan";

const source = readFileSync(join(process.cwd(), "scripts/cleanup-plan.ts"), "utf8");
const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

describe("read-only", () => {
    test("no write call to the database", () => {
        expect(
            /\.(insert\w*|update\w*|replaceOne|delete\w*|remove\w*|drop\w*|bulkWrite|findOneAnd\w*|createIndex\w*|rename)\(/.test(
                code,
            ),
        ).toBe(false);
        expect(/\$(out|merge)\b/.test(code)).toBe(false);
    });

    test("the only bucket calls are bucketExists and listObjectsV2 (names, sizes, dates; no file is opened)", () => {
        const calls = Array.from(code.matchAll(/minio\.(\w+)\(/g), (m) => m[1]);
        expect(Array.from(new Set(calls)).sort()).toEqual(["bucketExists", "listObjectsV2"]);
    });

    test("no message text, names, titles or emails are read", () => {
        expect(/\b(body|title|email|name):\s*1/.test(code)).toBe(false);
    });
});

// bun's Matchers type here lacks toMatchObject: compare just the named fields.
const expectFields = (actual: object, expected: Record<string, unknown>) =>
    expect(Object.fromEntries(Object.keys(expected).map((k) => [k, (actual as any)[k]]))).toEqual(expected);

const did = (n: number) => n.toString(16).padStart(64, "0");
const ME = did(1);
const BOB = did(2);
const GONE1 = did(0xa1);
const GONE2 = did(0xa2);
const TEST_ID = "test-user-17";
const ARTIST = "6a40ee541b387a97b3cd8414";
const DELETED_ARTIST = "6a40ee541b387a97b3cd8999";
const d = (s: string) => new Date(`${s}T12:00:00Z`);

const input = (over: Partial<PlanInput> = {}): PlanInput => ({
    dbName: "peerify_staging",
    bucket: "peerify-media",
    accountDids: [ME, BOB, "did:artist"],
    circleIds: [ARTIST, "6a40ee541b387a97b3cd0001"],
    messageSenders: [
        { key: ME, n: 40, first: d("2026-01-01"), last: d("2026-12-12") },
        { key: GONE1, n: 3, first: d("2026-10-07"), last: d("2026-10-08") },
        { key: GONE2, n: 1, first: d("2026-07-08"), last: d("2026-07-08") },
        { key: "system:kamooni", n: 9 },
    ],
    conversations: [
        { type: "announcement", participants: [GONE1, "system:kamooni"], createdAt: d("2026-08-08"), messages: 2 },
        { type: "dm", source: "system_welcome", participants: [TEST_ID], createdAt: d("2026-08-28"), messages: 1 },
        { type: "dm", participants: [ME, GONE2], createdAt: d("2026-12-05"), messages: 4 },
        { type: "group", source: "circle_contact", circleId: ARTIST, participants: [GONE1, ME], createdAt: d("2026-10-07"), messages: 3 },
        { type: "group", source: "circle_contact", circleId: DELETED_ARTIST, participants: [BOB, ME], createdAt: d("2026-11-01"), messages: 5 },
        { type: "dm", participants: [ME, BOB], createdAt: d("2026-06-01"), messages: 9 },
    ],
    chatMembers: [
        { key: GONE1, n: 2, first: d("2026-08-08"), last: d("2026-10-07") },
        { key: ME, n: 5 },
    ],
    readMarkers: [{ key: TEST_ID, n: 1, first: d("2026-08-28"), last: d("2026-08-28") }],
    circleMembers: [
        { key: GONE2, n: 1, first: d("2026-07-01"), last: d("2026-07-01") },
        { key: "deleted-user", n: 4 },
    ],
    tracks: [
        { id: "t1", artistProfileId: ARTIST, originalKey: `audio/${ARTIST}/a/original.mp3`, previewKey: `audio/${ARTIST}/a/preview.mp3`, createdAt: d("2026-09-01") },
        { id: "t2", artistProfileId: DELETED_ARTIST, originalKey: `audio/${DELETED_ARTIST}/b/original.wav`, previewKey: `audio/${DELETED_ARTIST}/b/preview.mp3`, createdAt: d("2026-09-02") },
        { id: "t3", artistProfileId: DELETED_ARTIST, originalKey: `audio/${DELETED_ARTIST}/c/original.mp3`, previewKey: `audio/${DELETED_ARTIST}/c/preview.mp3`, createdAt: d("2026-09-20") },
    ],
    trackComments: [
        { key: "t1", n: 5 },
        { key: "t2", n: 2 },
    ],
    trackReactions: [
        { key: "t2", reactionType: "ovation", n: 3 },
        { key: "t3", reactionType: "favorite", n: 1 },
        { key: "t1", reactionType: "favorite", n: 7 },
    ],
    audioObjects: [
        { key: `audio/${ARTIST}/a/original.mp3`, size: 5_000_000 },
        { key: `audio/${ARTIST}/a/preview.mp3`, size: 1_000_000 },
        { key: `audio/${ARTIST}/z/original.mp3`, size: 2_000_000, lastModified: d("2026-11-11") }, // no song uses it
        { key: `audio/${DELETED_ARTIST}/b/original.wav`, size: 30_000_000, lastModified: d("2026-09-02") },
        { key: `audio/${DELETED_ARTIST}/b/preview.mp3`, size: 3_000_000, lastModified: d("2026-09-02") },
        { key: `audio/${DELETED_ARTIST}/c/preview.mp3`, size: 3_000_000, lastModified: d("2026-09-20") }, // original missing
        { key: "audio/6a0000000000000000000077/x/original.mp3", size: 4_000_000, lastModified: d("2026-05-05") }, // gone, no row
    ],
    ...over,
});

describe("chat leftovers", () => {
    const plan = buildPlan(input());

    test("messages of accounts that no longer exist; system senders and the placeholder don't count", () => {
        expectFields(plan.chat.messages, { accounts: 2, accountShaped: 2, rows: 4 });
        expect(plan.chat.messages.first).toEqual(d("2026-07-08"));
        expect(plan.chat.messages.last).toEqual(d("2026-10-08"));
        expectFields(plan.chat.circleMembers, { accounts: 1, rows: 1 });
    });

    test("chats nobody is left in, vs chats where they are listed next to people who exist", () => {
        expectFields(plan.chat.nobodyLeft, { chats: 2, byKind: { Announcements: 1, Welcome: 1 }, messages: 3 });
        expectFields(plan.chat.stillListed, { chats: 2, byKind: { DM: 1, "contact thread": 1 }, entries: 2 });
        expect(plan.chat.goneAccountsListed).toBe(3);
        expect(plan.chat.goneAccountsListedShaped).toBe(2);
    });

    test("chats about a profile that no longer exists", () => {
        expectFields(plan.chat.aboutGoneCircle, { chats: 1, byKind: { "contact thread": 1 }, messages: 5 });
    });
});

describe("songs of deleted artist circles", () => {
    const plan = buildPlan(input());

    test("their rows, comments and reactions; a living circle's song isn't counted", () => {
        expectFields(plan.songs, { tracks: 2, circles: 1, comments: 2, reactions: { favorite: 1, ovation: 3 } });
        expect(plan.songs.first).toEqual(d("2026-09-02"));
        expect(plan.songs.last).toEqual(d("2026-09-20"));
    });

    test("their files, folders of deleted circles with no row, and files no song uses", () => {
        const audio = plan.songs.audio;
        if ("error" in audio) throw new Error("expected audio");
        expectFields(audio.orphanSongFiles, { found: 3, missing: 1, bytes: 36_000_000 });
        expectFields(audio.goneFolders, { folders: 1, files: 1, bytes: 4_000_000 });
        expectFields(audio.unusedInLiveFolders, { files: 1, bytes: 2_000_000 });
        expect(audio.total.files).toBe(7);
    });

    test("storage not reachable: the database part still prints, audio says why", () => {
        const text = formatPlan(buildPlan(input({ audioObjects: { error: "connect ECONNREFUSED" } })));
        expect(text.includes("B3 Audio files: not checked (connect ECONNREFUSED)")).toBe(true);
        expect(text.includes("B1 Songs: 2 from 1 deleted circle(s)")).toBe(true);
    });
});

describe("the printed plan", () => {
    const text = formatPlan(buildPlan(input()));

    test("names the database and has every section", () => {
        expect(text.startsWith("Database: peerify_staging. Bucket: peerify-media. Read-only")).toBe(true);
        for (const s of ["A1 ", "A2 ", "A3 ", "A4 ", "A5 ", "A6 ", "A7 ", "B1 ", "B2 ", "B3 ", "B4 ", "B5 "]) {
            expect(text.includes(`\n${s}`)).toBe(true);
        }
    });

    test("prints no ids or keys: counts, sizes and dates only", () => {
        for (const secret of [ME, GONE1, GONE2, TEST_ID, ARTIST, DELETED_ARTIST, "t1", "audio/"]) {
            expect(text.includes(secret)).toBe(false);
        }
    });

    test("kinds", () => {
        expect(kindOf({ type: "dm", source: "system_welcome" })).toBe("Welcome");
        expect(kindOf({ type: "group", source: "peerify_booking_enquiry" })).toBe("booking enquiry");
        expect(kindOf({ type: "group", circleId: "x" })).toBe("circle chat");
    });
});

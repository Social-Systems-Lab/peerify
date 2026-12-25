// Run: IS_BUILD=true bun test scripts/count-unused-audio.test.ts
// count-unused-audio (2026-12-25): only reads, prints counts only, and counts a file as unused only
// when no live, hidden or held-aside song uses it. No database or MinIO here: fake data and the source.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import { countUnusedAudio, formatCounts } from "./count-unused-audio";

const source = readFileSync(join(process.cwd(), "scripts/count-unused-audio.ts"), "utf8");
const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

describe("read-only", () => {
    test("no write call to the database", () => {
        expect(
            /\.(insert\w*|update\w*|replaceOne|delete\w*|remove\w*|drop\w*|bulkWrite|findOneAnd\w*|createIndex\w*|rename|aggregate)\(/.test(
                code,
            ),
        ).toBe(false);
    });

    test("the only bucket calls are bucketExists and listObjectsV2", () => {
        const calls = Array.from(code.matchAll(/minio\.(\w+)\(/g), (m) => m[1]);
        expect(Array.from(new Set(calls)).sort()).toEqual(["bucketExists", "listObjectsV2"]);
    });

    test("the only database calls are find() with a projection, on four collections", () => {
        const collections = Array.from(code.matchAll(/collection\("(\w+)"\)/g), (m) => m[1]).sort();
        expect(collections).toEqual(["audioDeletions", "circles", "tracks", "tracksTakenDown"]);
        const finds = (code.match(/\.find\(/g) ?? []).length;
        expect(finds).toBe(4);
        expect((code.match(/\.find\(\s*\{\},\s*\{\s*projection:/g) ?? []).length).toBe(finds);
    });

    test("refuses to run without EXPECT_DB matching the database", () => {
        expect(code).toContain("EXPECT_DB");
        expect(code).toContain("dbName !== expectDb");
    });
});

const P = "6a40ee541b387a97b3cd8414"; // a profile that exists
const G = "6a40ee541b387a97b3cd8555"; // one that doesn't
const D = "6a40ee541b387a97b3cd8666"; // a deleted one whose folder is recorded
const NOW = new Date("2026-12-25T12:00:00Z");
const OLD = new Date("2026-12-01T00:00:00Z");
const f = (key: string, size = 1024 * 1024, lastModified = OLD) => ({ key, size, lastModified });

const input = () => ({
    files: [
        f(`audio/${P}/live/preview.mp3`),
        f(`audio/${P}/hidden/preview.mp3`),
        f(`audio/${P}/held/preview.mp3`),
        f(`audio/${P}/leftover/original.mp3`), // unused, not recorded, profile exists
        f(`audio/${P}/deleted-song/preview.mp3`), // unused, recorded by key
        f(`audio/${P}/uploading/original.mp3`, 1024, new Date(NOW.getTime() - 5 * 60 * 1000)), // young
        f(`audio/${G}/x/original.mp3`), // unused, profile gone
        f(`audio/${D}/y/original.mp3`), // unused, recorded by folder
        f("audio/legacy/stray.mp3"), // outside any profile folder
    ],
    songs: [
        { originalKey: `audio/${P}/live/original.mp3`, previewKey: `audio/${P}/live/preview.mp3` }, // original missing
        { previewKey: `audio/${P}/hidden/preview.mp3` }, // a hidden song is in tracks too
        { previewKey: `audio/${P}/held/preview.mp3` }, // tracksTakenDown.track
    ],
    recorded: [
        { key: `audio/${P}/deleted-song/preview.mp3`, createdAt: new Date(NOW.getTime() - 4 * 24 * 60 * 60 * 1000) },
        { prefix: `audio/${D}/`, createdAt: new Date(NOW.getTime() - 60 * 60 * 1000) },
    ],
    circleIds: new Set([P]),
    now: NOW,
});

describe("the counts (fake data)", () => {
    test("used, unused, and why", () => {
        expect(countUnusedAudio(input())).toEqual({
            files: 9,
            bytes: 8 * 1024 * 1024 + 1024,
            used: 3,
            unused: 6,
            unusedBytes: 5 * 1024 * 1024 + 1024,
            unusedRecorded: 2,
            unusedNotRecorded: 4,
            unusedNotRecordedProfileExists: 2,
            unusedNotRecordedProfileGone: 1,
            unusedNotRecordedOutsideProfileFolders: 1,
            unusedYoungerThanAnHour: 1,
            songs: 3,
            songsWithMissingFile: 1,
            recordedRows: 2,
            recordedRowsOlderThan3Days: 1,
        });
    });

    test("a file any song uses is never counted as unused, whatever its folder or record", () => {
        const data = input();
        data.recorded.push({ key: `audio/${P}/live/preview.mp3`, createdAt: OLD });
        data.circleIds = new Set();
        const c = countUnusedAudio(data);
        expect(c.used).toBe(3);
        expect(c.unused).toBe(6);
    });

    test("an empty bucket and no songs", () => {
        const c = countUnusedAudio({ files: [], songs: [], recorded: [], circleIds: new Set(), now: NOW });
        expect(c.files).toBe(0);
        expect(c.unused).toBe(0);
    });

    test("the printout has counts only: no file names or ids", () => {
        const text = formatCounts("peerify_staging", "peerify-media-staging", countUnusedAudio(input()));
        expect(text).toContain("used by no song: 6 (5.0 MB)");
        expect(text).toContain("not recorded (nothing will remove them by itself): 4");
        expect(text).toContain("older than 3 days: 1");
        for (const secret of [P, G, D, "audio/", "leftover", "legacy"]) expect(text).not.toContain(secret);
    });
});

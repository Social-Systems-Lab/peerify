// Run: IS_BUILD=true bun test scripts/check-missing-audio.test.ts
// The missing-audio check (2026-12-11) only reads, never reports "missing" on an error that isn't a
// not-found, and prints problems first. No database or MinIO here: the pure parts and the source.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import { classifyStatError, formatReport, type SongRow } from "./check-missing-audio";

const source = readFileSync(join(process.cwd(), "scripts/check-missing-audio.ts"), "utf8");
const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

describe("read-only", () => {
    test("no write call to the database", () => {
        expect(
            /\.(insert\w*|update\w*|replaceOne|delete\w*|remove\w*|drop\w*|bulkWrite|findOneAnd\w*|createIndex\w*|rename)\(/.test(
                code,
            ),
        ).toBe(false);
    });

    test("no write, copy, open or delete call to the bucket", () => {
        expect(
            /\.(putObject|fPutObject|copyObject|removeObject\w*|makeBucket|removeBucket|setBucket\w*|setObject\w*|getObject|fGetObject|getPartialObject|presigned\w*|composeObject)\(/.test(
                code,
            ),
        ).toBe(false);
    });

    test("the only bucket calls are bucketExists and statObject", () => {
        const calls = Array.from(code.matchAll(/minio\.(\w+)\(/g), (m) => m[1]);
        expect(Array.from(new Set(calls)).sort()).toEqual(["bucketExists", "statObject"]);
    });
});

describe("a missing file is only reported when the store says so", () => {
    test("NotFound / NoSuchKey: missing", () => {
        expect(classifyStatError({ code: "NotFound" })).toBe("missing");
        expect(classifyStatError({ code: "NoSuchKey" })).toBe("missing");
    });

    test("anything else (wrong keys, MinIO down): an error, not missing", () => {
        expect(classifyStatError({ code: "AccessDenied" })).toBe("error: AccessDenied");
        expect(classifyStatError(new Error("connect ECONNREFUSED"))).toBe("error: unknown");
    });
});

describe("the report", () => {
    const row = (over: Partial<SongRow>): SongRow => ({
        trackId: "6a82af408dd4b5fc8dda9545",
        title: "Song",
        handle: "an-artist",
        name: "An Artist",
        preview: "ok",
        original: "ok",
        ...over,
    });
    const report = formatReport("peerify_staging", "peerify-media", [
        row({ title: "Fine", trackId: "a1" }),
        row({
            title: "Script",
            handle: "the-rank-amaterurs",
            name: "The Rank Amaterurs",
            preview: "missing",
            trackId: "b2",
        }),
        row({ title: "No original", original: "missing", trackId: "c3" }),
        row({ title: "Unknown", preview: "error: AccessDenied", trackId: "d4" }),
    ]);

    test("says which database and that nothing was written", () => {
        expect(report.split("\n")[0]).toBe(
            "Database: peerify_staging. Bucket: peerify-media. Read-only; nothing was written.",
        );
    });

    test("counts", () => {
        expect(report).toContain(
            "Songs: 4. Preview missing: 1, preview check errors: 1. Original missing: 1, original check errors: 0.",
        );
        expect(report).toContain("Songs with a problem: 3");
        expect(report).toContain("Songs with both files: 1");
    });

    test("one line per song: handle, name, title, track id, both files", () => {
        expect(report).toContain(
            'NO PLAY  the-rank-amaterurs  "The Rank Amaterurs"  "Script"  b2  preview=missing  original=ok',
        );
        expect(report).toContain('NO ORIG  an-artist  "An Artist"  "No original"  c3  preview=ok  original=missing');
        expect(report).toContain('OK       an-artist  "An Artist"  "Fine"  a1  preview=ok  original=ok');
    });

    test("problems come before the fine songs", () => {
        expect(report.indexOf("Script") < report.indexOf("\"Fine\"")).toBe(true);
    });
});

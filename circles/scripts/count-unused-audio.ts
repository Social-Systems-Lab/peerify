/**
 * READ-ONLY count (2026-12-25): audio files in the private bucket that no song uses.
 *
 * "A song" is a live or hidden one (`tracks`, hiddenAt or not) or one held aside by the emergency
 * takedown script (`tracksTakenDown`, its `track` field). Every object under "audio/" in the private
 * bucket is counted as used or unused. The unused ones are split by:
 *   - whether a song deletion already recorded them for the hourly retry (`audioDeletions`, by key
 *     or by its "audio/<id>/" folder), so they will go by themselves;
 *   - whether the profile whose folder they sit in still exists (`circles`);
 *   - whether they are younger than an hour (most likely an upload still in progress).
 * It also counts songs whose file is missing from the bucket, and the rows still in audioDeletions.
 *
 * It prints COUNTS ONLY: no file names, ids, titles, handles or user data.
 * It only reads: find() with projections on tracks, tracksTakenDown, audioDeletions and circles,
 * and bucketExists() / listObjectsV2() on the private bucket. It never opens, writes, copies or
 * deletes a file or a document.
 *
 * Self-contained (only the mongodb and minio packages, no app modules). Run as peerify on the box,
 * with the app env:
 *   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db name> bun scripts/count-unused-audio.ts)
 * EXPECT_DB must equal the database in MONGODB_URI, so the wrong env file refuses to run.
 * Run sheet: scripts/count-unused-audio.md.
 */

import { MongoClient } from "mongodb";
import { Client as MinioClient } from "minio";

export type StoredAudio = { key: string; size: number; lastModified?: Date };
export type SongKeys = { originalKey?: unknown; previewKey?: unknown };
export type RecordedDeletion = { key?: unknown; prefix?: unknown; createdAt?: unknown };

export type AudioCounts = {
    files: number;
    bytes: number;
    used: number;
    unused: number;
    unusedBytes: number;
    unusedRecorded: number; // the hourly retry will remove these
    unusedNotRecorded: number; // nothing will remove these by itself
    unusedNotRecordedProfileExists: number;
    unusedNotRecordedProfileGone: number;
    unusedNotRecordedOutsideProfileFolders: number;
    unusedYoungerThanAnHour: number;
    songs: number;
    songsWithMissingFile: number;
    recordedRows: number;
    recordedRowsOlderThan3Days: number;
};

const HOUR = 60 * 60 * 1000;
const FOLDER = /^audio\/([0-9a-f]{24})\//;

/** The counting itself, on what main() read. Pure, so it is tested with fake data. */
export const countUnusedAudio = (input: {
    files: StoredAudio[];
    songs: SongKeys[]; // tracks and tracksTakenDown.track, together
    recorded: RecordedDeletion[];
    circleIds: Set<string>;
    now: Date;
}): AudioCounts => {
    const used = new Set<string>();
    for (const s of input.songs)
        for (const k of [s.originalKey, s.previewKey]) if (typeof k === "string" && k) used.add(k);
    const recordedKeys = new Set(input.recorded.map((r) => r.key).filter((k): k is string => typeof k === "string"));
    const recordedFolders = input.recorded.map((r) => r.prefix).filter((p): p is string => typeof p === "string");
    const stored = new Set(input.files.map((f) => f.key));

    const c: AudioCounts = {
        files: input.files.length,
        bytes: input.files.reduce((sum, f) => sum + (f.size || 0), 0),
        used: 0,
        unused: 0,
        unusedBytes: 0,
        unusedRecorded: 0,
        unusedNotRecorded: 0,
        unusedNotRecordedProfileExists: 0,
        unusedNotRecordedProfileGone: 0,
        unusedNotRecordedOutsideProfileFolders: 0,
        unusedYoungerThanAnHour: 0,
        songs: input.songs.length,
        songsWithMissingFile: input.songs.filter((s) =>
            [s.originalKey, s.previewKey].some((k) => typeof k === "string" && k && !stored.has(k)),
        ).length,
        recordedRows: input.recorded.length,
        recordedRowsOlderThan3Days: input.recorded.filter(
            (r) => r.createdAt instanceof Date && input.now.getTime() - r.createdAt.getTime() > 72 * HOUR,
        ).length,
    };
    for (const f of input.files) {
        if (used.has(f.key)) {
            c.used++;
            continue;
        }
        c.unused++;
        c.unusedBytes += f.size || 0;
        if (f.lastModified && input.now.getTime() - f.lastModified.getTime() < HOUR) c.unusedYoungerThanAnHour++;
        if (recordedKeys.has(f.key) || recordedFolders.some((p) => f.key.startsWith(p))) {
            c.unusedRecorded++;
            continue;
        }
        c.unusedNotRecorded++;
        const folder = FOLDER.exec(f.key)?.[1];
        if (!folder) c.unusedNotRecordedOutsideProfileFolders++;
        else if (input.circleIds.has(folder)) c.unusedNotRecordedProfileExists++;
        else c.unusedNotRecordedProfileGone++;
    }
    return c;
};

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const formatCounts = (dbName: string, bucket: string, c: AudioCounts): string =>
    [
        `count-unused-audio (READ ONLY). Database: ${dbName}. Bucket: ${bucket}. Counts only; nothing was written.`,
        "",
        `Audio files: ${c.files} (${mb(c.bytes)})`,
        `  used by a song (live, hidden or held aside): ${c.used}`,
        `  used by no song: ${c.unused} (${mb(c.unusedBytes)})`,
        `    already recorded for the hourly retry: ${c.unusedRecorded}`,
        `    not recorded (nothing will remove them by itself): ${c.unusedNotRecorded}`,
        `      in the folder of a profile that still exists: ${c.unusedNotRecordedProfileExists}`,
        `      in the folder of a profile that no longer exists: ${c.unusedNotRecordedProfileGone}`,
        `      outside any profile folder: ${c.unusedNotRecordedOutsideProfileFolders}`,
        `    of all unused, uploaded less than an hour ago (maybe an upload in progress): ${c.unusedYoungerThanAnHour}`,
        "",
        `Songs: ${c.songs}; with a file missing from the bucket: ${c.songsWithMissingFile}`,
        `Recorded deletions still waiting: ${c.recordedRows}; older than 3 days: ${c.recordedRowsOlderThan3Days}`,
    ].join("\n");

const refuse = (message: string): never => {
    console.error(`Refusing to run: ${message}`);
    process.exit(1);
};

async function main() {
    if (process.argv.length > 2) refuse("this script takes no arguments.");
    const uri = process.env.MONGODB_URI ?? refuse("MONGODB_URI is not set (source the app env).");
    const expectDb = process.env.EXPECT_DB ?? refuse("set EXPECT_DB to the database name the URI points at.");
    const dbName = new URL(uri).pathname.replace(/^\//, "") || "circles";
    if (dbName !== expectDb) refuse(`MONGODB_URI points at database "${dbName}", not EXPECT_DB "${expectDb}".`);
    const accessKey = process.env.MINIO_ROOT_USERNAME ?? refuse("MINIO_ROOT_USERNAME is not set (source the app env).");
    const secretKey = process.env.MINIO_ROOT_PASSWORD ?? refuse("MINIO_ROOT_PASSWORD is not set (source the app env).");
    const bucket = process.env.MINIO_PRIVATE_BUCKET || "peerify-media";

    const minio = new MinioClient({
        endPoint: process.env.MINIO_HOST || "127.0.0.1",
        port: parseInt(process.env.MINIO_PORT || "9000"),
        useSSL: false,
        accessKey,
        secretKey,
    });
    if (!(await minio.bucketExists(bucket))) refuse(`the private bucket "${bucket}" doesn't exist on this MinIO.`);

    // Storage first, then the database: a song saved while this runs is then counted as a song, so
    // its file can't be miscounted as unused.
    const files: StoredAudio[] = [];
    for await (const obj of minio.listObjectsV2(bucket, "audio/", true)) {
        if (obj.name) files.push({ key: obj.name, size: obj.size ?? 0, lastModified: obj.lastModified ?? undefined });
    }

    const client = new MongoClient(uri);
    await client.connect();
    try {
        const db = client.db(dbName);
        const keys = { _id: 0, originalKey: 1, previewKey: 1 };
        const tracks = await db.collection("tracks").find({}, { projection: keys }).toArray();
        const held = await db
            .collection("tracksTakenDown")
            .find({}, { projection: { _id: 0, "track.originalKey": 1, "track.previewKey": 1 } })
            .toArray();
        const recorded = await db
            .collection("audioDeletions")
            .find({}, { projection: { _id: 0, key: 1, prefix: 1, createdAt: 1 } })
            .toArray();
        const circles = await db
            .collection("circles")
            .find({}, { projection: { _id: 1 } })
            .toArray();
        const counts = countUnusedAudio({
            files,
            songs: [...tracks, ...held.map((h) => h.track ?? {})],
            recorded: recorded as RecordedDeletion[],
            circleIds: new Set(circles.map((c) => String(c._id))),
            now: new Date(),
        });
        console.log(formatCounts(dbName, bucket, counts));
    } finally {
        await client.close();
    }
}

if ((import.meta as ImportMeta & { main?: boolean }).main) {
    main().catch((error) => {
        console.error(`count-unused-audio failed: ${error instanceof Error ? error.message : String(error)}`);
        process.exit(2);
    });
}

/**
 * READ-ONLY check (2026-12-11): which songs have an audio file missing from the private bucket?
 *
 * Found on staging: "Script" (the-rank-amaterurs) answers 404 from /api/peerify/audio because its
 * preview file isn't in the bucket. This lists every song in `tracks`, per song: the artist circle's
 * handle and name, the song title, the track id, and whether its two files exist:
 *   - preview: the web MP3 that plays (previewKey); missing means the song can't be played;
 *   - original: the uploaded original (originalKey); missing means it can't be re-processed.
 *
 * It only reads: find() with projections on `tracks` and `circles`, and statObject() / bucketExists()
 * on the private bucket. It never opens, writes, copies or deletes a file or a document. Song titles,
 * artist names and handles are what the artist pages show; no DIDs, emails or user data are printed.
 *
 * Self-contained (only the mongodb and minio packages, no app modules), so it can also run from /tmp
 * against a checkout that doesn't have it. Run as peerify on the box, with the app env:
 *   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db name> bun scripts/check-missing-audio.ts)
 * EXPECT_DB must equal the database in MONGODB_URI, so the wrong env file refuses to run.
 * Run sheet: scripts/check-missing-audio.md.
 */

import { MongoClient, ObjectId } from "mongodb";
import { Client as MinioClient } from "minio";

export type FileState = "ok" | "missing" | "no key" | `error: ${string}`;

export type SongRow = {
    trackId: string;
    title: string;
    handle: string;
    name: string;
    preview: FileState;
    original: FileState;
};

const NOT_FOUND_CODES = new Set(["NotFound", "NoSuchKey"]);

/** A statObject failure: "missing" only when the store says the object isn't there, never on other errors. */
export const classifyStatError = (error: unknown): FileState => {
    const code = (error as { code?: unknown })?.code;
    if (typeof code === "string" && NOT_FOUND_CODES.has(code)) return "missing";
    return `error: ${typeof code === "string" && code ? code : "unknown"}`;
};

const label = (row: SongRow): string => {
    if (row.preview === "ok" && row.original === "ok") return "OK     ";
    if (row.preview !== "ok") return "NO PLAY";
    return "NO ORIG";
};

/** The printed report. Problems first (sorted by artist, then title), then the fine ones. */
export const formatReport = (dbName: string, bucket: string, rows: SongRow[]): string => {
    const byArtist = (a: SongRow, b: SongRow) => a.handle.localeCompare(b.handle) || a.title.localeCompare(b.title);
    const problems = rows.filter((r) => r.preview !== "ok" || r.original !== "ok").sort(byArtist);
    const fine = rows.filter((r) => r.preview === "ok" && r.original === "ok").sort(byArtist);
    const count = (pick: (r: SongRow) => FileState, state: string) =>
        rows.filter((r) => (state === "error" ? pick(r).startsWith("error") : pick(r) === state)).length;
    const line = (r: SongRow) =>
        `${label(r)}  ${r.handle}  "${r.name}"  "${r.title}"  ${r.trackId}  preview=${r.preview}  original=${r.original}`;
    return [
        `Database: ${dbName}. Bucket: ${bucket}. Read-only; nothing was written.`,
        `Songs: ${rows.length}. Preview missing: ${count((r) => r.preview, "missing")}, preview check errors: ${count((r) => r.preview, "error")}. Original missing: ${count((r) => r.original, "missing")}, original check errors: ${count((r) => r.original, "error")}.`,
        "",
        `Songs with a problem: ${problems.length}`,
        ...problems.map(line),
        "",
        `Songs with both files: ${fine.length}`,
        ...fine.map(line),
    ].join("\n");
};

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

    const fileState = async (key: unknown): Promise<FileState> => {
        if (typeof key !== "string" || !key) return "no key";
        try {
            await minio.statObject(bucket, key);
            return "ok";
        } catch (error) {
            return classifyStatError(error);
        }
    };

    const client = new MongoClient(uri);
    await client.connect();
    try {
        const db = client.db(dbName);
        const tracks = await db
            .collection("tracks")
            .find({}, { projection: { _id: 1, title: 1, artistProfileId: 1, previewKey: 1, originalKey: 1 } })
            .toArray();
        const circleIds = Array.from(new Set(tracks.map((t) => String(t.artistProfileId)))).filter((id) =>
            ObjectId.isValid(id),
        );
        const circles = await db
            .collection("circles")
            .find(
                { _id: { $in: circleIds.map((id) => new ObjectId(id)) } },
                { projection: { _id: 1, handle: 1, name: 1 } },
            )
            .toArray();
        const circleById = new Map(circles.map((c) => [String(c._id), c]));

        const rows: SongRow[] = [];
        for (const t of tracks) {
            const circle = circleById.get(String(t.artistProfileId));
            rows.push({
                trackId: String(t._id),
                title: String(t.title ?? ""),
                handle: circle ? String(circle.handle ?? "(no handle)") : "(circle deleted)",
                name: circle ? String(circle.name ?? "") : "",
                preview: await fileState(t.previewKey),
                original: await fileState(t.originalKey),
            });
        }
        console.log(formatReport(dbName, bucket, rows));
    } finally {
        await client.close();
    }
}

// Only when run as a script, not when the test imports it.
if ((import.meta as ImportMeta & { main?: boolean }).main) {
    main().catch((error) => {
        console.error("check-missing-audio failed:", error instanceof Error ? error.message : error);
        process.exit(2);
    });
}

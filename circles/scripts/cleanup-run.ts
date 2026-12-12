/**
 * Cleans up what accounts and artist circles that no longer exist have left behind (2026-12-12):
 * the chat rows, songs and audio files full erasure and deleteCircle would have removed. The rules
 * are in src/lib/data/leftover-cleanup.ts (A1–A8, B1–B4); B5 (unused files in existing circles'
 * folders) is only listed. Contact threads and booking enquiries of deleted profiles are kept.
 *
 * Two modes. Each prints counts, sizes and dates only (B5 also names the existing circle).
 *   (default)   DRY RUN: what would be deleted; nothing is written.
 *   --delete    deletes it. EXPECT_TOTAL must equal the TOTAL the dry run printed, or it refuses,
 *               so it deletes exactly what the dry run showed.
 * It refuses when EXPECT_DB isn't the database MONGODB_URI points at, when the env isn't loaded,
 * and when 0 or 1 accounts are loaded (everyone would look deleted).
 *
 * No app imports beyond leftover-cleanup.ts (itself only the mongodb package), so it can run from
 * /tmp against a server whose deployed code is older. Run as peerify, with the app env:
 *   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db> bun scripts/cleanup-run.ts)
 *   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db> EXPECT_TOTAL=<n> bun scripts/cleanup-run.ts --delete)
 * Run sheet: scripts/cleanup-run.md.
 */

import { MongoClient } from "mongodb";
import { Client as MinioClient } from "minio";
import { runLeftoverCleanup, type Col, type FileStore, type StoredFile } from "../src/lib/data/leftover-cleanup";

const refuse = (message: string): never => {
    console.error(`Refusing to run: ${message}`);
    process.exit(1);
};

async function main() {
    const args = process.argv.slice(2);
    for (const arg of args) if (arg !== "--delete") refuse(`unknown argument ${arg}.`);
    const deleteMode = args.includes("--delete");

    const uri = process.env.MONGODB_URI ?? refuse("MONGODB_URI is not set (source the app env).");
    const expectDb = process.env.EXPECT_DB ?? refuse("set EXPECT_DB to the database name the URI points at.");
    const dbName = new URL(uri).pathname.replace(/^\//, "") || "circles";
    if (dbName !== expectDb) refuse(`MONGODB_URI points at database "${dbName}", not EXPECT_DB "${expectDb}".`);
    let expectTotal = -1;
    if (deleteMode) {
        const raw = process.env.EXPECT_TOTAL ?? refuse("--delete needs EXPECT_TOTAL, the dry run's TOTAL.");
        if (!/^[0-9]+$/.test(raw)) refuse("EXPECT_TOTAL must be a whole number.");
        expectTotal = parseInt(raw, 10);
    }
    const accessKey = process.env.MINIO_ROOT_USERNAME ?? refuse("MINIO_ROOT_USERNAME is not set (source the app env).");
    const secretKey = process.env.MINIO_ROOT_PASSWORD ?? refuse("MINIO_ROOT_PASSWORD is not set (source the app env).");
    // The same defaults as the app (src/lib/data/storage.ts).
    const publicBucket = process.env.MINIO_BUCKET || "circles";
    const privateBucket = process.env.MINIO_PRIVATE_BUCKET || "peerify-media";
    if (publicBucket === privateBucket) refuse("MINIO_BUCKET and MINIO_PRIVATE_BUCKET are the same.");

    const minio = new MinioClient({
        endPoint: process.env.MINIO_HOST || "127.0.0.1",
        port: parseInt(process.env.MINIO_PORT || "9000", 10),
        useSSL: false,
        accessKey,
        secretKey,
    });
    const removeKeys = async (bucket: string, keys: string[]): Promise<number> => {
        const unique = [...new Set(keys.filter((k) => typeof k === "string" && k.length > 0))];
        if (unique.length === 0) return 0;
        const failed: string[] = [];
        for (let i = 0; i < unique.length; i += 1000) {
            const results = await minio.removeObjects(bucket, unique.slice(i, i + 1000));
            for (const r of (results ?? []) as any[]) if (r?.Error) failed.push(r.Error.Code ?? "error");
        }
        if (failed.length) throw new Error(`failed to remove ${failed.length} file(s) from ${bucket}: ${failed.slice(0, 5).join(", ")}`);
        return unique.length;
    };
    const files: FileStore = {
        listPrivate: async (prefix: string) => {
            if (!prefix.endsWith("/") || prefix.length < 2) throw new Error(`refusing prefix "${prefix}"`);
            if (!(await minio.bucketExists(privateBucket))) throw new Error(`bucket "${privateBucket}" doesn't exist`);
            const out: StoredFile[] = [];
            for await (const o of minio.listObjectsV2(privateBucket, prefix, true)) {
                if (o.name) out.push({ key: o.name, size: o.size ?? 0, lastModified: o.lastModified });
            }
            return out;
        },
        removePrivate: (keys) => removeKeys(privateBucket, keys),
        removePublic: (keys) => removeKeys(publicBucket, keys),
    };

    const client = new MongoClient(uri);
    await client.connect();
    try {
        const db = client.db(dbName);
        if (db.databaseName !== expectDb) refuse(`connected to "${db.databaseName}", EXPECT_DB is "${expectDb}".`);
        console.log(
            `Database: ${dbName}. Buckets: ${publicBucket} (public), ${privateBucket} (private). Mode: ${deleteMode ? "DELETE" : "dry run"}.`,
        );
        const outcome = await runLeftoverCleanup(
            (name) => db.collection(name) as unknown as Col,
            files,
            deleteMode ? { mode: "delete", expectTotal } : { mode: "dry run" },
        );
        console.log(outcome.text);
        if (!outcome.ok) process.exitCode = 1;
    } finally {
        await client.close();
    }
}

// Only when run as a script, not when a test imports it.
if ((import.meta as ImportMeta & { main?: boolean }).main) {
    main().catch((error) => {
        console.error("cleanup-run failed:", error instanceof Error ? error.message : error);
        process.exit(2);
    });
}

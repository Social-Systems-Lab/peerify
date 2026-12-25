// Run: IS_BUILD=true bun test src/lib/data/audio-deletion.test.ts
// Leftover audio (2026-12-25). When storage fails while a song is deleted, the song still goes at once,
// its files are recorded (audioDeletions) and retried until they're gone; superadmins are emailed, at
// most once a day, about files still there after 3 days. A file a live, hidden or held-aside song uses,
// and the folder of a profile that still exists, are never removed. Profile deletion is covered in
// delete-circle-tracks.test.ts, account deletion in account-erasure.test.ts. In-memory DB and storage.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

// key -> upload time
let bucket: Map<string, Date>;
let removeFails = false;
let listFails = false;
const removed: string[] = [];
const realStorage = await import("@/lib/data/storage");
mock.module("@/lib/data/storage", () => ({
    ...realStorage,
    listPrivateObjectsByPrefix: async (prefix: string) => {
        if (listFails) throw new Error("list failed");
        return [...bucket].filter(([k]) => k.startsWith(prefix)).map(([key, lastModified]) => ({ key, lastModified }));
    },
    removeObjectKeys: async (which: string, keys: string[]) => {
        if (removeFails) throw new Error("Failed to remove 1 object(s) from private storage: timeout");
        for (const k of keys) {
            bucket.delete(k);
            removed.push(k);
        }
        return keys.length;
    },
}));

const sentEmails: { to: string; templateAlias: string }[] = [];
const realEmail = await import("@/lib/data/email");
mock.module("@/lib/data/email", () => ({
    ...realEmail,
    trySendEmail: async (options: { to: string; templateAlias: string }) => {
        sentEmails.push({ to: options.to, templateAlias: options.templateAlias });
        return { ok: true, messageId: "fake" };
    },
}));
const { deleteTrack } = await import("@/lib/data/track");
const { GET: route } = await import("@/app/api/cron/audio-cleanup/route");
const { NextRequest } = await import("next/server");
const {
    recordAudioDeletions,
    processAudioDeletionRows,
    retryAudioDeletions,
    RETRY_AFTER_MS,
    STUCK_AFTER_MS,
    ALERT_EVERY_MS,
    AUDIO_DELETION_STUCK_TEMPLATE,
} = await import("@/lib/data/audio-deletion");

const ARTIST = new ObjectId("6a40ee541b387a97b3cd8414");
const GONE = new ObjectId("6a40ee541b387a97b3cd8555"); // a profile that no longer exists
const T1 = new ObjectId();
const T2 = new ObjectId();
const key = (circle: ObjectId, id: string, file: string) => `audio/${circle}/${id}/${file}`;
const LONG_AGO = new Date("2026-12-01T00:00:00Z");
const NOW = new Date("2026-12-25T12:00:00Z");
const at = (ms: number) => new Date(NOW.getTime() + ms);
const rows = () => fakeDb.col("AudioDeletions").docs as any[];
const recordedNames = () =>
    rows()
        .map((r) => r.key ?? r.prefix)
        .sort();
const tracksLeft = () => fakeDb.col("Tracks").docs.map((d: any) => String(d._id));
const emails: { to: string; model: Record<string, unknown> }[] = [];
const sendAlert = async (to: string, model: Record<string, unknown>) => {
    emails.push({ to, model });
    return true;
};

beforeEach(() => {
    removeFails = false;
    listFails = false;
    removed.length = 0;
    emails.length = 0;
    bucket = new Map(
        [
            key(ARTIST, "k1", "original.mp3"),
            key(ARTIST, "k1", "preview.mp3"),
            key(ARTIST, "k2", "original.mp3"),
            key(ARTIST, "k2", "preview.mp3"),
        ].map((k) => [k, LONG_AGO]),
    );
    fakeDb.reset({
        Circles: [
            { _id: ARTIST, handle: "tim-solo", circleType: "circle", featuredTrackIds: [String(T1)] },
            { _id: new ObjectId(), circleType: "user", isAdmin: true, email: "admin@example.test" },
            { _id: new ObjectId(), circleType: "user", email: "fan@example.test" },
        ],
        Tracks: [
            {
                _id: T1,
                artistProfileId: String(ARTIST),
                originalKey: key(ARTIST, "k1", "original.mp3"),
                previewKey: key(ARTIST, "k1", "preview.mp3"),
            },
            {
                _id: T2,
                artistProfileId: String(ARTIST),
                originalKey: key(ARTIST, "k2", "original.mp3"),
                previewKey: key(ARTIST, "k2", "preview.mp3"),
            },
        ],
    });
});

describe("deleting one song", () => {
    test("storage works: the song and both files go, nothing stays recorded", async () => {
        await deleteTrack(String(T1));
        expect(tracksLeft()).toEqual([String(T2)]);
        expect(bucket.has(key(ARTIST, "k1", "preview.mp3"))).toBe(false);
        expect(bucket.has(key(ARTIST, "k1", "original.mp3"))).toBe(false);
        expect(rows()).toHaveLength(0);
        expect(fakeDb.col("Circles").docs[0].featuredTrackIds).toEqual([]);
    });

    test("storage down: the song still goes at once; both files are recorded with the error", async () => {
        removeFails = true;
        await deleteTrack(String(T1));
        expect(tracksLeft()).toEqual([String(T2)]);
        expect(bucket.has(key(ARTIST, "k1", "preview.mp3"))).toBe(true);
        expect(recordedNames()).toEqual([key(ARTIST, "k1", "original.mp3"), key(ARTIST, "k1", "preview.mp3")]);
        for (const r of rows()) {
            expect(r.source).toBe("song");
            expect(r.trackId).toBe(String(T1));
            expect(r.circleId).toBe(String(ARTIST));
            expect(r.attempts).toBe(1);
            expect(r.lastError).toContain("timeout");
        }
    });

    test("the retry removes them once storage works again", async () => {
        removeFails = true;
        await deleteTrack(String(T1));
        removeFails = false;
        const result = await retryAudioDeletions({ now: new Date(Date.now() + RETRY_AFTER_MS + 1000), sendAlert });
        expect(result.removed).toBe(2);
        expect(result.left).toBe(0);
        expect(bucket.has(key(ARTIST, "k1", "preview.mp3"))).toBe(false);
        expect(bucket.has(key(ARTIST, "k2", "preview.mp3"))).toBe(true);
        expect(rows()).toHaveLength(0);
    });

    test("a failing retry counts the tries and keeps the row", async () => {
        removeFails = true;
        await deleteTrack(String(T1));
        for (let i = 1; i <= 3; i++) {
            await retryAudioDeletions({ now: new Date(Date.now() + i * 60 * 60 * 1000), sendAlert });
        }
        expect(rows().map((r) => r.attempts)).toEqual([4, 4]);
    });
});

describe("never removed", () => {
    test("a file a live song uses: the row is dropped, the file stays", async () => {
        await recordAudioDeletions({ keys: [key(ARTIST, "k2", "preview.mp3")], source: "song", now: LONG_AGO });
        const result = await retryAudioDeletions({ now: NOW, sendAlert });
        expect(result.inUse).toBe(1);
        expect(bucket.has(key(ARTIST, "k2", "preview.mp3"))).toBe(true);
        expect(removed).toEqual([]);
        expect(rows()).toHaveLength(0);
    });

    test("a file a hidden song uses", async () => {
        fakeDb.col("Tracks").docs[1].hiddenAt = new Date();
        await recordAudioDeletions({ keys: [key(ARTIST, "k2", "original.mp3")], source: "song", now: LONG_AGO });
        await retryAudioDeletions({ now: NOW, sendAlert });
        expect(removed).toEqual([]);
    });

    test("a file a held-aside song uses (tracksTakenDown)", async () => {
        const heldKey = key(GONE, "kd", "preview.mp3");
        bucket.set(heldKey, LONG_AGO);
        (fakeDb.col("TracksTakenDown").docs as any[]).push({ _id: new ObjectId(), track: { previewKey: heldKey } });
        await recordAudioDeletions({ keys: [heldKey], prefixes: [`audio/${GONE}/`], source: "profile", now: LONG_AGO });
        await retryAudioDeletions({ now: NOW, sendAlert });
        expect(bucket.has(heldKey)).toBe(true);
        expect(removed).toEqual([]);
    });

    test("anything in the folder of a profile that still exists", async () => {
        bucket.set(key(ARTIST, "orphan", "original.mp3"), LONG_AGO);
        await recordAudioDeletions({ prefixes: [`audio/${ARTIST}/`], source: "profile", now: LONG_AGO });
        const result = await retryAudioDeletions({ now: NOW, sendAlert });
        expect(result.inUse).toBe(1);
        expect(removed).toEqual([]);
        expect(rows()).toHaveLength(0);
    });

    test("a file in a deleted profile's folder uploaded less than an hour ago waits; a later try removes it", async () => {
        const fresh = key(GONE, "new", "original.mp3");
        const old = key(GONE, "old", "original.mp3");
        bucket.set(fresh, at(-10 * 60 * 1000));
        bucket.set(old, LONG_AGO);
        await recordAudioDeletions({ prefixes: [`audio/${GONE}/`], source: "profile", now: LONG_AGO });
        let result = await retryAudioDeletions({ now: NOW, sendAlert });
        expect(result.waiting).toBe(1);
        expect(removed).toEqual([old]);
        expect(rows()).toHaveLength(1);
        result = await retryAudioDeletions({ now: at(60 * 60 * 1000), sendAlert });
        expect(removed).toEqual([old, fresh]);
        expect(rows()).toHaveLength(0);
    });

    test("only keys and folders under audio/ are ever recorded", async () => {
        const out = await recordAudioDeletions({
            keys: [
                "ARTIST/picture.png",
                "verification/x/id.png",
                "audio/",
                "audio/x/",
                "",
                null,
                key(GONE, "a", "b.mp3"),
            ],
            prefixes: ["audio/", "audio/not-an-id/", `${GONE}/`, `audio/${GONE}`, `audio/${GONE}/`],
            source: "account",
        });
        expect(out).toEqual({ keys: [key(GONE, "a", "b.mp3")], prefixes: [`audio/${GONE}/`] });
        expect(recordedNames()).toEqual([`audio/${GONE}/`, key(GONE, "a", "b.mp3")].sort());
    });

    test("recording the same file twice keeps one row, with its first date", async () => {
        await recordAudioDeletions({ keys: [key(GONE, "a", "b.mp3")], source: "song", now: LONG_AGO });
        await recordAudioDeletions({ keys: [key(GONE, "a", "b.mp3")], source: "profile", now: NOW });
        expect(rows()).toHaveLength(1);
        expect(rows()[0].createdAt).toEqual(LONG_AGO);
    });
});

describe("the retry", () => {
    test("leaves rows younger than 10 minutes to the deletion that is still running", async () => {
        await recordAudioDeletions({ keys: [key(GONE, "a", "b.mp3")], source: "song", now: at(-5 * 60 * 1000) });
        bucket.set(key(GONE, "a", "b.mp3"), LONG_AGO);
        const result = await retryAudioDeletions({ now: NOW, sendAlert });
        expect(result.due).toBe(0);
        expect(removed).toEqual([]);
    });

    test("a folder that can't be listed keeps its row with the error", async () => {
        listFails = true;
        await recordAudioDeletions({ prefixes: [`audio/${GONE}/`], source: "profile", now: LONG_AGO });
        const result = await processAudioDeletionRows(rows(), NOW);
        expect(result.failed).toBe(1);
        expect(rows()[0].lastError).toBe("list failed");
    });

    test("dry run: counts only; removes, writes and emails nothing", async () => {
        bucket.set(key(GONE, "a", "b.mp3"), LONG_AGO);
        await recordAudioDeletions({ keys: [key(GONE, "a", "b.mp3")], source: "song", now: LONG_AGO });
        const result = await retryAudioDeletions({ dryRun: true, now: NOW, sendAlert });
        expect(result.due).toBe(1);
        expect(result.stuck).toBe(1);
        expect(removed).toEqual([]);
        expect(emails).toEqual([]);
        expect(rows()[0].attempts).toBe(0);
    });
});

describe("telling the superadmins", () => {
    const stuckKey = key(GONE, "a", "b.mp3");
    beforeEach(async () => {
        removeFails = true;
        bucket.set(stuckKey, LONG_AGO);
        await recordAudioDeletions({
            keys: [stuckKey],
            source: "song",
            now: new Date(NOW.getTime() - STUCK_AFTER_MS - 1000),
        });
    });

    test("after 3 days: one email to each superadmin, with the count, the age and the last error", async () => {
        const result = await retryAudioDeletions({ now: NOW, sendAlert });
        expect(result.stuck).toBe(1);
        expect(result.alerted).toBe(1);
        expect(emails).toEqual([
            {
                to: "admin@example.test",
                model: {
                    count: 1,
                    oldest_days: 3,
                    last_error: "Failed to remove 1 object(s) from private storage: timeout",
                },
            },
        ]);
        expect(AUDIO_DELETION_STUCK_TEMPLATE).toBe("audio-deletion-stuck");
    });

    test("at most once a day", async () => {
        await retryAudioDeletions({ now: NOW, sendAlert });
        await retryAudioDeletions({ now: at(60 * 60 * 1000), sendAlert });
        await retryAudioDeletions({ now: at(ALERT_EVERY_MS - 1000), sendAlert });
        expect(emails).toHaveLength(1);
        await retryAudioDeletions({ now: at(ALERT_EVERY_MS + 1000), sendAlert });
        expect(emails).toHaveLength(2);
    });

    test("not before 3 days", async () => {
        fakeDb.reset({ Circles: fakeDb.col("Circles").docs, Tracks: [] });
        await recordAudioDeletions({
            keys: [stuckKey],
            source: "song",
            now: new Date(NOW.getTime() - STUCK_AFTER_MS + 60_000),
        });
        const result = await retryAudioDeletions({ now: NOW, sendAlert });
        expect(result.stuck).toBe(0);
        expect(emails).toEqual([]);
    });

    test("once the file is gone, no more email", async () => {
        removeFails = false;
        const result = await retryAudioDeletions({ now: NOW, sendAlert });
        expect(result.left).toBe(0);
        expect(emails).toEqual([]);
    });
});

describe("the cron route", () => {
    const call = (query: string, auth?: string) =>
        route(
            new NextRequest(`http://localhost/api/cron/audio-cleanup${query}`, {
                headers: auth ? { authorization: auth } : {},
            }),
        );
    beforeEach(async () => {
        process.env.CRON_SECRET = "test-cron-secret";
        sentEmails.length = 0;
        bucket.set(key(GONE, "a", "b.mp3"), LONG_AGO);
        await recordAudioDeletions({
            keys: [key(GONE, "a", "b.mp3")],
            source: "song",
            now: new Date(Date.now() - STUCK_AFTER_MS - 1000),
        });
    });

    test("Bearer secret required", async () => {
        expect((await call("")).status).toBe(401);
        expect((await call("", "Bearer wrong")).status).toBe(401);
        expect(removed).toEqual([]);
    });

    test("?dryRun=1: counts only, no file names in the answer", async () => {
        const response = await call("?dryRun=1", "Bearer test-cron-secret");
        expect(response.status).toBe(200);
        const body = await response.json();
        expect(body.success).toBe(true);
        expect(body.dryRun).toBe(true);
        expect(body.due).toBe(1);
        expect(body.stuck).toBe(1);
        expect(JSON.stringify(body)).not.toContain("audio/");
        expect(removed).toEqual([]);
        expect(sentEmails).toEqual([]);
    });

    test("a real run with storage down emails the superadmins with the audio-deletion-stuck template", async () => {
        removeFails = true;
        const body = await (await call("", "Bearer test-cron-secret")).json();
        expect(body.failed).toBe(1);
        expect(body.alerted).toBe(1);
        expect(sentEmails).toEqual([{ to: "admin@example.test", templateAlias: "audio-deletion-stuck" }]);
    });
});

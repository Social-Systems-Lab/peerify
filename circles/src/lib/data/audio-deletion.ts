// Audio files a song deletion still has to remove (BACKLOG 101 follow-up, 2026-12-25).
//
// A song must leave Peerify at once even when storage fails, and its audio must never be forgotten.
// So every song deletion (one song, a profile, an account):
//   1. records the files first (recordAudioDeletions): one row per file key, plus one per profile
//      folder "audio/<circleId>/" when a whole profile goes;
//   2. deletes the song rows;
//   3. tries to remove the files at once (removeRecordedAudio); a removed file's row goes, a failed
//      one keeps its row with the error and the number of tries.
// The cron route /api/cron/audio-cleanup (hourly) retries every row older than RETRY_AFTER_MS, and
// emails the superadmins, at most once a day, about rows older than STUCK_AFTER_MS.
//
// Never removed, on any try:
//   - a file that a live or hidden song (tracks) or a held-aside one (tracksTakenDown) uses: its row
//     is dropped instead ("in use");
//   - anything in the folder of a profile that still exists: the folder row is dropped;
//   - a file in a folder that is younger than YOUNG_FILE_MS: an upload in progress stores its file
//     before its song row exists. The folder row stays and a later try removes it.
// Only keys and folders under "audio/" are ever accepted.

import { ObjectId } from "mongodb";
import { AudioDeletions, Circles, Tracks, TracksTakenDown } from "./db";
import { listPrivateObjectsByPrefix, removeObjectKeys } from "./storage";

export const RETRY_AFTER_MS = 10 * 60 * 1000; // newer rows belong to a deletion still running
export const YOUNG_FILE_MS = 60 * 60 * 1000;
export const STUCK_AFTER_MS = 3 * 24 * 60 * 60 * 1000;
export const ALERT_EVERY_MS = 24 * 60 * 60 * 1000;
export const AUDIO_DELETION_STUCK_TEMPLATE = "audio-deletion-stuck";

export type AudioDeletionSource = "song" | "profile" | "account";

export type AudioDeletionRow = {
    _id?: unknown;
    key?: string;
    prefix?: string;
    source: AudioDeletionSource;
    circleId?: string;
    trackId?: string;
    createdAt: Date;
    attempts: number;
    lastAttemptAt?: Date;
    lastError?: string;
    alertedAt?: Date;
};

const KEY = /^audio\/[^/]+\/.+[^/]$/;
const FOLDER = /^audio\/([0-9a-f]{24})\/$/;

export const isAudioKey = (key: unknown): key is string => typeof key === "string" && KEY.test(key);
export const isAudioFolder = (prefix: unknown): prefix is string => typeof prefix === "string" && FOLDER.test(prefix);

const message = (error: unknown) => (error instanceof Error ? error.message : String(error)).slice(0, 500);

/** Step 1: one row per file and per folder (an existing row for the same file is kept as it is). */
export const recordAudioDeletions = async (input: {
    keys?: unknown[];
    prefixes?: unknown[];
    source: AudioDeletionSource;
    circleId?: string;
    trackId?: string;
    now?: Date;
}): Promise<{ keys: string[]; prefixes: string[] }> => {
    const now = input.now ?? new Date();
    const keys = [...new Set((input.keys ?? []).filter(isAudioKey))];
    const prefixes = [...new Set((input.prefixes ?? []).filter(isAudioFolder))];
    const base = {
        source: input.source,
        ...(input.circleId ? { circleId: input.circleId } : {}),
        ...(input.trackId ? { trackId: input.trackId } : {}),
        createdAt: now,
        attempts: 0,
    };
    for (const key of keys)
        await AudioDeletions.updateOne({ key }, { $setOnInsert: { key, ...base } }, { upsert: true });
    for (const prefix of prefixes) {
        await AudioDeletions.updateOne({ prefix }, { $setOnInsert: { prefix, ...base } }, { upsert: true });
    }
    return { keys, prefixes };
};

/** The keys among these that a live, hidden or held-aside song still uses. */
export const audioKeysInUse = async (keys: string[]): Promise<Set<string>> => {
    if (keys.length === 0) return new Set();
    const tracks = await Tracks.find({ $or: [{ originalKey: { $in: keys } }, { previewKey: { $in: keys } }] } as any, {
        projection: { originalKey: 1, previewKey: 1 },
    }).toArray();
    const held = await TracksTakenDown.find(
        { $or: [{ "track.originalKey": { $in: keys } }, { "track.previewKey": { $in: keys } }] },
        { projection: { "track.originalKey": 1, "track.previewKey": 1 } },
    ).toArray();
    const used = new Set<string>();
    for (const t of [...tracks, ...held.map((h: any) => h.track ?? {})] as any[]) {
        for (const k of [t.originalKey, t.previewKey]) if (typeof k === "string") used.add(k);
    }
    return new Set(keys.filter((k) => used.has(k)));
};

const circleExists = async (circleId: string) =>
    (await Circles.countDocuments({ _id: { $in: [new ObjectId(circleId), circleId] } } as any)) > 0;

export type AudioDeletionOutcome = {
    removed: number; // files removed from storage
    done: number; // rows finished (file or folder gone)
    inUse: number; // rows dropped because a song or a profile still uses them; nothing removed
    waiting: number; // folder rows kept for files younger than an hour
    failed: number; // rows whose try failed; kept for the next one
};

const emptyOutcome = (): AudioDeletionOutcome => ({ removed: 0, done: 0, inUse: 0, waiting: 0, failed: 0 });

const recordFailure = async (row: AudioDeletionRow, error: unknown, now: Date) => {
    await AudioDeletions.updateOne(
        { _id: row._id },
        { $inc: { attempts: 1 }, $set: { lastAttemptAt: now, lastError: message(error) } },
    );
};

/** Steps 3 and the retries: tries these rows once each. Never throws. */
export const processAudioDeletionRows = async (
    rows: AudioDeletionRow[],
    now = new Date(),
): Promise<AudioDeletionOutcome> => {
    const out = emptyOutcome();
    const keyRows = rows.filter((r) => isAudioKey(r.key));
    let inUse = new Set<string>();
    try {
        inUse = await audioKeysInUse(keyRows.map((r) => r.key!));
    } catch (error) {
        for (const row of rows) await recordFailure(row, error, now).catch(() => undefined);
        out.failed += rows.length;
        return out;
    }
    for (const row of keyRows) {
        try {
            if (inUse.has(row.key!)) {
                console.warn(`[AUDIO DELETION] kept ${row.key}: a song still uses it`);
                await AudioDeletions.deleteOne({ _id: row._id });
                out.inUse++;
                continue;
            }
            await removeObjectKeys("private", [row.key!]);
            await AudioDeletions.deleteOne({ _id: row._id });
            out.removed++;
            out.done++;
        } catch (error) {
            await recordFailure(row, error, now).catch(() => undefined);
            out.failed++;
        }
    }
    for (const row of rows.filter((r) => isAudioFolder(r.prefix))) {
        try {
            const circleId = FOLDER.exec(row.prefix!)![1];
            if (await circleExists(circleId)) {
                console.warn(`[AUDIO DELETION] kept ${row.prefix}: the profile still exists`);
                await AudioDeletions.deleteOne({ _id: row._id });
                out.inUse++;
                continue;
            }
            const objects = await listPrivateObjectsByPrefix(row.prefix!);
            const used = await audioKeysInUse(objects.map((o) => o.key));
            const young = objects.filter(
                (o) => !used.has(o.key) && o.lastModified && now.getTime() - o.lastModified.getTime() < YOUNG_FILE_MS,
            );
            const old = objects.filter((o) => !used.has(o.key) && !young.includes(o));
            if (old.length > 0)
                await removeObjectKeys(
                    "private",
                    old.map((o) => o.key),
                );
            out.removed += old.length;
            if (young.length > 0) {
                await AudioDeletions.updateOne({ _id: row._id }, { $set: { lastAttemptAt: now } });
                out.waiting++;
            } else {
                await AudioDeletions.deleteOne({ _id: row._id });
                out.done++;
            }
        } catch (error) {
            await recordFailure(row, error, now).catch(() => undefined);
            out.failed++;
        }
    }
    // Anything else (a malformed row) is never acted on; it is reported by the cron route's count.
    return out;
};

/** Step 3 for one deletion: tries the rows just recorded. Never throws. */
export const removeRecordedAudio = async (recorded: { keys: string[]; prefixes: string[] }, now = new Date()) => {
    try {
        const rows = (await AudioDeletions.find({
            $or: [{ key: { $in: recorded.keys } }, { prefix: { $in: recorded.prefixes } }],
        }).toArray()) as AudioDeletionRow[];
        const outcome = await processAudioDeletionRows(rows, now);
        if (outcome.failed > 0) {
            console.error(
                `[AUDIO DELETION] ${outcome.failed} file(s) or folder(s) not removed yet; the hourly retry will try again`,
            );
        }
        return outcome;
    } catch (error) {
        console.error(`[AUDIO DELETION] not tried now (${message(error)}); the hourly retry will try`);
        return { ...emptyOutcome(), failed: recorded.keys.length + recorded.prefixes.length };
    }
};

export type AudioCleanupResult = AudioDeletionOutcome & {
    due: number;
    left: number;
    stuck: number;
    oldestStuckDays?: number;
    alerted: number; // superadmins emailed
};

type SendAlert = (to: string, model: Record<string, unknown>) => Promise<boolean>;

/** The cron route: retries every row older than RETRY_AFTER_MS, then alerts about stuck rows. */
export const retryAudioDeletions = async (options: {
    dryRun?: boolean;
    now?: Date;
    sendAlert: SendAlert;
}): Promise<AudioCleanupResult> => {
    const now = options.now ?? new Date();
    const due = (await AudioDeletions.find({
        createdAt: { $lt: new Date(now.getTime() - RETRY_AFTER_MS) },
    }).toArray()) as AudioDeletionRow[];
    const outcome = options.dryRun ? emptyOutcome() : await processAudioDeletionRows(due, now);

    const stuckRows = (await AudioDeletions.find({
        createdAt: { $lt: new Date(now.getTime() - STUCK_AFTER_MS) },
    }).toArray()) as AudioDeletionRow[];
    const left = await AudioDeletions.countDocuments({});
    const result: AudioCleanupResult = { ...outcome, due: due.length, left, stuck: stuckRows.length, alerted: 0 };
    if (stuckRows.length === 0) return result;

    const oldest = Math.min(...stuckRows.map((r) => r.createdAt.getTime()));
    result.oldestStuckDays = Math.floor((now.getTime() - oldest) / (24 * 60 * 60 * 1000));
    const lastAlert = Math.max(0, ...stuckRows.map((r) => r.alertedAt?.getTime() ?? 0));
    if (options.dryRun || now.getTime() - lastAlert < ALERT_EVERY_MS) return result;

    const admins = await Circles.find({ isAdmin: true, circleType: "user" } as any, {
        projection: { email: 1 },
    }).toArray();
    const model = {
        count: stuckRows.length,
        oldest_days: result.oldestStuckDays,
        last_error: stuckRows.find((r) => r.lastError)?.lastError ?? "no error recorded yet",
    };
    for (const admin of admins as any[]) {
        if (typeof admin.email === "string" && admin.email && (await options.sendAlert(admin.email, model)))
            result.alerted++;
    }
    if (result.alerted > 0) {
        await AudioDeletions.updateMany({ _id: { $in: stuckRows.map((r) => r._id) } } as any, {
            $set: { alertedAt: now },
        });
    }
    return result;
};

// Run: IS_BUILD=true bun test scripts/takedown-song.test.ts
// The emergency song takedown (music rights plan, 2026-12-24): scripts/takedown-song.mongosh.js, run as
// written in a vm sandbox standing in for mongosh, over in-memory collections (fake data only; never a
// real database). Checks: the dry runs change nothing; hide moves the row whole into tracksTakenDown and
// logs it; restore puts back exactly the same row and logs it; a run cut off half-way is finished by the
// next one; refusals (no who/why, bad id, wrong database, a different copy, a gone artist).

import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { ObjectId } from "mongodb";
import { matchesFilter } from "@/lib/testing/fake-collection";

const SCRIPT = readFileSync(join(process.cwd(), "scripts/takedown-song.mongosh.js"), "utf8");

type Doc = Record<string, any>;
type Col = { docs: Doc[] };

const ARTIST = new ObjectId("64b0000000000000000000a1");
const SONG = new ObjectId("64b0000000000000000000c1");
const OTHER = new ObjectId("64b0000000000000000000c2");
const SONG_ID = String(SONG);

let cols: Record<string, Col>;
let writesAllowed = true;
let failOn: string | undefined; // "tracksTakenDown.insertOne", "tracks.deleteOne", ...
let garbleHeldCopy = false; // tracksTakenDown.insertOne stores a copy that differs from what was sent

const song = (): Doc => ({
    _id: SONG,
    artistProfileId: String(ARTIST),
    title: "Borrowed Tune",
    album: "Demo",
    originalKey: "audio/x/original.wav",
    previewKey: "audio/x/preview.mp3",
    rightsConfirmed: true,
    rightsConfirmedAt: new Date("2026-11-01T10:00:00Z"),
    createdAt: new Date("2026-11-01T10:00:00Z"),
    createdBy: "did:test:artist",
    commentCount: 2,
});

beforeEach(() => {
    writesAllowed = true;
    failOn = undefined;
    garbleHeldCopy = false;
    cols = {
        tracks: { docs: [song(), { ...song(), _id: OTHER, title: "Own Song" }] },
        tracksTakenDown: { docs: [] },
        trackTakedownLog: { docs: [] },
        circles: {
            docs: [
                {
                    _id: ARTIST,
                    handle: "some-band",
                    did: "did:test:band",
                    featuredTrackIds: [SONG_ID],
                    featuredTrackId: SONG_ID,
                },
            ],
        },
    };
});

// mongosh's collection API as the script uses it: findOne(filter, projection), insertOne, deleteOne.
// Copies in and out, like a real database.
const copy = (v: any): any => {
    if (v instanceof ObjectId) return new ObjectId(v.toHexString());
    if (v instanceof Date) return new Date(v.getTime());
    if (Array.isArray(v)) return v.map(copy);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]));
    return v;
};
const shell = (name: string) => {
    const col = cols[name] ?? (cols[name] = { docs: [] });
    const write = (op: string) => {
        if (!writesAllowed) throw new Error("this run must not write");
        if (failOn === `${name}.${op}`) {
            const e = new Error("simulated failure");
            e.name = "MongoNetworkError";
            throw e;
        }
    };
    return {
        findOne: (filter: Doc, projection?: Doc) => {
            const doc = col.docs.find((d) => matchesFilter(d, filter));
            if (!doc) return null;
            if (!projection) return copy(doc);
            const out: Doc = { _id: doc._id };
            for (const k of Object.keys(projection)) if (k in doc) out[k] = copy(doc[k]);
            return out;
        },
        insertOne: (doc: Doc) => {
            write("insertOne");
            if (doc._id && col.docs.some((d) => String(d._id) === String(doc._id)))
                throw new Error("E11000 duplicate key");
            const stored = copy(doc);
            if (garbleHeldCopy && name === "tracksTakenDown") stored.track.title = "garbled";
            col.docs.push(stored);
            return { acknowledged: true };
        },
        deleteOne: (filter: Doc) => {
            write("deleteOne");
            const i = col.docs.findIndex((d) => matchesFilter(d, filter));
            if (i < 0) return { deletedCount: 0 };
            col.docs.splice(i, 1);
            return { deletedCount: 1 };
        },
    };
};

const throws = (fn: () => unknown, text: string): boolean => {
    try {
        fn();
        return false;
    } catch (error) {
        return String((error as Error)?.message).includes(text);
    }
};

type Run = { lines: string[]; exitCode: number | null; out: string };
const run = (env: Record<string, string | undefined>, dbName = "circles"): Run => {
    const lines: string[] = [];
    let exitCode: number | null = null;
    class Quit extends Error {}
    const fakeDb = { getName: () => dbName, getCollection: shell };
    const context = vm.createContext({
        print: (...args: unknown[]) => void lines.push(args.join(" ")),
        quit: (code = 0) => {
            exitCode = code;
            throw new Quit();
        },
        connect: () => fakeDb,
        ObjectId: (hex: string) => new ObjectId(hex),
        process: { env: { MONGODB_URI: "mongodb://user:pw@127.0.0.1:27017/" + dbName, ...env } },
        String,
        Number,
        Date,
        JSON,
        Array,
    });
    try {
        vm.runInContext(SCRIPT, context);
    } catch (error) {
        if (!(error as Error)?.constructor?.name?.includes("Quit")) throw error;
    }
    return { lines, exitCode, out: lines.join("\n") };
};

const BASE = { EXPECT_DB: "circles", TRACK_ID: SONG_ID };
const WHO = { TAKEDOWN_BY: "Tim", TAKEDOWN_REASON: "Rights claim from the original's label" };
const snapshot = () => JSON.stringify(cols);
const live = () => cols.tracks.docs.find((d) => String(d._id) === SONG_ID);
const heldRow = () => cols.tracksTakenDown.docs.find((d) => String(d._id) === SONG_ID);

describe("hide", () => {
    test("dry run: shows the song, changes nothing", () => {
        writesAllowed = false;
        const before = snapshot();
        const r = run(BASE);
        expect(snapshot()).toBe(before);
        expect(r.exitCode).toBe(0);
        expect(r.lines[0]).toBe("Database: circles  mode: HIDE (DRY RUN)");
        expect(r.out).toContain('song:      "Borrowed Tune" (album "Demo")');
        expect(r.out).toContain("artist:    @some-band");
        expect(r.out).toContain("featured:  yes, Main song");
        expect(r.out).toContain("Dry run only. Nothing was changed.");
        expect(r.out).not.toContain("did:");
        expect(r.out).not.toContain("audio/");
    });

    test("apply: the row moves whole into tracksTakenDown, is logged, and nothing else changes", () => {
        const circlesBefore = JSON.stringify(cols.circles);
        const r = run({ ...BASE, APPLY: "1", ...WHO });
        expect(r.exitCode).toBe(0);
        expect(live()).toBeUndefined();
        expect(cols.tracks.docs.map((d) => d.title)).toEqual(["Own Song"]);
        expect(JSON.stringify(heldRow()!.track)).toBe(JSON.stringify(song()));
        expect(heldRow()!.hiddenBy).toBe("Tim");
        expect(heldRow()!.hiddenReason).toBe(WHO.TAKEDOWN_REASON);
        expect(heldRow()!.hiddenAt instanceof Date).toBe(true);
        expect(cols.trackTakedownLog.docs).toHaveLength(1);
        const { at, ...entry } = cols.trackTakedownLog.docs[0];
        expect(at instanceof Date).toBe(true);
        expect(entry).toEqual({
            trackId: SONG_ID,
            action: "hide",
            by: "Tim",
            reason: WHO.TAKEDOWN_REASON,
            artistProfileId: String(ARTIST),
            title: "Borrowed Tune",
        });
        expect(JSON.stringify(cols.circles)).toBe(circlesBefore); // Featured choice kept for the restore
        expect(r.out).toContain("Hidden.");
    });

    test("apply without who or why: refused, nothing changed", () => {
        writesAllowed = false;
        const before = snapshot();
        for (const env of [
            {},
            { TAKEDOWN_BY: "Tim" },
            { TAKEDOWN_REASON: "x" },
            { TAKEDOWN_BY: " ", TAKEDOWN_REASON: " " },
        ]) {
            const r = run({ ...BASE, APPLY: "1", ...env });
            expect(r.exitCode).toBe(1);
            expect(r.lines.at(-1)?.startsWith("Refusing to apply")).toBe(true);
        }
        expect(snapshot()).toBe(before);
    });

    test("again on a hidden song: nothing to do", () => {
        run({ ...BASE, APPLY: "1", ...WHO });
        writesAllowed = false;
        const r = run({ ...BASE, APPLY: "1", ...WHO });
        expect(r.exitCode).toBe(0);
        expect(r.out).toContain("Already hidden");
    });

    test("cut off after the copy, before the delete: the next run finishes it, the copy isn't doubled", () => {
        failOn = "tracks.deleteOne";
        expect(throws(() => run({ ...BASE, APPLY: "1", ...WHO }), "simulated failure")).toBe(true);
        expect(live() === undefined).toBe(false);
        expect(heldRow() === undefined).toBe(false);
        failOn = undefined;
        const r = run({ ...BASE, APPLY: "1", ...WHO });
        expect(r.out).toContain("stopped half-way");
        expect(live()).toBeUndefined();
        expect(cols.tracksTakenDown.docs).toHaveLength(1);
        expect(cols.trackTakedownLog.docs).toHaveLength(1);
    });

    test("a different copy already held aside: refused", () => {
        cols.tracksTakenDown.docs.push({ _id: SONG, track: { ...song(), title: "Other" }, hiddenAt: new Date() });
        writesAllowed = false;
        const r = run({ ...BASE, APPLY: "1", ...WHO });
        expect(r.exitCode).toBe(1);
        expect(live() === undefined).toBe(false);
    });

    test("the held copy doesn't match the song: stopped before the song leaves tracks", () => {
        garbleHeldCopy = true;
        const r = run({ ...BASE, APPLY: "1", ...WHO });
        expect(r.exitCode).toBe(1);
        expect(r.out).toContain("Nothing was removed from tracks");
        expect(live() === undefined).toBe(false);
    });

    test("the log write fails: the song is still hidden and the details are printed to note by hand", () => {
        failOn = "trackTakedownLog.insertOne";
        const r = run({ ...BASE, APPLY: "1", ...WHO });
        expect(live()).toBeUndefined();
        expect(r.out).toContain("WARNING: the hide worked");
        expect(r.out).toContain(WHO.TAKEDOWN_REASON);
    });
});

describe("restore (the undo)", () => {
    test("dry run shows who hid it and why, and changes nothing", () => {
        run({ ...BASE, APPLY: "1", ...WHO });
        writesAllowed = false;
        const before = snapshot();
        const r = run({ ...BASE, MODE: "restore" });
        expect(snapshot()).toBe(before);
        expect(r.lines[0]).toBe("Database: circles  mode: RESTORE (DRY RUN)");
        expect(r.out).toContain(`by Tim: ${WHO.TAKEDOWN_REASON}`);
    });

    test("hide then restore gives back exactly the same tracks, and both steps are logged", () => {
        const tracksBefore = JSON.stringify(
            cols.tracks.docs.map((d) => d).sort((a, b) => String(a._id).localeCompare(String(b._id))),
        );
        run({ ...BASE, APPLY: "1", ...WHO });
        const r = run({ ...BASE, MODE: "restore", APPLY: "1", TAKEDOWN_BY: "Tim", TAKEDOWN_REASON: "Claim withdrawn" });
        expect(r.exitCode).toBe(0);
        const tracksAfter = JSON.stringify(
            cols.tracks.docs.map((d) => d).sort((a, b) => String(a._id).localeCompare(String(b._id))),
        );
        expect(tracksAfter).toBe(tracksBefore);
        expect(cols.tracksTakenDown.docs).toHaveLength(0);
        expect(cols.trackTakedownLog.docs.map((d) => [d.action, d.reason])).toEqual([
            ["hide", WHO.TAKEDOWN_REASON],
            ["restore", "Claim withdrawn"],
        ]);
    });

    test("cut off after the insert: the next run removes the held copy without inserting twice", () => {
        run({ ...BASE, APPLY: "1", ...WHO });
        failOn = "tracksTakenDown.deleteOne";
        expect(throws(() => run({ ...BASE, MODE: "restore", APPLY: "1", ...WHO }), "simulated failure")).toBe(true);
        failOn = undefined;
        const r = run({ ...BASE, MODE: "restore", APPLY: "1", ...WHO });
        expect(r.exitCode).toBe(0);
        expect(cols.tracks.docs.filter((d) => String(d._id) === SONG_ID)).toHaveLength(1);
        expect(cols.tracksTakenDown.docs).toHaveLength(0);
    });

    test("a song that isn't hidden: nothing to restore", () => {
        writesAllowed = false;
        const r = run({ ...BASE, MODE: "restore", APPLY: "1", ...WHO });
        expect(r.exitCode).toBe(0);
        expect(r.out).toContain("Not hidden");
    });

    test("the artist profile is gone: refused, the held copy is kept", () => {
        run({ ...BASE, APPLY: "1", ...WHO });
        cols.circles.docs = [];
        const r = run({ ...BASE, MODE: "restore", APPLY: "1", ...WHO });
        expect(r.exitCode).toBe(1);
        expect(r.out).toContain("artist profile no longer exists");
        expect(heldRow() === undefined).toBe(false);
        expect(live()).toBeUndefined();
    });
});

describe("safety checks", () => {
    test("no URI, no EXPECT_DB, another database, bad MODE or TRACK_ID: refused before any write", () => {
        writesAllowed = false;
        expect(run({ ...BASE, MONGODB_URI: "" }).lines).toEqual(["Refusing to run: MONGODB_URI is not set."]);
        expect(run({ TRACK_ID: SONG_ID }).lines).toEqual([
            "Refusing to run: set EXPECT_DB to the database name the URI points at.",
        ]);
        expect(run({ ...BASE, APPLY: "1", ...WHO }, "peerify_staging").lines).toEqual([
            'Refusing to run: connected to "peerify_staging", EXPECT_DB is "circles".',
        ]);
        expect(run({ ...BASE, MODE: "delete" }).exitCode).toBe(1);
        for (const id of ["", "xyz", SONG_ID.toUpperCase(), SONG_ID + "0"]) {
            const last = run({ EXPECT_DB: "circles", TRACK_ID: id }).lines.at(-1);
            expect(last?.startsWith("Refusing to run: set TRACK_ID")).toBe(true);
        }
        expect(run({ ...BASE, TRACK_ID: "64b0000000000000000000ff" }).exitCode).toBe(1);
    });
});

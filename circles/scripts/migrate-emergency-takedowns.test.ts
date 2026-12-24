// Run: IS_BUILD=true bun test scripts/migrate-emergency-takedowns.test.ts
// The release migration for songs the emergency script held aside (BACKLOG 101, part 1, 2026-12-24):
// scripts/migrate-emergency-takedowns.mongosh.js, run as written in a vm stand-in for mongosh over
// in-memory collections (fake data only). Checks: the dry run changes nothing; APPLY puts the song back
// hidden, with the artist's reason from ARTIST_REASON and the emergency script's private reason only in
// the private note; refusals; a run cut off half-way is finished by the next.

import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { ObjectId } from "mongodb";
import { matchesFilter } from "@/lib/testing/fake-collection";

const SCRIPT = readFileSync(join(process.cwd(), "scripts/migrate-emergency-takedowns.mongosh.js"), "utf8");

type Doc = Record<string, any>;
const ARTIST = new ObjectId("64c0000000000000000000a1");
const SONG = new ObjectId("64c0000000000000000000c1");
const SONG_ID = String(SONG);
const HELD_AT = new Date("2026-12-28T09:00:00Z");
const PRIVATE = "Complaint from CANARY LABEL, case 17";
const ARTIST_REASON = "A rights holder says this recording uses their music without permission.";

let cols: Record<string, Doc[]>;
let failOn: string | undefined;

const song = (): Doc => ({
    _id: SONG,
    artistProfileId: String(ARTIST),
    title: "Borrowed Tune",
    originalKey: "audio/a/o.wav",
    previewKey: "audio/a/p.mp3",
    createdAt: new Date("2026-11-01T10:00:00Z"),
    createdBy: "did:test:artist",
    commentCount: 1,
});

beforeEach(() => {
    failOn = undefined;
    cols = {
        tracks: [],
        tracksTakenDown: [{ _id: SONG, track: song(), hiddenAt: HELD_AT, hiddenBy: "Tim", hiddenReason: PRIVATE }],
        trackTakedownLog: [
            { trackId: SONG_ID, action: "hide", by: "Tim", reason: PRIVATE, at: HELD_AT, title: "Borrowed Tune" },
        ],
        trackTakedowns: [],
        circles: [
            { _id: ARTIST, handle: "some-band", circleType: "circle" },
            { _id: new ObjectId(), handle: "tim", circleType: "user", did: "did:test:tim", isAdmin: true },
            { _id: new ObjectId(), handle: "fan", circleType: "user", did: "did:test:fan" },
        ],
    };
});

const copy = (v: any): any => {
    if (v instanceof ObjectId) return new ObjectId(v.toHexString());
    if (v instanceof Date) return new Date(v.getTime());
    if (Array.isArray(v)) return v.map(copy);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]));
    return v;
};
const shell = (name: string) => {
    const docs = () => (cols[name] ??= []);
    const write = (op: string) => {
        if (failOn === `${name}.${op}`) throw new Error("simulated failure");
    };
    return {
        find: (filter: Doc) => ({
            forEach: (fn: (d: Doc) => void) =>
                docs()
                    .filter((d) => matchesFilter(d, filter))
                    .forEach((d) => fn(copy(d))),
        }),
        findOne: (filter: Doc) => {
            const d = docs().find((x) => matchesFilter(x, filter));
            return d ? copy(d) : null;
        },
        insertOne: (doc: Doc) => {
            write("insertOne");
            docs().push(copy(doc));
            return { acknowledged: true };
        },
        deleteOne: (filter: Doc) => {
            write("deleteOne");
            const i = docs().findIndex((d) => matchesFilter(d, filter));
            if (i >= 0) docs().splice(i, 1);
            return { deletedCount: i >= 0 ? 1 : 0 };
        },
    };
};

const throws = (fn: () => unknown): boolean => {
    try {
        fn();
        return false;
    } catch {
        return true;
    }
};

const run = (env: Record<string, string | undefined>, dbName = "circles") => {
    const lines: string[] = [];
    let exitCode: number | null = null;
    class Quit extends Error {}
    const context = vm.createContext({
        print: (...a: unknown[]) => void lines.push(a.join(" ")),
        quit: (code = 0) => {
            exitCode = code;
            throw new Quit();
        },
        connect: () => ({ getName: () => dbName, getCollection: shell }),
        ObjectId: (hex: string) => new ObjectId(hex),
        process: { env: { MONGODB_URI: "mongodb://user:pw@127.0.0.1:27017/" + dbName, ...env } },
        String,
        Date,
        JSON,
        Object,
    });
    try {
        vm.runInContext(SCRIPT, context);
    } catch (error) {
        if (!(error as Error)?.constructor?.name?.includes("Quit")) throw error;
    }
    return { lines, exitCode, out: lines.join("\n") };
};

const BASE = { EXPECT_DB: "circles", TRACK_ID: SONG_ID };
const APPLY = { ...BASE, APPLY: "1", BY_HANDLE: "tim", ARTIST_REASON };
const snapshot = () => JSON.stringify(cols);

describe("dry runs", () => {
    test("no TRACK_ID: lists the held songs and changes nothing", () => {
        const before = snapshot();
        const r = run({ EXPECT_DB: "circles" });
        expect(snapshot()).toBe(before);
        expect(r.out).toContain(`held: ${SONG_ID}  "Borrowed Tune"`);
        expect(r.out).toContain("1 held song(s).");
    });

    test("one song: shows who held it aside and why, changes nothing", () => {
        const before = snapshot();
        const r = run(BASE);
        expect(snapshot()).toBe(before);
        expect(r.exitCode).toBe(0);
        expect(r.out).toContain("artist:    @some-band");
        expect(r.out).toContain(`private:   ${PRIVATE}`);
        expect(r.out).toContain("Dry run only. Nothing was changed.");
    });
});

describe("apply", () => {
    test("the song is back in tracks, hidden, with the artist's reason; the private reason only in the note", () => {
        const r = run(APPLY);
        expect(r.exitCode).toBe(0);
        expect(cols.tracksTakenDown).toHaveLength(0);
        expect(cols.tracks).toHaveLength(1);
        const t = cols.tracks[0];
        expect({ ...t, hiddenAt: undefined, hiddenBy: undefined, hiddenReason: undefined }).toEqual({
            ...song(),
            hiddenAt: undefined,
            hiddenBy: undefined,
            hiddenReason: undefined,
        });
        expect(t.hiddenAt.getTime()).toBe(HELD_AT.getTime());
        expect(t.hiddenBy).toBe("did:test:tim");
        expect(t.hiddenReason).toBe(ARTIST_REASON);
        expect(JSON.stringify(t)).not.toContain("CANARY LABEL");

        expect(cols.trackTakedowns).toHaveLength(1);
        const e = cols.trackTakedowns[0];
        expect(e.action).toBe("hide");
        expect(e.reason).toBe(ARTIST_REASON);
        expect(e.source).toBe("emergency-script");
        expect(e.by).toBe("did:test:tim");
        expect(e.note).toContain(PRIVATE);
        expect(e.note).toContain("Script log:");
        expect(cols.trackTakedownLog).toHaveLength(1); // left as it was
    });

    test("refused: no reason or handle, the private reason copied, not a superadmin, wrong database", () => {
        const before = snapshot();
        for (const env of [
            { ...APPLY, ARTIST_REASON: "" },
            { ...APPLY, BY_HANDLE: "" },
            { ...APPLY, ARTIST_REASON: ` ${PRIVATE} ` },
            { ...APPLY, BY_HANDLE: "fan" },
            { ...APPLY, BY_HANDLE: "nobody" },
        ]) {
            const r = run(env);
            expect(r.exitCode).toBe(1);
            expect(r.lines.at(-1)?.startsWith("Refusing to apply")).toBe(true);
        }
        expect(run(APPLY, "peerify_staging").lines.at(-1)).toBe(
            'Refusing to run: connected to "peerify_staging", EXPECT_DB is "circles".',
        );
        expect(run({ ...APPLY, TRACK_ID: "nope" }).exitCode).toBe(1);
        expect(snapshot()).toBe(before);
    });

    test("the artist profile is gone: refused, nothing changed", () => {
        cols.circles = cols.circles.filter((c) => c.circleType === "user");
        const before = snapshot();
        expect(run(APPLY).exitCode).toBe(1);
        expect(snapshot()).toBe(before);
    });

    test("cut off before the held row was removed: the next run finishes without doubling anything", () => {
        failOn = "tracksTakenDown.deleteOne";
        expect(throws(() => run(APPLY))).toBe(true);
        failOn = undefined;
        const r = run(APPLY);
        expect(r.exitCode).toBe(0);
        expect(cols.tracks).toHaveLength(1);
        expect(cols.trackTakedowns).toHaveLength(1);
        expect(cols.tracksTakenDown).toHaveLength(0);
        expect(run(APPLY).out).toContain("Already migrated");
    });
});

// Run: IS_BUILD=true bun test scripts/repair-follower-counts.test.ts
// The Followers count repair (BACKLOG 88, 2026-12-15): scripts/repair-follower-counts.mongosh.js,
// run here as written, in a sandbox standing in for mongosh (connect, print, quit, db.getCollection)
// over in-memory collections. Checks: the dry run changes nothing and prints numbers only, ending
// with EXPECT_COUNT; APPLY needs EXPECT_COUNT to match; it changes only the stored numbers that are
// off; a number changed meanwhile is left alone; the database safety checks refuse.

import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { ObjectId } from "mongodb";
import { matchesFilter } from "@/lib/testing/fake-collection";

const SCRIPT = readFileSync(join(process.cwd(), "scripts/repair-follower-counts.mongosh.js"), "utf8");

const TIM_SOLO = new ObjectId("64a0000000000000000000a1");
const BAND_OK = new ObjectId("64a0000000000000000000a2");
const BAND_LOW = new ObjectId("64a0000000000000000000a3");
const BAND_NONE = new ObjectId("64a0000000000000000000a4");
const EMPTY = new ObjectId("64a0000000000000000000a5");

type Doc = Record<string, any>;
let circles: { docs: Doc[] } = { docs: [] };
let members: { docs: Doc[] } = { docs: [] };
let updatesAllowed = true;
let beforeUpdate: (() => void) | undefined;

const row = (circleId: ObjectId, userDid: string) => ({ _id: new ObjectId(), circleId: String(circleId), userDid });
// People's own profiles: no stored number and no rows, so nothing to fix there.
const person = (did: string) => ({ _id: new ObjectId(), did, handle: did, circleType: "user" });

beforeEach(() => {
    updatesAllowed = true;
    beforeUpdate = undefined;
    const fans = ["did:test:a", "did:test:b", "did:test:c", "did:test:d"];
    circles = {
        docs: [
            { _id: TIM_SOLO, did: "did:test:tim-solo", handle: "tim-solo", members: 6 }, // 4 followers
            { _id: BAND_OK, did: "did:test:ok", handle: "ok", members: 2 }, // 2 followers
            { _id: BAND_LOW, did: "did:test:low", handle: "low", members: 1 }, // 3 followers
            { _id: BAND_NONE, did: "did:test:none", handle: "none" }, // no number, 2 followers
            { _id: EMPTY, did: "did:test:empty", handle: "empty" }, // no number, no followers: fine
            ...fans.map(person),
        ],
    };
    members = {
        docs: [
            ...fans.map((did) => row(TIM_SOLO, did)),
            row(BAND_OK, "did:test:a"),
            row(BAND_OK, "did:test:b"),
            row(BAND_LOW, "did:test:a"),
            row(BAND_LOW, "did:test:b"),
            row(BAND_LOW, "did:test:gone"), // a deleted account
            row(BAND_NONE, "did:test:c"),
            row(BAND_NONE, "did:test:c"), // a duplicate
        ],
    };
});

// mongosh's collection API, as the script uses it: find(filter, projection).forEach and a
// synchronous updateOne ($set only), over plain arrays. find hands out copies.
const shell = (col: { docs: Doc[] }) => ({
    find: (filter: object) => ({
        forEach: (fn: (doc: Doc) => void) => {
            for (const doc of col.docs.filter((d) => matchesFilter(d, filter))) fn({ ...doc });
        },
    }),
    updateOne: (filter: object, update: { $set: Doc }) => {
        beforeUpdate?.();
        if (!updatesAllowed) throw new Error("this run must not write");
        const doc = col.docs.find((d) => matchesFilter(d, filter));
        if (!doc) return { matchedCount: 0, modifiedCount: 0 };
        Object.assign(doc, update.$set);
        return { matchedCount: 1, modifiedCount: 1 };
    },
});

type Run = { lines: string[]; exitCode: number | null };
const run = (env: Record<string, string | undefined>, dbName = "peerify_staging"): Run => {
    const lines: string[] = [];
    let exitCode: number | null = null;
    class Quit extends Error {}
    const fakeDb = {
        getName: () => dbName,
        getCollection: (name: string) => (name === "circles" ? shell(circles) : shell(members)),
    };
    const context = vm.createContext({
        print: (...args: unknown[]) => void lines.push(args.join(" ")),
        quit: (code = 0) => {
            exitCode = code;
            throw new Quit();
        },
        connect: () => fakeDb,
        process: { env: { MONGODB_URI: "mongodb://user:pw@127.0.0.1:27017/" + dbName, ...env } },
        String,
        Number,
        Math,
        Map,
        Set,
        JSON,
    });
    try {
        vm.runInContext(SCRIPT, context);
    } catch (error) {
        if (!(error instanceof Quit) && !(error as Error)?.constructor?.name?.includes("Quit")) throw error;
    }
    return { lines, exitCode };
};

const numberOf = (id: ObjectId) => circles.docs.find((c: any) => String(c._id) === String(id))?.members;
const snapshot = () => JSON.stringify(circles.docs) + JSON.stringify(members.docs);
const line = (r: Run, start: string) => r.lines.find((l) => l.startsWith(start)) ?? "";

describe("dry run (the default)", () => {
    test("changes nothing, and prints the numbers and the EXPECT_COUNT", () => {
        updatesAllowed = false;
        const before = snapshot();
        const r = run({ EXPECT_DB: "peerify_staging" });

        expect(snapshot()).toBe(before);
        expect(r.exitCode).toBe(0);
        expect(line(r, "Database:")).toBe("Database: peerify_staging  mode: DRY RUN");
        expect(line(r, "circles whose number is off")).toContain(" 3 (too high: 1, too low: 2, largest gap: 2)");
        expect(line(r, "tim-solo:")).toContain("number 6, followers 4");
        expect(line(r, "rows of deleted accounts").endsWith(" 1")).toBe(true);
        expect(line(r, "duplicate memberships").endsWith(" 1")).toBe(true);
        expect(r.lines.at(-1)).toBe("EXPECT_COUNT=3");
    });

    test("numbers only: no ids or DIDs in the output", () => {
        const r = run({ EXPECT_DB: "peerify_staging" });
        const out = r.lines.join("\n");
        expect(/did:/.test(out)).toBe(false);
        expect(/[0-9a-f]{24}/.test(out)).toBe(false);
    });
});

describe("apply", () => {
    test("with the dry run's EXPECT_COUNT: only the numbers that were off change", () => {
        const membersBefore = JSON.stringify(members.docs);
        const r = run({ EXPECT_DB: "peerify_staging", APPLY: "1", EXPECT_COUNT: "3" });

        expect(r.exitCode).toBe(null); // ran to the end
        expect(numberOf(TIM_SOLO)).toBe(4);
        expect(numberOf(BAND_LOW)).toBe(3);
        expect(numberOf(BAND_NONE)).toBe(2);
        expect(numberOf(BAND_OK)).toBe(2);
        expect(numberOf(EMPTY)).toBe(undefined);
        expect(JSON.stringify(members.docs)).toBe(membersBefore);
        expect(line(r, "fixed:")).toBe("fixed: 3");
        expect(r.lines.at(-1)).toBe("circles still off: 0 (expected 0)");
        // Nothing else on the circles changed.
        expect(circles.docs.find((c: any) => String(c._id) === String(TIM_SOLO))).toEqual({
            _id: TIM_SOLO,
            did: "did:test:tim-solo",
            handle: "tim-solo",
            members: 4,
        });
    });

    test("without EXPECT_COUNT, or with a different one: refused, nothing changed", () => {
        updatesAllowed = false;
        const before = snapshot();
        for (const env of [{}, { EXPECT_COUNT: "" }, { EXPECT_COUNT: "2" }, { EXPECT_COUNT: "three" }]) {
            const r = run({ EXPECT_DB: "peerify_staging", APPLY: "1", ...env });
            expect(r.exitCode).toBe(1);
            expect(r.lines.at(-1)?.startsWith("Refusing to apply")).toBe(true);
        }
        expect(snapshot()).toBe(before);
    });

    test("a number changed by a follow meanwhile is left alone", () => {
        let first = true;
        beforeUpdate = () => {
            if (!first) return;
            first = false;
            // A follow on tim-solo just before the repair reaches it: the app set the number itself.
            members.docs.push(row(TIM_SOLO, "did:test:e"));
            (circles.docs.find((c: any) => String(c._id) === String(TIM_SOLO)) as any).members = 5;
        };
        const r = run({ EXPECT_DB: "peerify_staging", APPLY: "1", EXPECT_COUNT: "3" });

        expect(numberOf(TIM_SOLO)).toBe(5);
        expect(line(r, "fixed:")).toBe("fixed: 2");
        expect(line(r, "changed by a follow or unfollow meanwhile")).toContain(": 1");
        expect(r.lines.at(-1)).toBe("circles still off: 0 (expected 0)");
    });
});

describe("database safety checks", () => {
    test("no EXPECT_DB, a different database, or no URI: refused before reading anything", () => {
        updatesAllowed = false;
        expect(run({}).lines).toEqual(["Refusing to run: set EXPECT_DB to the database name the URI points at."]);
        expect(run({ EXPECT_DB: "circles" }).lines).toEqual([
            'Refusing to run: connected to "peerify_staging", EXPECT_DB is "circles".',
        ]);
        expect(run({ EXPECT_DB: "peerify_staging", APPLY: "1", EXPECT_COUNT: "3" }, "circles").lines[0]).toBe(
            'Refusing to run: connected to "circles", EXPECT_DB is "peerify_staging".',
        );
        expect(run({ MONGODB_URI: "", EXPECT_DB: "peerify_staging" }).lines).toEqual([
            "Refusing to run: MONGODB_URI is not set.",
        ]);
    });
});

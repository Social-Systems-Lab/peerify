// Run: IS_BUILD=true bun test scripts/mongosh-projection.test.ts
// BACKLOG 98 (2026-12-18): in mongosh, find(query, x) and findOne(query, x) take x AS the projection
// (mongosh 2.8.3: `t && (n.projection = t)`). A script that writes { projection: { did: 1 } } asks for a
// field called "projection" and gets back only _id, which made two prod checks misread the-secret-lounge
// and the F28 exposure count report 0 on five paths. This test refuses that form in every *.mongosh.js
// under scripts/, and pins down that the fake mongosh reads arguments the same way.

import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { applyMongoshProjection, runMongoshScript } from "@/lib/testing/fake-mongosh";

const SCRIPTS_DIR = join(process.cwd(), "scripts");

const mongoshScripts = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === "node_modules" ? [] : mongoshScripts(path);
        return entry.name.endsWith(".mongosh.js") ? [path] : [];
    });

// Comments removed: block comments, and line comments that start a line or follow whitespace (so a
// "mongodb://" inside a string is kept). Then any `projection:` key is the wrapped form: a mongosh
// script never needs one (aggregate uses $project).
const stripComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
export const wrappedProjectionLines = (source: string): number[] =>
    stripComments(source)
        .split("\n")
        .flatMap((text, i) => (/(^|[{,\s])["']?projection["']?\s*:/.test(text) ? [i + 1] : []));

describe("no *.mongosh.js wraps its projection", () => {
    const files = mongoshScripts(SCRIPTS_DIR);

    test("there are scripts to check", () => {
        expect(files.length).toBeGreaterThan(10);
        expect(files.map((f) => relative(SCRIPTS_DIR, f))).toContain("count-personal-location-exposure.mongosh.js");
    });

    test("none passes { projection: … } to find or findOne", () => {
        const offenders = files.flatMap((file) =>
            wrappedProjectionLines(readFileSync(file, "utf8")).map((line) => `${relative(SCRIPTS_DIR, file)}:${line}`),
        );
        expect(offenders).toEqual([]);
    });

    test("the scan catches the wrapped form, one-line and multi-line, and ignores comments and $project", () => {
        expect(wrappedProjectionLines(`c.find({}, { projection: { did: 1 } })`)).toEqual([1]);
        expect(
            wrappedProjectionLines(
                `c.findOne(\n  { handle },\n  {\n    projection: {\n      did: 1,\n    },\n  },\n);`,
            ),
        ).toEqual([4]);
        expect(wrappedProjectionLines(`c.find({}, { "projection": { did: 1 } })`)).toEqual([1]);
        expect(wrappedProjectionLines(`// not { projection: … }\nc.find({}, { did: 1 })`)).toEqual([]);
        expect(wrappedProjectionLines(`/* { projection: { a: 1 } } */ c.aggregate([{ $project: { a: 1 } }])`)).toEqual(
            [],
        );
        expect(wrappedProjectionLines(`const uri = "mongodb://h/db"; c.find({}, { did: 1 })`)).toEqual([]);
    });
});

describe("the fake mongosh reads arguments like mongosh 2.8.3", () => {
    const doc = {
        _id: "id-1",
        did: "did:test:1",
        location: { city: "Town", precision: 2 },
        offers: [{ type: "a", note: "n" }],
    };

    test("the second argument is the projection itself", () => {
        expect(applyMongoshProjection(doc, { did: 1 })).toEqual({ _id: "id-1", did: "did:test:1" });
        expect(applyMongoshProjection(doc, { _id: 0, "location.city": 1 })).toEqual({ location: { city: "Town" } });
        expect(applyMongoshProjection(doc, { "offers.type": 1 })).toEqual({ _id: "id-1", offers: [{ type: "a" }] });
        expect(applyMongoshProjection(doc, { location: 0, offers: 0 })).toEqual({ _id: "id-1", did: "did:test:1" });
    });

    test("{ projection: { … } } asks for a field called projection: only _id comes back, as on prod", () => {
        expect(applyMongoshProjection(doc, { projection: { _id: 1, did: 1 } })).toEqual({ _id: "id-1" });
        const run = runMongoshScript(
            `const c = db.getCollection("circles");
             print(JSON.stringify(c.findOne({}, { projection: { did: 1 } })));
             print(JSON.stringify(c.find({}, { projection: { did: 1 } }).toArray()));
             print(JSON.stringify(c.findOne({}, { did: 1 })));`,
            { dbName: "test", collections: { circles: [doc] } },
        );
        expect(run.lines).toEqual([`{"_id":"id-1"}`, `[{"_id":"id-1"}]`, `{"_id":"id-1","did":"did:test:1"}`]);
    });

    test("a write throws", () => {
        let message = "";
        try {
            runMongoshScript(`db.getCollection("circles").updateOne({}, { $set: { a: 1 } })`, {
                dbName: "test",
                collections: { circles: [doc] },
            });
        } catch (error) {
            message = (error as Error).message;
        }
        expect(message).toContain("is a write");
    });

    // The mongosh installed on this box (when there is one) still sets options.projection from the
    // second argument. If an upgrade changes that, this fails and the fake must follow.
    if (existsSync("/usr/bin/mongosh")) {
        test("the installed mongosh still treats the second argument as the projection", () => {
            const binary = readFileSync("/usr/bin/mongosh").toString("latin1");
            expect(binary.includes("async findOne(e={},t,n={}){return t&&(n.projection=t)")).toBe(true);
        });
    }
});

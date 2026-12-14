// Run: IS_BUILD=true bun test scripts/check-acting-author.test.ts
// The acting-author check (2026-12-14): refuses before connecting without env / with the wrong EXPECT_DB /
// with any argument; has no write call; classifies what a circle lacks for posting-as-the-circle.

import { describe, expect, test } from "bun:test";
import { spawnSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";
import { classifyCircle } from "./check-acting-author";

const run = (args: string[], env: Record<string, string>) => {
    const p = spawnSync("bun", ["scripts/check-acting-author.ts", ...args], {
        cwd: process.cwd(),
        env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", ...env } as unknown as NodeJS.ProcessEnv,
    });
    return { code: p.status, err: p.stderr.toString() };
};
const URI = "mongodb://127.0.0.1:1/peerify_staging"; // nothing listens there

describe("refuses before connecting", () => {
    test("no env", () => {
        expect(run([], {})).toEqual({ code: 1, err: "Refusing to run: MONGODB_URI is not set (source the app env).\n" });
    });
    test("no EXPECT_DB", () => {
        expect(run([], { MONGODB_URI: URI }).code).toBe(1);
    });
    test("EXPECT_DB isn't the URI's database", () => {
        const r = run([], { MONGODB_URI: URI, EXPECT_DB: "circles" });
        expect(r.code).toBe(1);
        expect(r.err.includes('points at database "peerify_staging", not EXPECT_DB "circles"')).toBe(true);
    });
    test("any argument", () => {
        expect(run(["--apply"], {}).err.startsWith("Refusing to run: this script takes no arguments")).toBe(true);
    });
});

test("no write call in the script", () => {
    const code = readFileSync(join(process.cwd(), "scripts/check-acting-author.ts"), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
    expect(/\.(deleteMany|deleteOne|updateOne|updateMany|replaceOne|insert\w*|drop\w*|bulkWrite|findOneAnd\w*|aggregate|createIndex)\(/.test(code)).toBe(false);
});

describe("classifyCircle", () => {
    const managed = { _id: "c1", handle: "band", did: "d-band", metadata: { peerify: { managedIdentity: true } } };
    const admin = { userDid: "d-tim", circleId: "c1", userGroups: ["admins", "members"] };
    const one = new Map([["d-band", 1]]);

    test("fine", () => expect(classifyCircle(managed, [admin], one, 0)).toEqual([]));
    test("no did (the prod case)", () =>
        expect(classifyCircle({ ...managed, did: undefined }, [admin], one, 0)).toEqual(["NO_DID"]));
    test("not a managed identity", () =>
        expect(classifyCircle({ ...managed, metadata: { peerify: { managedIdentity: "true" } } }, [admin], one, 0)).toEqual([
            "NOT_MANAGED_IDENTITY",
        ]));
    test("did shared, no admin, duplicate members, ObjectId circleId", () =>
        expect(
            classifyCircle(managed, [{ ...admin, userGroups: ["members"] }, { ...admin, userGroups: ["members"] }], new Map([["d-band", 2]]), 1),
        ).toEqual(["DID_SHARED_WITH_ANOTHER_CIRCLE", "NO_ADMIN_MEMBER", "DUPLICATE_MEMBER_DOCS", "MEMBER_DOCS_WITH_OBJECTID_CIRCLEID"]));
});

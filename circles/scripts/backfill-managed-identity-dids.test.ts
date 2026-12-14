// Run: IS_BUILD=true bun test scripts/backfill-managed-identity-dids.test.ts
// The did backfill's guards (2026-12-14), run as a process with no database: it refuses before
// connecting when the env is missing, EXPECT_DB is wrong, --apply comes without a numeric
// EXPECT_COUNT, or an argument is unknown. Dry run is the default; only one write call, guarded.

import { describe, expect, test } from "bun:test";
import { spawnSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";

const run = (args: string[], env: Record<string, string>) => {
    const p = spawnSync("bun", ["scripts/backfill-managed-identity-dids.ts", ...args], {
        cwd: process.cwd(),
        env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", ...env } as unknown as NodeJS.ProcessEnv,
    });
    return { code: p.status, err: p.stderr.toString() };
};
const URI = "mongodb://127.0.0.1:1/peerify_staging"; // nothing listens there: no test reaches it

describe("refuses before connecting", () => {
    test("no env (no default URI any more)", () => {
        expect(run([], {})).toEqual({
            code: 1,
            err: "Refusing to run: MONGODB_URI is not set (source the app env).\n",
        });
    });

    test("EXPECT_DB missing, or not the URI's database", () => {
        expect(run([], { MONGODB_URI: URI }).code).toBe(1);
        const r = run([], { MONGODB_URI: URI, EXPECT_DB: "circles" });
        expect(r.err).toBe(
            'Refusing to run: MONGODB_URI points at database "peerify_staging", not EXPECT_DB "circles".\n',
        );
    });

    test("--apply without EXPECT_COUNT, or with a non-number", () => {
        const env = { MONGODB_URI: URI, EXPECT_DB: "peerify_staging" };
        expect(run(["--apply"], env).err).toBe("Refusing to run: --apply needs EXPECT_COUNT, the dry run's count.\n");
        expect(run(["--apply"], { ...env, EXPECT_COUNT: "all" }).err).toBe(
            "Refusing to run: EXPECT_COUNT must be a whole number.\n",
        );
    });

    test("an unknown argument (a typo of --apply never applies)", () => {
        expect(run(["--aply"], {}).err).toBe("Refusing to run: unknown argument --aply.\n");
    });
});

describe("the code", () => {
    const code = readFileSync(join(process.cwd(), "scripts/backfill-managed-identity-dids.ts"), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");

    test("one write call, only after the dry-run return and the count check, only where did is still missing", () => {
        const writes = code.match(
            /\.(deleteMany|deleteOne|updateOne|updateMany|replaceOne|insert\w*|drop\w*|bulkWrite|findOneAnd\w*)\(/g,
        );
        expect(writes).toEqual([".updateOne("]);
        expect(code.indexOf("if (!apply)") < code.indexOf(".updateOne(")).toBe(true);
        expect(code.indexOf("targets.length !== expectCount") < code.indexOf(".updateOne(")).toBe(true);
        expect(code).toContain("updateOne({ _id: c._id, ...MISSING_DID }");
    });

    test("prints handles and counts, never a did or a name", () => {
        const printed = [...code.matchAll(/console\.log\(([^;]*)\);/g)].map((m) => m[1]).join("\n");
        expect(/\$\{did\}|\bdid\b\s*[,)]/.test(printed)).toBe(false); // the did variable is never printed
        expect(printed).not.toContain(".name");
        expect(code).toContain("projection: { _id: 1, handle: 1 }");
    });
});

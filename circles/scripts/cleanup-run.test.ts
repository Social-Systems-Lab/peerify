// Run: IS_BUILD=true bun test scripts/cleanup-run.test.ts
// The cleanup script's own guards (2026-12-12), run as a process with no database: it refuses before
// connecting when the env is missing, EXPECT_DB is wrong, --delete comes without EXPECT_TOTAL, or an
// argument is unknown. Dry run is the default. The cleanup itself: src/lib/data/leftover-cleanup.test.ts.

import { describe, expect, test } from "bun:test";
import { spawnSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";

const run = (args: string[], env: Record<string, string>) => {
    const p = spawnSync("bun", ["scripts/cleanup-run.ts", ...args], {
        cwd: process.cwd(),
        env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", ...env } as unknown as NodeJS.ProcessEnv,
    });
    return { code: p.status, err: p.stderr.toString() };
};
const URI = "mongodb://127.0.0.1:1/peerify_staging"; // nothing listens there: no test reaches it

describe("refuses before connecting", () => {
    test("no env", () => {
        expect(run([], {})).toEqual({ code: 1, err: "Refusing to run: MONGODB_URI is not set (source the app env).\n" });
    });

    test("EXPECT_DB isn't the database in MONGODB_URI", () => {
        const r = run([], { MONGODB_URI: URI, EXPECT_DB: "circles" });
        expect(r.code).toBe(1);
        expect(r.err.includes('points at database "peerify_staging", not EXPECT_DB "circles"')).toBe(true);
    });

    test("--delete without EXPECT_TOTAL, or with a non-number", () => {
        const env = { MONGODB_URI: URI, EXPECT_DB: "peerify_staging" };
        expect(run(["--delete"], env).err).toBe("Refusing to run: --delete needs EXPECT_TOTAL, the dry run's TOTAL.\n");
        expect(run(["--delete"], { ...env, EXPECT_TOTAL: "all" }).err).toBe("Refusing to run: EXPECT_TOTAL must be a whole number.\n");
    });

    test("an unknown argument (a typo of --delete never deletes)", () => {
        expect(run(["--delet"], {}).err).toBe("Refusing to run: unknown argument --delet.\n");
    });
});

describe("dry run is the default", () => {
    const code = readFileSync(join(process.cwd(), "scripts/cleanup-run.ts"), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");

    test("delete mode only with --delete; the script has no delete or update call of its own", () => {
        expect(code.includes('deleteMode ? { mode: "delete", expectTotal } : { mode: "dry run" }')).toBe(true);
        expect(/\.(deleteMany|deleteOne|updateOne|updateMany|insert\w*|drop\w*|bulkWrite)\(/.test(code)).toBe(false);
    });
});

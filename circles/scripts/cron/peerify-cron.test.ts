// Run: IS_BUILD=true bun test scripts/cron/peerify-cron.test.ts
// peerify-cron (reviews build plan, step 10, 2026-12-08): the script the systemd timer runs. It reads
// CRON_SECRET from the env file systemd hands it ($CREDENTIALS_DIRECTORY/app.env) and calls the route
// on 127.0.0.1:$PEERIFY_APP_PORT with the Bearer header. Here a local HTTP server stands in for the app.

import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";

const SCRIPT = path.join(__dirname, "peerify-cron.sh");
const SECRET = "a1b2c3d4e5f6-test_secret";

type Seen = { path: string; auth: string | null };
const seen: Seen[] = [];
let status = 200;
const server = http.createServer((req, res) => {
    seen.push({ path: req.url ?? "", auth: req.headers.authorization ?? null });
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify({ success: status === 200, sent: 0 }));
});
await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = (server.address() as AddressInfo).port;
afterAll(() => {
    server.close();
});

const credsDir = fs.mkdtempSync(path.join(os.tmpdir(), "peerify-cron-test-"));
const writeEnv = (content: string) => fs.writeFileSync(path.join(credsDir, "app.env"), content);

// Async: the test server runs on this process's event loop, so a blocking spawn would deadlock.
const run = (args: string[], env: Record<string, string> = {}) =>
    new Promise<{ code: number | null; out: string; err: string }>((resolve) => {
        const child = spawn("/bin/bash", [SCRIPT, ...args], {
            env: {
                PATH: process.env.PATH ?? "/usr/bin:/bin",
                CREDENTIALS_DIRECTORY: credsDir,
                PEERIFY_APP_PORT: String(port),
                ...env,
            } as unknown as NodeJS.ProcessEnv,
        });
        let out = "";
        let err = "";
        child.stdout.on("data", (chunk: Buffer) => (out += chunk));
        child.stderr.on("data", (chunk: Buffer) => (err += chunk));
        child.on("close", (code) => resolve({ code, out, err }));
    });

beforeEach(() => {
    seen.length = 0;
    status = 200;
    writeEnv(`MONGODB_URI="mongodb://example"\nCRON_SECRET=${SECRET}\nOTHER='x y'\n`);
});

describe("peerify-cron", async () => {
    test("calls the route on localhost with the Bearer secret and prints the app's answer", async () => {
        const result = await run(["email-reminders"]);
        expect(result.code).toBe(0);
        expect(seen).toEqual([{ path: "/api/cron/email-reminders", auth: `Bearer ${SECRET}` }]);
        expect(result.out).toContain('"success":true');
        // The secret is never printed.
        expect(result.out + result.err).not.toContain(SECRET);
    });

    test("event-review-prompts (step 11) is a known route too", async () => {
        expect((await run(["event-review-prompts", "--dry-run"])).code).toBe(0);
        expect(seen.map((s) => s.path)).toEqual(["/api/cron/event-review-prompts?dryRun=1"]);
    });

    test("audio-cleanup (2026-12-25) is a known route too", async () => {
        expect((await run(["audio-cleanup", "--dry-run"])).code).toBe(0);
        expect(seen.map((s) => s.path)).toEqual(["/api/cron/audio-cleanup?dryRun=1"]);
    });

    test("--dry-run adds ?dryRun=1", async () => {
        expect((await run(["email-reminders", "--dry-run"])).code).toBe(0);
        expect(seen.map((s) => s.path)).toEqual(["/api/cron/email-reminders?dryRun=1"]);
    });

    test("a quoted secret in the env file works", async () => {
        writeEnv(`CRON_SECRET="${SECRET}"\n`);
        expect((await run(["email-reminders"])).code).toBe(0);
        expect(seen[0].auth).toBe(`Bearer ${SECRET}`);
    });

    test("unknown routes and options are refused without calling anything", async () => {
        for (const args of [[], ["../admin"], ["email-reminders?x=1"], ["email-reminders", "--force"]]) {
            const result = await run(args);
            expect(result.code).not.toBe(0);
        }
        expect(seen).toHaveLength(0);
    });

    test("no env file, or no CRON_SECRET in it: fails without calling anything", async () => {
        expect((await run(["email-reminders"], { CREDENTIALS_DIRECTORY: "/nonexistent" })).err).toContain("app env");
        writeEnv("MONGODB_URI=x\n");
        const result = await run(["email-reminders"]);
        expect(result.code).not.toBe(0);
        expect(result.err).toContain("CRON_SECRET is not set");
        expect(seen).toHaveLength(0);
    });

    test("a secret with characters that would break the header is refused", async () => {
        writeEnv(`CRON_SECRET='abc"\\ninjected'\n`);
        expect((await run(["email-reminders"])).code).not.toBe(0);
        expect(seen).toHaveLength(0);
    });

    test("a non-2xx answer fails the run (systemd marks it failed) and shows the body", async () => {
        status = 401;
        const result = await run(["email-reminders"]);
        expect(result.code).not.toBe(0);
        expect(result.out + result.err).toContain("401");
    });
});

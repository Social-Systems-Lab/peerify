// Run: IS_BUILD=true bun test scripts/deploy-origin-check.test.ts
// deploy-common.sh's Step 1 origin check (check_up_to_date_with_origin, 2027-01-01), run for real
// against throwaway git repos: a bare "origin" and a clone playing the server's checkout. Nothing
// here builds, deploys or reaches the network.

import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";

const COMMON = path.join(process.cwd(), "scripts/deploy-common.sh");
const root = fs.mkdtempSync(path.join(os.tmpdir(), "deploy-origin-check-"));
afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const gitEnv = {
    ...process.env,
    GIT_AUTHOR_NAME: "t",
    GIT_AUTHOR_EMAIL: "t@example.invalid",
    GIT_COMMITTER_NAME: "t",
    GIT_COMMITTER_EMAIL: "t@example.invalid",
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
};
const sh = (cwd: string, cmd: string) => {
    const r = spawnSync("bash", ["-c", cmd], { cwd, env: gitEnv, encoding: "utf8" });
    if (r.status !== 0) throw new Error(`${cmd}\n${r.stderr}`);
    return r.stdout.trim();
};

let n = 0;
// A bare origin with one commit on `branch`, and a clone of it (the "server" checkout).
const setup = (branch = "main") => {
    const dir = path.join(root, String(n++));
    fs.mkdirSync(dir);
    sh(dir, `git init -q --bare -b ${branch} origin.git && git clone -q origin.git server 2>/dev/null`);
    const server = path.join(dir, "server");
    sh(
        server,
        `git checkout -q -b ${branch} 2>/dev/null || true; git commit -q --allow-empty -m one && git push -q origin ${branch}`,
    );
    // A second clone, for "someone pushed to origin since".
    sh(dir, "git clone -q origin.git other 2>/dev/null");
    return { dir, server, other: path.join(dir, "other") };
};

// Runs parse_deploy_args + check_up_to_date_with_origin the way Step 1 does.
const check = (server: string, branch: string, args: string[] = []) => {
    const script = `set -euo pipefail
source "$1"; shift
EXPECTED_BRANCH="$1"; PROJECT_DIR="$PWD"; CURRENT_STEP=1; shift
parse_deploy_args "$@"
check_up_to_date_with_origin
echo "RESULT: $ORIGIN_CHECK_RESULT"
echo "STILL RUNNING"`;
    const r = spawnSync("bash", ["-c", script, "check", COMMON, branch, ...args], {
        cwd: server,
        env: gitEnv,
        encoding: "utf8",
    });
    return { code: r.status, out: r.stdout + r.stderr };
};

describe("deploy Step 1: is the checkout the latest origin/<branch>?", () => {
    test("up to date: goes on", () => {
        const { server } = setup();
        const r = check(server, "main");
        expect(r.code).toBe(0);
        expect(r.out).toContain("RESULT: up to date with origin/main");
        expect(r.out).toContain("STILL RUNNING");
    });

    test("behind origin/main: stops before building and prints the exact git pull", () => {
        const { server, other } = setup();
        sh(
            other,
            "git commit -q --allow-empty -m two && git commit -q --allow-empty -m three && git push -q origin main",
        );
        const local = sh(server, "git rev-parse --short HEAD");
        const r = check(server, "main");
        expect(r.code).toBe(1);
        expect(r.out).toContain("DEPLOY FAILED at Step 1");
        expect(r.out).toContain(`This checkout (${local}) is 2 commit(s) behind origin/main`);
        expect(r.out).toContain(`cd ${server} && git pull --ff-only origin main`);
        expect(r.out).toContain("--skip-origin-check");
        expect(r.out).not.toContain("STILL RUNNING");
        // The check only fetches: the checkout itself is left as it was.
        expect(sh(server, "git rev-parse --short HEAD")).toBe(local);
    });

    test("staging: compares with origin/staging", () => {
        const { server, other } = setup("staging");
        sh(other, "git commit -q --allow-empty -m two && git push -q origin staging");
        const r = check(server, "staging");
        expect(r.code).toBe(1);
        expect(r.out).toContain("1 commit(s) behind origin/staging");
        expect(r.out).toContain("git pull --ff-only origin staging");
    });

    test("--skip-origin-check: goes on with a warning, without fetching", () => {
        const { server, other } = setup();
        sh(other, "git commit -q --allow-empty -m two && git push -q origin main");
        sh(server, "git remote set-url origin /nonexistent/origin.git");
        const r = check(server, "main", ["--skip-origin-check"]);
        expect(r.code).toBe(0);
        expect(r.out).toContain("WARNING: --skip-origin-check");
        expect(r.out).toContain("RESULT: skipped (--skip-origin-check)");
        expect(r.out).not.toContain("could not reach");
    });

    test("GitHub can't be reached: warns and goes on", () => {
        const { server } = setup();
        sh(server, "git remote set-url origin /nonexistent/origin.git");
        const r = check(server, "main");
        expect(r.code).toBe(0);
        expect(r.out).toContain("WARNING: could not reach GitHub");
        expect(r.out).toContain("RESULT: origin unreachable, not compared");
        expect(r.out).toContain("STILL RUNNING");
    });

    test("ahead only (commits not on origin): warns and goes on", () => {
        const { server } = setup();
        sh(server, "git commit -q --allow-empty -m local");
        const r = check(server, "main");
        expect(r.code).toBe(0);
        expect(r.out).toContain("1 commit(s) that are not on origin/main");
        expect(r.out).toContain("STILL RUNNING");
    });

    test("behind and ahead: stops, and doesn't suggest a pull that can't fast-forward", () => {
        const { server, other } = setup();
        sh(other, "git commit -q --allow-empty -m two && git push -q origin main");
        sh(server, "git commit -q --allow-empty -m local");
        const r = check(server, "main");
        expect(r.code).toBe(1);
        expect(r.out).toContain("have gone different ways");
        expect(r.out).not.toContain("git pull --ff-only");
        expect(r.out).not.toContain("STILL RUNNING");
    });

    test("an unknown option stops the deploy", () => {
        const { server } = setup();
        const r = check(server, "main", ["--skip-origin"]);
        expect(r.code).toBe(1);
        expect(r.out).toContain("Unknown option '--skip-origin'");
    });
});

describe("the deploy scripts", () => {
    const source = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");

    test("both pass their arguments through, and Step 1 runs the check before the build", () => {
        expect(source("scripts/deploy-peerify.sh")).toContain('\nrun_atomic_deploy "$@"\n');
        expect(source("deploy-staging.sh")).toContain('\nrun_atomic_deploy "$@"\n');
        const common = source("scripts/deploy-common.sh");
        const step1 = common.slice(common.indexOf("step_verify_environment() {"), common.indexOf("step_build() {"));
        expect(step1).toContain("check_up_to_date_with_origin");
        const run = common.slice(common.indexOf("run_atomic_deploy() {"));
        expect(run.indexOf("step_verify_environment")).toBeGreaterThan(run.indexOf('parse_deploy_args "$@"'));
        expect(run.indexOf("step_build")).toBeGreaterThan(run.indexOf("step_verify_environment"));
    });
});

// The old Hetzner server's IP address was wiped and may be given to someone else (25 December 2026).
// No file under src/ may point to it: not as a fallback, a link or an allowed origin.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "fs";
import path from "path";
import { appConfig } from "./app";

// Built from parts, so this file doesn't contain the address itself.
const OLD_SERVER_IP = ["65", "21", "91", "96"].join(".");
const SRC = path.join(process.cwd(), "src");

const filesUnder = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? filesUnder(full) : [full];
    });

describe("the old server's address", () => {
    test("appears in no file under src/", () => {
        const files = filesUnder(SRC);
        expect(files.length > 100).toBe(true);
        const hits = files
            .filter((file) => !/\.(png|jpe?g|gif|webp|ico|mp3|woff2?|ttf)$/i.test(file))
            .filter((file) => readFileSync(file, "utf8").includes(OLD_SERVER_IP))
            .map((file) => path.relative(SRC, file));
        expect(hits).toEqual([]);
    });

    test("is not the site address", () => {
        expect(appConfig.publicUrl.includes(OLD_SERVER_IP)).toBe(false);
    });
});

describe("appConfig.publicUrl without NEXT_PUBLIC_APP_URL", () => {
    test("falls back to localhost, never to another site", async () => {
        const saved = process.env.NEXT_PUBLIC_APP_URL;
        delete process.env.NEXT_PUBLIC_APP_URL;
        try {
            const { appConfig: fresh } = await import(`./app.ts?no-env=${Date.now()}`);
            expect(fresh.publicUrl).toBe("http://localhost:3000");
        } finally {
            if (saved !== undefined) process.env.NEXT_PUBLIC_APP_URL = saved;
        }
    });

    test("uses NEXT_PUBLIC_APP_URL when it is set", async () => {
        const saved = process.env.NEXT_PUBLIC_APP_URL;
        process.env.NEXT_PUBLIC_APP_URL = "https://staging.peerify.one";
        try {
            const { appConfig: fresh } = await import(`./app.ts?with-env=${Date.now()}`);
            expect(fresh.publicUrl).toBe("https://staging.peerify.one");
        } finally {
            if (saved === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
            else process.env.NEXT_PUBLIC_APP_URL = saved;
        }
    });
});

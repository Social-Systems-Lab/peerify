// Run: IS_BUILD=true bun test src/lib/config/request-body-limits.test.ts
// 2026-12-14: a 13 MB song upload crashed the Music page. Requests pass through middleware.ts, and
// Next.js cuts bodies off there at 10 MB unless experimental.middlewareClientMaxBodySize says
// otherwise; the server action then failed with "Unexpected end of form". Every layer an upload
// passes must allow at least the largest file an action accepts (a 20 MB song), plus room for the
// multipart wrapping.

import { describe, expect, test } from "bun:test";
import nextConfig from "../../../next.config.mjs";
import { MAX_SONG_FILE_BYTES } from "@/lib/peerify/music-limits";

const ROOM = 1024 * 1024; // multipart headers and the form's other fields

// "50mb" -> bytes, the way Next.js reads these settings (1 MB = 1024 * 1024).
const parse = (value: string) => {
    const match = /^(\d+)mb$/i.exec(value);
    if (!match) throw new Error(`unexpected size ${value}`);
    return Number(match[1]) * 1024 * 1024;
};

describe("request body limits", () => {
    const experimental = (nextConfig as any).experimental;

    test("middleware lets a full 20 MB song through (Next.js's default is 10 MB)", () => {
        const limit = parse(experimental.middlewareClientMaxBodySize);
        expect(limit >= MAX_SONG_FILE_BYTES + ROOM).toBe(true);
    });

    test("server actions do too", () => {
        const limit = parse(experimental.serverActions.bodySizeLimit);
        expect(limit >= MAX_SONG_FILE_BYTES + ROOM).toBe(true);
    });

    test("the middleware never cuts off what a server action would accept", () => {
        expect(parse(experimental.middlewareClientMaxBodySize)).toBe(parse(experimental.serverActions.bodySizeLimit));
    });

    test("the song file limit is 20 MB", () => {
        expect(MAX_SONG_FILE_BYTES).toBe(20 * 1024 * 1024);
    });
});

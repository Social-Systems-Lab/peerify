// Run: IS_BUILD=true bun test src/components/modules/music/track-rights.test.ts
// Track rights wording (2026-10-27, now 2026-12-24): uploadTrackAction stores which rights statement was ticked
// (version key and full text, lib/peerify/track-rights.ts) and refuses a form showing any other
// wording. Also the optional album name (item 72, 2026-12-14). Session, permission check, storage,
// ffmpeg and the track store are stubbed, so nothing is uploaded or transcoded.

import { beforeEach, describe, expect, mock, test } from "bun:test";

const OWNER = "did:test:owner";
const CIRCLE_ID = "aaaaaaaaaaaaaaaaaaaaaaa1";
let sessionDid: string | undefined = OWNER;
const created: Record<string, unknown>[] = [];
const stored: string[] = [];

const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async (did: string | undefined) => did === OWNER,
}));
const realCircle = await import("@/lib/data/circle");
mock.module("@/lib/data/circle", () => ({
    ...realCircle,
    getCircleById: async (id: string) => ({ _id: id, handle: "artist-1" }),
}));
const realStorage = await import("@/lib/data/storage");
mock.module("@/lib/data/storage", () => ({
    ...realStorage,
    putPrivateObject: async (key: string) => {
        stored.push(key);
    },
}));
const realTrack = await import("@/lib/data/track");
mock.module("@/lib/data/track", () => ({
    ...realTrack,
    getTracksByCircleId: async () => [],
    removeTrackIfOverLimit: async () => false,
    addTrackToFeaturedIfRoom: async () => undefined,
    createTrack: async (track: Record<string, unknown>) => {
        created.push(track);
        return { ...track, _id: "track-1" };
    },
}));
mock.module("@/lib/audio/ffmpeg", () => ({
    generateMp3Preview: async () => ({ buffer: Buffer.from("preview"), durationSec: 3 }),
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { uploadTrackAction } = await import("./actions");
const {
    CURRENT_TRACK_RIGHTS_TEXT,
    CURRENT_TRACK_RIGHTS_VERSION,
    TRACK_RIGHTS_ATTESTATIONS,
    TRACK_RIGHTS_REQUIRED_MESSAGE,
    TRACK_RIGHTS_STALE_MESSAGE,
} = await import("@/lib/peerify/track-rights");

const form = (overrides: Record<string, string | null> = {}) => {
    const entries: Record<string, string | null> = {
        title: "Song",
        circleId: CIRCLE_ID,
        rightsConfirmed: "true",
        rightsVersion: CURRENT_TRACK_RIGHTS_VERSION,
        ...overrides,
    };
    const data = new FormData();
    for (const [key, value] of Object.entries(entries)) {
        if (value !== null) data.append(key, value);
    }
    data.append("audio", new File([new Uint8Array(100)], "song.mp3", { type: "audio/mpeg" }));
    return data;
};

beforeEach(() => {
    sessionDid = OWNER;
    created.length = 0;
    stored.length = 0;
});

describe("track rights wording", () => {
    test("the current wording is the 2026-12-24 one; the older ones are kept unchanged", () => {
        expect(CURRENT_TRACK_RIGHTS_VERSION).toBe("2026-12-24");
        expect(CURRENT_TRACK_RIGHTS_TEXT).toBe(
            "I made this music, or I have permission from everyone who owns the rights to it.",
        );
        expect(TRACK_RIGHTS_ATTESTATIONS["2026-10-27"]).toBe(
            "I own or control the rights to this audio and/or have permission to upload it.",
        );
        expect(TRACK_RIGHTS_ATTESTATIONS["2026-06-26"]).toBe(
            "I own or control the rights to this audio and have permission to upload it.",
        );
    });
});

describe("uploadTrackAction rights attestation", () => {
    test("stores the version and full text with the track", async () => {
        const result = await uploadTrackAction(form());
        expect(result.success).toBe(true);
        expect(created).toHaveLength(1);
        expect(created[0].rightsConfirmed).toBe(true);
        expect(created[0].rightsConfirmedAt instanceof Date).toBe(true);
        expect(created[0].rightsAttestationVersion).toBe("2026-12-24");
        expect(created[0].rightsAttestationText).toBe(CURRENT_TRACK_RIGHTS_TEXT);
    });

    test("an old or missing version is refused before anything is stored", async () => {
        for (const rightsVersion of ["2026-06-26", "2026-10-27", "bogus", null]) {
            const result = await uploadTrackAction(form({ rightsVersion }));
            expect(result.success).toBe(false);
            expect(result.message).toBe(TRACK_RIGHTS_STALE_MESSAGE);
        }
        expect(created).toHaveLength(0);
        expect(stored).toHaveLength(0);
    });

    test("an unticked box is still refused", async () => {
        const result = await uploadTrackAction(form({ rightsConfirmed: null }));
        expect(result.success).toBe(false);
        expect(result.message).toBe(TRACK_RIGHTS_REQUIRED_MESSAGE);
        expect(created).toHaveLength(0);
        expect(stored).toHaveLength(0);
    });

    test("a non-editor is refused", async () => {
        sessionDid = "did:test:stranger";
        const result = await uploadTrackAction(form());
        expect(result.success).toBe(false);
        expect(created).toHaveLength(0);
    });
});

// Item 72 (2026-12-14): an optional album name, stored trimmed; empty means no album field at all.
describe("uploadTrackAction album", () => {
    test("stores the album name, trimmed", async () => {
        expect((await uploadTrackAction(form({ album: "  Live   at Home " }))).success).toBe(true);
        expect(created[0].album).toBe("Live at Home");
    });

    test("no album, or only spaces: no album field", async () => {
        for (const album of [null, "", "   "]) {
            created.length = 0;
            expect((await uploadTrackAction(form({ album }))).success).toBe(true);
            expect("album" in created[0]).toBe(false);
        }
    });

    test("over 100 characters is refused before anything is stored", async () => {
        const result = await uploadTrackAction(form({ album: "x".repeat(101) }));
        expect(result).toEqual({ success: false, message: "Album name is too long" });
        expect(created).toHaveLength(0);
        expect(stored).toHaveLength(0);
        expect((await uploadTrackAction(form({ album: "x".repeat(100) }))).success).toBe(true);
    });
});

// 2026-12-14: the server refuses a file the form should already have stopped, with the same message.
describe("uploadTrackAction file checks", () => {
    const withFile = (file: File) => {
        const data = form();
        data.set("audio", file);
        return data;
    };

    test("over 20 MB: refused with the size message, nothing stored", async () => {
        const big = new File([new Uint8Array(21 * 1024 * 1024)], "big.mp3", { type: "audio/mpeg" });
        const result = await uploadTrackAction(withFile(big));
        expect(result).toEqual({
            success: false,
            message: "This file is 21 MB. Songs can be up to 20 MB. Try exporting it as a 192 or 256 kbps MP3.",
        });
        expect(stored).toHaveLength(0);
        expect(created).toHaveLength(0);
    });

    test("not an MP3: refused with the MP3 message", async () => {
        const wav = new File([new Uint8Array(100)], "song.wav", { type: "audio/wav" });
        const result = await uploadTrackAction(withFile(wav));
        expect(result.success).toBe(false);
        expect(result.message).toContain("This file isn't an MP3.");
        expect(stored).toHaveLength(0);
    });
});

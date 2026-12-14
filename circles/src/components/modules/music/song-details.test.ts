// Run: IS_BUILD=true bun test src/components/modules/music/song-details.test.ts
// Item 72 (2026-12-14): the Edit song dialog's server action, updateSongDetailsAction. Only an admin
// of the song's own artist circle may change its title and album (settings.edit_about, checked on the
// server against the song's circle, not one the caller names); values are validated the same way as
// on upload. In-memory DB; the session and the permission check are stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const ARTIST = "aaaaaaaaaaaaaaaaaaaaaaa1";
const OTHER_ARTIST = "aaaaaaaaaaaaaaaaaaaaaaa2";
const ADMIN = "did:test:admin";
const OTHER_ADMIN = "did:test:other-admin"; // admin of another artist only
const MODERATOR = "did:test:moderator";
let sessionDid: string | undefined;
const checked: { did: string; circleId: string; feature: string }[] = [];

const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async (did: string, circleId: string, feature: { handle: string; module: string }) => {
        checked.push({ did, circleId, feature: `${feature.module}.${feature.handle}` });
        if (feature.module !== "settings" || feature.handle !== "edit_about") return did === MODERATOR;
        return (did === ADMIN && circleId === ARTIST) || (did === OTHER_ADMIN && circleId === OTHER_ARTIST);
    },
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { updateSongDetailsAction } = await import("./actions");

const SONG = new ObjectId();
const song = () => fakeDb.col("Tracks").docs.find((t: any) => String(t._id) === String(SONG))!;

beforeEach(() => {
    sessionDid = ADMIN;
    checked.length = 0;
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(ARTIST), handle: "artist" },
            { _id: new ObjectId(OTHER_ARTIST), handle: "other" },
        ],
        Tracks: [{ _id: SONG, artistProfileId: ARTIST, title: "Old title", album: "Old album" }],
    });
});

describe("updateSongDetailsAction", () => {
    test("the artist's admin changes the title and album (trimmed)", async () => {
        const result = await updateSongDetailsAction(String(SONG), { title: "  New title ", album: " New   album " });
        expect(result).toEqual({ success: true });
        expect(song().title).toBe("New title");
        expect(song().album).toBe("New album");
        expect(checked).toEqual([{ did: ADMIN, circleId: ARTIST, feature: "settings.edit_about" }]);
    });

    test("an empty album removes the field", async () => {
        expect((await updateSongDetailsAction(String(SONG), { title: "T", album: "  " })).success).toBe(true);
        expect("album" in song()).toBe(false);
        expect((await updateSongDetailsAction(String(SONG), { title: "T" })).success).toBe(true);
        expect("album" in song()).toBe(false);
    });

    test("an admin of another artist, a moderator, or nobody signed in is refused", async () => {
        for (const did of [OTHER_ADMIN, MODERATOR, undefined]) {
            sessionDid = did;
            const result = await updateSongDetailsAction(String(SONG), { title: "Hijacked", album: "x" });
            expect(result.success).toBe(false);
        }
        expect(song().title).toBe("Old title");
        expect(song().album).toBe("Old album");
    });

    test("bad values are refused: empty title, title over 200, album over 100", async () => {
        for (const input of [{ title: "   " }, { title: "x".repeat(201) }, { title: "Fine", album: "x".repeat(101) }]) {
            expect((await updateSongDetailsAction(String(SONG), input)).success).toBe(false);
        }
        expect(song().title).toBe("Old title");
    });

    test("an unknown or malformed song id is refused", async () => {
        for (const id of [new ObjectId().toString(), "not-an-id", 42 as unknown as string]) {
            expect((await updateSongDetailsAction(id, { title: "T" })).success).toBe(false);
        }
    });
});

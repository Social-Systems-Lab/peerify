// Run: IS_BUILD=true bun test src/lib/data/track-takedown.test.tsx
// Superadmin takedown (BACKLOG 101, part 1, 2026-12-24). One artist ("The Band") with two songs: VISIBLE,
// and HIDDEN (its Featured and Main song, favourited by the fan). After a superadmin hides HIDDEN:
//  1. Music tab: signed-out visitors, fans and a superadmin without a role get no trace of it; the
//     artist's admins see it under "Hidden by Peerify" with the reason, with no player, link or menu.
//  2. About (getProfileSongs): left out, also as the Main song.
//  3. Map popup / Discover (getTracksForCirclePreviewAction, getCircleIdsWithTracks): left out.
//  4. Fresh play links (getSongStreamUrl): none.
//  5. Playlist: left out; no play link; can't be starred.
//  6. Audio route: a link signed before the hide gets 404, as does a deleted song or a wrong file.
//  7. Share link preview (?track=): the page's usual tags, nothing about the song.
//  8. Comments, ovations, Edit, Delete, Featured: refused; the artist can't edit or delete it.
//  9. Hide and Restore: superadmins only (no role in the circle needed); the artist's admins can't.
//     The artist's admins get a bell notification and an email, with the reason and never the private
//     note or who decided; Admin → Hidden songs shows reason, note, date and log.
// 10. No code outside the allowed files reads the tracks collection directly (so none skips the filter).
// In-memory DB; session, permissions, token signing, storage and email stubbed. Fake data only.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { Readable } from "node:stream";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const ARTIST = "64d0000000000000000000a1";
const VISIBLE = "64d0000000000000000000c1";
const HIDDEN = "64d0000000000000000000c2";
const SUPER = "did:test:superadmin";
const ADMIN = "did:test:artist-admin";
const FAN = "did:test:fan";
const HIDDEN_TITLE = "CANARY HIDDEN SONG";
const REASON = "A rights holder says this recording uses their music without permission.";
const NOTE = "CANARY PRIVATE NOTE: complaint from Label X, case 17";
let viewer: string | undefined;

const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => viewer,
    // The artist's admin may do everything on The Band; everyone signed in may view, comment and react.
    // The superadmin has no role in The Band, so they get only what any signed-in person gets.
    isAuthorized: async (did: string | undefined, _circleId: string, feature: { handle: string; module: string }) => {
        if (!did) return false;
        if (did === ADMIN) return true;
        return ["music.view", "music.comment", "music.react"].includes(`${feature.module}.${feature.handle}`);
    },
}));
const realUser = await import("@/lib/data/user");
mock.module("@/lib/data/user", () => ({
    ...realUser,
    getUserPrivate: async (did: string) => ({ did, isAdmin: did === SUPER }),
}));
const realAudio = await import("@/lib/audio/audio-token");
mock.module("@/lib/audio/audio-token", () => ({
    ...realAudio,
    signAudioToken: async (p: { trackId: string; previewKey: string }) => `tok|${p.trackId}|${p.previewKey}`,
    verifyAudioToken: async (token: string) => {
        const [tag, trackId, previewKey] = String(token).split("|");
        return tag === "tok" ? { trackId, previewKey } : null;
    },
}));
const realStorage = await import("@/lib/data/storage");
// Set to make storage fail: MinIO's "no such object", or anything else (slow, down).
let storageError: unknown = null;
mock.module("@/lib/data/storage", () => ({
    ...realStorage,
    statPrivateObject: async () => {
        if (storageError) throw storageError;
        return { size: 3 };
    },
    getPrivateObjectStream: async () => Readable.from([Buffer.from("mp3")]),
}));
type Sent = { to: string; templateAlias: string; templateModel: Record<string, string> };
let sent: Sent[] = [];
const realEmail = await import("@/lib/data/email");
mock.module("@/lib/data/email", () => ({
    ...realEmail,
    trySendEmail: async (email: Sent) => {
        sent.push(email);
        return { ok: true, messageId: "test" };
    },
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({ ...realNavigation, useRouter: () => ({ refresh: () => undefined }) }));

const { default: MusicModule } = await import("@/components/modules/music/Music");
const { getProfileSongs } = await import("@/lib/data/profile-songs");
const { getTracksForCirclePreviewAction } = await import("@/components/modules/circles/map-explorer-actions");
const { getCircleIdsWithTracks } = await import("@/lib/data/track");
const { getSongStreamUrl } = await import("@/lib/data/song-stream");
const { getPlaylistForOwner, getPlaylistStreamUrl, setTrackFavorite } = await import("@/lib/data/track-favorites");
const { GET: audioGET } = await import("@/app/api/peerify/audio/route");
const { generateMetadata } = await import("@/app/circles/[handle]/music/page");
const { createTrackCommentAction } = await import("@/components/modules/music/comment-actions");
const { ovateTrackAction } = await import("@/components/modules/music/ovation-actions");
const { deleteTrackAction, updateSongDetailsAction, setFeaturedSongsAction } = await import(
    "@/components/modules/music/actions"
);
const { hideSongAction, restoreSongAction, getHiddenSongsAction } = await import(
    "@/components/modules/music/song-takedown-actions"
);
const { SONG_HIDDEN_LOCKED, TAKEDOWN_UNAUTHORIZED } = await import("@/lib/peerify/song-takedown");
const { NextRequest } = await import("next/server");

const bandCircle = () => ({
    _id: new ObjectId(ARTIST),
    handle: "the-band",
    name: "The Band",
    circleType: "circle",
    publishStatus: "published",
    enabledModules: ["home", "music"],
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
    featuredTrackIds: [HIDDEN, VISIBLE],
    featuredTrackId: HIDDEN,
});
const person = (did: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":")[2],
    name: did.split(":")[2],
    circleType: "user",
    email: `${did.split(":")[2]}@example.invalid`,
    ...extra,
});
const song = (id: string, title: string, day: number) => ({
    _id: new ObjectId(id),
    artistProfileId: ARTIST,
    title,
    createdAt: new Date(Date.UTC(2026, 10, day)),
    createdBy: ADMIN,
    previewKey: `audio/${ARTIST}/${id}/preview.mp3`,
    originalKey: `audio/${ARTIST}/${id}/original.wav`,
    rightsConfirmed: true,
    rightsConfirmedAt: new Date(Date.UTC(2026, 10, day)),
    commentCount: 0,
});

const seed = () => {
    sent = [];
    fakeDb.reset({
        Circles: [bandCircle(), person(SUPER, { isAdmin: true }), person(ADMIN), person(FAN)],
        Members: [
            { _id: new ObjectId(), circleId: ARTIST, userDid: ADMIN, userGroups: ["admins", "members"] },
            { _id: new ObjectId(), circleId: ARTIST, userDid: FAN, userGroups: ["members"] },
        ],
        Tracks: [song(VISIBLE, "Visible Song", 1), song(HIDDEN, HIDDEN_TITLE, 2)],
        Reactions: [
            {
                _id: new ObjectId(),
                contentType: "track",
                contentId: HIDDEN,
                userDid: FAN,
                reactionType: "favorite",
                createdAt: new Date(),
            },
        ],
        TrackTakedowns: [],
        Notifications: [],
    });
};
const docs = (name: Parameters<typeof fakeDb.col>[0]) => fakeDb.col(name).docs as any[];
const trackRow = (id: string) => docs("Tracks").find((t) => String(t._id) === id);

const hide = async () => {
    viewer = SUPER;
    const result = await hideSongAction(HIDDEN, REASON, NOTE);
    expect(result.success).toBe(true);
};

beforeEach(async () => {
    storageError = null;
    seed();
    await hide();
});

const renderMusic = async (as: string | undefined) => {
    viewer = as;
    return renderToStaticMarkup(
        await MusicModule({ circle: { ...bandCircle(), _id: ARTIST } as any, openTrackId: HIDDEN }),
    );
};

describe("1. Music tab", () => {
    test("signed out, fan, and a superadmin without a role: no trace of the hidden song", async () => {
        for (const as of [undefined, FAN, SUPER]) {
            const html = await renderMusic(as);
            expect(html).toContain("Visible Song");
            expect(html).not.toContain(HIDDEN_TITLE);
            expect(html).not.toContain(HIDDEN);
            expect(html).not.toContain(REASON);
            expect(html).not.toContain("Hidden by Peerify");
        }
    });

    test("the artist's admin: listed apart, with the reason; no player, link or id; never the note", async () => {
        const html = await renderMusic(ADMIN);
        expect(html).toContain("Hidden by Peerify");
        expect(html).toContain(HIDDEN_TITLE);
        expect(html).toContain(REASON);
        expect(html).toContain("hello@peerify.net");
        expect(html).not.toContain(HIDDEN); // no stream token, row, share link or menu for it
        expect(html).not.toContain("CANARY PRIVATE NOTE");
        expect(html).toContain("2 of 12 songs used"); // still counts
    });
});

describe("2-4. About, map popup, Discover, play links", () => {
    test("About: left out, also as the Main and Featured song", async () => {
        for (const as of [undefined, FAN, ADMIN, SUPER]) {
            const songs = await getProfileSongs(bandCircle() as any, as);
            const all = JSON.stringify(songs);
            expect(all).not.toContain(HIDDEN);
            expect(all).not.toContain(HIDDEN_TITLE);
            expect(songs.featured.map((s: any) => s.id)).toEqual([VISIBLE]);
        }
    });

    test("map popup and Discover card: left out; the only-song case counts as no songs", async () => {
        for (const as of [undefined, FAN, ADMIN, SUPER]) {
            viewer = as;
            const list = await getTracksForCirclePreviewAction(ARTIST);
            expect(list.map((t) => t.id)).toEqual([VISIBLE]);
        }
        expect((await getCircleIdsWithTracks([ARTIST])).has(ARTIST)).toBe(true);
        docs("Tracks").splice(
            docs("Tracks").findIndex((t) => String(t._id) === VISIBLE),
            1,
        );
        expect((await getCircleIdsWithTracks([ARTIST])).has(ARTIST)).toBe(false);
    });

    test("fresh play link: none, for anyone", async () => {
        for (const as of [undefined, FAN, ADMIN, SUPER]) {
            expect(await getSongStreamUrl(as, HIDDEN)).toBeNull();
        }
        expect(await getSongStreamUrl(FAN, VISIBLE)).toContain("/api/peerify/audio?t=");
    });
});

describe("5. Playlist", () => {
    test("left out, no play link, can't be starred again", async () => {
        const playlist = await getPlaylistForOwner(FAN);
        expect(JSON.stringify(playlist)).not.toContain(HIDDEN);
        expect(await getPlaylistStreamUrl(FAN, HIDDEN)).toBeNull();
        const star = await setTrackFavorite(FAN, HIDDEN, true);
        expect(star.success).toBe(false);
    });
});

describe("6. Audio route", () => {
    const get = (token: string) =>
        audioGET(new NextRequest(`http://localhost/api/peerify/audio?t=${encodeURIComponent(token)}`));
    const key = (id: string) => `audio/${ARTIST}/${id}/preview.mp3`;

    test("a link signed before the hide: 404, for everyone", async () => {
        expect((await get(`tok|${HIDDEN}|${key(HIDDEN)}`)).status).toBe(404);
    });

    test("a visible song plays; a deleted song, a wrong file or a made-up id: 404", async () => {
        expect((await get(`tok|${VISIBLE}|${key(VISIBLE)}`)).status).toBe(200);
        expect((await get(`tok|${VISIBLE}|${key(HIDDEN)}`)).status).toBe(404);
        expect((await get(`tok|nope|${key(VISIBLE)}`)).status).toBe(404);
        docs("Tracks").splice(
            docs("Tracks").findIndex((t) => String(t._id) === VISIBLE),
            1,
        );
        expect((await get(`tok|${VISIBLE}|${key(VISIBLE)}`)).status).toBe(404);
    });
});

describe("6b. Audio route: missing file vs storage trouble (2026-12-24)", () => {
    const get = (token: string) =>
        audioGET(new NextRequest(`http://localhost/api/peerify/audio?t=${encodeURIComponent(token)}`));
    const link = `tok|${VISIBLE}|audio/${ARTIST}/${VISIBLE}/preview.mp3`;

    test("the file is missing in storage: 404 (the rows say 'not available')", async () => {
        storageError = Object.assign(new Error("Not Found"), { code: "NotFound" });
        expect((await get(link)).status).toBe(404);
        storageError = Object.assign(new Error("The specified key does not exist."), { code: "NoSuchKey" });
        expect((await get(link)).status).toBe(404);
    });

    test("storage slow or down: 503 with Retry-After (the rows say 'try again')", async () => {
        storageError = Object.assign(new Error("connect ETIMEDOUT"), { code: "ETIMEDOUT" });
        const response = await get(link);
        expect(response.status).toBe(503);
        expect(response.headers.get("Retry-After")).toBe("5");
    });
});

describe("7. Share link preview", () => {
    test("?track=<hidden> gives nothing about the song; a visible song still previews", async () => {
        const before = process.env.IS_BUILD;
        process.env.IS_BUILD = "false";
        try {
            const meta = (track: string) =>
                generateMetadata({
                    params: Promise.resolve({ handle: "the-band" }),
                    searchParams: Promise.resolve({ track }),
                });
            expect(await meta(HIDDEN)).toEqual({});
            expect(JSON.stringify(await meta(VISIBLE))).toContain("Visible Song");
        } finally {
            process.env.IS_BUILD = before;
        }
    });
});

describe("8. Actions on a hidden song", () => {
    test("comments and ovations: refused for everyone", async () => {
        for (const as of [FAN, ADMIN, SUPER]) {
            viewer = as;
            expect((await createTrackCommentAction(HIDDEN, "hi")).success).toBe(false);
            expect((await ovateTrackAction(HIDDEN)).success).toBe(false);
        }
    });

    test("the artist can't edit, delete or feature it; the song and its files stay", async () => {
        viewer = ADMIN;
        expect(await updateSongDetailsAction(HIDDEN, { title: "New" })).toEqual({
            success: false,
            message: SONG_HIDDEN_LOCKED,
        });
        expect(await deleteTrackAction(HIDDEN)).toEqual({ success: false, message: SONG_HIDDEN_LOCKED });
        expect((await setFeaturedSongsAction(ARTIST, [HIDDEN], HIDDEN)).success).toBe(false);
        expect(trackRow(HIDDEN).title).toBe(HIDDEN_TITLE);
        expect(trackRow(HIDDEN).hiddenAt instanceof Date).toBe(true);
    });
});

describe("9. Hide and Restore", () => {
    test("the hide is stored with the reason; the note only in the log", () => {
        const row = trackRow(HIDDEN);
        expect(row.hiddenBy).toBe(SUPER);
        expect(row.hiddenReason).toBe(REASON);
        expect(JSON.stringify(row)).not.toContain("CANARY PRIVATE NOTE");
        const log = docs("TrackTakedowns");
        expect(log).toHaveLength(1);
        expect(log[0]).toEqual({
            _id: log[0]._id,
            trackId: HIDDEN,
            artistProfileId: ARTIST,
            title: HIDDEN_TITLE,
            action: "hide",
            by: SUPER,
            at: log[0].at,
            reason: REASON,
            note: NOTE,
            source: "app",
        });
    });

    test("the artist's admins get a bell and an email: the reason, a person decided, 7 days; never the note or who", () => {
        const bells = docs("Notifications").filter((n) => n.type === "song_hidden");
        expect(bells.map((n) => n.userId)).toEqual([ADMIN]);
        expect(bells[0].content.body).toBe(`Peerify hid your song "${HIDDEN_TITLE}" on The Band`);
        expect(sent.map((e) => [e.to, e.templateAlias])).toEqual([["artist-admin@example.invalid", "song-hidden"]]);
        const model = sent[0].templateModel;
        expect(model.song_title).toBe(HIDDEN_TITLE);
        expect(model.reason_text).toBe(REASON);
        expect(model.decision_text).toContain("A person on the Peerify team made this decision");
        expect(model.objection_text).toContain("hello@peerify.net within 7 days");
        const everything = JSON.stringify([bells, sent]);
        expect(everything).not.toContain("CANARY PRIVATE NOTE");
        expect(everything).not.toContain(SUPER);
        expect(everything).not.toContain("superadmin");
    });

    test("nobody but a superadmin can hide, restore or list: not the artist's admin, a fan or signed out", async () => {
        for (const as of [undefined, FAN, ADMIN]) {
            viewer = as;
            expect(await hideSongAction(VISIBLE, "x")).toEqual({ success: false, message: TAKEDOWN_UNAUTHORIZED });
            expect(await restoreSongAction(HIDDEN, "x")).toEqual({ success: false, message: TAKEDOWN_UNAUTHORIZED });
            expect(await getHiddenSongsAction()).toEqual([]);
        }
        expect(trackRow(VISIBLE).hiddenAt).toBeUndefined();
        expect(trackRow(HIDDEN).hiddenAt instanceof Date).toBe(true);
    });

    test("a reason is required; hiding twice is refused; restore needs a note", async () => {
        viewer = SUPER;
        expect((await hideSongAction(VISIBLE, "   ", NOTE)).success).toBe(false);
        expect((await hideSongAction(HIDDEN, REASON)).success).toBe(false);
        expect((await restoreSongAction(HIDDEN, "  ")).success).toBe(false);
        expect(trackRow(VISIBLE).hiddenAt).toBeUndefined();
    });

    test("Admin → Hidden songs: artist, reason, note, date and log", async () => {
        viewer = SUPER;
        const list = await getHiddenSongsAction();
        expect(list).toHaveLength(1);
        expect(list[0].trackId).toBe(HIDDEN);
        expect(list[0].artist).toEqual({ circleId: ARTIST, name: "The Band", handle: "the-band" });
        expect(list[0].reason).toBe(REASON);
        expect(list[0].note).toBe(NOTE);
        expect(list[0].log.map((e) => [e.action, e.by?.handle])).toEqual([["hide", "superadmin"]]);
    });

    test("restore: the song is back everywhere, as before; logged; the artist's admins are told", async () => {
        viewer = SUPER;
        sent = [];
        expect((await restoreSongAction(HIDDEN, "Claim withdrawn")).success).toBe(true);
        const row = trackRow(HIDDEN);
        expect(row.hiddenAt).toBeUndefined();
        expect(row.hiddenBy).toBeUndefined();
        expect(row.hiddenReason).toBeUndefined();
        expect(docs("TrackTakedowns").map((e) => [e.action, e.note])).toEqual([
            ["hide", NOTE],
            ["restore", "Claim withdrawn"],
        ]);
        expect(
            docs("Notifications")
                .filter((n) => n.type === "song_restored")
                .map((n) => n.userId),
        ).toEqual([ADMIN]);
        expect(sent.map((e) => e.templateAlias)).toEqual(["song-restored"]);
        expect(JSON.stringify(sent)).not.toContain("Claim withdrawn");
        // Back as the Main song, playable, in the Playlist.
        const songs = await getProfileSongs(bandCircle() as any, FAN);
        expect(songs.featured[0].id).toBe(HIDDEN);
        expect(await getSongStreamUrl(FAN, HIDDEN)).toContain("/api/peerify/audio?t=");
        expect(JSON.stringify(await getPlaylistForOwner(FAN))).toContain(HIDDEN);
        expect(await getHiddenSongsAction()).toEqual([]);
    });
});

describe("10. Nothing reads the tracks collection around the filter", () => {
    // Reads of tracks outside these files could skip NOT_HIDDEN. Deletion and erasure read it directly
    // on purpose (they must find hidden songs); scripts aren't app code.
    const ALLOWED = new Set([
        "lib/data/db.ts",
        "lib/data/track.ts",
        "lib/data/track-favorites.ts",
        "lib/data/track-takedown.ts",
        "lib/data/circle.ts", // deleteCircleTracksAndAudio (via leftover-cleanup's planCircleSongs)
        "lib/data/leftover-cleanup.ts",
        "lib/data/account-erasure.ts",
        "lib/data/audio-deletion.ts", // must see hidden songs: never removes a file one of them uses
    ]);
    const SRC = join(process.cwd(), "src");
    const files = (dir: string): string[] =>
        readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
            const path = join(dir, e.name);
            if (e.isDirectory()) return files(path);
            return /\.(ts|tsx)$/.test(e.name) && !/\.test\.(ts|tsx)$/.test(e.name) ? [path] : [];
        });
    const READS =
        /\bTracks\s*\.\s*(find|findOne|aggregate|distinct|countDocuments|watch)\b|collection\(\s*["'`]tracks["'`]\s*\)|store\(\s*["'`]tracks["'`]\s*\)/;

    test("only the allowed files read it", () => {
        const offenders = files(SRC)
            .filter((f) => READS.test(readFileSync(f, "utf8")))
            .map((f) => relative(SRC, f))
            .filter((f) => !ALLOWED.has(f));
        expect(offenders).toEqual([]);
    });

    test("the scan catches the forms it looks for", () => {
        expect(READS.test("await Tracks.find({})")).toBe(true);
        expect(READS.test('db.collection("tracks").findOne')).toBe(true);
        expect(READS.test("Tracks.updateOne({})")).toBe(false);
    });
});

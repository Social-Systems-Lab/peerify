// Run: IS_BUILD=true bun test "src/app/circles/[handle]/playlist/playlist-leaks.test.ts"
// The Playlist (item 73, Tim 2026-12-11). A person's favourited songs, on their own personal profile,
// for that person only: not signed-out visitors, strangers, followers, accepted connections, crew
// members of the artist, the artist, or platform admins. It must not leak through any other route
// (the profile's other pages, previews, search, Favorites, the likers list, the artist's own Music
// tab, notifications). Songs that are deleted, or whose artist circle is deleted, unpublished or no
// longer open to the person, drop out and can't be played from it.
// Every value only the owner may see carries "CANARY". The database is in-memory fakes; the session
// is stubbed; permissions are the real isAuthorized.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

process.env.CIRCLES_JWT_SECRET = "test-only-secret-for-playlist-leaks-0123456789";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
// Audio files in the private bucket: every key exists unless listed here.
const missingAudioKeys = new Set<string>();
const realStorage = await import("@/lib/data/storage");
mock.module("@/lib/data/storage", () => ({
    ...realStorage,
    statPrivateObject: async (key: string) => {
        if (missingAudioKeys.has(key)) throw new Error("NotFound");
        return { size: 1024, contentType: "audio/mpeg" };
    },
}));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    notFound: () => {
        throw new Error("NOT_FOUND");
    },
    redirect: (to: string) => {
        throw new Error(`REDIRECT ${to}`);
    },
}));

const { default: PlaylistPage } = await import("./page");
const { default: CircleLayout } = await import("../layout");
const { default: CircleHomePage } = await import("../home/page");
const { POST: accessPost } = await import("@/app/api/access/route");
const { GET: bookmarksGet } = await import("@/app/api/bookmarks/route");
const { GET: searchGet } = await import("@/app/api/circles/search/route");
const { getPersonalProfilePreviewAction } = await import("@/components/modules/home/actions");
const { getReactionsAction } = await import("@/components/modules/feeds/actions");
const { default: MusicModule } = await import("@/components/modules/music/Music");
const { getPublicCircleForViewer } = await import("@/lib/data/public-circle-for-viewer");
const { getCircleByHandle } = await import("@/lib/data/circle");
const { getUserPrivate } = await import("@/lib/data/user");
const { getPlaylistForOwner, PLAYLIST_LIMIT } = await import("@/lib/data/track-favorites");
const { setTrackFavoriteAction, getPlaylistStreamUrlAction, getMyPlaylistStatusAction } = await import(
    "@/components/modules/music/favorite-actions"
);
const { canSeePlaylistTab, isPlaylistOwner } = await import("@/lib/peerify/playlist-access");

const OWNER = "did:test:canary-owner";
const STRANGER = "did:test:stranger";
const FOLLOWER = "did:test:follower";
const CONNECTION = "did:test:connection";
const CREW = "did:test:artist-crew-member";
const SUPERADMIN = "did:test:superadmin";
const ARTIST_ADMIN = "did:test:artist-admin";

const PROFILE_ID = "651000000000000000000001";
const ARTIST_ID = "651000000000000000000002";
const OTHER_ARTIST_ID = "651000000000000000000003";
const SONG = "6510000000000000000000a1";
const OTHER_SONG = "6510000000000000000000a2";

const SONG_TITLE = "CANARY PLAYLIST SONG";
// Public (an artist anyone can find), so not a canary: only the song title and its id are.
const ARTIST_NAME = "Playlist Test Artist";
const MODULES = ["home", "feed", "followers", "communities", "settings", "events"];
const ARTIST_MODULES = ["home", "feed", "music", "followers", "settings"];
const ARTIST_META = { peerify: { managedIdentity: true, identityType: "artist" } };

const user = (did: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":").pop(),
    name: did,
    circleType: "user",
    publishStatus: "published",
    verificationStatus: "verified",
    ...extra,
});
const artist = (id: string, name: string, handle: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(id),
    did: `did:test:circle-${handle}`,
    handle,
    name,
    circleType: "circle",
    publishStatus: "published",
    enabledModules: ARTIST_MODULES,
    createdBy: ARTIST_ADMIN,
    metadata: ARTIST_META,
    ...extra,
});
const track = (id: string, circleId: string, title: string, createdAt = new Date("2026-12-01")) => ({
    _id: new ObjectId(id),
    artistProfileId: circleId,
    title,
    durationSec: 201,
    previewKey: `audio/${circleId}/${id}/preview.mp3`,
    originalKey: `audio/${circleId}/${id}/original.mp3`,
    createdAt,
    createdBy: ARTIST_ADMIN,
    commentCount: 0,
});
const edge = (fromDid: string, toDid: string, connectStatus: string, isFollowing = false) => ({
    _id: new ObjectId(),
    fromDid,
    toDid,
    connectStatus,
    isFollowing,
});
const favorite = (userDid: string, trackId: string, createdAt: Date) => ({
    _id: new ObjectId(),
    contentType: "track",
    contentId: trackId,
    userDid,
    reactionType: "favorite",
    count: 1,
    createdAt,
});

const circleDoc = (id: string) => fakeDb.col("Circles").docs.find((c) => String(c._id) === id)!;

beforeEach(() => {
    sessionDid = undefined;
    fakeDb.reset({
        Circles: [
            user(OWNER, {
                _id: new ObjectId(PROFILE_ID),
                handle: "canary-owner",
                name: "Canary Owner",
                enabledModules: MODULES,
                searchable: true,
            }),
            user(STRANGER),
            user(FOLLOWER),
            user(CONNECTION),
            user(CREW),
            user(SUPERADMIN, { isAdmin: true }),
            user(ARTIST_ADMIN),
            artist(ARTIST_ID, ARTIST_NAME, "playlist-test-artist"),
            artist(OTHER_ARTIST_ID, "Other Artist", "other-artist"),
        ],
        Members: [
            { _id: new ObjectId(), userDid: OWNER, circleId: PROFILE_ID, userGroups: ["admins", "moderators", "members"] },
            { _id: new ObjectId(), userDid: FOLLOWER, circleId: PROFILE_ID, userGroups: ["members"] },
            { _id: new ObjectId(), userDid: ARTIST_ADMIN, circleId: ARTIST_ID, userGroups: ["admins", "members"] },
            { _id: new ObjectId(), userDid: CREW, circleId: ARTIST_ID, userGroups: ["members"] },
            { _id: new ObjectId(), userDid: ARTIST_ADMIN, circleId: OTHER_ARTIST_ID, userGroups: ["admins", "members"] },
        ],
        UserRelationships: [
            edge(CONNECTION, OWNER, "accepted"),
            edge(OWNER, CONNECTION, "accepted"),
            edge(FOLLOWER, OWNER, "none", true),
        ],
        Tracks: [track(SONG, ARTIST_ID, SONG_TITLE), track(OTHER_SONG, OTHER_ARTIST_ID, "Other Song")],
        Reactions: [
            favorite(OWNER, SONG, new Date("2026-12-10")),
            favorite(OWNER, OTHER_SONG, new Date("2026-12-09")),
        ],
    });
});

// Everyone who is not the owner. The connection and the superadmin get the full profile elsewhere,
// so they matter most here.
const NON_OWNERS = [
    ["signed out", undefined],
    ["a signed-in stranger", STRANGER],
    ["a follower", FOLLOWER],
    ["an accepted connection", CONNECTION],
    ["a crew member of the artist", CREW],
    ["a platform admin", SUPERADMIN],
    ["the artist's admin", ARTIST_ADMIN],
] as const;
const SIGNED_IN_NON_OWNERS = NON_OWNERS.filter(([, did]) => !!did);

const payloadOf = (node: unknown): string => JSON.stringify(node) ?? "";
const expectNoCanary = (payload: string) => {
    expect(payload).not.toContain("CANARY PLAYLIST");
    expect(payload).not.toContain(SONG);
    expect(payload).not.toContain('"favorite"');
    expect(payload).not.toContain("hasFavoriteTracks");
};
const errorOf = async (run: () => Promise<unknown>): Promise<string> => {
    try {
        await run();
        return "no error";
    } catch (error) {
        return error instanceof Error ? error.message : String(error);
    }
};
const renderPlaylist = () => PlaylistPage({ params: Promise.resolve({ handle: "canary-owner" }) });
const ask = async (circleHandle: string, moduleHandle: string) => {
    const response = await accessPost(
        new Request("http://test/api/access", { method: "POST", body: JSON.stringify({ circleHandle, moduleHandle }) }),
    );
    return { status: response.status, body: await response.json() };
};
const withRuntime = async <T>(run: () => Promise<T>): Promise<T> => {
    const previous = process.env.IS_BUILD;
    process.env.IS_BUILD = "false"; // the pages render nothing during a build
    try {
        return await run();
    } finally {
        process.env.IS_BUILD = previous;
    }
};

describe("only the owner gets the Playlist page", () => {
    test("the owner: their songs, newest favourite first, with the artist and no stream URL", async () => {
        sessionDid = OWNER;
        const tree = (await withRuntime(renderPlaylist)) as any;
        expect(tree.props.items).toEqual([
            {
                trackId: SONG,
                title: SONG_TITLE,
                durationSec: 201,
                artistName: ARTIST_NAME,
                artistHandle: "playlist-test-artist",
                canShare: true, // published, managed artist identity, Music on (Share song, 2026-12-15)
            },
            {
                trackId: OTHER_SONG,
                title: "Other Song",
                durationSec: 201,
                artistName: "Other Artist",
                artistHandle: "other-artist",
                canShare: true,
            },
        ]);
        expect(payloadOf(tree)).not.toContain("/api/peerify/audio");
    });

    for (const [who, did] of NON_OWNERS) {
        test(`${who}: not found`, async () => {
            sessionDid = did;
            expect(await errorOf(() => withRuntime(renderPlaylist))).toBe("NOT_FOUND");
        });
    }

    test("a band's or artist's own Playlist URL: not found, even for its admin", async () => {
        sessionDid = ARTIST_ADMIN;
        expect(
            await errorOf(() =>
                withRuntime(() => PlaylistPage({ params: Promise.resolve({ handle: "playlist-test-artist" }) })),
            ),
        ).toBe("NOT_FOUND");
    });
});

describe("/api/access for the playlist route", () => {
    test("the owner: authorized", async () => {
        sessionDid = OWNER;
        expect((await ask("canary-owner", "playlist")).body).toEqual({ authenticated: true, authorized: true });
    });

    test("signed out: sign in, as on every other tab (says nothing about the Playlist)", async () => {
        expect((await ask("canary-owner", "playlist")).body).toEqual({ authenticated: false, authorized: false });
    });

    for (const [who, did] of SIGNED_IN_NON_OWNERS) {
        test(`${who}: not found`, async () => {
            sessionDid = did;
            const { status, body } = await ask("canary-owner", "playlist");
            expect(status).toBe(404);
            expect(body).toEqual({ notFound: true, notFoundType: "module" });
        });

        test(`${who}: still not found when "playlist" was put into enabledModules by hand`, async () => {
            circleDoc(PROFILE_ID).enabledModules = [...MODULES, "playlist"];
            circleDoc(PROFILE_ID).accessRules = { playlist: { view: ["everyone"] } };
            sessionDid = did;
            expect((await ask("canary-owner", "playlist")).status).toBe(404);
        });
    }

    test("an artist circle's playlist route: not found, for its admin and signed out", async () => {
        sessionDid = ARTIST_ADMIN;
        expect((await ask("playlist-test-artist", "playlist")).status).toBe(404);
        sessionDid = undefined;
        expect((await ask("playlist-test-artist", "playlist")).status).toBe(404);
    });
});

describe("the Playlist tab", () => {
    const profile = { circleType: "user" as const, did: OWNER };
    const has = { did: OWNER, hasFavoriteTracks: true };

    test("shown to the owner once they have a favourite", () => {
        expect(canSeePlaylistTab(profile, { did: OWNER }, has)).toBe(true);
    });

    test("not shown to the owner with no favourite, or with a flag from another account", () => {
        expect(canSeePlaylistTab(profile, { did: OWNER }, { did: OWNER, hasFavoriteTracks: false })).toBe(false);
        expect(canSeePlaylistTab(profile, { did: OWNER }, { did: STRANGER, hasFavoriteTracks: true })).toBe(false);
        expect(canSeePlaylistTab(profile, { did: OWNER }, undefined)).toBe(false);
    });

    for (const [who, did] of NON_OWNERS) {
        test(`${who}: never shown`, () => {
            expect(canSeePlaylistTab(profile, did ? { did } : undefined, did ? { did, hasFavoriteTracks: true } : undefined)).toBe(false);
        });
    }

    test("never on a band or venue circle, even for its creator", () => {
        expect(isPlaylistOwner({ circleType: "circle", did: ARTIST_ADMIN }, ARTIST_ADMIN)).toBe(false);
    });

    test("the status action answers for the session's own account only", async () => {
        sessionDid = STRANGER;
        expect(await getMyPlaylistStatusAction()).toEqual({ did: STRANGER, hasFavoriteTracks: false });
        sessionDid = OWNER;
        expect(await getMyPlaylistStatusAction()).toEqual({ did: OWNER, hasFavoriteTracks: true });
        sessionDid = undefined;
        expect(await getMyPlaylistStatusAction()).toBeNull();
    });
});

describe("playing from the Playlist uses the session only", () => {
    test("the owner gets a signed stream URL for their song", async () => {
        sessionDid = OWNER;
        const result = await getPlaylistStreamUrlAction(SONG);
        expect(result.success).toBe(true);
        expect(result.success && result.streamUrl.startsWith("/api/peerify/audio?t=")).toBe(true);
    });

    for (const [who, did] of NON_OWNERS) {
        test(`${who}: no stream URL from the owner's Playlist (they haven't favourited it)`, async () => {
            sessionDid = did;
            expect((await getPlaylistStreamUrlAction(SONG)).success).toBe(false);
        });
    }

    test("wrong value types (a direct call): refused", async () => {
        sessionDid = OWNER;
        expect((await getPlaylistStreamUrlAction({ $ne: null } as any)).success).toBe(false);
    });

    test("the song's audio file is missing from the bucket: no stream URL, a clear message", async () => {
        sessionDid = OWNER;
        const key = `audio/${ARTIST_ID}/${SONG}/preview.mp3`;
        missingAudioKeys.add(key);
        try {
            const result = await getPlaylistStreamUrlAction(SONG);
            expect(result).toEqual({
                success: false,
                unavailable: true,
                message: "This song isn't available right now.",
            });
        } finally {
            missingAudioKeys.delete(key);
        }
        expect((await getPlaylistStreamUrlAction(SONG)).success).toBe(true);
    });
});

describe("nothing reaches anyone through other routes", () => {
    test("the profile document and the owner's private user record carry no favourites", async () => {
        const doc = await getCircleByHandle("canary-owner");
        expectNoCanary(payloadOf(doc));
        expectNoCanary(payloadOf(await getUserPrivate(OWNER)));
    });

    for (const [who, did] of [...NON_OWNERS, ["the owner", OWNER] as const]) {
        test(`${who}: the profile layout, Home page, preview and shaped circle carry nothing`, async () => {
            sessionDid = did;
            const layout = await withRuntime(() =>
                CircleLayout({
                    params: Promise.resolve({ handle: "canary-owner" }),
                    children: { type: "div", props: {} } as any,
                }),
            );
            expectNoCanary(payloadOf(layout));
            expectNoCanary(payloadOf(await CircleHomePage({ params: Promise.resolve({ handle: "canary-owner" }) })));
            expectNoCanary(payloadOf(await getPersonalProfilePreviewAction(OWNER)));
            const full = await getCircleByHandle("canary-owner");
            expectNoCanary(payloadOf(await getPublicCircleForViewer(full, did)));
        });

        test(`${who}: search, Favorites and the likers list carry nothing`, async () => {
            sessionDid = did;
            const search = await searchGet(new Request("http://test/api/circles/search?q=canary") as any);
            expectNoCanary(payloadOf(await search.json()));
            const bookmarks = await bookmarksGet();
            expectNoCanary(payloadOf(await bookmarks.json()));
            const likers = await getReactionsAction(SONG, "track" as any);
            expect(likers.success).toBe(false);
            expectNoCanary(payloadOf(likers));
        });
    }

    test("another person's private record never says anything about the owner's favourites", async () => {
        expect(payloadOf(await getUserPrivate(STRANGER))).not.toContain(OWNER);
    });

    test("the artist's own Music tab: no favourite count and nobody's name, for its admin", async () => {
        sessionDid = ARTIST_ADMIN;
        const full = await getCircleByHandle("playlist-test-artist");
        const tree = await MusicModule({ circle: full });
        const payload = payloadOf(tree);
        expect(payload).not.toContain(OWNER);
        expect(payload).not.toContain("canary-owner");
        expect(payload).not.toContain('"isFavorite":true');
        expect(payload).not.toContain('"canFavorite":true');
    });

    test("a crew member of the artist sees only their own (empty) star state, nothing of the owner's", async () => {
        sessionDid = CREW;
        const full = await getCircleByHandle("playlist-test-artist");
        const payload = payloadOf(await MusicModule({ circle: full }));
        expect(payload).toContain('"canFavorite":true');
        expect(payload).not.toContain('"isFavorite":true');
        expect(payload).not.toContain(OWNER);
    });

    test("favouriting and unfavouriting create no notification", async () => {
        sessionDid = CONNECTION;
        await setTrackFavoriteAction(SONG, true);
        await setTrackFavoriteAction(SONG, false);
        sessionDid = OWNER;
        await setTrackFavoriteAction(SONG, false);
        await setTrackFavoriteAction(SONG, true);
        expect(fakeDb.col("Notifications").docs).toEqual([]);
    });
});

describe("songs that can't be played drop out of the Playlist and can't be started from it", () => {
    const expectGone = async () => {
        sessionDid = OWNER;
        const items = await getPlaylistForOwner(OWNER);
        expect(items.map((item) => item.trackId)).toEqual([OTHER_SONG]);
        expect((await getPlaylistStreamUrlAction(SONG)).success).toBe(false);
        // The other song is unaffected.
        expect((await getPlaylistStreamUrlAction(OTHER_SONG)).success).toBe(true);
    };

    test("the song is deleted", async () => {
        fakeDb.col("Tracks").docs.splice(
            fakeDb.col("Tracks").docs.findIndex((t) => String(t._id) === SONG),
            1,
        );
        await expectGone();
    });

    test("the artist circle is deleted", async () => {
        fakeDb.col("Circles").docs.splice(
            fakeDb.col("Circles").docs.findIndex((c) => String(c._id) === ARTIST_ID),
            1,
        );
        await expectGone();
    });

    test("the artist circle is unpublished (back to draft)", async () => {
        circleDoc(ARTIST_ID).publishStatus = "draft";
        await expectGone();
    });

    test("unpublished, even when the owner is an admin of that artist circle", async () => {
        circleDoc(ARTIST_ID).publishStatus = "draft";
        fakeDb.col("Members").docs.push({ _id: new ObjectId(), userDid: OWNER, circleId: ARTIST_ID, userGroups: ["admins"] });
        await expectGone();
    });

    test("the artist's Music module is switched off", async () => {
        circleDoc(ARTIST_ID).enabledModules = ["home", "feed", "followers", "settings"];
        await expectGone();
    });

    test("music.view no longer includes the owner", async () => {
        circleDoc(ARTIST_ID).accessRules = { music: { view: ["admins", "members"] } };
        await expectGone();
    });

    test("back again once the circle is published again", async () => {
        circleDoc(ARTIST_ID).publishStatus = "draft";
        await expectGone();
        circleDoc(ARTIST_ID).publishStatus = "published";
        expect((await getPlaylistForOwner(OWNER)).map((item) => item.trackId)).toEqual([SONG, OTHER_SONG]);
    });
});

describe("the list itself", () => {
    test(`at most ${PLAYLIST_LIMIT} songs, newest favourite first`, async () => {
        const many = Array.from({ length: PLAYLIST_LIMIT + 5 }, (_, i) => {
            const id = new ObjectId().toString();
            return { id, created: new Date(Date.UTC(2026, 10, 1, 0, i)) };
        });
        for (const { id, created } of many) {
            fakeDb.col("Tracks").docs.push(track(id, ARTIST_ID, `Song ${id}`));
            fakeDb.col("Reactions").docs.push(favorite(OWNER, id, created));
        }
        const items = await getPlaylistForOwner(OWNER);
        expect(items.length).toBe(PLAYLIST_LIMIT);
        expect(items[0].trackId).toBe(SONG); // 2026-12-10, the newest
        expect(items[1].trackId).toBe(OTHER_SONG);
        expect(items[2].trackId).toBe(many[many.length - 1].id);
    });

    test("only the owner's own favourites, never someone else's", async () => {
        fakeDb.col("Reactions").docs.push(favorite(STRANGER, SONG, new Date()));
        expect((await getPlaylistForOwner(STRANGER)).map((item) => item.trackId)).toEqual([SONG]);
        fakeDb.col("Reactions").docs.splice(0, 2); // the owner's two
        expect(await getPlaylistForOwner(OWNER)).toEqual([]);
    });
});

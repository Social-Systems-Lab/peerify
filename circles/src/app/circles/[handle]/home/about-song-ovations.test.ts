// Run: IS_BUILD=true bun test "src/app/circles/[handle]/home/about-song-ovations.test.ts"
// Item 72 (Tim, 2026-12-14): the About page's Featured songs use the Music tab's compact rows, and the
// artist's admins see each song's ovation count there, as on the Music tab. The count is never sent to
// anyone else: the page asks for it only after the Music tab's own check (music.manage). The test walks
// what the page hands to the client (AboutPage's props). In-memory DB; session and permissions stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const ARTIST_ID = "64fa000000000000000000a1";
const ADMIN = "did:test:artist-admin";
const FAN = "did:test:fan";

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async (did: string | undefined, _circleId: string, feature: { handle: string; module: string }) => {
        const key = `${feature.module}.${feature.handle}`;
        if (did === ADMIN) return true;
        return ["music.view", "music.comment", "music.react"].includes(key);
    },
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realCircle = await import("@/lib/data/circle");
mock.module("@/lib/data/circle", () => ({
    ...realCircle,
    getCircleByHandle: async (handle: string) => fakeDb.col("Circles").docs.find((c) => c.handle === handle) ?? null,
}));
// What the page asked getProfileSongs for; a song that carries a count only when one was asked for.
const calls: { ovationCounts?: boolean; featuredOnly?: boolean }[] = [];
mock.module("@/lib/data/profile-songs", () => ({
    getProfileSongs: async (_circle: unknown, _viewer: unknown, options: { ovationCounts?: boolean } = {}) => {
        calls.push(options);
        const song = {
            id: "t1",
            title: "Song",
            streamUrl: "/x",
            commentCount: 0,
            canFavorite: false,
            isFavorite: false,
        };
        return {
            featured: [options.ovationCounts ? { ...song, ovationCount: 7 } : song],
            more: [],
            songCount: 1,
        };
    },
}));
mock.module("@/components/modules/home/AboutPage", () => ({
    default: Object.assign(() => null, { displayName: "AboutPage" }),
}));

const { default: CircleHomePage } = await import("./page");

beforeEach(() => {
    calls.length = 0;
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(ARTIST_ID),
                did: "did:test:band",
                handle: "band",
                name: "Band",
                circleType: "circle",
                isPublic: true,
                publishStatus: "published",
                metadata: { peerify: { managedIdentity: true, identityType: "band", artistProfile: {} } },
            },
        ],
    });
});

const aboutProps = async () => {
    const element = (await CircleHomePage({ params: Promise.resolve({ handle: "band" }) })) as any;
    expect(element.type.displayName).toBe("AboutPage");
    return element.props;
};

describe("ovation counts on the About page's Featured songs", () => {
    test("the artist's admin: asked for and sent", async () => {
        sessionDid = ADMIN;
        const props = await aboutProps();
        expect(calls).toEqual([{ featuredOnly: true, ovationCounts: true }]);
        expect(props.featuredTracks[0].ovationCount).toBe(7);
    });

    for (const [who, did] of [
        ["a signed-in fan", FAN],
        ["a signed-out visitor", undefined],
    ] as const) {
        test(`${who}: never asked for, never sent`, async () => {
            sessionDid = did;
            const props = await aboutProps();
            expect(calls).toEqual([{ featuredOnly: true, ovationCounts: false }]);
            expect(JSON.stringify(props.featuredTracks)).not.toContain("ovationCount");
        });
    }
});

// Tim, 2026-12-15: the "Main" tag on the About page's first Featured song is for the artist's admins
// (settings.edit_about, who choose it on the Music tab). Fans and signed-out visitors: no tag.
describe("the Main tag on the About page", () => {
    test("the artist's admin: shown", async () => {
        sessionDid = ADMIN;
        expect((await aboutProps()).showMainTag).toBe(true);
    });

    for (const [who, did] of [
        ["a signed-in fan", FAN],
        ["a signed-out visitor", undefined],
    ] as const) {
        test(`${who}: not shown`, async () => {
            sessionDid = did;
            expect((await aboutProps()).showMainTag).toBe(false);
        });
    }
});

// Run: IS_BUILD=true bun test "src/app/circles/[handle]/music/song-preview.test.ts"
// Share song (2026-12-15): a shared song's link preview. /circles/<artist>/music?track=<id> for a song
// of a published, public artist profile gives "<song> · <artist>", "Listen on Peerify" and the
// artist's profile picture, and nothing else. A draft, a made-up id, another artist's song, a profile
// whose Music tab is closed or no track at all: the page adds nothing, so the circle layout's usual
// tags apply (a draft's show only the site name). In-memory DB.

import { describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
const realCircle = await import("@/lib/data/circle");
mock.module("@/lib/data/circle", () => ({
    ...realCircle,
    getCircleByHandle: async (handle: string) => fakeDb.col("Circles").docs.find((c) => c.handle === handle) ?? null,
}));

const { generateMetadata } = await import("./page");
const { generateMetadata: layoutMetadata } = await import("../layout");
const { appConfig } = await import("@/config/app");

const BAND = "64fa000000000000000000b1";
const OTHER = "64fa000000000000000000b2";
const SONG = "64fa000000000000000000a1";
const OTHER_SONG = "64fa000000000000000000a2";
const SITE = appConfig.publicUrl.replace(/\/+$/, "");

const artist = (_id: string, handle: string, name: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(_id),
    did: `did:test:${handle}`,
    handle,
    name,
    circleType: "circle",
    publishStatus: "published",
    description: "CANARY DESCRIPTION",
    enabledModules: ["home", "music"],
    picture: { url: `/storage/${_id}/picture.jpeg` },
    metadata: { peerify: { managedIdentity: true, identityType: "band", artistProfile: {} } },
    ...extra,
});
const song = (_id: string, artistProfileId: string, title: string) => ({
    _id: new ObjectId(_id),
    artistProfileId,
    title,
    createdAt: new Date(),
    originalKey: "audio/CANARY-KEY/original.mp3",
    previewKey: "audio/CANARY-KEY/preview.mp3",
    commentCount: 42,
    createdBy: "did:test:CANARY-UPLOADER",
});
const seed = (band: Record<string, unknown> = {}) =>
    fakeDb.reset({
        Circles: [artist(BAND, "the-band", "The Band", band), artist(OTHER, "other-band", "Other Band")],
        Tracks: [song(SONG, BAND, "Gravity"), song(OTHER_SONG, OTHER, "Not Theirs")],
    });

const metadataFor = async (query: Record<string, string>, handle = "the-band") =>
    (await generateMetadata({
        params: Promise.resolve({ handle }),
        searchParams: Promise.resolve(query),
    })) as any;

const withRuntime = async <T>(run: () => Promise<T>) => {
    const previous = process.env.IS_BUILD;
    process.env.IS_BUILD = "false";
    try {
        return await run();
    } finally {
        process.env.IS_BUILD = previous;
    }
};

describe("a shared song's link preview", () => {
    test("a public song: '<song> · <artist>', 'Listen on Peerify', the artist's picture, the song link", async () => {
        seed();
        const meta = await withRuntime(() => metadataFor({ track: SONG }));
        expect(meta).toEqual({
            title: "Gravity · The Band",
            description: "Listen on Peerify",
            openGraph: {
                title: "Gravity · The Band",
                description: "Listen on Peerify",
                url: `${SITE}/circles/the-band/music?track=${SONG}`,
                siteName: "Peerify",
                type: "music.song",
                images: [{ url: `${SITE}/storage/${BAND}/picture.jpeg` }],
            },
            twitter: {
                card: "summary",
                title: "Gravity · The Band",
                description: "Listen on Peerify",
                images: [{ url: `${SITE}/storage/${BAND}/picture.jpeg` }],
            },
        });
    });

    test("it reveals nothing else: no counts, keys, uploader, did or description", async () => {
        seed();
        const text = JSON.stringify(await withRuntime(() => metadataFor({ track: SONG })));
        for (const secret of ["42", "CANARY", "did:test", "audio/"]) expect(text).not.toContain(secret);
    });

    test("a song link with a comment too: the same song preview", async () => {
        seed();
        const meta = await withRuntime(() => metadataFor({ track: SONG, comment: "64fa0000000000000000c0c0" }));
        expect(meta.title).toBe("Gravity · The Band");
    });

    const normal = [
        ["a draft profile", () => seed({ publishStatus: "draft" }), { track: SONG }],
        ["a pending profile", () => seed({ publishStatus: "pending" }), { track: SONG }],
        ["a profile with its Music tab off", () => seed({ enabledModules: ["home"] }), { track: SONG }],
        [
            "a circle that isn't a managed artist",
            () => seed({ metadata: { peerify: { intent: "artist" } } }),
            { track: SONG },
        ],
        ["a made-up id", () => seed(), { track: "64fa00000000000000000fff" }],
        ["not an id at all", () => seed(), { track: "../../etc" }],
        ["another artist's song", () => seed(), { track: OTHER_SONG }],
        ["no track", () => seed(), {}],
    ] as const;

    for (const [what, setup, query] of normal) {
        test(`${what}: nothing from the page, the usual tags apply`, async () => {
            setup();
            const meta = await withRuntime(() => metadataFor(query as Record<string, string>));
            expect(meta).toEqual({});
        });
    }

    test("for a draft, the usual tags show the site name only (the layout's)", async () => {
        seed({ publishStatus: "draft" });
        const layout = (await layoutMetadata({ params: Promise.resolve({ handle: "the-band" }) } as any)) as any;
        expect(layout.title).toBe("Peerify");
        expect(JSON.stringify(layout)).not.toContain("The Band");
        expect(JSON.stringify(layout)).not.toContain("Gravity");
    });

    test("an unknown artist: nothing", async () => {
        seed();
        expect(await withRuntime(() => metadataFor({ track: SONG }, "nobody"))).toEqual({});
    });
});

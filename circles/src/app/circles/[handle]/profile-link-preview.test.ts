// Run: IS_BUILD=true bun test "src/app/circles/[handle]/profile-link-preview.test.ts"
// An artist profile's link preview (Tim, 19 December 2026, the same way as Share a song). A link to a
// published artist profile (/circles/<handle>, which goes on to a tab such as /home; every tab gets
// the circle layout's tags) unfurls in WhatsApp and the like with the artist's name, profile picture
// and "Listen on Peerify". Before: no picture and the whole bio. Drafts (site name only), personal
// profiles (name only) and venues (as before) don't get it. In-memory DB.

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

const { generateMetadata } = await import("./layout");
const { appConfig } = await import("@/config/app");
const { getArtistProfilePreview, toAbsoluteUrl } = await import("@/lib/peerify/profile-preview");

const SITE = appConfig.publicUrl.replace(/\/+$/, "");
const BAND = "64fa000000000000000000c1";

const circle = (handle: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did: `did:test:${handle}`,
    handle,
    name: "The Band",
    circleType: "circle",
    publishStatus: "published",
    description: "CANARY BIO that goes on and on",
    enabledModules: ["home", "music"],
    picture: { url: `/storage/${BAND}/picture.jpeg` },
    metadata: { peerify: { managedIdentity: true, identityType: "band", artistProfile: {} } },
    ...extra,
});

const metadataFor = async (doc: Record<string, unknown>) => {
    fakeDb.reset({ Circles: [doc] });
    const previous = process.env.IS_BUILD;
    process.env.IS_BUILD = "false";
    try {
        return (await generateMetadata({
            params: Promise.resolve({ handle: doc.handle as string }),
            children: null,
        } as any)) as any;
    } finally {
        process.env.IS_BUILD = previous;
    }
};

describe("a published artist profile", () => {
    test("name, profile picture and 'Listen on Peerify' in the preview tags", async () => {
        const meta = await metadataFor(circle("the-band"));
        expect(meta.openGraph).toEqual({
            title: "The Band",
            description: "Listen on Peerify",
            url: `${SITE}/circles/the-band`,
            siteName: "Peerify",
            type: "profile",
            images: [{ url: `${SITE}/storage/${BAND}/picture.jpeg` }],
        });
        expect(meta.twitter).toEqual({
            card: "summary",
            title: "The Band",
            description: "Listen on Peerify",
            images: [{ url: `${SITE}/storage/${BAND}/picture.jpeg` }],
        });
        // The bio stays out of the preview, but is still the page's description for search engines.
        expect(JSON.stringify(meta.openGraph)).not.toContain("CANARY");
        expect(meta.description).toBe("CANARY BIO that goes on and on");
        expect(meta.title).toBe("The Band");
    });

    test("an artist, a DJ and a producer too", async () => {
        for (const identityType of ["artist", "dj", "producer"]) {
            const meta = await metadataFor(
                circle(`x-${identityType}`, { metadata: { peerify: { managedIdentity: true, identityType } } }),
            );
            expect(meta.openGraph.description).toBe("Listen on Peerify");
            expect(meta.openGraph.images.length).toBe(1);
        }
    });

    test("no picture of its own: the default picture for its type (a PNG)", async () => {
        const meta = await metadataFor(circle("no-pic", { picture: undefined }));
        expect(meta.openGraph.images[0].url).toBe(`${SITE}/peerify/default-band-avatar.png`);
    });

    test("an SVG picture is left out (link previews don't show SVGs)", () => {
        const preview = getArtistProfilePreview(circle("svg", { picture: { url: "/images/custom.svg" } }) as any);
        expect(preview?.images).toBeUndefined();
        expect(preview?.description).toBe("Listen on Peerify");
    });

    test("an absolute picture URL is kept as it is", () => {
        expect(toAbsoluteUrl("https://cdn.test/p.jpg")).toBe("https://cdn.test/p.jpg");
        expect(toAbsoluteUrl("/storage/x.png", "https://peerify.one/")).toBe("https://peerify.one/storage/x.png");
    });
});

describe("no artist preview", () => {
    test("a draft: the site name only, no name, picture or bio", async () => {
        const meta = await metadataFor(circle("draft-band", { publishStatus: "draft" }));
        expect(meta.title).toBe("Peerify");
        expect(meta.openGraph).toBeUndefined();
        expect(JSON.stringify(meta)).not.toContain("The Band");
        expect(JSON.stringify(meta)).not.toContain("picture.jpeg");
    });

    test("pending verification: the same as a draft", async () => {
        const meta = await metadataFor(circle("pending-band", { publishStatus: "pending_verification" }));
        expect(meta.title).toBe("Peerify");
        expect(JSON.stringify(meta)).not.toContain("picture.jpeg");
    });

    test("a personal profile: the name only, no picture, never indexed", async () => {
        const meta = await metadataFor(
            circle("person", { circleType: "user", name: "A Person", metadata: undefined, enabledModules: ["home"] }),
        );
        expect(meta.title).toBe("A Person");
        expect(JSON.stringify(meta)).not.toContain("picture.jpeg");
        expect(JSON.stringify(meta)).not.toContain("Listen on Peerify");
        expect(meta.robots).toEqual({ index: false, follow: false });
    });

    test("a venue: its usual tags, unchanged", async () => {
        const meta = await metadataFor(
            circle("hall", {
                name: "The Hall",
                metadata: { peerify: { managedIdentity: true, identityType: "venue" } },
            }),
        );
        expect(meta.openGraph.description).toBe("CANARY BIO that goes on and on");
        expect(meta.openGraph.images).toBeUndefined();
    });

    test("a plain community circle: unchanged", async () => {
        const meta = await metadataFor(circle("club", { name: "The Club", metadata: undefined }));
        expect(meta.openGraph.images).toBeUndefined();
        expect(meta.openGraph.description).toBe("CANARY BIO that goes on and on");
    });
});

// Run: IS_BUILD=true bun test src/app/artist-links-save.test.tsx
// Artist links (Tim, 2026-12-06), end to end:
// - Settings › About (saveAbout) refuses a save with a link that fails the https host check, naming
//   it, and changes nothing; passing links are stored in checked form, Facebook and Instagram too.
// - The Settings form ("Music and social links") shows the error under a stored value that fails.
// - The profile's Band Info card shows only links that pass, with Facebook and Instagram icons.
// The database is in-memory fakes; the session and permission checks are stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { renderToStaticMarkup } from "react-dom/server";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const OWNER = "did:test:owner";
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => OWNER,
    isAuthorized: async (did: string | undefined) => did === OWNER,
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    useRouter: () => ({ push: () => undefined, refresh: () => undefined, replace: () => undefined }),
    usePathname: () => "/circles/artist-1/settings/about",
    useSearchParams: () => new URLSearchParams(),
}));
// As in act-format-save.test.ts: stores what the action hands it, minus undefined fields.
const realCircle = await import("@/lib/data/circle");
mock.module("@/lib/data/circle", () => ({
    ...realCircle,
    updateCircle: async (update: Record<string, unknown>) => {
        const { _id, ...rest } = update;
        const set = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
        await fakeDb.col("Circles").updateOne({ _id: new ObjectId(String(_id)) }, { $set: set });
        return update;
    },
}));

const { saveAbout } = await import("./circles/[handle]/settings/about/actions");
const { normalizePeerifyArtistProfile } = await import("@/lib/peerify/artist-profile");
const { ARTIST_LINK_RULES } = await import("@/lib/peerify/artist-links");
const { AboutSettingsForm } = await import("@/components/forms/circle-settings/about-settings-form");
const { default: AboutPage } = await import("@/components/modules/home/AboutPage");

const ARTIST_ID = "aaaaaaaaaaaaaaaaaaaaaab1";
const artistCircle = (musicLinks: Record<string, string> = {}) => ({
    _id: new ObjectId(ARTIST_ID),
    did: "did:test:artist-1",
    handle: "artist-1",
    name: "Artist One",
    circleType: "circle",
    publishStatus: "published",
    createdBy: OWNER,
    metadata: { peerify: { managedIdentity: true, identityType: "band", artistProfile: { musicLinks } } },
});
const stored = async () => (await fakeDb.col("Circles").findOne({ _id: new ObjectId(ARTIST_ID) })) as any;
const save = (musicLinks: Record<string, string>) =>
    saveAbout({
        _id: ARTIST_ID,
        name: "Artist One",
        handle: "artist-1",
        peerifyArtistProfile: normalizePeerifyArtistProfile({ musicLinks }),
    } as any);

const OLD_LINKS = { spotify: "https://open.spotify.com/artist/old" };

describe("saveAbout and artist links", () => {
    beforeEach(() => {
        fakeDb.reset({ Circles: [artistCircle(OLD_LINKS)] });
    });

    test("Facebook and Instagram are stored, in checked form", async () => {
        const result = await save({
            facebook: "facebook.com/yourpage",
            instagram: "https://www.instagram.com/yourname",
            website: "https://yourband.example",
        });
        expect(result.success).toBe(true);
        expect((await stored()).metadata.peerify.artistProfile.musicLinks).toEqual({
            facebook: "https://facebook.com/yourpage",
            instagram: "https://www.instagram.com/yourname",
            website: "https://yourband.example/",
        });
    });

    test("a failing link is refused, named, and nothing changes", async () => {
        for (const [key, url] of [
            ["facebook", "http://facebook.com/yourpage"],
            ["instagram", "https://instagr.am/yourname"],
            ["youtube", "https://fb.com/abc"],
            ["website", "http://yourband.example"],
            ["spotify", "https://example.com/spotify"],
        ] as const) {
            // A passing link alongside (another key), so a refusal is about the failing one only.
            const other: Record<string, string> =
                key === "instagram"
                    ? { facebook: "https://facebook.com/ok" }
                    : { instagram: "https://instagram.com/ok" };
            const result = await save({ ...other, [key]: url });
            expect(result.success).toBe(false);
            expect(result.message).toContain(ARTIST_LINK_RULES[key].error);
            expect((await stored()).metadata.peerify.artistProfile.musicLinks).toEqual(OLD_LINKS);
        }
    });
});

describe("the Settings form", () => {
    const render = (musicLinks: Record<string, string>) =>
        renderToStaticMarkup(<AboutSettingsForm circle={JSON.parse(JSON.stringify(artistCircle(musicLinks)))} />);

    test('"Music and social links", with Facebook and Instagram fields', () => {
        const html = render({});
        expect(html).toContain("Music and social links");
        expect(html).not.toContain("Music Links");
        expect(html).toContain("Facebook");
        expect(html).toContain("Instagram");
        expect(html).toContain(ARTIST_LINK_RULES.facebook.placeholder);
        expect(html).toContain(ARTIST_LINK_RULES.instagram.placeholder);
    });

    test("a stored value that fails shows its error; passing ones show none", () => {
        const html = render({ facebook: "http://facebook.com/old", spotify: "https://open.spotify.com/artist/ok" });
        expect(html).toContain(ARTIST_LINK_RULES.facebook.error);
        expect(html).not.toContain(ARTIST_LINK_RULES.spotify.error);
        expect(html).toContain("http://facebook.com/old");
    });
});

describe("the profile's Band Info card", () => {
    const render = (musicLinks: Record<string, string>) =>
        renderToStaticMarkup(<AboutPage circle={JSON.parse(JSON.stringify(artistCircle(musicLinks)))} />);

    test("Facebook and Instagram icons link to the checked addresses", () => {
        const html = render({ facebook: "https://facebook.com/yourpage", instagram: "https://instagram.com/yourname" });
        expect(html).toContain('href="https://facebook.com/yourpage"');
        expect(html).toContain('aria-label="Facebook"');
        expect(html).toContain('href="https://instagram.com/yourname"');
        expect(html).toContain('aria-label="Instagram"');
    });

    test("a stored link that fails is not shown", () => {
        const html = render({
            facebook: "http://facebook.com/old",
            youtube: "https://fb.com/abc",
            soundcloud: "https://on.soundcloud.com/ok",
            website: "http://yourband.example",
            spotify: "https://open.spotify.com/artist/ok",
        });
        expect(html).not.toContain("facebook.com/old");
        expect(html).not.toContain("fb.com");
        expect(html).toContain('href="https://on.soundcloud.com/ok"');
        expect(html).not.toContain("yourband.example");
        expect(html).toContain('href="https://open.spotify.com/artist/ok"');
    });
});

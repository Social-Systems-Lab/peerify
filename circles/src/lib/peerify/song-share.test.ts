// Run: IS_BUILD=true bun test src/lib/peerify/song-share.test.ts
// Share a song (2026-12-15): the link, the title, which songs may be shared, and the share menu with
// its copy fallback.

import { describe, expect, test } from "bun:test";
import { getSongShareTitle, getSongShareUrl, isSongShareable, shareSong } from "./song-share";

const TRACK = "6520000000000000000000a1";

describe("the link", () => {
    test("<site>/circles/<handle>/music?track=<id>, nothing else", () => {
        expect(getSongShareUrl("tim-solo", TRACK, "https://peerify.one")).toBe(
            `https://peerify.one/circles/tim-solo/music?track=${TRACK}`,
        );
        expect(getSongShareUrl("tim-solo", TRACK, "https://staging.peerify.one/")).toBe(
            `https://staging.peerify.one/circles/tim-solo/music?track=${TRACK}`,
        );
    });

    test("no sharer, no tracking: only the track parameter", () => {
        const url = new URL(getSongShareUrl("tim-solo", TRACK, "https://peerify.one"));
        expect([...url.searchParams.keys()]).toEqual(["track"]);
    });

    test("an odd handle is encoded", () => {
        expect(getSongShareUrl("a b", TRACK, "https://peerify.one")).toBe(
            `https://peerify.one/circles/a%20b/music?track=${TRACK}`,
        );
    });

    test("the title: <song> · <artist>", () => {
        expect(getSongShareTitle("Gravity", "Tim Solo")).toBe("Gravity · Tim Solo");
    });
});

describe("which songs may be shared", () => {
    const artist = (extra: Record<string, unknown> = {}) =>
        ({
            handle: "band",
            name: "Band",
            publishStatus: "published",
            enabledModules: ["home", "music"],
            metadata: { peerify: { managedIdentity: true, identityType: "band" } },
            ...extra,
        }) as any;

    test("a published artist profile whose Music tab is open", () => {
        expect(isSongShareable(artist())).toBe(true);
        expect(isSongShareable(artist({ publishStatus: undefined }))).toBe(true); // older: published
    });

    test("never a draft or pending profile", () => {
        expect(isSongShareable(artist({ publishStatus: "draft" }))).toBe(false);
        expect(isSongShareable(artist({ publishStatus: "pending" }))).toBe(false);
    });

    test("not when the Music tab is off, nor a venue, nor a circle that isn't a managed artist", () => {
        expect(isSongShareable(artist({ enabledModules: ["home"] }))).toBe(false);
        expect(
            isSongShareable(artist({ metadata: { peerify: { managedIdentity: true, identityType: "venue" } } })),
        ).toBe(false);
        expect(isSongShareable(artist({ metadata: { peerify: { intent: "artist" } } }))).toBe(false);
        expect(isSongShareable(artist({ handle: undefined }))).toBe(false);
        expect(isSongShareable(null)).toBe(false);
    });
});

describe("share or copy", () => {
    const data = { title: "Gravity · Tim Solo", url: `https://peerify.one/circles/tim-solo/music?track=${TRACK}` };
    const named = (name: string) => Object.assign(new Error(name), { name });

    test("the share menu where there is one, with the title and the link", async () => {
        const shared: unknown[] = [];
        const copied: string[] = [];
        const nav = {
            share: async (d: unknown) => void shared.push(d),
            clipboard: { writeText: async (t: string) => void copied.push(t) },
        };
        expect(await shareSong(data, nav)).toBe("shared");
        expect(shared).toEqual([{ title: data.title, url: data.url }]);
        expect(copied).toEqual([]);
    });

    test("closed by the person: cancelled, nothing copied", async () => {
        const copied: string[] = [];
        const nav = {
            share: async () => {
                throw named("AbortError");
            },
            clipboard: { writeText: async (t: string) => void copied.push(t) },
        };
        expect(await shareSong(data, nav)).toBe("cancelled");
        expect(copied).toEqual([]);
    });

    test("no share menu (most desktops): the link is copied", async () => {
        const copied: string[] = [];
        expect(await shareSong(data, { clipboard: { writeText: async (t) => void copied.push(t) } })).toBe("copied");
        expect(copied).toEqual([data.url]);
    });

    test("a share menu that fails for another reason: copied instead", async () => {
        const copied: string[] = [];
        const nav = {
            share: async () => {
                throw named("NotAllowedError");
            },
            clipboard: { writeText: async (t: string) => void copied.push(t) },
        };
        expect(await shareSong(data, nav)).toBe("copied");
        expect(copied).toEqual([data.url]);
    });

    test("nothing works: failed", async () => {
        expect(await shareSong(data, {})).toBe("failed");
        expect(
            await shareSong(data, {
                clipboard: {
                    writeText: async () => {
                        throw named("NotAllowedError");
                    },
                },
            }),
        ).toBe("failed");
    });
});

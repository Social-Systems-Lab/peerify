// Run: IS_BUILD=true bun test src/components/modules/music/music-tab.test.tsx
// Item 72 (2026-12-14): the Music tab. Two sections: Featured (Main first, marked "Main") and More
// songs, grouped by album (newest album first, upload order inside, "Other songs" last; no headings
// when no song has an album). Upload, Edit, Delete and "Choose featured songs" only for the artist's
// admins (settings.edit_about, as the server actions check): not for moderators or fans (Tim's answer
// 10). Compact rows for every song, and song-comment links open the right song (Tim, 2026-12-14).
// Renders the real server component on an in-memory DB; session, permissions, signing stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ObjectId } from "mongodb";
import { readFileSync } from "fs";
import { join } from "path";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const ARTIST = "aaaaaaaaaaaaaaaaaaaaaaa1";
const ADMIN = "did:test:admin";
const MODERATOR = "did:test:moderator";
const FAN = "did:test:fan";
let viewer: string | undefined;

const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => viewer,
    isAuthorized: async (did: string, _circleId: string, feature: { handle: string; module: string }) => {
        const key = `${feature.module}.${feature.handle}`;
        if (did === ADMIN) return true;
        if (did === MODERATOR) return ["music.view", "music.upload", "music.comment", "music.react"].includes(key);
        return ["music.view", "music.comment", "music.react"].includes(key);
    },
}));
const realUser = await import("@/lib/data/user");
mock.module("@/lib/data/user", () => ({ ...realUser, getUserPrivate: async (did: string) => ({ did }) }));
const realAudio = await import("@/lib/audio/audio-token");
mock.module("@/lib/audio/audio-token", () => ({ ...realAudio, signAudioToken: async () => "signed" }));
const realFavorites = await import("@/lib/data/track-favorites");
mock.module("@/lib/data/track-favorites", () => ({
    ...realFavorites,
    getTrackFavoriteState: async () => ({ canFavorite: false, favoriteIds: [] }),
}));
const realNotifications = await import("@/lib/data/notifications");
mock.module("@/lib/data/notifications", () => ({ ...realNotifications, getUnreadSongCommentCounts: async () => ({}) }));

const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({ ...realNavigation, useRouter: () => ({ refresh: () => undefined }) }));

const { default: MusicModule } = await import("./Music");

type SongSeed = { title: string; day: number; album?: string };
const ids = new Map<string, string>();
const seed = (songs: SongSeed[], circleFields: Record<string, unknown> = {}) => {
    ids.clear();
    fakeDb.reset({
        Circles: [{ _id: new ObjectId(ARTIST), handle: "artist", name: "Artist", ...circleFields }],
        Tracks: songs.map((s) => {
            const _id = new ObjectId();
            ids.set(s.title, String(_id));
            return {
                _id,
                artistProfileId: ARTIST,
                title: s.title,
                ...(s.album ? { album: s.album } : {}),
                createdAt: new Date(Date.UTC(2026, 9, s.day)),
                previewKey: "p",
                originalKey: "o",
                commentCount: 0,
            };
        }),
    });
};
const render = async (link: { openTrackId?: string; openCommentId?: string } = {}) =>
    renderToStaticMarkup(
        await MusicModule({ circle: { _id: ARTIST, handle: "artist", name: "Artist" } as any, ...link }),
    );
// The titles in the order they appear, from a list of candidates.
const order = (html: string, titles: string[]) =>
    titles.filter((t) => html.includes(`>${t}<`)).sort((a, b) => html.indexOf(`>${a}<`) - html.indexOf(`>${b}<`));

beforeEach(() => {
    viewer = FAN;
});

describe("an artist from before item 72", () => {
    test("3 songs, one featured: Featured only, in the old order, that one marked Main; no More songs", async () => {
        seed([
            { title: "One", day: 1 },
            { title: "Two", day: 2 },
            { title: "Three", day: 3 },
        ]);
        fakeDb.col("Circles").docs[0].featuredTrackId = ids.get("One");
        const html = await render();
        expect(html).toContain(">Featured<");
        expect(html).not.toContain("More songs");
        expect(order(html, ["One", "Two", "Three"])).toEqual(["One", "Three", "Two"]);
        expect(html).not.toContain(">Main<"); // a fan: no tag (2026-12-15)
        viewer = ADMIN;
        const adminHtml = await render();
        expect(adminHtml.match(/>Main</g)).toHaveLength(1);
        expect(adminHtml.indexOf(">Main<")).toBeGreaterThan(adminHtml.indexOf(">One<"));
        expect(adminHtml.indexOf(">Main<") < adminHtml.indexOf(">Three<")).toBe(true);
    });
});

describe("more songs and albums", () => {
    const songs: SongSeed[] = [
        { title: "Old 1", day: 1 },
        { title: "Old 2", day: 2 },
        { title: "Old 3", day: 3 },
        { title: "EP song A", day: 4, album: "First EP" },
        { title: "Single X", day: 5 },
        { title: "LP song A", day: 6, album: "The Album" },
        { title: "EP song B", day: 7, album: "First EP" },
        { title: "LP song B", day: 8, album: "The Album" },
    ];

    test("More songs grouped: newest album first, upload order inside, Other songs last", async () => {
        seed(songs);
        const html = await render();
        expect(html.indexOf(">Featured<") < html.indexOf(">More songs<")).toBe(true);
        expect(
            order(
                html,
                songs.map((s) => s.title),
            ),
        ).toEqual(["Old 3", "Old 2", "Old 1", "LP song A", "LP song B", "EP song A", "EP song B", "Single X"]);
        const headings = order(html, ["The Album", "First EP", "Other songs"]);
        expect(headings).toEqual(["The Album", "First EP", "Other songs"]);
        expect(html.indexOf(">The Album<") < html.indexOf(">LP song A<")).toBe(true);
        expect(html.indexOf(">Other songs<") < html.indexOf(">Single X<")).toBe(true);
    });

    test("no album anywhere: More songs newest first, without sub-headings", async () => {
        seed(songs.map(({ title, day }) => ({ title, day })));
        const html = await render();
        expect(html).toContain(">More songs<");
        expect(html).not.toContain("Other songs");
        expect(order(html, ["Single X", "EP song A", "LP song B"])).toEqual(["LP song B", "Single X", "EP song A"]);
    });

    test("the artist's own choice shows: chosen Featured songs, chosen Main first", async () => {
        seed(songs);
        Object.assign(fakeDb.col("Circles").docs[0], {
            featuredTrackIds: [ids.get("Single X"), ids.get("LP song B")],
            featuredTrackId: ids.get("Single X"),
        });
        const html = await render();
        const featuredPart = html.slice(html.indexOf(">Featured<"), html.indexOf(">More songs<"));
        expect(
            order(
                featuredPart,
                songs.map((s) => s.title),
            ),
        ).toEqual(["Single X", "LP song B"]);
        expect(html).not.toContain(">Main<");
        viewer = ADMIN;
        expect((await render()).match(/>Main</g)).toHaveLength(1);
    });

    // Tim, 2026-12-15: the "Main" tag is for the artist's admins (who choose it). Fans, moderators and
    // signed-out visitors see the same order, Main first, with no tag.
    test("the Main tag: the artist's admins only; the same order for everyone", async () => {
        seed(songs);
        Object.assign(fakeDb.col("Circles").docs[0], {
            featuredTrackIds: [ids.get("Single X"), ids.get("LP song B")],
            featuredTrackId: ids.get("LP song B"),
        });
        const titles = songs.map((s) => s.title);
        viewer = ADMIN;
        const adminHtml = await render();
        expect(adminHtml.match(/>Main</g)).toHaveLength(1);
        const mainRow = adminHtml.slice(adminHtml.lastIndexOf("<li", adminHtml.indexOf(">Main<")));
        expect(mainRow.slice(0, mainRow.indexOf("</li>"))).toContain(">LP song B<");
        // (Signed out: this test circle isn't a public artist profile, so no songs at all; the tag is
        // never shown without a signed-in admin, see canEditMusic.)
        for (const who of [FAN, MODERATOR]) {
            viewer = who;
            const html = await render();
            expect(`${who}: ${html.includes(">Main<")}`).toBe(`${who}: false`);
            expect(order(html, titles)).toEqual(order(adminHtml, titles));
            expect(order(html, titles)[0]).toBe("LP song B");
        }
    });

    test("every song is on the page exactly once (a comment link finds it in either section)", async () => {
        seed(songs);
        const html = await render();
        for (const s of songs) expect(html.split(`>${s.title}<`)).toHaveLength(2);
    });
});

describe("who sees the editing buttons", () => {
    // Edit and Delete are in each row's ⋯ menu ("Song options: <title>"), rendered when it opens.
    const controls = ["Choose featured songs", "Upload song", "Song options: "];

    test("the artist's admin sees Upload, the ⋯ menu (Edit, Delete) and Choose featured songs, and N of 12", async () => {
        viewer = ADMIN;
        seed([
            { title: "One", day: 1 },
            { title: "Two", day: 2 },
        ]);
        const html = await render();
        for (const c of controls) expect(html).toContain(c);
        expect(html).toContain("2 of 12 songs used");
    });

    for (const [who, did] of [
        ["a moderator", MODERATOR],
        ["a fan", FAN],
    ] as const) {
        test(`${who} sees none of them`, async () => {
            viewer = did;
            seed([
                { title: "One", day: 1 },
                { title: "Two", day: 2 },
            ]);
            const html = await render();
            for (const c of controls) expect(html).not.toContain(c);
            expect(html).not.toContain("songs used");
        });
    }

    test("at 12 songs the admin sees the limit instead of the upload form", async () => {
        viewer = ADMIN;
        seed(Array.from({ length: 12 }, (_, i) => ({ title: `S${i}`, day: i + 1 })));
        const html = await render();
        expect(html).toContain("reached the limit of 12 songs");
        expect(html).not.toContain("Upload song");
    });
});

// Tim, 2026-12-14: every song is a compact row (play, title, duration, comments, clap, star), not a
// large player card.
describe("compact rows", () => {
    test("each song: a 40px play button, a comment count and a clap; no browser player on show", async () => {
        seed([
            { title: "One", day: 1 },
            { title: "Two", day: 2 },
            { title: "Three", day: 3 },
            { title: "Four", day: 4 },
        ]);
        const html = await render();
        for (const t of ["One", "Two", "Three", "Four"]) {
            expect(html).toContain(`aria-label="Play ${t}"`);
            expect(html).toContain(`aria-label="Comments on ${t}: 0"`);
        }
        expect(html.split('aria-label="Give an ovation"')).toHaveLength(5);
        expect(html).not.toContain("<audio controls");
        expect(html).not.toContain(" controls=");
        const play = /<button[^>]*aria-label="Play One"[^>]*>/.exec(html)![0];
        expect(play).toContain("h-10 w-10");
    });

    test("ovation counts only for the artist's admin", async () => {
        seed([{ title: "One", day: 1 }]);
        viewer = ADMIN;
        expect(await render()).toContain("ovations");
        viewer = FAN;
        expect(await render()).not.toContain("ovation<");
        expect(await render()).not.toContain("0 ovations");
    });
});

// A notification link (/circles/<artist>/music?track=<id>&comment=<id>) opens that song's comments with
// the comment in view, and brings the song into view, in either section. A song link alone
// (?track=<id>, e.g. a shared song; 2026-12-15) only brings it into view and highlights it.
describe("a song-comment link", () => {
    const songs: SongSeed[] = [
        { title: "Old 1", day: 1 },
        { title: "Old 2", day: 2 },
        { title: "Old 3", day: 3 },
        { title: "Later", day: 4, album: "An EP" },
    ];
    const COMMENT = "bbbbbbbbbbbbbbbbbbbbbbb1";
    const rowOf = (html: string, id: string) => {
        const start = html.indexOf(`<li id="song-${id}"`);
        expect(start).toBeGreaterThan(-1);
        return html.slice(start, html.indexOf(">", start) + 1);
    };

    for (const [where, title] of [
        ["More songs", "Later"],
        ["Featured", "Old 2"],
    ] as const) {
        test(`a song under ${where}: its row opens its comments, with that comment, and only that row`, async () => {
            seed(songs);
            const id = ids.get(title)!;
            const html = await render({ openTrackId: id, openCommentId: COMMENT });
            const row = rowOf(html, id);
            expect(row).toContain('data-comments-open="true"');
            expect(row).toContain(`data-highlight-comment="${COMMENT}"`);
            expect(html.split('data-comments-open="true"')).toHaveLength(2);
            expect(html.split("data-highlight-comment=")).toHaveLength(2);
        });
    }

    test("a song link without a comment (a shared song): that row highlighted, no comments open", async () => {
        seed(songs);
        const id = ids.get("Later")!;
        const html = await render({ openTrackId: id });
        expect(rowOf(html, id)).toContain('data-highlighted="true"');
        expect(html.split('data-highlighted="true"')).toHaveLength(2);
        expect(html).not.toContain("data-comments-open");
        expect(html).not.toContain("data-highlight-comment");
    });

    test("a link with a comment opens the comments and doesn't also highlight", async () => {
        seed(songs);
        const id = ids.get("Later")!;
        const html = await render({ openTrackId: id, openCommentId: COMMENT });
        expect(html).not.toContain("data-highlighted");
    });

    test("the highlighted row scrolls into view and stays until the visitor does something", () => {
        const source = readFileSync(join(process.cwd(), "src/components/modules/music/track-row.tsx"), "utf8");
        const effect = source.slice(source.indexOf("if (!highlight) return;"));
        expect(effect.slice(0, 300)).toContain("rowRef.current?.scrollIntoView");
        expect(effect.slice(0, 700)).toContain("window.addEventListener(type, end, { capture: true, passive: true })");
        expect(effect.slice(0, 700)).not.toContain("setTimeout");
        // In use: song-highlight.test.tsx.
    });

    test("no link: no comments open", async () => {
        seed(songs);
        const html = await render();
        expect(html).not.toContain("data-comments-open");
        expect(html).not.toContain("data-highlighted");
        for (const s of songs) rowOf(html, ids.get(s.title)!);
    });

    test("a link to a song that isn't this artist's: nothing opens", async () => {
        seed(songs);
        const html = await render({ openTrackId: "cccccccccccccccccccccccc", openCommentId: COMMENT });
        expect(html).not.toContain("data-comments-open");
    });

    test("the row scrolls into view when its comments open from a link", () => {
        const source = readFileSync(join(process.cwd(), "src/components/modules/music/track-row.tsx"), "utf8");
        const effect = source.slice(source.indexOf("if (!openComments) return;"));
        expect(effect.slice(0, 200)).toContain("setShowComments(true)");
        expect(effect.slice(0, 200)).toContain("rowRef.current?.scrollIntoView");
        expect(source).toContain("id={songRowId(trackId)}");
    });
});

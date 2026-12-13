// Run: IS_BUILD=true bun test src/components/modules/music/track-row-unread.test.tsx
// The unread comment badge on a song on the artist's Music tab (2026-12-13): "2 new" next to the
// comment count when the admin has unread comments on it; nothing for fans (Music.tsx passes no count).

import { describe, expect, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const { TrackRow } = await import("./track-row");

const circle = { _id: "64c500000000000000000001", handle: "the-artist", name: "The Artist" } as any;
const render = (unreadCommentCount?: number) =>
    renderToStaticMarkup(
        <TrackRow
            trackId="64c5000000000000000000a1"
            title="Song"
            streamUrl="/api/peerify/audio?t=x"
            initialCommentCount={5}
            unreadCommentCount={unreadCommentCount}
            circle={circle}
            user={null}
            canManage={false}
        />,
    );

describe("unread comments on a song", () => {
    test("an admin with unread comments sees how many", () => {
        const html = render(2);
        expect(html).toContain("2 new");
        expect(html).toContain("unread comments");
    });

    test("one unread comment", () => {
        expect(render(1)).toContain("unread comment<");
    });

    test("none unread: no badge", () => {
        expect(render(0)).not.toContain(" new");
    });

    test("fans (no count passed): no badge", () => {
        expect(render(undefined)).not.toContain(" new");
    });
});

// Run: IS_BUILD=true bun test src/lib/utils/song-comment-link.test.ts
// The link from the bell to a song's comments with one comment in view (2026-12-13), and how the
// Music page reads it back: only ids pass, anything else is ignored.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import { getSongCommentPath, readSongCommentTarget } from "./song-comment-link";

const TRACK = "64c4000000000000000000a1";
const COMMENT = "64c4000000000000000000c1";

describe("song comment links", () => {
    test("built from the artist's handle, the song and the comment", () => {
        expect(getSongCommentPath("the-artist", TRACK, COMMENT)).toBe(
            `/circles/the-artist/music?track=${TRACK}&comment=${COMMENT}`,
        );
        expect(getSongCommentPath("the-artist", TRACK)).toBe(`/circles/the-artist/music?track=${TRACK}`);
    });

    test("read back: ids only", () => {
        expect(readSongCommentTarget({ track: TRACK, comment: COMMENT })).toEqual({
            trackId: TRACK,
            commentId: COMMENT,
        });
        expect(readSongCommentTarget({ track: TRACK, comment: "<script>" })).toEqual({
            trackId: TRACK,
            commentId: undefined,
        });
        expect(readSongCommentTarget({ comment: COMMENT })).toEqual({});
        expect(readSongCommentTarget({ track: [TRACK, TRACK] })).toEqual({});
        expect(readSongCommentTarget({ track: "x".repeat(24) })).toEqual({});
        expect(readSongCommentTarget(undefined)).toEqual({});
    });

    test("the bell links both new notifications this way", () => {
        const source = readFileSync(join(process.cwd(), "src/components/layout/notifications.tsx"), "utf8");
        const start = source.indexOf(
            'case "track_comment_artist_reply":\n                case "track_comment_artist_reaction":',
        );
        expect(start).toBeGreaterThan(-1);
        expect(source.slice(start, start + 400)).toContain("getSongCommentPath(notification.circle.handle");
    });
});

// Run: IS_BUILD=true bun test src/lib/utils/acting-identity-post-as.test.ts
// Composers send exactly the identity they show (2026-12-14). Noticeboard, discussions and global
// Create used to send the circle being posted *into* as postAsCircleId, and Community/Crew always
// sent the page's circle: acting as a band on another circle's Noticeboard showed the band and posted
// as the person; acting as yourself on your band's Community showed you and posted as the band.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import type { Circle, UserPrivate } from "@/models/models";
import { postAsCircleIdFor } from "./acting-identity";

const user = { _id: "me", did: "did:test:me" } as unknown as UserPrivate;
const band = { _id: "band" } as unknown as Circle;

describe("postAsCircleIdFor", () => {
    test("acting as yourself, or no acting identity: nothing sent (the server posts as you)", () => {
        expect(postAsCircleIdFor(user, user as unknown as Circle)).toBeUndefined();
        expect(postAsCircleIdFor(user, undefined)).toBeUndefined();
        expect(postAsCircleIdFor(undefined, band)).toBeUndefined();
    });

    test("acting as a band: the band's id", () => {
        expect(postAsCircleIdFor(user, band)).toBe("band");
    });
});

describe("every post composer uses it, never the target circle", () => {
    const composers = [
        "src/components/global-create/create-post-dialog.tsx",
        "src/components/global-create/feed-post-dialog.tsx",
        "src/components/modules/discussions/discussion-form.tsx",
        "src/components/modules/community/community-composer.tsx",
        "src/components/modules/crew/crew-composer.tsx",
    ];
    for (const file of composers) {
        test(file, () => {
            const code = readFileSync(join(process.cwd(), file), "utf8");
            const sends = [...code.matchAll(/append\("postAsCircleId",\s*([^)]+)\)/g)].map((m) => m[1].trim());
            expect(sends).toEqual(["postAsCircleId"]);
            expect(code).toContain("postAsCircleIdFor(");
        });
    }

    test("PostForm and DiscussionForm show the acting identity as the author, not the target circle", () => {
        for (const file of [
            "src/components/modules/feeds/post-form.tsx",
            "src/components/modules/discussions/discussion-form.tsx",
        ]) {
            const code = readFileSync(join(process.cwd(), file), "utf8");
            expect(code).toContain("const author = initialPost?.author ?? actingIdentity ?? user;");
            expect(code).not.toContain("name={(selectedCircle || user)?.name}");
        }
    });

    test("comments, likes and song comments already send the shown identity", () => {
        for (const file of [
            "src/components/modules/feeds/post-list.tsx",
            "src/components/modules/feeds/CommentSection.tsx",
            "src/components/modules/discussions/discussion-list.tsx",
            "src/components/modules/music/song-comments-panel.tsx",
        ]) {
            const code = readFileSync(join(process.cwd(), file), "utf8");
            expect(code).toContain("const postingAsCircle = useActingIdentity();");
            expect(
                /(createCommentAction|createTrackCommentAction|likeContentAction)\([^)]*\b(circle|post\.circle|track)\?*\._id\)/.test(
                    code,
                ),
            ).toBe(false);
        }
    });
});

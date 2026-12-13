// Run: IS_BUILD=true bun test src/components/modules/music/song-comments-panel.test.tsx
// Your own song comment (2026-12-13): the ⋯ menu has Edit and Delete, Delete asks first, and the
// question says when the artist's reply and reactions go with it. The menu's layer is checked in
// src/components/ui/dropdown-layer.test.ts; who may edit or delete in song-comment-actions.test.ts.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";

const { deleteConfirmText } = await import("./song-comments-panel");
const source = readFileSync(join(process.cwd(), "src/components/modules/music/song-comments-panel.tsx"), "utf8");

const comment = { _id: "c1", content: "hi", author: { name: "Akro Batim" } } as any;

describe("deleting asks first", () => {
    test("your own comment", () => {
        expect(deleteConfirmText(comment, true)).toBe("Delete your comment?");
    });

    test("an artist admin removing a fan's comment sees whose it is", () => {
        expect(deleteConfirmText(comment, false)).toBe("Delete Akro Batim's comment?");
    });

    test("says when the artist's reply goes too", () => {
        const answered = { ...comment, artistReply: { content: "thanks", createdAt: new Date() } };
        expect(deleteConfirmText(answered, true)).toContain(
            "The artist's reply and reactions on it will be deleted too.",
        );
    });

    test("and when only reactions go", () => {
        expect(deleteConfirmText({ ...comment, artistReactions: ["heart"] }, true)).toContain("deleted too");
        expect(deleteConfirmText({ ...comment, artistReactions: [] }, true)).toBe("Delete your comment?");
    });

    test("nothing is deleted unless the question is confirmed", () => {
        const handler = source.slice(source.indexOf("const handleDelete"), source.indexOf("const handleEditKeyDown"));
        expect(handler).toContain("if (!window.confirm(deleteConfirmText(comment, isAuthor))) return;");
        expect(handler.indexOf("window.confirm") < handler.indexOf("deleteTrackCommentAction")).toBe(true);
    });
});

describe("the menu on your own comment", () => {
    test("is there for the commenter (or the artist's admins) and has Edit for the commenter, Delete for both", () => {
        expect(source).toContain("{(isAuthor || canModerate) && !isEditing && (");
        expect(/\{isAuthor && \(\s*<DropdownMenuItem[\s\S]*?<span>Edit<\/span>/.test(source)).toBe(true);
        expect(source).toContain("<span>Delete</span>");
    });

    test("the ⋯ stays visible while its menu is open", () => {
        expect(source).toContain("<DropdownMenu\n                        open={menuOpen}");
        expect(/menuOpen\s*\?\s*""\s*:\s*"\[@media\(hover:hover\)\]:opacity-0/.test(source)).toBe(true);
    });

    test("the edit box has Save and Cancel buttons (phones have no Escape key)", () => {
        expect(source).toContain(">\n                            Save\n");
        expect(source).toContain(">\n                            Cancel\n");
    });
});

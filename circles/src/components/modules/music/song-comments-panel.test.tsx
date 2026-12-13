// Run: IS_BUILD=true bun test src/components/modules/music/song-comments-panel.test.tsx
// Your own song comment (2026-12-13): the ⋯ menu has Edit and Delete, Delete asks first (a Peerify
// confirm dialog, components/ui/confirm-dialog.tsx), and says when the artist's reply and reactions
// go with it. The menu's layer is checked in
// src/components/ui/dropdown-layer.test.ts; who may edit or delete in song-comment-actions.test.ts.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";

const { deleteCommentConfirm } = await import("./song-comments-panel");
const source = readFileSync(join(process.cwd(), "src/components/modules/music/song-comments-panel.tsx"), "utf8");

const comment = { _id: "c1", content: "hi", author: { name: "Akro Batim" } } as any;

describe("deleting asks first, in a Peerify dialog (not the browser's pop-up)", () => {
    test("your own comment", () => {
        expect(deleteCommentConfirm(comment, true)).toEqual({
            title: "Delete your comment?",
            description: "This can't be undone.",
            confirmLabel: "Delete",
        });
    });

    test("an artist admin removing a fan's comment sees whose it is", () => {
        expect(deleteCommentConfirm(comment, false).title).toBe("Delete Akro Batim's comment?");
    });

    test("says when the artist's reply goes too", () => {
        const answered = { ...comment, artistReply: { content: "thanks", createdAt: new Date() } };
        expect(deleteCommentConfirm(answered, true).description).toBe(
            "The artist's reply and reactions on it will be deleted too. This can't be undone.",
        );
    });

    test("and when only reactions go", () => {
        expect(deleteCommentConfirm({ ...comment, artistReactions: ["heart"] }, true).description).toContain(
            "deleted too",
        );
        expect(deleteCommentConfirm({ ...comment, artistReactions: [] }, true).description).toBe(
            "This can't be undone.",
        );
    });

    test("nothing is deleted unless the question is confirmed", () => {
        const handler = source.slice(source.indexOf("const handleDelete"), source.indexOf("const handleEditKeyDown"));
        expect(handler).toContain("if (!(await confirm(deleteCommentConfirm(comment, isAuthor)))) return;");
        expect(handler.indexOf("await confirm(") < handler.indexOf("deleteTrackCommentAction")).toBe(true);
        expect(source).toContain("{confirmDialog}");
        expect(source).not.toContain("window.confirm");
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

describe("the composer says whose voice a new comment goes out in", () => {
    test('"Comment as <selected profile>", the same profile the comment is posted as', () => {
        const composer = source.slice(source.indexOf('data-testid="comment-as"'));
        expect(composer).toContain("Comment as");
        expect(composer.slice(0, 300)).toContain("{(postingAsCircle || user).name}");
        // and that is the profile sent to the server (which checks it again)
        expect(source).toContain("createTrackCommentAction(trackId, content, postingAsCircle?._id)");
    });
});

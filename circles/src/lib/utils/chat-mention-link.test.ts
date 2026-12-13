// Run: IS_BUILD=true bun test src/lib/utils/chat-mention-link.test.ts
// Chat @mentions link by the account's id, not its handle (Tim, 2026-12-13), so a deleted person's
// handle, once someone new takes it, never points old mentions at the new person. Older mentions,
// stored with the handle, keep working. /api/profile-link/<id> is tested in its own route test.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import { chatMentionHref, chatMentionTarget } from "./chat-mention-link";
import { handleSchema } from "@/models/models";

const ID = "64c7000000000000000000a1";

describe("what a new chat mention stores", () => {
    test("the id, not the handle", () => {
        expect(chatMentionTarget({ _id: ID, handle: "akro", did: "did:x" })).toBe(ID);
    });

    test("an ObjectId-like value is stored as its string", () => {
        expect(chatMentionTarget({ _id: { toString: () => ID }, handle: "akro" })).toBe(ID);
    });

    test("the handle only when there is no id (as before)", () => {
        expect(chatMentionTarget({ handle: "akro", did: "did:x" })).toBe("akro");
        expect(chatMentionTarget({ did: "did:x" })).toBeUndefined();
    });
});

describe("the link a chat mention opens", () => {
    test("an id opens the profile through /api/profile-link (its current handle)", () => {
        expect(chatMentionHref(`/circles/${ID}`)).toBe(`/api/profile-link/${ID}`);
    });

    test("older mentions with a handle keep their link", () => {
        expect(chatMentionHref("/circles/akro-batim")).toBe("/circles/akro-batim");
    });

    test("other links are left alone", () => {
        expect(chatMentionHref(`/circles/${ID}/music`)).toBe(`/circles/${ID}/music`);
        expect(chatMentionHref("https://example.test")).toBe("https://example.test");
        expect(chatMentionHref(undefined)).toBeUndefined();
    });

    test("no handle can look like an id (handles are at most 20 characters)", () => {
        expect(handleSchema.safeParse(ID).success).toBe(false);
    });
});

describe("the chat uses it", () => {
    const chat = readFileSync(join(process.cwd(), "src/components/modules/chat/chat-room.tsx"), "utf8");

    test("mention suggestions store the id", () => {
        expect(chat).toContain("const idValue = chatMentionTarget(candidate);");
        expect(chat).not.toContain("candidate?.handle || candidate?.did || candidate?._id");
    });

    test("mention links go through chatMentionHref", () => {
        expect(chat).toContain("href={isChatMentionLinkHref(href) ? chatMentionHref(href) : href}");
    });

    test("typing in the picker doesn't match on the id", () => {
        expect(chat).not.toContain("suggestion.id.toLowerCase().includes(term)");
    });

    test("group members come with their id, so group mentions can use it", () => {
        const actions = readFileSync(join(process.cwd(), "src/components/modules/chat/actions.ts"), "utf8");
        expect(actions).toContain("_id: user._id ? String(user._id) : undefined,");
    });
});

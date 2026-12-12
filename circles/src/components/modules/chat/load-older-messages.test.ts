// Run: IS_BUILD=true bun test src/components/modules/chat/load-older-messages.test.ts
// Signup polish 2 (2026-12-12): "Load older messages" showed in every conversation (e.g. a new
// account's Peerify Announcements) until tapped. fetchRecentMessagesAction now says whether older
// messages exist (hasOlder), and with beforeId returns the batch just before that message (it
// used to fetch the conversation's first 50, skipping the middle). In-memory database; sign-in and
// conversation access are faked, the message queries are real.
import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const ME = "did:test:me";
const CONVERSATION_ID = "64f8000000000000000000c1";
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => ME }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realMongoChat = await import("@/lib/data/mongo-chat");
mock.module("@/lib/data/mongo-chat", () => ({
    ...realMongoChat,
    resolveMongoConversationAccess: async () => ({ ok: true, conversation: { _id: CONVERSATION_ID, type: "group" } }),
}));

const { fetchRecentMessagesAction } = await import("./mongo-actions");

const START = Math.floor(new Date("2026-11-01T00:00:00Z").getTime() / 1000);
// Messages numbered 1..n, oldest first; ids grow with time, like real ones.
const seed = (n: number, extra: Record<string, unknown>[] = []) =>
    fakeDb.reset({
        Circles: [{ _id: new ObjectId(), did: ME, handle: "me", name: "Me", circleType: "user" }],
        ChatMessageDocs: [
            ...Array.from({ length: n }, (_, i) => ({
                _id: ObjectId.createFromTime(START + i * 60),
                conversationId: CONVERSATION_ID,
                senderDid: ME,
                body: `m${i + 1}`,
                createdAt: new Date((START + i * 60) * 1000),
            })),
            ...extra,
        ],
    });

const bodies = (result: { messages?: { content?: any }[] }) =>
    (result.messages || []).map((m: any) => m.content?.body ?? m.body);

describe("Load older messages", () => {
    beforeEach(() => seed(0));

    test("a short conversation (e.g. a new account's announcements) has nothing older", async () => {
        seed(3);
        const result = await fetchRecentMessagesAction(CONVERSATION_ID, 50);
        expect(bodies(result)).toEqual(["m1", "m2", "m3"]);
        expect(result.hasOlder).toBe(false);
    });

    test("exactly one batch: nothing older", async () => {
        seed(50);
        expect((await fetchRecentMessagesAction(CONVERSATION_ID, 50)).hasOlder).toBe(false);
    });

    test("an empty conversation: nothing older", async () => {
        expect((await fetchRecentMessagesAction(CONVERSATION_ID, 50)).hasOlder).toBe(false);
    });

    test("120 messages: newest 50, then 50 before those, then the last 20, with no gap", async () => {
        seed(120);
        const first = await fetchRecentMessagesAction(CONVERSATION_ID, 50);
        expect(bodies(first)[0]).toBe("m71");
        expect(bodies(first).at(-1)).toBe("m120");
        expect(first.hasOlder).toBe(true);

        const second = await fetchRecentMessagesAction(CONVERSATION_ID, 50, first.oldestId);
        expect(bodies(second)[0]).toBe("m21");
        expect(bodies(second).at(-1)).toBe("m70");
        expect(second.hasOlder).toBe(true);

        const third = await fetchRecentMessagesAction(CONVERSATION_ID, 50, second.oldestId);
        expect(bodies(third)[0]).toBe("m1");
        expect(bodies(third).at(-1)).toBe("m20");
        expect(third.hasOlder).toBe(false);
    });

    test("an older thread reply doesn't count as an older message", async () => {
        seed(50, [
            {
                _id: ObjectId.createFromTime(START - 600),
                conversationId: CONVERSATION_ID,
                senderDid: ME,
                body: "old reply in a thread",
                threadId: "t1",
                createdAt: new Date((START - 600) * 1000),
            },
        ]);
        expect((await fetchRecentMessagesAction(CONVERSATION_ID, 50)).hasOlder).toBe(false);
    });
});

// Run: IS_BUILD=true bun test src/components/modules/chat/optimistic-messages.test.ts
// The sender's own copy of a message (Tim's phone test, 2026-12-12): a send that was saved but came
// back as an error showed twice (one red-bordered copy) with the text back in the box, where a second
// tap saved it twice. Now the real message replaces the copy when it arrives, the text never goes
// back in the box (a failed copy offers "Tap to retry"), and iOS putting the sent text back into the
// cleared box (dictation, predictive text) is ignored.

import { describe, expect, test } from "bun:test";
import type { ChatMessage } from "@/models/models";
import {
    createSendLock,
    DICTATION_ECHO_WINDOW_MS,
    isDictationEcho,
    mergeIncomingMessages,
    retrySend,
    sendChatText,
    type RoomMessages,
} from "./optimistic-messages";

const ME = "did:test:me";
const OTHER = "did:test:other";
const ROOM = "room-1";

const msg = (id: string, body: string, createdBy = ME, extra: Partial<ChatMessage> = {}): ChatMessage =>
    ({
        id,
        roomId: ROOM,
        type: "m.room.message",
        content: { msgtype: "m.text", body },
        createdBy,
        createdAt: new Date(1),
        author: { _id: createdBy, name: createdBy } as any,
        reactions: {},
        ...extra,
    }) as ChatMessage;

// A tiny stand-in for the jotai atom: setRoomMessages with a readable state.
const store = (initial: ChatMessage[] = []) => {
    let state: RoomMessages = { [ROOM]: initial };
    const setRoomMessages = (next: RoomMessages | ((prev: RoomMessages) => RoomMessages)) => {
        state = typeof next === "function" ? next(state) : next;
    };
    return { setRoomMessages, list: () => state[ROOM] || [] };
};

const base = (s: ReturnType<typeof store>, send: Parameters<typeof sendChatText>[0]["send"]) => ({
    roomId: ROOM,
    author: { _id: ME, name: "Me" } as any,
    createdBy: ME,
    setRoomMessages: s.setRoomMessages as any,
    send,
});

const deferred = <T,>() => {
    let resolve!: (value: T) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
};

describe("the real message replaces my copy", () => {
    test("a failed copy goes when the saved message arrives: shown once", () => {
        const current = [msg("a", "Hi", OTHER), msg("temp-1", "Hello", ME, { status: "failed" })];
        const merged = mergeIncomingMessages(current, [msg("real-1", "Hello")]);
        expect(merged.map((m) => m.id)).toEqual(["a", "real-1"]);
    });

    test("a pending copy goes too (the check for new messages was faster than the send's answer)", () => {
        const merged = mergeIncomingMessages([msg("temp-1", "Hello", ME, { status: "pending" })], [msg("real-1", "Hello")]);
        expect(merged.map((m) => m.id)).toEqual(["real-1"]);
    });

    test("only my copy with the same text: someone else's message or other text leaves it", () => {
        const current = [msg("temp-1", "Hello", ME, { status: "failed" })];
        expect(mergeIncomingMessages(current, [msg("r", "Hello", OTHER)]).map((m) => m.id)).toEqual(["temp-1", "r"]);
        expect(mergeIncomingMessages(current, [msg("r", "Bye")]).map((m) => m.id)).toEqual(["temp-1", "r"]);
    });

    test("the same text sent twice on purpose: each real message replaces one copy", () => {
        const current = [msg("temp-1", "ok", ME, { status: "pending" }), msg("temp-2", "ok", ME, { status: "pending" })];
        const once = mergeIncomingMessages(current, [msg("real-1", "ok")]);
        expect(once.map((m) => m.id)).toEqual(["temp-2", "real-1"]);
        expect(mergeIncomingMessages(once, [msg("real-2", "ok")]).map((m) => m.id)).toEqual(["real-1", "real-2"]);
    });

    test("messages already there are not added again; nothing new keeps the same list", () => {
        const current = [msg("real-1", "Hello")];
        expect(mergeIncomingMessages(current, [msg("real-1", "Hello")])).toBe(current);
    });
});

describe("sending", () => {
    test("a send that comes back as an error, then the saved message arrives: shown once", async () => {
        const s = store();
        await sendChatText({ ...base(s, async () => { throw new Error("network"); }), text: "Hello", makeId: () => "temp-1" });
        expect(s.list().map((m) => [m.id, m.status])).toEqual([["temp-1", "failed"]]);
        s.setRoomMessages((prev) => ({ ...prev, [ROOM]: mergeIncomingMessages(prev[ROOM], [msg("real-1", "Hello")]) }));
        expect(s.list().map((m) => m.id)).toEqual(["real-1"]);
    });

    test("the saved message arrives before the send's answer: no copy left over", async () => {
        const s = store();
        const answer = deferred<{ success: boolean; eventId?: string }>();
        const sending = sendChatText({ ...base(s, () => answer.promise), text: "Hello", makeId: () => "temp-1" });
        s.setRoomMessages((prev) => ({ ...prev, [ROOM]: mergeIncomingMessages(prev[ROOM], [msg("real-1", "Hello")]) }));
        answer.resolve({ success: true, eventId: "real-1" });
        expect(await sending).toBe("sent");
        expect(s.list().map((m) => m.id)).toEqual(["real-1"]);
    });

    test("a successful send turns the copy into the real message", async () => {
        const s = store();
        const result = await sendChatText({
            ...base(s, async () => ({ success: true, eventId: "real-1" })),
            text: "Hello",
            makeId: () => "temp-1",
        });
        expect(result).toBe("sent");
        expect(s.list().map((m) => [m.id, m.status])).toEqual([["real-1", undefined]]);
    });

    test("a refusal keeps the copy as failed with the reason", async () => {
        const s = store();
        await sendChatText({
            ...base(s, async () => ({ success: false, message: "Not connected" })),
            text: "Hello",
            makeId: () => "temp-1",
        });
        expect(s.list()[0].status).toBe("failed");
        expect(s.list()[0].errorMessage).toBe("Not connected");
    });

    test("Tap to retry: the failed copy goes and the text is sent again, with its reply", async () => {
        const replyTo = { id: "m-0", author: { name: "Other" }, content: { body: "Q" } } as any;
        const s = store([msg("temp-1", "Hello", ME, { status: "failed", replyTo })]);
        const sent: unknown[] = [];
        await retrySend(s.list()[0], {
            ...base(s, async (roomId, text, replyToId) => {
                sent.push([roomId, text, replyToId]);
                return { success: true, eventId: "real-1" };
            }),
            makeId: () => "temp-2",
        });
        expect(sent).toEqual([[ROOM, "Hello", "m-0"]]);
        expect(s.list().map((m) => [m.id, m.status])).toEqual([["real-1", undefined]]);
    });

    test("sending the same text again by hand replaces the earlier failed copy", async () => {
        const s = store([msg("temp-1", "Hello", ME, { status: "failed" })]);
        await sendChatText({ ...base(s, async () => ({ success: true, eventId: "real-1" })), text: "Hello", makeId: () => "temp-2" });
        expect(s.list().map((m) => m.id)).toEqual(["real-1"]);
    });
});

describe("iOS putting the sent text back into the box", () => {
    const sent = { text: "See you at eight tonight", at: 1000 };
    test("the whole text or its last word right after sending: ignored", () => {
        expect(isDictationEcho("See you at eight tonight", sent, 1200)).toBe(true);
        expect(isDictationEcho("tonight", sent, 1200)).toBe(true);
        expect(isDictationEcho("eight tonight ", sent, 1200)).toBe(true);
    });
    test("typing something new, one character, or after the window: kept", () => {
        expect(isDictationEcho("Also", sent, 1200)).toBe(false);
        expect(isDictationEcho("t", sent, 1200)).toBe(false);
        expect(isDictationEcho("tonight", sent, 1000 + DICTATION_ECHO_WINDOW_MS + 1)).toBe(false);
        expect(isDictationEcho("tonight", null, 1200)).toBe(false);
        expect(isDictationEcho("", sent, 1200)).toBe(false);
    });
});

describe("double tap on Send", () => {
    test("a second tap while the first send is running does nothing: saved once", async () => {
        const lock = createSendLock();
        const answer = deferred<void>();
        let sends = 0;
        const tap = () =>
            lock(async () => {
                sends += 1;
                await answer.promise;
                return "sent";
            });
        const first = tap();
        const second = tap();
        expect(await second).toBeUndefined();
        answer.resolve();
        expect(await first).toBe("sent");
        expect(sends).toBe(1);
    });

    test("after the send has finished, the next tap sends again; an error frees the lock too", async () => {
        const lock = createSendLock();
        expect(await lock(async () => 1)).toBe(1);
        await lock(async () => {
            throw new Error("boom");
        }).catch(() => undefined);
        expect(await lock(async () => 2)).toBe(2);
    });
});

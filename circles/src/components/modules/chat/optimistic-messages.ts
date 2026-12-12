// The sender's own copy of a message while it is being sent ("pending") or after a send that came back
// with an error ("failed"), and how it gives way to the real message (Tim's phone test, 2026-12-12).
// A send can be saved on the server and still come back as an error on the phone (the answer got
// lost); the real message then arrives with the next check for new messages. It used to sit next to
// the red-bordered copy, and the text went back into the box, where a second tap saved it twice.

import type { Dispatch, SetStateAction } from "react";
import type { ChatMessage } from "@/models/models";

export type RoomMessages = Record<string, ChatMessage[]>;

export const LOCAL_COPY_PREFIX = "temp-";

export const isLocalCopy = (message: ChatMessage): boolean =>
    typeof message.id === "string" &&
    message.id.startsWith(LOCAL_COPY_PREFIX) &&
    (message.status === "pending" || message.status === "failed");

const bodyOf = (message: ChatMessage): string => {
    const body = (message.content as { body?: unknown } | undefined)?.body;
    return typeof body === "string" ? body.trim() : "";
};

// Adds the messages that aren't there yet. A real message of mine replaces my local copy with the same
// text (the oldest one, if there are several), so a message is never shown twice.
export const mergeIncomingMessages = (current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] => {
    const ids = new Set(current.map((message) => message.id));
    const next = [...current];
    const added: ChatMessage[] = [];
    let removedCopy = false;

    for (const message of incoming) {
        if (ids.has(message.id)) continue;
        ids.add(message.id);
        const copyIndex = next.findIndex(
            (local) => isLocalCopy(local) && local.createdBy === message.createdBy && bodyOf(local) === bodyOf(message),
        );
        if (copyIndex >= 0) {
            next.splice(copyIndex, 1);
            removedCopy = true;
        }
        added.push(message);
    }

    return added.length || removedCopy ? [...next, ...added] : current;
};

type SendResult = { success: boolean; message?: string; eventId?: string };

export type SendChatTextOptions = {
    roomId: string;
    text: string;
    author: ChatMessage["author"];
    createdBy: string;
    replyTo?: ChatMessage["replyTo"];
    setRoomMessages: Dispatch<SetStateAction<RoomMessages>>;
    send: (roomId: string, text: string, replyToId?: string) => Promise<SendResult>;
    makeId?: () => string;
};

const newLocalId = () =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `${LOCAL_COPY_PREFIX}${crypto.randomUUID()}`
        : `${LOCAL_COPY_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Shows the message at once as "pending", sends it, and then turns the copy into the real message,
// or marks it "failed" with the reason. The text is never put back into the box: the failed copy
// offers "Tap to retry" instead (retrySend below).
export const sendChatText = async ({
    roomId,
    text,
    author,
    createdBy,
    replyTo,
    setRoomMessages,
    send,
    makeId = newLocalId,
}: SendChatTextOptions): Promise<"sent" | "failed"> => {
    const localId = makeId();
    const localCopy: ChatMessage = {
        id: localId,
        roomId,
        type: "m.room.message",
        content: { msgtype: "m.text", body: text },
        createdBy,
        createdAt: new Date(),
        author,
        reactions: {},
        replyTo,
        status: "pending",
    };

    const update = (transform: (messages: ChatMessage[]) => ChatMessage[]) =>
        setRoomMessages((prev) => ({ ...prev, [roomId]: transform(prev[roomId] || []) }));

    // Sending the same text again (typed or "Tap to retry") replaces an earlier failed copy of it.
    update((messages) => [
        ...messages.filter(
            (message) =>
                !(message.status === "failed" && isLocalCopy(message) && message.createdBy === createdBy && bodyOf(message) === text.trim()),
        ),
        localCopy,
    ]);

    const markFailed = (reason?: string) => {
        console.error("Failed to send message:", reason);
        // If the real message already arrived, the copy is gone and there is nothing to mark.
        update((messages) =>
            messages.map((message) =>
                message.id === localId
                    ? { ...message, status: "failed" as const, errorMessage: reason || "Failed to send" }
                    : message,
            ),
        );
    };

    try {
        const result = await send(roomId, text, replyTo?.id);
        if (!result.success) {
            markFailed(result.message);
            return "failed";
        }
        const realId = result.eventId;
        update((messages) => {
            if (!realId) {
                return messages.map((message) => (message.id === localId ? { ...message, status: undefined } : message));
            }
            if (messages.some((message) => message.id === realId)) {
                return messages.filter((message) => message.id !== localId);
            }
            return messages.map((message) =>
                message.id === localId ? { ...message, id: realId, status: undefined } : message,
            );
        });
        return "sent";
    } catch (error) {
        markFailed(error instanceof Error ? error.message : String(error));
        return "failed";
    }
};

// "Tap to retry" on a failed copy: the copy goes, and the same text is sent again as a new one.
export const retrySend = (failed: ChatMessage, options: Omit<SendChatTextOptions, "text" | "replyTo">) => {
    options.setRoomMessages((prev) => ({
        ...prev,
        [options.roomId]: (prev[options.roomId] || []).filter((message) => message.id !== failed.id),
    }));
    return sendChatText({ ...options, text: bodyOf(failed), replyTo: failed.replyTo });
};

// iOS dictation and predictive text can put the text back into the box just after it was cleared
// (the word being entered is committed after the tap on Send). An onChange that only brings back the
// text just sent, or its last word or words, within this window is ignored. One typed character is
// never taken for an echo: iOS puts back a whole word or the whole text at once.
export const DICTATION_ECHO_WINDOW_MS = 1500;

export const isDictationEcho = (
    nextValue: string,
    lastSent: { text: string; at: number } | null,
    now: number,
): boolean => {
    if (!lastSent || now - lastSent.at > DICTATION_ECHO_WINDOW_MS) return false;
    const value = nextValue.trim();
    if (!value) return false;
    if (value === lastSent.text) return true;
    return value.length >= 2 && lastSent.text.endsWith(value);
};

// One send at a time per message box: a fast double tap on Send used to save the message twice. A
// call while one is running does nothing and returns undefined.
export const createSendLock = () => {
    let busy = false;
    return async <T,>(run: () => Promise<T>): Promise<T | undefined> => {
        if (busy) return undefined;
        busy = true;
        try {
            return await run();
        } finally {
            busy = false;
        }
    };
};

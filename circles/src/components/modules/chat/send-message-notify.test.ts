// Run: IS_BUILD=true bun test src/components/modules/chat/send-message-notify.test.ts
// A saved message is a sent message (Tim's phone test, 2026-12-12). The notifications ran after the
// message was stored but inside the same try, and looked every other participant up with
// getUserPrivate, which throws "User not found" for an account that is gone. The send then came back
// "failed": the sender saw the message twice (one copy with a red border) and the text back in the
// box. Now a missing participant is skipped and logged, any notification error is logged, and the
// send succeeds. The database is in-memory fakes; the session is stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

let notificationsThrow = false;
const realNotifications = await import("@/lib/data/notifications");
const realSendNotifications = realNotifications.sendNotifications; // kept before the mock replaces it
mock.module("@/lib/data/notifications", () => ({
    ...realNotifications,
    sendNotifications: async (...args: Parameters<typeof realNotifications.sendNotifications>) => {
        if (notificationsThrow) throw new Error("notification store down");
        return realSendNotifications(...args);
    },
}));

const { sendMongoMessageAction } = await import("./actions");

const ME = "did:test:me";
const ADMIN = "did:test:admin";
const GONE = "did:test:gone"; // a participant whose account no longer exists
const CIRCLE_ID = "652000000000000000000001";
const CONVERSATION_ID = "652000000000000000000c01";
const FIRST_ID = "652000000000000000000d01";

const person = (did: string) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":")[2],
    name: `Name of ${did.split(":")[2]}`,
    circleType: "user",
    verificationStatus: "verified",
    isVerified: true,
});

// A contact thread (stored as a group): notifications go to every participant but the sender.
const seed = () =>
    fakeDb.reset({
        Circles: [
            person(ME),
            person(ADMIN),
            { _id: new ObjectId(CIRCLE_ID), did: "did:test:band", handle: "band", name: "Band", circleType: "circle" },
        ],
        ChatConversations: [
            {
                _id: new ObjectId(CONVERSATION_ID),
                type: "group",
                circleId: CIRCLE_ID,
                name: "Offer Help: Band",
                handle: "contact-thread",
                participants: [ME, ADMIN, GONE],
                metadata: { source: "circle_contact", version: 1, contactType: "offer_help" },
                createdAt: new Date(1),
                updatedAt: new Date(1),
            },
        ],
        ChatRoomMembers: [ME, ADMIN, GONE].map((userDid) => ({
            userDid,
            chatRoomId: CONVERSATION_ID,
            status: "active",
            active: true,
            isActive: true,
        })),
        // The fake store refuses fields written as undefined (the real driver stores null), so every
        // send here replies to this message and sets a format.
        ChatMessageDocs: [
            { _id: new ObjectId(FIRST_ID), conversationId: CONVERSATION_ID, senderDid: ADMIN, body: "Hi", createdAt: new Date(2) },
        ],
        Notifications: [],
    });

const messages = () => fakeDb.col("ChatMessageDocs").docs.filter((m: any) => String(m._id) !== FIRST_ID);
const send = (body: string) => sendMongoMessageAction(CONVERSATION_ID, body, FIRST_ID, "markdown");
const notifiedDids = () => fakeDb.col("Notifications").docs.map((n: any) => n.userId);

beforeEach(() => {
    sessionDid = ME;
    notificationsThrow = false;
    seed();
});

describe("sending succeeds once the message is saved", () => {
    test("a participant without an account: the send succeeds, the others are still notified", async () => {
        const result = await send("Hello there");
        expect(result.success).toBe(true);
        expect(typeof result.messageId).toBe("string");
        expect(messages()).toHaveLength(1);
        expect(String(messages()[0]._id)).toBe(result.messageId!);
        expect(notifiedDids()).toEqual([ADMIN]);
    });

    test("the notification step fails: the send still succeeds, the message is saved once", async () => {
        notificationsThrow = true;
        const result = await send("Hello again");
        expect(result).toEqual({ success: true, messageId: result.messageId });
        expect(typeof result.messageId).toBe("string");
        expect(messages()).toHaveLength(1);
        expect(notifiedDids()).toEqual([]);
    });

    test("a failure before saving is still reported as failed (not a member: nothing saved)", async () => {
        sessionDid = "did:test:stranger";
        fakeDb.col("Circles").docs.push(person("did:test:stranger"));
        const result = await send("Hi");
        expect(result.success).toBe(false);
        expect(messages()).toHaveLength(0);
    });
});

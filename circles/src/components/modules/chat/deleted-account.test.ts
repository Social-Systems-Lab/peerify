// Run: IS_BUILD=true bun test src/components/modules/chat/deleted-account.test.ts
// Someone whose account no longer exists shows as "Deleted account" with the neutral avatar: in the
// chat list (it showed the DM's internal name, "dm-2aa5f74f…", backlog item 26), as a message's
// sender and in reply previews (they showed the raw account id, "15ef6316…"). Sending to them is
// refused with "This account has been deleted." (nobody would receive it). The Welcome conversation,
// a DM with only the user in it, is not one of these. The database is in-memory fakes.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { mapConversationToChatRoomDisplay } = await import("@/lib/data/mongo-chat");
const { fetchRecentMessagesAction, sendMongoMessageAction } = await import("./mongo-actions");
const { DELETED_ACCOUNT_NAME, DELETED_ACCOUNT_CHAT_NOTICE } = await import("@/lib/chat/deleted-account");
const { PEERIFY_DEFAULT_PROFILE_AVATAR_URL } = await import("@/lib/peerify/artist-profile");

const ME = "2aa5f74f00000000000000000000000000000000000000000000000000000001";
const BOB = "b0b0000000000000000000000000000000000000000000000000000000000002";
const GONE = "15ef631600000000000000000000000000000000000000000000000000000003";

const DM_GONE = "6b16bef53de3bb5634090001";
const DM_ERASED = "6b16bef53de3bb5634090002";
const DM_BOB = "6b16bef53de3bb5634090003";
const WELCOME = "6b16bef53de3bb5634090004";
const OLD_MSG = "6b16bef53de3bb5634090101";

const person = (did: string, name: string) => ({
    _id: new ObjectId(),
    did,
    handle: name.toLowerCase(),
    name,
    circleType: "user",
    isVerified: true,
    verificationStatus: "verified",
    picture: { url: `/pics/${name}.png` },
});
const dm = (id: string, participants: string[], extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(id),
    type: "dm",
    name: `dm-${[...participants].sort().join("-")}`,
    handle: `dm-${[...participants].sort().join("-")}`,
    participants,
    createdAt: new Date(1),
    updatedAt: new Date(1),
    ...extra,
});

beforeEach(() => {
    sessionDid = ME;
    fakeDb.reset({
        Circles: [person(ME, "Me"), person(BOB, "Bob")],
        ChatConversations: [
            dm(DM_GONE, [ME, GONE]),
            dm(DM_ERASED, [ME]), // erasure removed the other person from the chat
            dm(DM_BOB, [ME, BOB]),
            dm(WELCOME, [ME], { name: "Welcome to Peerify", metadata: { source: "system_welcome" } }),
        ],
        ChatMessageDocs: [
            { _id: new ObjectId(OLD_MSG), conversationId: DM_GONE, senderDid: GONE, body: "Hi from before", createdAt: new Date(2) },
            {
                _id: new ObjectId(),
                conversationId: DM_GONE,
                senderDid: ME,
                body: "Reply",
                replyToMessageId: OLD_MSG,
                createdAt: new Date(3),
            },
        ],
        UserRelationships: [],
    });
});

const display = async (id: string) =>
    mapConversationToChatRoomDisplay(ME, fakeDb.col("ChatConversations").docs.find((c: any) => String(c._id) === id) as any);

describe("the chat list", () => {
    test("a DM whose other person has no account: 'Deleted account', neutral avatar, flagged", async () => {
        const room = (await display(DM_GONE))!;
        expect(room.name).toBe(DELETED_ACCOUNT_NAME);
        expect(room.picture?.url).toBe(PEERIFY_DEFAULT_PROFILE_AVATAR_URL);
        expect(room.otherAccountDeleted).toBe(true);
    });

    test("a DM the other person was erased from (only me left): the same", async () => {
        const room = (await display(DM_ERASED))!;
        expect(room.name).toBe(DELETED_ACCOUNT_NAME);
        expect(room.otherAccountDeleted).toBe(true);
    });

    test("a DM with someone who exists, and the Welcome conversation: unchanged", async () => {
        const bob = (await display(DM_BOB))!;
        expect(bob.name).toBe("Bob");
        expect(bob.otherAccountDeleted).toBeUndefined();
        const welcome = (await display(WELCOME))!;
        expect(welcome.name).toBe("Welcome to Peerify");
        expect(welcome.otherAccountDeleted).toBeUndefined();
    });
});

describe("messages", () => {
    test("a sender without an account, and a reply to them, show 'Deleted account'; no raw id anywhere", async () => {
        const result = await fetchRecentMessagesAction(DM_GONE, 50);
        expect(result.success).toBe(true);
        const [fromGone, reply] = result.messages!;
        expect(fromGone.author.name).toBe(DELETED_ACCOUNT_NAME);
        expect(fromGone.author.picture?.url).toBe(PEERIFY_DEFAULT_PROFILE_AVATAR_URL);
        expect(reply.replyTo?.author?.name).toBe(DELETED_ACCOUNT_NAME);
        const shown = JSON.stringify(result.messages!.map((m) => ({ author: m.author, replyTo: m.replyTo })));
        expect(shown).not.toContain(GONE);
    });
});

describe("sending", () => {
    test("to a deleted account: refused with 'This account has been deleted.', nothing saved", async () => {
        for (const id of [DM_GONE, DM_ERASED]) {
            const before = fakeDb.col("ChatMessageDocs").docs.length;
            const result = await sendMongoMessageAction(id, "Hello?", OLD_MSG, "markdown");
            expect(result).toEqual({ success: false, message: DELETED_ACCOUNT_CHAT_NOTICE });
            expect(fakeDb.col("ChatMessageDocs").docs.length).toBe(before);
        }
    });
});

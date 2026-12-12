// Run: IS_BUILD=true bun test src/components/modules/chat/contact-thread-names.test.ts
// Contact threads (someone writes to an artist profile; its admins answer) were named after the
// profile for everyone, so an admin saw several chats called "Tim Solo", each with "· 2 members", and
// took them for DMs (Tim's phone test, 2026-12-12). Now the profile's admins see "<person> · about
// <profile>" ("Deleted account · about <profile>" when the writer's account is gone), the writer
// keeps seeing the profile's name, and there is no member count on contact threads, booking
// enquiries or chats with 2 people or fewer. "New message" is unchanged. The database is in-memory.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { listChatRoomsAction, sendMongoMessageAction } = await import("./mongo-actions");
const { shouldShowMemberCount } = await import("@/lib/chat/chat-kinds");
const { DELETED_ACCOUNT_CHAT_NOTICE } = await import("@/lib/chat/deleted-account");

const ME = "2aa5f74f00000000000000000000000000000000000000000000000000000001"; // admin of Tim Solo
const ANN = "a00000000000000000000000000000000000000000000000000000000000000a"; // wrote in, exists
const GONE = "6a9ff4ca00000000000000000000000000000000000000000000000000000003"; // wrote in, account gone
const CO = "c0000000000000000000000000000000000000000000000000000000000000c0"; // co-admin
const BOB = "b0b0000000000000000000000000000000000000000000000000000000000002";
const PROFILE_ID = "6a40ee541b387a97b3cd8414";

const T_ANN = "6b0000000000000000000001";
const T_GONE = "6b0000000000000000000002";
const T_GONE_WITH_CO = "6b0000000000000000000003";
const BOOKING = "6b0000000000000000000004";
const GROUP_2 = "6b0000000000000000000005";
const GROUP_3 = "6b0000000000000000000006";

const person = (did: string, name: string) => ({
    _id: new ObjectId(),
    did,
    handle: name.toLowerCase().replace(/ /g, "-"),
    name,
    circleType: "user",
    isVerified: true,
    verificationStatus: "verified",
});
const thread = (id: string, writer: string, admins: string[]) => ({
    _id: new ObjectId(id),
    type: "group",
    circleId: PROFILE_ID,
    name: "Offer Help: Tim Solo",
    handle: `contact-circle-${PROFILE_ID}-${writer}`,
    participants: [writer, ...admins],
    metadata: { source: "circle_contact", version: 1, contactType: "offer_help" },
    createdAt: new Date(1),
    updatedAt: new Date(1),
});
const group = (id: string, participants: string[], extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(id),
    type: "group",
    name: "Band practice",
    handle: `group-${id}`,
    participants,
    createdAt: new Date(1),
    updatedAt: new Date(1),
    ...extra,
});
const memberships = (id: string, dids: string[]) =>
    dids.map((userDid) => ({ userDid, chatRoomId: id, status: "active", active: true, isActive: true }));

beforeEach(() => {
    sessionDid = ME;
    fakeDb.reset({
        Circles: [
            person(ME, "Tim"),
            person(ANN, "Ann Example"),
            person(CO, "Co Admin"),
            person(BOB, "Bob"),
            { _id: new ObjectId(PROFILE_ID), did: "did:test:tim-solo", handle: "tim-solo", name: "Tim Solo", circleType: "circle" },
        ],
        ChatConversations: [
            thread(T_ANN, ANN, [ME]),
            thread(T_GONE, GONE, [ME]),
            thread(T_GONE_WITH_CO, GONE, [ME, CO]),
            group(BOOKING, [BOB, ME], {
                circleId: PROFILE_ID,
                name: "Booking enquiry: house concert",
                metadata: { source: "peerify_booking_enquiry", bookerDid: BOB },
            }),
            group(GROUP_2, [ME, BOB]),
            group(GROUP_3, [ME, BOB, ANN], { name: "Three of us" }),
        ],
        ChatRoomMembers: [
            ...memberships(T_ANN, [ANN, ME]),
            ...memberships(T_GONE, [GONE, ME]),
            ...memberships(T_GONE_WITH_CO, [GONE, ME, CO]),
            ...memberships(BOOKING, [BOB, ME]),
            ...memberships(GROUP_2, [ME, BOB]),
            ...memberships(GROUP_3, [ME, BOB, ANN]),
        ],
        ChatMessageDocs: [
            { _id: new ObjectId(), conversationId: T_GONE, senderDid: GONE, body: "Hi", createdAt: new Date(2) },
        ],
        Members: [],
        PlatformBroadcastMessages: [],
        UserRelationships: [],
    });
});

const rooms = async () => {
    const result = await listChatRoomsAction();
    expect(result.success).toBe(true);
    return new Map(result.rooms!.map((room) => [room._id, room as any]));
};

describe("contact thread names", () => {
    test("the profile's admin sees who wrote in: '<person> · about <profile>'", async () => {
        expect((await rooms()).get(T_ANN).name).toBe("Ann Example · about Tim Solo");
    });

    test("the writer's account is gone: 'Deleted account · about <profile>'", async () => {
        const list = await rooms();
        expect(list.get(T_GONE).name).toBe("Deleted account · about Tim Solo");
        expect(list.get(T_GONE_WITH_CO).name).toBe("Deleted account · about Tim Solo");
    });

    test("the person who wrote in keeps seeing the profile's name", async () => {
        sessionDid = ANN;
        expect((await rooms()).get(T_ANN).name).toBe("Tim Solo");
    });

    test("a booking enquiry keeps its own name", async () => {
        expect((await rooms()).get(BOOKING).name).toBe("Booking enquiry: house concert");
    });
});

describe("member count", () => {
    test("none on contact threads, booking enquiries or chats with 2 people; kept on a group of 3", async () => {
        const list = await rooms();
        for (const id of [T_ANN, T_GONE, T_GONE_WITH_CO, BOOKING, GROUP_2]) expect(list.get(id).memberCount).toBeUndefined();
        expect(list.get(GROUP_3).memberCount).toBe(3);
    });

    test("the rule the group settings window uses too", () => {
        expect(shouldShowMemberCount({}, 3)).toBe(true);
        expect(shouldShowMemberCount({}, 2)).toBe(false);
        expect(shouldShowMemberCount({ conversationType: "announcement" }, 10)).toBe(false);
        expect(shouldShowMemberCount({ metadata: { source: "circle_contact" } }, 3)).toBe(false);
        expect(shouldShowMemberCount({ metadata: { source: "peerify_booking_enquiry" } }, 3)).toBe(false);
    });
});

describe("a thread where nobody else has an account", () => {
    test("is flagged (the message box shows 'This account has been deleted.') and sending is refused", async () => {
        expect((await rooms()).get(T_GONE).otherAccountDeleted).toBe(true);
        const before = fakeDb.col("ChatMessageDocs").docs.length;
        const result = await sendMongoMessageAction(T_GONE, "Still there?", String(fakeDb.col("ChatMessageDocs").docs[0]._id), "markdown");
        expect(result).toEqual({ success: false, message: DELETED_ACCOUNT_CHAT_NOTICE });
        expect(fakeDb.col("ChatMessageDocs").docs.length).toBe(before);
    });

    test("with a co-admin still there, it isn't: the co-admin receives the message", async () => {
        expect((await rooms()).get(T_GONE_WITH_CO).otherAccountDeleted).toBeUndefined();
        const reply = new ObjectId();
        fakeDb.col("ChatMessageDocs").docs.push({ _id: reply, conversationId: T_GONE_WITH_CO, senderDid: GONE, body: "Hi", createdAt: new Date(2) });
        const result = await sendMongoMessageAction(T_GONE_WITH_CO, "Hello", String(reply), "markdown");
        expect(result.success).toBe(true);
    });
});

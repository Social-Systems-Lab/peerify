// Run: IS_BUILD=true bun test src/lib/data/announcements-new-users.test.ts
// Signup polish (2026-12-12): new accounts got every active platform announcement ever sent
// (e.g. the 1 Nov server-move notice). Now: only announcements from the 7 days before the account
// was created, and everything after. Existing accounts keep what they have. In-memory fakes only.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const { syncPlatformBroadcastsForUser, getAnnouncementCutoffForUserId } = await import("./platform-broadcasts");

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
const daysAgo = (n: number) => new Date(now - n * DAY);
const idCreatedAt = (date: Date) => ObjectId.createFromTime(Math.floor(date.getTime() / 1000));

const broadcast = (body: string, date: Date, active = true) => ({
    _id: new ObjectId(),
    body,
    active,
    createdAt: date,
    updatedAt: date,
});

const NEW_DID = "did:test:new";
const OLD_DID = "did:test:old";

beforeEach(() => {
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(), did: NEW_DID, handle: "newbie", circleType: "user" },
            { _id: idCreatedAt(daysAgo(60)), did: OLD_DID, handle: "oldtimer", circleType: "user" },
        ],
        PlatformBroadcastMessages: [
            broadcast("Server move on 1 Nov", daysAgo(41)),
            broadcast("Ten days ago", daysAgo(10)),
            broadcast("Three days ago", daysAgo(3)),
            broadcast("Switched off", daysAgo(1), false),
        ],
    });
});

const bodiesFor = async (did: string) => {
    const { conversationId } = await syncPlatformBroadcastsForUser(did);
    return fakeDb
        .col("ChatMessageDocs")
        .docs.filter((d) => d.conversationId === conversationId)
        .map((d) => d.body)
        .sort();
};

describe("announcements for new users", () => {
    test("a new account gets only the last 7 days", async () => {
        expect(await bodiesFor(NEW_DID)).toEqual(["Three days ago"]);
    });

    test("a later announcement still arrives for the new account", async () => {
        await bodiesFor(NEW_DID);
        fakeDb.col("PlatformBroadcastMessages").docs.push(broadcast("Tomorrow's news", new Date(now + DAY)));
        expect(await bodiesFor(NEW_DID)).toEqual(["Three days ago", "Tomorrow's news"]);
    });

    test("an account from 60 days ago gets everything since 7 days before it joined", async () => {
        expect(await bodiesFor(OLD_DID)).toEqual(["Server move on 1 Nov", "Ten days ago", "Three days ago"]);
    });

    test("an existing account keeps old copies it already holds", async () => {
        const { conversationId } = await syncPlatformBroadcastsForUser(NEW_DID);
        fakeDb.col("ChatMessageDocs").docs.push({ conversationId, body: "Old copy", broadcastId: "gone" });
        expect(await bodiesFor(NEW_DID)).toEqual(["Old copy", "Three days ago"]);
    });

    test("the cutoff is 7 days before the id's creation time", () => {
        const joined = daysAgo(20);
        const cutoff = getAnnouncementCutoffForUserId(idCreatedAt(joined));
        expect(Math.abs(cutoff!.getTime() - (joined.getTime() - 7 * DAY)) < 1000).toBe(true);
        expect(getAnnouncementCutoffForUserId(undefined)).toBeNull();
    });
});

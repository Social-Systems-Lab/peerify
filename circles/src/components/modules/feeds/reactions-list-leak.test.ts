// Run: IS_BUILD=true bun test src/components/modules/feeds/reactions-list-leak.test.ts
// The likers list (2026-12-11). getReactionsAction is a server action, so it can be called directly
// with any contentType, whatever its TypeScript type says. getReactions then read every reaction on
// that content, of any kind. Called with a song's id and "track", it listed the fans who ovated the
// song (name, handle, picture), signed out too, though ovations are never shown to anyone. Now the
// action refuses anything but "post" and "comment", and getReactions returns likes only.
// The database is in-memory fakes; the session is stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const { getReactionsAction } = await import("./actions");
const { getReactions } = await import("@/lib/data/feed");

const TRACK_ID = "64d200000000000000000001";
const POST_ID = "64d200000000000000000002";
const PROPOSAL_ID = "64d200000000000000000003";
const OVATOR = "did:test:canary-ovator";
const LIKER = "did:test:liker";
const OTHER_REACTOR = "did:test:canary-other-reaction";
const VIEWER = "did:test:viewer";

const band = (did: string, handle: string, name: string) => ({
    _id: new ObjectId(),
    did,
    handle,
    name,
    circleType: "circle",
});

const reaction = (contentId: string, contentType: string, userDid: string, reactionType: string) => ({
    _id: new ObjectId(),
    contentId,
    contentType,
    userDid,
    reactionType,
    count: 1,
    createdAt: new Date(),
});

beforeEach(() => {
    sessionDid = undefined;
    fakeDb.reset({
        // Circles (not personal profiles), so the list would show them in full if they were returned.
        Circles: [
            band(OVATOR, "canary-ovator", "CANARY OVATOR"),
            band(LIKER, "liker", "Liker"),
            band(OTHER_REACTOR, "canary-other", "CANARY OTHER REACTION"),
            { _id: new ObjectId(), did: VIEWER, handle: "viewer", name: "Viewer", circleType: "user" },
        ],
        Reactions: [
            reaction(TRACK_ID, "track", OVATOR, "ovation"),
            reaction(PROPOSAL_ID, "proposal", OVATOR, "support"),
            reaction(POST_ID, "post", LIKER, "like"),
            // Not a like (none can be written today), so never in the likers list.
            reaction(POST_ID, "post", OTHER_REACTOR, "ovation"),
        ],
    });
});

describe("getReactionsAction refuses anything but posts and comments", () => {
    for (const [who, did] of [
        ["signed out", undefined],
        ["signed in", VIEWER],
    ] as const) {
        for (const contentType of ["track", "proposal", "chatMessage", "", "POST", undefined, null, { $ne: null }]) {
            test(`${who}: contentType ${JSON.stringify(contentType)} is refused`, async () => {
                sessionDid = did;
                const result = await getReactionsAction(TRACK_ID, contentType as any);
                expect(result.success).toBe(false);
                expect(result.reactions).toBeUndefined();
                expect(JSON.stringify(result)).not.toContain("CANARY");
                expect(JSON.stringify(result)).not.toContain(OVATOR);
            });
        }

        test(`${who}: a post's likers as before`, async () => {
            sessionDid = did;
            const result = await getReactionsAction(POST_ID, "post");
            expect(result.success).toBe(true);
            expect(result.reactions?.map((r) => r.did)).toEqual([LIKER]);
        });
    }
});

describe("getReactions returns likes only", () => {
    test("a song's ovations are never returned, even when asked for directly", async () => {
        const users = await getReactions(TRACK_ID, "track" as any, VIEWER);
        expect(users).toEqual([]);
    });

    test("a proposal's reactions are never returned", async () => {
        const users = await getReactions(PROPOSAL_ID, "proposal" as any, VIEWER);
        expect(users).toEqual([]);
    });

    test("on a post: the liker, not someone with another kind of reaction", async () => {
        const users = await getReactions(POST_ID, "post", VIEWER);
        expect(users.map((u) => u.did)).toEqual([LIKER]);
        expect(JSON.stringify(users)).not.toContain("CANARY");
    });
});

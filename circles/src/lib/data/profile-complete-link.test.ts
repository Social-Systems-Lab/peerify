// Run: IS_BUILD=true bun test src/lib/data/profile-complete-link.test.ts
// Signup polish (2026-12-12): "Your profile is complete!" (user_verified) opened the landing page
// (url "/"). It now opens the person's own profile. The database is in-memory fakes.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    isAuthorized: async () => true,
    getAuthenticatedUserDid: async () => undefined,
}));

const { sendUserVerifiedNotification } = await import("./notifications");

const sam = {
    _id: new ObjectId(),
    did: "did:test:sam",
    handle: "sam",
    name: "Sam",
    circleType: "user",
    enabledModules: ["home", "music"],
};

beforeEach(() => fakeDb.reset({ Circles: [sam] }));

const stored = () => fakeDb.col("Notifications").docs.filter((n) => n.type === "user_verified");

describe("profile complete notification", () => {
    test("links to the person's own profile, not the landing page", async () => {
        await sendUserVerifiedNotification(
            sam as never,
            "Your profile is complete! You can now post, comment, and message on Peerify.",
        );
        const rows = stored();
        expect(rows).toHaveLength(1);
        const content = rows[0].content as Record<string, any>;
        expect(content.url).toBe("/circles/sam/home");
    });

    test("without a handle it still falls back to /", async () => {
        await sendUserVerifiedNotification({ ...sam, handle: undefined } as never);
        expect((stored()[0].content as Record<string, any>).url).toBe("/");
    });
});

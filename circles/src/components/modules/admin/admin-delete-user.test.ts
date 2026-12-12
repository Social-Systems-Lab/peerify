// Run: IS_BUILD=true bun test src/components/modules/admin/admin-delete-user.test.ts
// The admin Users tab's Delete erases a person in full, exactly like deleting your own account
// (Tim, 2026-12-12). It called deleteCircle, which removed only the account row and its circle
// memberships and left the person's messages, their place in other chats, their Welcome and
// Announcements chats and read markers behind (staging: 201 gone accounts still listed in 280 chats).
// eraseAccount itself is covered by account-erasure.test.ts; here it is a spy. Circles and projects
// keep the circle delete. The database is in-memory fakes; the session is stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const erased: string[] = [];
let ownCircleIds: string[] = [];
const realErasure = await import("@/lib/data/account-erasure");
mock.module("@/lib/data/account-erasure", () => ({
    ...realErasure,
    eraseAccount: async (did: string) => {
        erased.push(did);
        return {} as any;
    },
    planAccountErasure: async () => ({ ownCircleIds }) as any,
}));

const circleDeletes: string[] = [];
const realCircle = await import("@/lib/data/circle");
const realGetCircleById = realCircle.getCircleById; // kept before the mock replaces it
mock.module("@/lib/data/circle", () => ({
    ...realCircle,
    getCircleById: realGetCircleById,
    deleteCircle: async (id: string) => void circleDeletes.push(id),
}));

const { deleteEntity } = await import("./actions");

const ADMIN = "did:test:superadmin";
const ANN = "did:test:ann";
const ADMIN_ID = new ObjectId();
const ANN_ID = new ObjectId();
const BAND_ID = new ObjectId();
const OTHER_BAND_ID = new ObjectId();

const seed = () =>
    fakeDb.reset({
        Circles: [
            { _id: ADMIN_ID, did: ADMIN, handle: "admin", name: "Admin", circleType: "user", isAdmin: true },
            { _id: ANN_ID, did: ANN, handle: "ann", name: "Ann", circleType: "user" },
            { _id: BAND_ID, did: "did:test:band", handle: "band", name: "Band", circleType: "circle" },
            { _id: OTHER_BAND_ID, did: "did:test:other-band", handle: "other-band", name: "Other band", circleType: "circle" },
        ],
        Members: [],
    });

const admins = (circleId: ObjectId, did: string) => ({
    circleId: String(circleId),
    userDid: did,
    userGroups: ["admins", "members"],
});

beforeEach(() => {
    sessionDid = ADMIN;
    erased.length = 0;
    circleDeletes.length = 0;
    ownCircleIds = [];
    seed();
});

describe("admin Users tab: Delete", () => {
    test("a person is erased in full (the same erasure as deleting your own account), not circle-deleted", async () => {
        const result = await deleteEntity(String(ANN_ID));
        expect(result.success).toBe(true);
        expect(erased).toEqual([ANN]);
        expect(circleDeletes).toEqual([]);
    });

    test("an artist circle or project still gets the circle delete", async () => {
        const result = await deleteEntity(String(BAND_ID));
        expect(result.success).toBe(true);
        expect(circleDeletes).toEqual([String(BAND_ID)]);
        expect(erased).toEqual([]);
    });

    test("the person's own artist circle (erased with them) doesn't block", async () => {
        fakeDb.col("Members").docs.push(admins(BAND_ID, ANN));
        ownCircleIds = [String(BAND_ID)];
        expect((await deleteEntity(String(ANN_ID))).success).toBe(true);
        expect(erased).toEqual([ANN]);
    });

    test("being the only admin of a circle others are in still blocks, and nothing is erased", async () => {
        fakeDb.col("Members").docs.push(admins(OTHER_BAND_ID, ANN));
        const result = await deleteEntity(String(ANN_ID));
        expect(result.success).toBe(false);
        expect(result.message).toContain("only admin of Other band");
        expect(erased).toEqual([]);
    });

    test("a superadmin can't erase their own account from here", async () => {
        const result = await deleteEntity(String(ADMIN_ID));
        expect(result.success).toBe(false);
        expect(erased).toEqual([]);
        expect(circleDeletes).toEqual([]);
    });

    test("only superadmins", async () => {
        sessionDid = ANN;
        const error = await deleteEntity(String(BAND_ID)).then(
            () => null,
            (e: Error) => e,
        );
        expect(error?.message).toContain("Unauthorized");
        expect(erased).toEqual([]);
        expect(circleDeletes).toEqual([]);
    });
});

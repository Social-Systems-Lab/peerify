// Run: IS_BUILD=true bun test src/lib/data/unique-memberships.test.ts
// One follow per person per profile (BACKLOG 88, 2026-12-15). addMember checks before inserting, but
// two follows at the same moment can both pass the check. A unique index on (circleId, userDid)
// keeps the second one out; addMember then says "already a member" as for any repeat follow, and
// the stored number stays right. The index is added when the app starts; if duplicates already
// exist the database refuses it, which is logged and must not stop the app.
// The database is in-memory fakes; here the Members collection enforces the unique rule the way
// MongoDB does (error code 11000), and createIndex can be made to fail.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
let uniqueRule = true;
let indexFails = false;
const indexCalls: unknown[][] = [];
const duplicateKey = () =>
    Object.assign(new Error("E11000 duplicate key error"), { code: 11000, codeName: "DuplicateKey" });
const fakeMembers = (fakeDb.module as any).Members;
mock.module("@/lib/data/db", () => ({
    ...fakeDb.module,
    Members: {
        ...fakeMembers,
        insertOne: async (doc: any) => {
            const taken = fakeDb
                .col("Members")
                .docs.some((m: any) => m.circleId === doc.circleId && m.userDid === doc.userDid);
            if (uniqueRule && taken) throw duplicateKey();
            return fakeMembers.insertOne(doc);
        },
        createIndex: async (...args: unknown[]) => {
            indexCalls.push(args);
            if (indexFails) throw duplicateKey();
            return "circleId_userDid_unique";
        },
    },
}));

const { addMember, ensureUniqueMemberships, UNIQUE_MEMBERSHIP_INDEX_NAME } = await import("./member");

const BAND = "64a00000000000000000008a";
const FAN = "did:test:fan";
const stored = () => (fakeDb.col("Circles").docs.find((c: any) => String(c._id) === BAND) as any).members;
const rowsOf = (did: string) => fakeDb.col("Members").docs.filter((m: any) => m.circleId === BAND && m.userDid === did);

const errors: unknown[][] = [];
const realConsoleError = console.error;

beforeEach(() => {
    uniqueRule = true;
    indexFails = false;
    indexCalls.length = 0;
    errors.length = 0;
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(BAND), did: "did:test:band", handle: "band", circleType: "circle", members: 1 },
            { _id: new ObjectId(), did: FAN, handle: "fan", circleType: "user" },
        ],
        Members: [{ _id: new ObjectId(), userDid: "did:test:creator", circleId: BAND, userGroups: ["admins"] }],
    });
});

describe("the unique rule", () => {
    test("is one membership per (circle, person), named, unique", async () => {
        expect(await ensureUniqueMemberships()).toBe(true);
        expect(indexCalls).toEqual([
            [
                { circleId: 1, userDid: 1 },
                { unique: true, name: UNIQUE_MEMBERSHIP_INDEX_NAME },
            ],
        ]);
    });

    test("duplicates already there: the database refuses it; logged, no throw, the app carries on", async () => {
        indexFails = true;
        console.error = (...args: unknown[]) => void errors.push(args);
        const added = await ensureUniqueMemberships();
        console.error = realConsoleError;

        expect(added).toBe(false);
        expect(errors).toHaveLength(1);
        expect(String(errors[0][0])).toContain("DuplicateKey");
        expect(String(errors[0][0])).toContain("repair-follower-counts");

        // Following still works without the rule.
        await addMember(FAN, BAND, ["members"]);
        expect(rowsOf(FAN)).toHaveLength(1);
    });
});

describe("a double tap on Follow", () => {
    test("with the rule: one membership, the second tap says 'already a member', the number is 2", async () => {
        const results = await Promise.allSettled([
            addMember(FAN, BAND, ["members"]),
            addMember(FAN, BAND, ["members"]),
        ]);

        expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
        const refused = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
        expect(refused.reason.message).toBe("User is already a member of this circle");
        expect(rowsOf(FAN)).toHaveLength(1);
        expect(stored()).toBe(2);
    });

    test("without the rule (why it's needed): both taps get through and the person is stored twice", async () => {
        uniqueRule = false;
        await Promise.allSettled([addMember(FAN, BAND, ["members"]), addMember(FAN, BAND, ["members"])]);
        expect(rowsOf(FAN)).toHaveLength(2);
    });

    test("any other database error is passed on unchanged", async () => {
        const realInsert = fakeMembers.insertOne;
        fakeMembers.insertOne = async () => {
            throw Object.assign(new Error("connection lost"), { code: 6 });
        };
        uniqueRule = false;
        let message = "no error";
        try {
            await addMember(FAN, BAND, ["members"]);
        } catch (error) {
            message = (error as Error).message;
        } finally {
            fakeMembers.insertOne = realInsert;
        }
        expect(message).toBe("connection lost");
        expect(stored()).toBe(1);
    });
});

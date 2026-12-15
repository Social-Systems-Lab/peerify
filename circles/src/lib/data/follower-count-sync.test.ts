// Run: IS_BUILD=true bun test src/lib/data/follower-count-sync.test.ts
// The Followers count (BACKLOG 88, 2026-12-15): a profile's header ("N Followers") reads a stored
// number (circles.members), the Followers list the real memberships. On staging tim-solo said 6 with
// 4 followers. Follow (addMember) and unfollow (removeMember) now set the number from the real rows
// instead of adding or subtracting one, so it stays right and a wrong one corrects itself.
// The database is in-memory fakes (testing/fake-db.ts); nothing real is touched.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const { addMember, removeMember, syncMemberCount } = await import("./member");

const BAND = "64a000000000000000000088";
const PERSONAL = "64a000000000000000000089";
const OWNER = "did:test:owner";
const fans = ["did:test:fan-1", "did:test:fan-2", "did:test:fan-3", "did:test:fan-4"];
const NEW_FAN = "did:test:new-fan";

const stored = (id = BAND) =>
    (fakeDb.col("Circles").docs.find((c: any) => String(c._id) === id) as any).members as number | undefined;
const rows = (id = BAND) => fakeDb.col("Members").docs.filter((m: any) => m.circleId === id).length;
const errorOf = async (run: () => Promise<unknown>) => {
    try {
        await run();
        return "no error";
    } catch (error) {
        return error instanceof Error ? error.message : String(error);
    }
};
const seed = (bandCounter: number | undefined) =>
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(BAND),
                did: "did:test:band",
                handle: "band",
                circleType: "circle",
                ...(bandCounter === undefined ? {} : { members: bandCounter }),
            },
            { _id: new ObjectId(PERSONAL), did: OWNER, handle: "owner", circleType: "user", members: 1 },
            ...[...fans, NEW_FAN].map((did) => ({ _id: new ObjectId(), did, handle: did, circleType: "user" })),
        ],
        Members: [
            ...fans.map((userDid) => ({ _id: new ObjectId(), userDid, circleId: BAND, userGroups: ["members"] })),
            { _id: new ObjectId(), userDid: OWNER, circleId: PERSONAL, userGroups: ["admins", "members"] },
        ],
    });

beforeEach(() => seed(4));

describe("follow and unfollow keep the number equal to the real followers", () => {
    test("follow: 4 → 5", async () => {
        await addMember(NEW_FAN, BAND, ["members"]);
        expect(rows()).toBe(5);
        expect(stored()).toBe(5);
    });

    test("unfollow: 4 → 3", async () => {
        await removeMember(fans[0], BAND);
        expect(rows()).toBe(3);
        expect(stored()).toBe(3);
    });

    test("a personal profile: the owner's own row counts, as before (the header shows one less)", async () => {
        await addMember(NEW_FAN, PERSONAL, ["members"]);
        expect(stored(PERSONAL)).toBe(2);
        await removeMember(NEW_FAN, PERSONAL);
        expect(stored(PERSONAL)).toBe(1);
    });
});

describe("a wrong number corrects itself", () => {
    test("tim-solo's case: says 6 with 4 followers; a follow makes it 5, not 7", async () => {
        seed(6);
        await addMember(NEW_FAN, BAND, ["members"]);
        expect(stored()).toBe(5);
    });

    test("says 6 with 4 followers; an unfollow makes it 3, not 5", async () => {
        seed(6);
        await removeMember(fans[0], BAND);
        expect(stored()).toBe(3);
    });

    test("too low, or missing altogether: set from the rows", async () => {
        seed(1);
        await addMember(NEW_FAN, BAND, ["members"]);
        expect(stored()).toBe(5);

        seed(undefined);
        await removeMember(fans[0], BAND);
        expect(stored()).toBe(3);
    });

    test("syncMemberCount sets and returns the real number", async () => {
        seed(9);
        expect(await syncMemberCount(BAND)).toBe(4);
        expect(stored()).toBe(4);
    });
});

describe("refusals leave the number alone", () => {
    test("following twice: refused, still 4", async () => {
        expect(await errorOf(() => addMember(fans[0], BAND, ["members"]))).toBe(
            "User is already a member of this circle",
        );
        expect(rows()).toBe(4);
        expect(stored()).toBe(4);
    });

    test("unfollowing what you don't follow: refused, the number is untouched", async () => {
        seed(6);
        expect(await errorOf(() => removeMember(NEW_FAN, BAND))).toBe("User is not a member of this circle");
        expect(stored()).toBe(6);
    });
});

// Run: IS_BUILD=true bun test "src/app/api/profile-link/[id]/route.test.ts"
// /api/profile-link/<id> (2026-12-13): chat @mentions open profiles by id. It goes to the profile at
// its current handle, on the public origin. A deleted profile, a draft the viewer may not see, or a
// bad id go to "not found", without revealing a handle. A deleted person's handle taken by someone
// new is never reached through the old person's id.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));

const { GET } = await import("./route");

const PERSON_ID = "64c7000000000000000000a1";
const DRAFT_ID = "64c7000000000000000000a2";
const GONE_ID = "64c7000000000000000000a3";
const NEWCOMER_ID = "64c7000000000000000000a4";

beforeEach(() => {
    sessionDid = "did:test:viewer";
    fakeDb.reset({
        Circles: [
            { _id: new ObjectId(PERSON_ID), did: "did:test:person", handle: "akro", name: "Akro", circleType: "user" },
            {
                _id: new ObjectId(DRAFT_ID),
                handle: "secret-draft",
                name: "Draft",
                circleType: "circle",
                publishStatus: "draft",
                createdBy: "did:test:someone-else",
            },
            // Took the handle of the deleted person GONE_ID.
            {
                _id: new ObjectId(NEWCOMER_ID),
                did: "did:test:new",
                handle: "old-name",
                name: "New",
                circleType: "user",
            },
        ],
        Members: [],
    });
});

const open = async (id: string) => {
    const request = new Request(`http://localhost:3001/api/profile-link/${id}`, {
        headers: { host: "staging.peerify.one", "x-forwarded-proto": "https" },
    });
    const response = await GET(request, { params: Promise.resolve({ id }) });
    return { status: response.status, location: response.headers.get("location") };
};

describe("opening a chat mention by id", () => {
    test("goes to the profile at its current handle, on the public origin", async () => {
        expect(await open(PERSON_ID)).toEqual({ status: 307, location: "https://staging.peerify.one/circles/akro" });
    });

    test("follows a changed handle", async () => {
        fakeDb.col("Circles").docs[0].handle = "akro-batim";
        expect((await open(PERSON_ID)).location).toBe("https://staging.peerify.one/circles/akro-batim");
    });

    test("a deleted person: not found, never whoever took their old handle", async () => {
        expect((await open(GONE_ID)).location).toBe("https://staging.peerify.one/not-found");
    });

    test("a draft the viewer may not see: not found, its handle not revealed", async () => {
        const { location } = await open(DRAFT_ID);
        expect(location).toBe("https://staging.peerify.one/not-found");
        expect(location).not.toContain("secret-draft");
    });

    test("anything that isn't an id: not found", async () => {
        for (const bad of ["akro", "../admin", `${PERSON_ID}x`, "%2F%2Fevil.example"]) {
            expect((await open(bad)).location).toBe("https://staging.peerify.one/not-found");
        }
    });
});

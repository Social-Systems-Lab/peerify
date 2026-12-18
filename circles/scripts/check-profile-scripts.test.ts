// Run: IS_BUILD=true bun test scripts/check-profile-scripts.test.ts
// The two read-only profile checks, check-profile-type.mongosh.js and check-map-rules.mongosh.js, run as
// written in the fake mongosh (lib/testing/fake-mongosh.ts, which reads arguments like mongosh 2.8.3).
// BACKLOG 98 (2026-12-18): both wrapped their projections, read only _id, and reported the-secret-lounge,
// a working venue identity, as a bare circle with no pin. Checks: a venue identity now reads as one, with
// its did, modules and location fields; the old, wrapped form gives exactly the misread seen on prod;
// flags and counts only (no names, dids, ids or coordinates); the guards refuse.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ObjectId } from "mongodb";
import { runMongoshScript, type MongoshRunOptions } from "@/lib/testing/fake-mongosh";

const PROFILE_TYPE = readFileSync(join(process.cwd(), "scripts/check-profile-type.mongosh.js"), "utf8");
const MAP_RULES = readFileSync(join(process.cwd(), "scripts/check-map-rules.mongosh.js"), "utf8");

const VENUE_ID = new ObjectId("6a0000000000000000000001");
const ADMIN_ID = new ObjectId("6a0000000000000000000002");
const VENUE_DID = "did:test:venue";
const ADMIN_DID = "did:test:admin";
const EXACT = { lng: 18.064312, lat: 59.334591 };

const venue = () => ({
    _id: VENUE_ID,
    did: VENUE_DID,
    handle: "the-test-lounge",
    name: "The Test Lounge",
    circleType: "circle",
    circleLevel: "profile_child",
    publishStatus: "published",
    createdAt: new Date("2026-11-20"),
    createdBy: ADMIN_DID,
    parentCircleId: String(ADMIN_ID),
    enabledModules: ["home", "feed", "events"],
    metadata: {
        peerify: { managedIdentity: true, identityType: "venue", venueProfile: { addressVisibility: "private" } },
    },
    location: { country: "Sweden", city: "Stockholm", precision: 4, lngLat: EXACT },
});
const admin = () => ({ _id: ADMIN_ID, did: ADMIN_DID, handle: "admin", name: "Admin Person", circleType: "user" });

const run = (source: string, overrides: Partial<MongoshRunOptions> = {}) =>
    runMongoshScript(source, {
        env: {
            EXPECT_DB: "circles",
            FOCUS_HANDLE: "the-test-lounge",
            MONGODB_URI: "mongodb://ro:pw@127.0.0.1:27017/circles",
        },
        dbName: "circles",
        collections: {
            circles: [venue(), admin()],
            members: [
                {
                    _id: new ObjectId(),
                    circleId: String(VENUE_ID),
                    userDid: ADMIN_DID,
                    userGroups: ["admins", "members"],
                },
                { _id: new ObjectId(), circleId: String(VENUE_ID), userDid: "did:test:fan", userGroups: ["members"] },
            ],
            feeds: [{ _id: new ObjectId("6a0000000000000000000010"), circleId: String(VENUE_ID) }],
            posts: [{ _id: new ObjectId(), feedId: "6a0000000000000000000010" }],
            events: [{ _id: new ObjectId(), circleId: String(VENUE_ID) }],
            spaces: [],
        },
        ...overrides,
    });

// The wrapped form the first versions used, put back for the regression checks.
const wrapped = (source: string) =>
    source
        .replace(
            /circles\.findOne\(\n(\s*)\{ handle \},\n(\s*)\{\n/,
            "circles.findOne(\n$1{ handle },\n$2{ projection: {\n",
        )
        .replace(/\n(\s*)\},\n\);\nconst (pick|peerify) =/, "\n$1} },\n);\nconst $2 =");

const SECRETS = [
    String(VENUE_ID),
    String(ADMIN_ID),
    VENUE_DID,
    ADMIN_DID,
    "The Test Lounge",
    "Admin Person",
    "Stockholm",
    String(EXACT.lng),
    String(EXACT.lat),
    "pw@",
];

describe("check-profile-type", () => {
    test("a venue identity reads as one, with its did, flags, location fields and counts", () => {
        const { output, exitCode } = run(PROFILE_TYPE);
        expect(exitCode).toBeNull();
        for (const expected of [
            "circleType:                 circle",
            "circleLevel:                profile_child",
            "publishStatus:              published",
            "created (year-month):       2026-11",
            "has a did:                  yes",
            "metadata.peerify present:   yes",
            "managedIdentity:            true",
            "identityType:               venue",
            "venueProfile present:       yes",
            "=> venue identity:          yes",
            "parent:                     a personal profile",
            "location saved:             yes  (fields: country, city, lngLat, precision)",
            "enabled modules:            home, feed, events",
            "members:                    2",
            "admins:                     1",
            "creator is an admin:        yes",
            "posts:                      1",
            "events:                     1",
        ]) {
            expect(output).toContain(expected);
        }
    });

    test("the old, wrapped projection gives exactly the prod misread: everything unset, no did, no metadata", () => {
        const old = wrapped(PROFILE_TYPE);
        expect(old).not.toBe(PROFILE_TYPE);
        const { output } = run(old);
        for (const misread of [
            "circleType:                 unset",
            "has a did:                  no",
            "metadata.peerify present:   no",
            "=> venue identity:          no",
            "location saved:             no",
            "enabled modules:            none",
            "creator is an admin:        unknown (no creator stored)",
        ]) {
            expect(output).toContain(misread);
        }
        // The counts come from the id, so they were right even then.
        expect(output).toContain("members:                    2");
    });

    test("prints flags and counts only", () => {
        const { output } = run(PROFILE_TYPE);
        for (const secret of SECRETS) expect(output).not.toContain(secret);
    });

    test("refuses a wrong database, a missing handle or a handle that isn't unique", () => {
        expect(
            run(PROFILE_TYPE, {
                env: { EXPECT_DB: "peerify_staging", FOCUS_HANDLE: "x", MONGODB_URI: "mongodb://ro:pw@h/circles" },
            }).output,
        ).toContain('Refusing to run: connected to "circles", EXPECT_DB is "peerify_staging".');
        expect(
            run(PROFILE_TYPE, { env: { EXPECT_DB: "circles", MONGODB_URI: "mongodb://ro:pw@h/circles" } }).output,
        ).toContain("set FOCUS_HANDLE");
        const twice = run(PROFILE_TYPE, { collections: { circles: [venue(), { ...venue(), _id: new ObjectId() }] } });
        expect(twice.output).toContain("Refusing to run: 2 circles have the handle the-test-lounge; expected 1.");
        expect(twice.exitCode).toBe(1);
    });
});

describe("check-map-rules", () => {
    test("a venue identity with a map point passes R3 and R4; Private display fails R5", () => {
        const { output } = run(MAP_RULES);
        expect(output).toContain("R1 published:                         pass");
        expect(output).toContain("R3 venue identity (Spaces > Venues):  pass");
        expect(output).toContain("R4 has a map point:                   pass");
        expect(output).toContain("R5 address setting public (venues):   FAIL   (setting: private)");
        expect(output).toContain("=> pin for visitors and signed-in people: no");
    });

    test("the old, wrapped projection gives the prod misread: R3 and R4 FAIL", () => {
        const old = wrapped(MAP_RULES);
        expect(old).not.toBe(MAP_RULES);
        const { output } = run(old);
        expect(output).toContain("R3 venue identity (Spaces > Venues):  FAIL");
        expect(output).toContain("R4 has a map point:                   FAIL");
    });

    test("prints flags only", () => {
        const { output } = run(MAP_RULES);
        for (const secret of SECRETS) expect(output).not.toContain(secret);
    });
});

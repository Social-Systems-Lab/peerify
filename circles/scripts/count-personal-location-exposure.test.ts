// Run: IS_BUILD=true bun test scripts/count-personal-location-exposure.test.ts
// The F28 exposure count (scripts/count-personal-location-exposure.mongosh.js), run as written in the
// fake mongosh (lib/testing/fake-mongosh.ts), which reads find()'s second argument as the projection
// the way mongosh 2.8.3 does. BACKLOG 98 (2026-12-18): the first version wrapped that argument, got no
// did back, and counted 0 on paths 1, 2a, 2b, 3 and 5. Checks: the real counts per category and path;
// the old form really gives those zeros (and the new warning would flag it); counts only, no ids,
// DIDs, streets or coordinates; the guards refuse; nothing is written.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ObjectId } from "mongodb";
import { runMongoshScript, type MongoshRunOptions } from "@/lib/testing/fake-mongosh";

const SCRIPT = readFileSync(join(process.cwd(), "scripts/count-personal-location-exposure.mongosh.js"), "utf8");
const PASSWORD_FILE = "/etc/peerify-backup/mongo-backup.yaml";
const PASSWORD = "s3cret-test-pw";
const STREET = "Testgatan 12";
const EXACT = { lng: 18.064312, lat: 59.334591 };

const ids = {
    a1: new ObjectId("64b000000000000000000a01"),
    a2: new ObjectId("64b000000000000000000a02"),
    b1: new ObjectId("64b000000000000000000b01"),
    c1: new ObjectId("64b000000000000000000c01"),
    c2: new ObjectId("64b000000000000000000c02"),
    city: new ObjectId("64b0000000000000000000d1"),
};
const person = (key: keyof typeof ids, location: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
    _id: ids[key],
    did: `did:test:${key}`,
    handle: `person-${key}`,
    name: `Person ${key}`,
    circleType: "user",
    location: { country: "Sweden", city: "Stockholm", ...location },
    ...extra,
});

// A: exact, ticked (a1 with a street, a2 pin only); B: street level; C: exact, not ticked; and a city one.
const circles = () => [
    person("a1", { precision: 4, exactConfirmedAt: new Date("2026-10-01"), street: STREET, lngLat: EXACT }),
    person("a2", { precision: 4, exactConfirmedAt: new Date("2026-10-02"), lngLat: EXACT }),
    person("b1", { precision: 3, street: STREET, lngLat: EXACT }),
    person(
        "c1",
        { precision: 4, lngLat: EXACT },
        { offersVisible: true, tourTeamOfferings: [{ id: "o1", type: "spare_room" }] },
    ),
    person("c2", { precision: 4, lngLat: EXACT }),
    person("city", { precision: 2, lngLat: EXACT }),
];

// The pipelines join collections, which the fake doesn't evaluate: each answers with the DIDs (or, for
// bookmarks, the circle ids) its pipeline would return for this fixture.
const aggregates: MongoshRunOptions["aggregates"] = {
    chatConversations: () => [{ _id: "did:test:a1" }, { _id: "did:test:someone" }],
    chatMessageDocs: () => [{ _id: "did:test:b1" }],
    eventInvitations: () => [{ _id: "did:test:a1" }, { _id: "did:test:c2" }],
    members: () => [{ _id: "did:test:a2" }],
    tasks: () => [{ _id: "did:test:c2" }],
    circles: () => [{ _id: String(ids.b1) }],
    userRelationships: () => [{ _id: "did:test:a1" }, { _id: "did:test:city" }],
};

const run = (source = SCRIPT, overrides: Partial<MongoshRunOptions> = {}) =>
    runMongoshScript(source, {
        env: { EXPECT_DB: "peerify_staging" },
        hostname: "peerify-staging",
        dbName: "peerify_staging",
        collections: { circles: circles() },
        aggregates,
        files: { [PASSWORD_FILE]: `user: peerify_backup\npassword: ${PASSWORD}\n` },
        ...overrides,
    });

// The block of counts under one category heading, as { label: number }.
const section = (output: string, heading: string): Record<string, number> => {
    const block = output.split(`\n${heading}:\n`)[1]?.split("\n\n")[0] ?? "";
    return Object.fromEntries(
        block
            .split("\n")
            .map((l) => /^\s*(\d+)\s{2}(.+)$/.exec(l))
            .filter((m): m is RegExpExecArray => !!m)
            .map((m) => [m[2], Number(m[1])]),
    );
};

// Each listed label has this count (others in the block aren't checked).
const expectSome = (actual: Record<string, number>, wanted: Record<string, number>) => {
    for (const [label, value] of Object.entries(wanted)) expect([label, actual[label]]).toEqual([label, value]);
};

const A = "A. exact, ticked (street if stored, and the exact pin)";
const B = "B. street level (the street)";
const C = "C. exact, not ticked (a ~5 km grid pin)";

describe("count-personal-location-exposure", () => {
    test("counts each category on each path from the profiles' DIDs", () => {
        const { output, exitCode, calls } = run();
        expect(exitCode).toBeNull();
        expect(output).toContain("Done. Nothing was written.");
        expect(output).not.toContain("WARNING");
        expect(section(output, A)).toEqual({
            profiles: 2,
            "1. chat (shared conversation or sent a message)": 1, // a1
            "2a. event invites: invited to an event": 1, // a1
            "2b. event invites: follows a circle someone else created": 1, // a2
            "3. shifts: confirmed someone else's attendance": 0,
            "4. bookmarked or pinned by another account": 0,
            "5. picker search: has an accepted connection": 1, // a1
            "6. Offers map: a listed Crew offer, shown": 0,
            "on at least one of the paths above": 2,
            "on none of them": 0,
            "in a chat, an event invite list or a shift with someone else (1-3)": 2,
            "on a path, and created before the fix went live (2026-12-05 16:44 UTC)": 2,
        });
        expectSome(section(output, B), {
            profiles: 1,
            "1. chat (shared conversation or sent a message)": 1, // b1 sent a message
            "4. bookmarked or pinned by another account": 1,
            "on at least one of the paths above": 1,
        });
        expectSome(section(output, C), {
            profiles: 2,
            "2a. event invites: invited to an event": 1, // c2
            "3. shifts: confirmed someone else's attendance": 1, // c2
            "6. Offers map: a listed Crew offer, shown": 1, // c1
            "on at least one of the paths above": 2,
        });
        // The profiles are read with a plain projection that includes did.
        const profileReads = calls.filter(
            (c) => c.name === "circles.find" && JSON.stringify(c.args[1]).includes("did"),
        );
        expect(profileReads.length).toBe(3);
        expect(profileReads.every((c) => JSON.stringify(c.args[1]) === `{"_id":1,"did":1}`)).toBe(true);
    });

    test("the old, wrapped projection got no did back: 0 on paths 1, 2a, 2b, 3 and 5, and the guard says so", () => {
        const old = SCRIPT.replace(
            "circles.find({ $and: [PERSONAL, filter] }, { _id: 1, did: 1 })",
            "circles.find({ $and: [PERSONAL, filter] }, { projection: { _id: 1, did: 1 } })",
        );
        expect(old).not.toBe(SCRIPT);
        const { output } = run(old);
        const a = section(output, A);
        expect(a.profiles).toBe(2);
        for (const path of [
            "1. chat (shared conversation or sent a message)",
            "2a. event invites: invited to an event",
            "2b. event invites: follows a circle someone else created",
            "3. shifts: confirmed someone else's attendance",
            "5. picker search: has an accepted connection",
        ]) {
            expect(a[path]).toBe(0);
        }
        expect(output).toContain("WARNING: 2 of these came back without a did");
    });

    test("a profile created after the fix went live is on a path but not counted as before it", () => {
        const late = new ObjectId(Math.floor(new Date("2026-12-10T12:00:00Z").getTime() / 1000));
        const collections = { circles: circles().map((c) => (c.did === "did:test:a1" ? { ...c, _id: late } : c)) };
        const a = section(run(SCRIPT, { collections }).output, A);
        expect(a["on at least one of the paths above"]).toBe(2);
        expect(a["on a path, and created before the fix went live (2026-12-05 16:44 UTC)"]).toBe(1);
    });

    test("prints counts only: no ids, DIDs, handles, names, streets, cities, coordinates or the password", () => {
        const { output } = run();
        for (const secret of [
            ...Object.values(ids).map(String),
            "did:test",
            "person-",
            "Person ",
            STREET,
            "Stockholm",
            String(EXACT.lng),
            String(EXACT.lat),
            PASSWORD,
        ]) {
            expect(output).not.toContain(secret);
        }
        expect(output).toContain("Counts only.");
    });

    test("refuses without EXPECT_DB, on another box, with a mismatched database, or without the password", () => {
        expect(run(SCRIPT, { env: {} }).output).toContain("Refusing to run: set EXPECT_DB");
        expect(run(SCRIPT, { hostname: "laptop" }).output).toContain('Refusing to run: this box is "laptop"');
        expect(run(SCRIPT, { env: { EXPECT_DB: "circles" } }).output).toContain(
            'on peerify-staging the database is peerify_staging, but EXPECT_DB is "circles"',
        );
        expect(run(SCRIPT, { files: {} }).output).toContain("Refusing to run: can't read");
        expect(run(SCRIPT, { databases: ["admin"] }).output).toContain('there is no database "peerify_staging"');
        for (const refused of [run(SCRIPT, { env: {} }), run(SCRIPT, { hostname: "laptop" })]) {
            expect(refused.exitCode).toBe(1);
        }
    });

    test("on prod it reads circles on peerify-prod", () => {
        const { output, exitCode } = run(SCRIPT, {
            env: { EXPECT_DB: "circles" },
            hostname: "peerify-prod",
            dbName: "circles",
            databases: ["admin", "circles"],
        });
        expect(exitCode).toBeNull();
        expect(output).toContain("Database circles on peerify-prod");
    });
});

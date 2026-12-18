// Run: IS_BUILD=true bun test scripts/count-personal-location-before-oct19.test.ts
// The F28 count for the period before the 2026-10-19 location fixes reached prod
// (scripts/count-personal-location-before-oct19.mongosh.js), run as written in the fake mongosh
// (lib/testing/fake-mongosh.ts), which reads find()'s second argument as the projection the way
// mongosh 2.8.3 does. Checks: every precision with a stored point or street is counted (the picker
// stored both at every precision); only accounts that existed before FIX_LIVE; paths 1-4 from the
// DIDs, path 5 = all; no WARNING with the plain projection; counts only; the guards refuse.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ObjectId } from "mongodb";
import { runMongoshScript, type MongoshRunOptions } from "@/lib/testing/fake-mongosh";

const SCRIPT = readFileSync(join(process.cwd(), "scripts/count-personal-location-before-oct19.mongosh.js"), "utf8");
const PASSWORD_FILE = "/etc/peerify-backup/mongo-backup.yaml";
const PASSWORD = "s3cret-test-pw";
const STREET = "Testgatan 12";
const EXACT = { lng: 18.064312, lat: 59.334591 };

const at = (iso: string, n: number) => {
    const hex = Math.floor(new Date(iso).getTime() / 1000).toString(16);
    return new ObjectId(hex + n.toString(16).padStart(16, "0"));
};
const ids = {
    exact: at("2026-06-01T00:00:00Z", 1),
    street: at("2026-06-01T00:00:00Z", 2),
    city: at("2026-06-01T00:00:00Z", 3), // city level, but the picker stored point and street
    cityStreetOnly: at("2026-06-01T00:00:00Z", 4),
    noPrecision: at("2026-06-01T00:00:00Z", 5),
    between: at("2026-10-25T00:00:00Z", 6), // after the first fix commit, before the default FIX_LIVE
    late: at("2026-11-20T00:00:00Z", 7), // after FIX_LIVE: not counted
    nothingStored: at("2026-06-01T00:00:00Z", 8), // town only: not counted
    venue: at("2026-06-01T00:00:00Z", 9), // not personal: not counted
};
type Key = keyof typeof ids;
const person = (key: Key, location: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
    _id: ids[key],
    did: `did:test:${key}`,
    handle: `person-${key}`,
    name: `Person ${key}`,
    circleType: "user",
    location: { country: "Sweden", city: "Stockholm", ...location },
    ...extra,
});

const circles = () => [
    person("exact", { precision: 4, street: STREET, lngLat: EXACT }),
    person("street", { precision: 3, street: STREET, lngLat: EXACT }),
    person("city", { precision: 2, street: STREET, lngLat: EXACT }),
    person("cityStreetOnly", { precision: 1, street: STREET }),
    person("noPrecision", { lngLat: EXACT }),
    person("between", { precision: 2, lngLat: EXACT }),
    person("late", { precision: 4, street: STREET, lngLat: EXACT }),
    person("nothingStored", { precision: 2 }),
    person("venue", { precision: 4, street: STREET, lngLat: EXACT }, { circleType: "circle" }),
];

// Joined pipelines aren't evaluated by the fake: each answers with what it would return here.
const aggregates: MongoshRunOptions["aggregates"] = {
    chatConversations: () => [{ _id: "did:test:exact" }, { _id: "did:test:late" }],
    chatMessageDocs: () => [{ _id: "did:test:city" }],
    eventInvitations: () => [{ _id: "did:test:street" }],
    members: () => [{ _id: "did:test:city" }, { _id: "did:test:between" }],
    tasks: () => [{ _id: "did:test:noPrecision" }],
    circles: () => [{ _id: String(ids.cityStreetOnly) }],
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

const EXACT_H = "Exact (precision 4), with a stored point or street";
const STREET_H = "Street level (precision 3), with a stored point or street";
const CITY_H = "City or coarser (precision 2, 1, 0 or none), with a stored point or street";
const BEFORE_COMMIT = "  of which created before the first fix commit (2026-10-19T08:42Z)";
const P1 = "1. chat (shared conversation or sent a message)";
const P2A = "2a. event invites: invited to an event";
const P2B = "2b. event invites: follows a circle someone else created";
const P3 = "3. shifts: confirmed someone else's attendance";
const P4 = "4. bookmarked or pinned by another account";
const P5 = "5. picker name search: anyone signed in could find them (all)";
const ANY = "on at least one of paths 1-4";
const CIS = "in a chat, an event invite list or a shift with someone else (1-3)";

describe("count-personal-location-before-oct19", () => {
    test("counts every precision with a stored point or street, by path, before FIX_LIVE", () => {
        const { output, exitCode, calls } = run();
        expect(exitCode).toBeNull();
        expect(output).toContain("Done. Nothing was written.");
        expect(output).toContain("Accounts created before 2026-11-02T15:17Z (FIX_LIVE)");
        expect(output).not.toContain("WARNING");
        // "late" is in a chat but was created after FIX_LIVE; the venue isn't personal.
        expect(section(output, EXACT_H)).toEqual({
            profiles: 1,
            [BEFORE_COMMIT]: 1,
            [P1]: 1,
            [P2A]: 0,
            [P2B]: 0,
            [P3]: 0,
            [P4]: 0,
            [P5]: 1,
            [ANY]: 1,
            [CIS]: 1,
        });
        expect(section(output, STREET_H)).toEqual({
            profiles: 1,
            [BEFORE_COMMIT]: 1,
            [P1]: 0,
            [P2A]: 1,
            [P2B]: 0,
            [P3]: 0,
            [P4]: 0,
            [P5]: 1,
            [ANY]: 1,
            [CIS]: 1,
        });
        // city, cityStreetOnly, noPrecision, between; not nothingStored.
        expect(section(output, CITY_H)).toEqual({
            profiles: 4,
            [BEFORE_COMMIT]: 3, // "between" was created after the first fix commit
            [P1]: 1, // city sent a message
            [P2A]: 0,
            [P2B]: 2, // city, between
            [P3]: 1, // noPrecision
            [P4]: 1, // cityStreetOnly
            [P5]: 4,
            [ANY]: 4,
            [CIS]: 3,
        });
        expect(section(output, "All precisions")).toEqual({
            "profiles with a stored point or street": 6,
            "  of which a street stored": 4, // exact, street, city, cityStreetOnly
            [ANY]: 6,
        });
        const profileReads = calls.filter(
            (c) => c.name === "circles.find" && JSON.stringify(c.args[1]).includes("did"),
        );
        expect(profileReads.length).toBe(3);
        expect(profileReads.every((c) => JSON.stringify(c.args[1]) === `{"_id":1,"did":1}`)).toBe(true);
    });

    test("an earlier FIX_LIVE leaves out accounts created after it", () => {
        const { output } = run(SCRIPT, { env: { EXPECT_DB: "peerify_staging", FIX_LIVE: "2026-10-23T08:00:00Z" } });
        expect(output).toContain("Accounts created before 2026-10-23T08:00Z (FIX_LIVE)");
        expect(section(output, CITY_H).profiles).toBe(3);
        expect(section(output, "All precisions")["profiles with a stored point or street"]).toBe(5);
    });

    test("the wrapped projection would lose the did: paths 1-3 drop to 0 and the guard says so", () => {
        const old = SCRIPT.replace("{ _id: 1, did: 1 }", "{ projection: { _id: 1, did: 1 } }");
        expect(old).not.toBe(SCRIPT);
        const { output } = run(old);
        const city = section(output, CITY_H);
        expect([city[P1], city[P2B], city[P3]]).toEqual([0, 0, 0]);
        expect(output).toContain("WARNING: 4 of these came back without a did");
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

    test("refuses without EXPECT_DB, on another box, with a mismatched database, a bad FIX_LIVE, or no password", () => {
        expect(run(SCRIPT, { env: {} }).output).toContain("Refusing to run: set EXPECT_DB");
        expect(run(SCRIPT, { hostname: "laptop" }).output).toContain('Refusing to run: this box is "laptop"');
        expect(run(SCRIPT, { env: { EXPECT_DB: "circles" } }).output).toContain(
            'on peerify-staging the database is peerify_staging, but EXPECT_DB is "circles"',
        );
        for (const bad of ["soon", "2026-10-01T00:00:00Z", "2026-12-05T16:44:00Z"]) {
            const refused = run(SCRIPT, { env: { EXPECT_DB: "peerify_staging", FIX_LIVE: bad } });
            expect(refused.output).toContain("Refusing to run: FIX_LIVE must be a date");
            expect(refused.exitCode).toBe(1);
        }
        expect(run(SCRIPT, { files: {} }).output).toContain("Refusing to run: can't read");
        expect(run(SCRIPT, { databases: ["admin"] }).output).toContain('there is no database "peerify_staging"');
    });

    test("on prod it reads circles on peerify-prod, and writes nothing", () => {
        const { output, exitCode, calls } = run(SCRIPT, {
            env: { EXPECT_DB: "circles", FIX_LIVE: "2026-11-02T15:17:00Z" },
            hostname: "peerify-prod",
            dbName: "circles",
            databases: ["admin", "circles"],
        });
        expect(exitCode).toBeNull();
        expect(output).toContain("Database circles on peerify-prod");
        const allowed = /\.(find|countDocuments|aggregate)$|^(Mongo|connect|getDB|auth|adminCommand)/;
        expect(calls.filter((c) => !allowed.test(c.name)).map((c) => c.name)).toEqual([]);
    });
});

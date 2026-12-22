// Run: IS_BUILD=true bun test scripts/count-venue-locations.test.ts
// The read-only BACKLOG 96 venue count (scripts/count-venue-locations.mongosh.js), run as written in the
// fake mongosh (lib/testing/fake-mongosh.ts, mongosh 2.8.3's argument rules). Checks: who counts as a
// venue; the display-setting and stored-location groups; who keeps a pin after BACKLOG 96 and who gets
// none until the owner picks a spot; today's signed-out pin; counts only; the guards; nothing is written.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ObjectId } from "mongodb";
import { runMongoshScript, type MongoshRunOptions } from "@/lib/testing/fake-mongosh";

const SCRIPT = readFileSync(join(process.cwd(), "scripts/count-venue-locations.mongosh.js"), "utf8");
const PASSWORD_FILE = "/etc/peerify-backup/mongo-backup.yaml";
const STREET = "Testgatan 12";
const ADDRESS = "Testgatan 12, 111 22 Stockholm";
const POINT = { lng: 18.064312, lat: 59.334591 };

let n = 0;
const venue = (venueProfile: Record<string, unknown> | undefined, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did: `did:test:${++n}`,
    handle: `handle-${n}`,
    name: `Name ${n}`,
    circleType: "circle",
    publishStatus: "published",
    metadata: { peerify: { managedIdentity: true, identityType: "venue", ...(venueProfile ? { venueProfile } : {}) } },
    ...extra,
});
const loc = (extra: Record<string, unknown>) => ({ country: "Sweden", city: "Stockholm", ...extra });
const confirmedAt = new Date("2026-12-01T10:00:00Z");

const fixture = () => {
    n = 0;
    return [
        // V1: Public, confirmed exact, point, street and address: keeps its pin.
        venue(
            { addressVisibility: "public", address: ADDRESS, venueTags: ["Bar"] },
            { location: loc({ precision: 4, exactConfirmedAt: confirmedAt, street: STREET, lngLat: POINT }) },
        ),
        // V2: Public, exact not confirmed: grid pin today, none after.
        venue({ addressVisibility: "public" }, { location: loc({ precision: 4, lngLat: POINT }) }),
        // V3: Approximate, confirmed exact, House venue: ~1 km pin today.
        venue(
            { addressVisibility: "city_area", venueTags: ["House venue", "Outdoor"] },
            { location: loc({ precision: 4, exactConfirmedAt: confirmedAt, lngLat: POINT }) },
        ),
        // V4: Private, street precision with a street.
        venue({ addressVisibility: "private" }, { location: loc({ precision: 3, street: STREET, lngLat: POINT }) }),
        // V5: no display setting (counts as Private), confirmed exact.
        venue({}, { location: loc({ precision: 4, exactConfirmedAt: confirmedAt, lngLat: POINT }) }),
        // V6: an unknown display value, a draft.
        venue(
            { addressVisibility: "everyone" },
            { location: loc({ precision: 2, lngLat: POINT }), publishStatus: "draft" },
        ),
        // V7: Public but no point.
        venue({ addressVisibility: "public" }, { location: loc({ precision: 2 }) }),
        // V8: Approximate at region level: no pin today.
        venue({ addressVisibility: "city_area" }, { location: { country: "Sweden", precision: 1, lngLat: POINT } }),
        // V9: legacy House venue (venueType, no venueTags), Private, no location, publishStatus unset.
        venue({ addressVisibility: "private", venueType: "House venue" }, { publishStatus: undefined }),
        // Not venues: a band with Public settings, a non-managed "venue", a personal profile.
        {
            _id: new ObjectId(),
            circleType: "circle",
            metadata: {
                peerify: { managedIdentity: true, identityType: "band", venueProfile: { addressVisibility: "public" } },
            },
            location: loc({ precision: 4, exactConfirmedAt: confirmedAt, lngLat: POINT }),
        },
        {
            _id: new ObjectId(),
            circleType: "circle",
            metadata: { peerify: { identityType: "venue", venueProfile: { addressVisibility: "public" } } },
            location: loc({ precision: 4, lngLat: POINT }),
        },
        { _id: new ObjectId(), circleType: "user", location: loc({ precision: 2, lngLat: POINT }) },
    ].map((doc) => {
        if ("publishStatus" in doc && doc.publishStatus === undefined)
            delete (doc as Record<string, unknown>).publishStatus;
        return doc;
    });
};

const run = (overrides: Partial<MongoshRunOptions> = {}) =>
    runMongoshScript(SCRIPT, {
        env: { EXPECT_DB: "peerify_staging" },
        hostname: "peerify-staging",
        dbName: "peerify_staging",
        collections: { circles: fixture() },
        files: { [PASSWORD_FILE]: "password: test-pw\n" },
        ...overrides,
    });

const counts = (output: string): Record<string, number> =>
    Object.fromEntries(
        output
            .split("\n")
            .map((l) => /^\s*(\d+)\s{2}(.+)$/.exec(l))
            .filter((m): m is RegExpExecArray => !!m)
            .map((m) => [m[2], Number(m[1])]),
    );

describe("count-venue-locations", () => {
    test("counts venues by display setting, stored location, what BACKLOG 96 changes and today's pin", () => {
        const { output, exitCode } = run();
        expect(exitCode).toBeNull();
        expect(output).not.toContain("WARNING");
        expect(counts(output)).toEqual({
            "all (drafts included)": 9,
            "  published": 8,
            "  not published (draft or pending)": 1,
            Public: 3,
            "Approximate (city_area)": 2,
            Private: 2,
            "missing (counts as Private)": 1,
            "another value (counts as Private)": 1,
            "no valid point stored": 2,
            "precision 4 (exact), confirmed": 3,
            "precision 4 (exact), not confirmed": 1,
            "precision 3 (street)": 1,
            "precision 2 or coarser (city, region, country)": 3,
            "no precision stored": 1,
            "a street stored (location.street)": 2,
            "a full address stored (venueProfile.address)": 1,
            'tagged "House venue"': 2,
            "keep their pin as is (Public, confirmed exact, with a point)": 1,
            "no pin until the owner picks a public spot": 8,
            "  of which with a point stored (must not become public)": 6,
            "    display not Public": 5,
            "    display Public, but not confirmed exact": 1,
            "  of which with no point stored (no pin today either)": 2,
            '  of which tagged "House venue" (meeting spot, item 96)': 2,
            "  of which with a street or full address stored (the clean-up script's job)": 1,
            "exact pin (Public, confirmed exact)": 1,
            "pin on the ~5 km grid (Public, exact not confirmed)": 1,
            "pin 500 m-1 km away (Approximate)": 1,
            "no pin": 5,
        });
        expect(output).toContain("Total that would change: 8 of 9.");
        expect(output).toContain("Done. Nothing was written.");
    });

    test("no venue below Public plus confirmed exact keeps a pin", () => {
        for (const [visibility, location] of [
            ["city_area", loc({ precision: 4, exactConfirmedAt: confirmedAt, lngLat: POINT })],
            ["private", loc({ precision: 4, exactConfirmedAt: confirmedAt, lngLat: POINT })],
            [undefined, loc({ precision: 4, exactConfirmedAt: confirmedAt, lngLat: POINT })],
            ["public", loc({ precision: 4, lngLat: POINT })],
            ["public", loc({ precision: 3, exactConfirmedAt: confirmedAt, lngLat: POINT })],
            ["public", loc({ precision: 4, exactConfirmedAt: confirmedAt })],
        ] as const) {
            n = 0;
            const profile = visibility ? { addressVisibility: visibility } : {};
            const { output } = run({ collections: { circles: [venue(profile, { location })] } });
            const c = counts(output);
            expect(c["keep their pin as is (Public, confirmed exact, with a point)"]).toBe(0);
            expect(c["no pin until the owner picks a public spot"]).toBe(1);
        }
    });

    test("prints counts only", () => {
        const { output } = run();
        for (const secret of [
            "did:test",
            "handle-",
            "Name ",
            STREET,
            ADDRESS,
            "Stockholm",
            String(POINT.lng),
            String(POINT.lat),
            "test-pw",
        ]) {
            expect(output).not.toContain(secret);
        }
        expect(/[0-9a-f]{24}/.test(output)).toBe(false);
    });

    test("only counts: no find, findOne or aggregate (so no projection to get wrong), and no write", () => {
        // The fake throws on any write, so a clean exit also proves nothing was written.
        const { calls, exitCode } = run();
        expect(exitCode).toBeNull();
        expect(calls).toEqual([]);
    });

    test("refuses without EXPECT_DB, on another box, a mismatched database, a missing database or without the password", () => {
        expect(run({ env: {} }).output).toContain("Refusing to run: set EXPECT_DB");
        expect(run({ hostname: "laptop" }).output).toContain('this box is "laptop"');
        expect(run({ env: { EXPECT_DB: "circles" } }).output).toContain('but EXPECT_DB is "circles"');
        expect(run({ files: {} }).output).toContain("can't read");
        expect(run({ databases: ["other"] }).output).toContain('there is no database "peerify_staging"');
        expect(run({ env: {} }).exitCode).toBe(1);
    });
});

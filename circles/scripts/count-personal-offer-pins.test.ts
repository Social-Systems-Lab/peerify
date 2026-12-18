// Run: IS_BUILD=true bun test scripts/count-personal-offer-pins.test.ts
// The read-only count of personal offer pins (scripts/count-personal-offer-pins.mongosh.js), run as
// written in the fake mongosh (lib/testing/fake-mongosh.ts, mongosh 2.8.3's argument rules). Checks:
// who is on the Offers map the way getOfferMapPins decides it; pins are listed offers; the location
// breakdown; counts only; the guards refuse; nothing is written.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ObjectId } from "mongodb";
import { runMongoshScript, type MongoshRunOptions } from "@/lib/testing/fake-mongosh";

const SCRIPT = readFileSync(join(process.cwd(), "scripts/count-personal-offer-pins.mongosh.js"), "utf8");
const PASSWORD_FILE = "/etc/peerify-backup/mongo-backup.yaml";
const STREET = "Testgatan 12";
const EXACT = { lng: 18.064312, lat: 59.334591 };
const OFFSET = { bearingDeg: 45, distanceM: 300 };

let n = 0;
const circle = (extra: Record<string, unknown>) => ({
    _id: new ObjectId(),
    did: `did:test:${++n}`,
    handle: `handle-${n}`,
    name: `Name ${n}`,
    circleType: "user",
    offersVisible: true,
    tourTeamOfferings: [{ id: `o${n}`, type: "spare_room" }],
    ...extra,
});
const loc = (extra: Record<string, unknown>) => ({ country: "Sweden", city: "Stockholm", ...extra });

const fixture = () => {
    n = 0;
    return [
        // On the map, personal:
        circle({
            location: loc({ precision: 4, exactConfirmedAt: new Date(), street: STREET, lngLat: EXACT }),
            offerPinOffset: OFFSET,
            tourTeamOfferings: [
                { id: "a", type: "spare_room" },
                { id: "b", type: "local_transport" },
                { id: "c", type: "hosting_show" },
            ],
        }),
        circle({ location: loc({ precision: 4, lngLat: EXACT }), offerPinOffset: OFFSET }),
        circle({ location: loc({ precision: 3, street: STREET, lngLat: EXACT }) }),
        circle({ location: loc({ precision: 2, lngLat: EXACT }), offerPinOffset: OFFSET, publishStatus: "published" }),
        circle({ location: loc({ precision: 2 }) }), // no coordinates
        circle({ location: loc({ precision: 1 }) }), // Region, no coordinates
        // Not on the map:
        circle({ location: loc({ precision: 4, lngLat: EXACT }), offersVisible: false }),
        circle({ location: loc({ precision: 4, lngLat: EXACT }), publishStatus: "draft" }),
        circle({
            location: loc({ precision: 4, lngLat: EXACT }),
            tourTeamOfferings: [{ id: "x", type: "hosting_show" }],
        }),
        circle({ location: loc({ precision: 4, lngLat: EXACT }), tourTeamOfferings: [] }),
        // Venues (one on the map with two pins), and a band, which never gets offer pins:
        circle({
            circleType: "circle",
            metadata: { peerify: { identityType: "venue" } },
            location: loc({ precision: 4, lngLat: EXACT }),
            tourTeamOfferings: [
                { id: "v1", type: "promotion" },
                { id: "v2", type: "custom" },
            ],
        }),
        circle({
            circleType: "circle",
            metadata: { peerify: { identityType: "band" } },
            location: loc({ precision: 4, lngLat: EXACT }),
        }),
    ];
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

describe("count-personal-offer-pins", () => {
    test("counts personal and venue offers on the map, and the personal profiles' stored precision", () => {
        const { output, exitCode } = run();
        expect(exitCode).toBeNull();
        expect(output).not.toContain("WARNING");
        expect(counts(output)).toEqual({
            "personal profiles with offers on the map": 6,
            "  their pins (one per listed offer)": 7, // 2 + 1 + 1 + 1 + 1 + 1; the Show space isn't listed
            "venues with offers on the map (unchanged by the stopgap)": 1,
            "  their pins": 2,
            "with a street stored": 2,
            "precision 4 (exact), ticked to show publicly": 1,
            "precision 4 (exact), not ticked": 1,
            "precision 3 (street)": 1,
            "precision 2 or coarser (city, region, country)": 3,
            "no precision stored": 0,
            "  set to Region or Country: no offer pin since the 18 December stopgap": 1,
            "street stored or precision 3-4 (more than an area)": 3,
            "with coordinates: had a pin": 4,
            "  of which 200-400 m from the stored point (offset stored)": 3,
            "  of which on the ~5 km grid (no offset stored)": 1,
            "without coordinates: no pin drawn": 2,
        });
        expect(output).toContain("Done. Nothing was written.");
    });

    test("prints counts only", () => {
        const { output } = run();
        for (const secret of [
            "did:test",
            "handle-",
            "Name ",
            STREET,
            "Stockholm",
            String(EXACT.lng),
            String(EXACT.lat),
            "test-pw",
        ]) {
            expect(output).not.toContain(secret);
        }
        expect(/[0-9a-f]{24}/.test(output)).toBe(false);
    });

    test("refuses without EXPECT_DB, on another box, a mismatched database or without the password", () => {
        expect(run({ env: {} }).output).toContain("Refusing to run: set EXPECT_DB");
        expect(run({ hostname: "laptop" }).output).toContain('this box is "laptop"');
        expect(run({ env: { EXPECT_DB: "circles" } }).output).toContain('but EXPECT_DB is "circles"');
        expect(run({ files: {} }).output).toContain("can't read");
        expect(run({ env: {} }).exitCode).toBe(1);
    });

    test("reads offers with a plain projection, so they come back", () => {
        const { calls } = run();
        const reads = calls.filter((c) => c.name === "circles.find");
        expect(reads.length).toBe(2);
        for (const read of reads) expect(read.args[1]).toEqual({ _id: 0, "tourTeamOfferings.type": 1 });
    });
});

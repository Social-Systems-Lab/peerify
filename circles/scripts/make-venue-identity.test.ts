// Run: IS_BUILD=true bun test scripts/make-venue-identity.test.ts
// The one-off venue fix (Tim, 2026-12-17: the-secret-lounge on prod is a bare circle with members,
// posts and an event, but no circleType, creator, modules or Peerify flags). No real database: the
// guards run as a process pointed at a port nothing listens on, and the rest runs against an
// in-memory stand-in that records every write.

import { describe, expect, test } from "bun:test";
import { spawnSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";
import { ObjectId } from "mongodb";
import { defaultUserGroups, features, getDefaultAccessRules, getDefaultModules } from "@/lib/data/constants";
import { PEERIFY_DEFAULT_VENUE_AVATAR_URL, isPeerifyVenueIdentity } from "@/lib/peerify/artist-profile";
import { hasFeatureAccessIgnoringVerification } from "@/lib/auth/client-auth";
import {
    DEFAULT_ACCESS_RULES,
    DEFAULT_USER_GROUPS,
    Refusal,
    VENUE_AVATAR_URL,
    VENUE_MODULES,
    run,
    type Db,
} from "./make-venue-identity";

// ---- a tiny in-memory stand-in for the collections the script uses ----
type Doc = Record<string, any>;
const get = (doc: Doc, path: string) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), doc as any);
const same = (a: unknown, b: unknown) => String(a) === String(b);
const matches = (doc: Doc, filter: Doc): boolean =>
    Object.entries(filter).every(([key, cond]) => {
        if (key === "$or") return (cond as Doc[]).some((f) => matches(doc, f));
        if (key === "$and") return (cond as Doc[]).every((f) => matches(doc, f));
        const value = get(doc, key);
        if (cond && typeof cond === "object" && !(cond instanceof ObjectId) && !Array.isArray(cond)) {
            if ("$exists" in cond) return (value !== undefined) === cond.$exists;
            if ("$ne" in cond) return Array.isArray(value) ? !value.includes(cond.$ne) : !same(value, cond.$ne);
            if ("$in" in cond) return (cond.$in as unknown[]).some((v) => same(v, value));
        }
        if (cond === null) return value === undefined || value === null;
        if (Array.isArray(value)) return value.some((v) => same(v, cond));
        return value !== undefined && same(value, cond);
    });
const makeDb = (data: Record<string, Doc[]>) => {
    const writes: string[] = [];
    const db: Db = {
        collection: (name: string) => {
            data[name] ??= [];
            const docs = data[name];
            return {
                countDocuments: async (f: Doc) => docs.filter((d) => matches(d, f)).length,
                findOne: async (f: Doc) => docs.find((d) => matches(d, f)) ?? null,
                find: (f: Doc) => ({ toArray: async () => docs.filter((d) => matches(d, f)) }),
                updateOne: async (f: Doc, update: Doc) => {
                    writes.push(`${name}.updateOne`);
                    const doc = docs.find((d) => matches(d, f));
                    if (!doc) return { matchedCount: 0, modifiedCount: 0 };
                    for (const [path, value] of Object.entries(update.$set ?? {})) {
                        const keys = path.split(".");
                        let target = doc;
                        for (const k of keys.slice(0, -1)) target = target[k] ??= {};
                        target[keys[keys.length - 1]] = value;
                    }
                    return { matchedCount: 1, modifiedCount: 1 };
                },
            };
        },
    };
    return { db, writes };
};

// ---- a circle shaped like the prod one ----
const VENUE_ID = new ObjectId("6af8f600c3d4e5f601234567"); // a November 2026 timestamp
const ADMIN_DID = "admin-did-0001";
const PERSONAL_ID = new ObjectId();
const OTHER_ID = new ObjectId();
const LOCATION = { city: "Cape Town", lngLat: { lng: 18.4712345, lat: -33.9367891 }, precision: 4 };
const fixture = (circle: Doc = {}): Record<string, Doc[]> => ({
    circles: [
        { _id: VENUE_ID, handle: "the-secret-lounge", name: "The Secret Lounge", description: "Shows", ...circle },
        { _id: PERSONAL_ID, did: ADMIN_DID, circleType: "user", handle: "tim", name: "Tim", email: "t@example.org" },
        { _id: OTHER_ID, handle: "other-circle", name: "Other", circleType: "circle", enabledModules: ["home"] },
    ],
    members: [
        { circleId: String(VENUE_ID), userDid: ADMIN_DID, userGroups: ["admins", "moderators", "members"] },
        ...[1, 2, 3, 4, 5].map((i) => ({ circleId: String(VENUE_ID), userDid: `fan-${i}`, userGroups: ["members"] })),
    ],
    feeds: [{ _id: new ObjectId(), circleId: String(VENUE_ID), handle: "default" }],
    posts: [] as Doc[],
    events: [{ _id: new ObjectId(), circleId: String(VENUE_ID), title: "6 December show" }],
    eventRsvps: [{ eventId: "e1", userDid: "fan-1" }],
    reviews: [{ circleId: String(VENUE_ID), rating: 5 }],
    chatRooms: [] as Doc[],
});
const withPosts = (data: Record<string, Doc[]>) => {
    data.posts = [{ feedId: String(data.feeds[0]._id) }, { feedId: String(data.feeds[0]._id) }];
    return data;
};
const opts = (apply: boolean) => ({ handle: "the-secret-lounge", apply, dbName: "peerify_staging" });
const NEW_DID = () => "generated-did-for-test";
const refusal = (p: Promise<unknown>) =>
    p.then(
        () => "no refusal",
        (e) => (e instanceof Refusal ? e.message : `other error: ${e}`),
    );

const EXPECTED_FIELDS = [
    "circleType",
    "parentCircleId",
    "circleLevel",
    "publishStatus",
    "createdBy",
    "createdAt",
    "enabledModules",
    "userGroups",
    "accessRules",
    "questionnaire",
    "showAdminsPublicly",
    "picture",
    "did",
    "metadata",
];

describe("the copied defaults are the app's own", () => {
    test("modules, groups, access rules and avatar match what Create → Venue stores", () => {
        expect(VENUE_MODULES).toEqual([...getDefaultModules("circle"), "events"]);
        expect(DEFAULT_USER_GROUPS).toEqual(defaultUserGroups as unknown as typeof DEFAULT_USER_GROUPS);
        expect(DEFAULT_ACCESS_RULES).toEqual(getDefaultAccessRules());
        expect(VENUE_AVATAR_URL).toBe(PEERIFY_DEFAULT_VENUE_AVATAR_URL);
    });

    test("Create → Venue still stores these marks and modules", () => {
        const wizard = readFileSync(join(process.cwd(), "src/components/circle-wizard/actions.ts"), "utf8");
        expect(wizard).toContain('enabledModules: Array.from(new Set([...getDefaultModules("circle"), "events"])),');
        expect(wizard).toContain('managedIdentity: true,\n                        identityType: "venue",');
        expect(wizard).toContain('circleLevel: "profile_child",');
    });
});

describe("dry run (the default)", () => {
    test("writes nothing and lists every field it would set", async () => {
        const data = withPosts(fixture());
        const snapshot = JSON.stringify(data);
        const { db, writes } = makeDb(data);
        const out = await run(db, opts(false), NEW_DID);
        expect(writes).toEqual([]);
        expect(JSON.stringify(data)).toBe(snapshot);
        expect(out).toContain(`Fields it sets (${EXPECTED_FIELDS.length}): ${EXPECTED_FIELDS.join(", ")}`);
        expect(out).toContain("Members: 6. Admins: 1.");
        expect(out).toContain("Feeds: 1. Posts: 2. Events: 1. Reviews: 1. Chat rooms: 0. (Not changed.)");
        expect(out[out.length - 1].startsWith("Dry run: nothing written.")).toBe(true);
    });

    test("prints no names, handles, ids, dids or coordinates", async () => {
        const { db } = makeDb(withPosts(fixture({ location: LOCATION, did: "existing-did-xyz" })));
        const text = (await run(db, opts(false), NEW_DID)).join("\n");
        for (const secret of [
            "Secret Lounge",
            "the-secret-lounge",
            String(VENUE_ID),
            String(PERSONAL_ID),
            ADMIN_DID,
            "existing-did-xyz",
            "18.47",
            "33.93",
            "Cape Town",
            "example.org",
        ]) {
            expect(text.includes(secret)).toBe(false);
        }
    });
});

describe("refuses the wrong shape or count", () => {
    test("no circle, or two, with the handle", async () => {
        const none = fixture();
        none.circles[0].handle = "something-else";
        expect(await refusal(run(makeDb(none).db, opts(false)))).toBe(
            "0 circles have this handle; expected exactly 1.",
        );
        const two = fixture();
        two.circles.push({ ...two.circles[0], _id: new ObjectId() });
        expect(await refusal(run(makeDb(two).db, opts(true)))).toBe("2 circles have this handle; expected exactly 1.");
    });

    test("already a venue or artist, a project, or a personal account", async () => {
        const cases: [Doc, string][] = [
            [
                { metadata: { peerify: { managedIdentity: true, identityType: "venue" } } },
                "it is already a managed identity; it already has an identityType",
            ],
            [{ metadata: { peerify: { identityType: "band" } } }, "it already has an identityType"],
            [{ circleType: "project" }, 'circleType is "project", not missing or "circle"'],
            [{ circleType: "user" }, 'circleType is "user", not missing or "circle"'],
            [{ email: "x@example.org" }, "it has an email: a personal account, not a circle"],
        ];
        for (const [shape, reason] of cases) {
            const data = fixture(shape);
            const { db, writes } = makeDb(data);
            expect(await refusal(run(db, opts(true), NEW_DID))).toBe(`not a plain circle: ${reason}.`);
            expect(writes).toEqual([]);
        }
    });

    test("no admin, two admins, or an admin without a personal profile", async () => {
        const none = fixture();
        none.members = none.members.filter((m) => !m.userGroups.includes("admins"));
        expect(await refusal(run(makeDb(none).db, opts(true)))).toBe(
            "the circle has 0 admins; this script needs exactly 1 (they become its creator).",
        );
        const two = fixture();
        two.members[1].userGroups = ["admins"];
        expect(await refusal(run(makeDb(two).db, opts(true)))).toBe(
            "the circle has 2 admins; this script needs exactly 1 (they become its creator).",
        );
        const orphan = fixture();
        orphan.circles = orphan.circles.filter((c) => c.circleType !== "user");
        expect(await refusal(run(makeDb(orphan).db, opts(true)))).toBe("the admin has no personal profile.");
    });
});

describe("apply", () => {
    test("sets exactly the listed fields on that one circle, and nothing anywhere else", async () => {
        const data = withPosts(fixture({ metadata: { somethingElse: "kept" }, location: LOCATION }));
        const others = JSON.stringify({ ...data, circles: data.circles.slice(1) });
        const before = JSON.parse(JSON.stringify(data.circles[0]));
        const { db, writes } = makeDb(data);
        const out = await run(db, opts(true), NEW_DID);
        expect(writes).toEqual(["circles.updateOne"]);
        expect(JSON.stringify({ ...data, circles: data.circles.slice(1) })).toBe(others);

        const after = data.circles[0];
        const changed = Object.keys(after).filter((k) => JSON.stringify(after[k]) !== JSON.stringify(before[k]));
        expect(changed.sort()).toEqual([...EXPECTED_FIELDS].sort());
        const expected: Doc = {
            circleType: "circle",
            circleLevel: "profile_child",
            parentCircleId: String(PERSONAL_ID),
            publishStatus: "published",
            createdBy: ADMIN_DID,
            enabledModules: VENUE_MODULES,
            questionnaire: [],
            showAdminsPublicly: false,
            picture: { url: VENUE_AVATAR_URL },
            did: "generated-did-for-test",
            metadata: {
                somethingElse: "kept",
                peerify: { managedIdentity: true, identityType: "venue", venueProfile: {} },
            },
        };
        for (const [field, value] of Object.entries(expected)) expect(after[field]).toEqual(value);
        expect(after.createdAt.toISOString().slice(0, 7)).toBe("2026-11");
        expect(after.location).toEqual(LOCATION);
        expect(after.name).toBe("The Secret Lounge");
        expect(out).toContain("Applied: circles changed: 1 (expected 1).");
        expect(out).toContain("Now a venue identity: yes");
        expect(out[out.length - 1].endsWith("(Same as before: yes.)")).toBe(true);
    });

    test("fields it already has are kept, not overwritten", async () => {
        const data = fixture({
            circleType: "circle",
            did: "existing-did",
            picture: { url: "/own-picture.png" },
            enabledModules: ["home", "feed"],
            publishStatus: "published",
        });
        const { db } = makeDb(data);
        const out = await run(db, opts(true), NEW_DID);
        const after = data.circles[0];
        expect(after.did).toBe("existing-did");
        expect(after.picture).toEqual({ url: "/own-picture.png" });
        expect(after.enabledModules).toEqual(["home", "feed"]);
        expect(
            out.some((l) =>
                l.startsWith(
                    "Fields already there, kept as they are (5): circleType, publishStatus, enabledModules, picture, did",
                ),
            ),
        ).toBe(true);
    });

    test("a second run refuses: it is a venue now", async () => {
        const data = fixture();
        const { db, writes } = makeDb(data);
        await run(db, opts(true), NEW_DID);
        expect(await refusal(run(db, opts(true), NEW_DID))).toBe(
            "not a plain circle: it is already a managed identity; it already has an identityType.",
        );
        expect(writes).toEqual(["circles.updateOne"]);
    });

    test("afterwards it is a venue, and its admin passes the browser's Settings check (before: refused)", async () => {
        const data = fixture();
        const admin = {
            did: ADMIN_DID,
            memberships: [{ circleId: String(VENUE_ID), userGroups: ["admins", "moderators", "members"] }],
        } as any;
        const asApp = (c: Doc) => ({ ...c, _id: String(c._id) }) as any;
        expect(isPeerifyVenueIdentity(asApp(data.circles[0]))).toBe(false);
        expect(hasFeatureAccessIgnoringVerification(admin, asApp(data.circles[0]), features.settings.edit_about)).toBe(
            false,
        );
        await run(makeDb(data).db, opts(true), NEW_DID);
        expect(isPeerifyVenueIdentity(asApp(data.circles[0]))).toBe(true);
        expect(hasFeatureAccessIgnoringVerification(admin, asApp(data.circles[0]), features.settings.edit_about)).toBe(
            true,
        );
        const fan = { did: "fan-1", memberships: [{ circleId: String(VENUE_ID), userGroups: ["members"] }] } as any;
        expect(hasFeatureAccessIgnoringVerification(fan, asApp(data.circles[0]), features.settings.edit_about)).toBe(
            false,
        );
    });
});

describe("guards, run as a process with no database", () => {
    const runScript = (args: string[], env: Record<string, string>) => {
        const p = spawnSync("bun", ["scripts/make-venue-identity.ts", ...args], {
            cwd: process.cwd(),
            env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", ...env } as unknown as NodeJS.ProcessEnv,
        });
        return { code: p.status, err: p.stderr.toString() };
    };
    const URI = "mongodb://127.0.0.1:1/peerify_staging"; // nothing listens there
    const base = { MONGODB_URI: URI, EXPECT_DB: "peerify_staging", FOCUS_HANDLE: "the-secret-lounge" };

    test("refuses before connecting", () => {
        expect(runScript([], {}).err).toBe("Refusing to run: MONGODB_URI is not set (source the app env).\n");
        expect(runScript([], { ...base, EXPECT_DB: "circles" }).err).toBe(
            'Refusing to run: MONGODB_URI points at database "peerify_staging", not EXPECT_DB "circles".\n',
        );
        expect(runScript([], { MONGODB_URI: URI, EXPECT_DB: "peerify_staging" }).err).toBe(
            "Refusing to run: set FOCUS_HANDLE to the circle's handle.\n",
        );
        expect(runScript(["--apply"], base).err).toBe(
            "Refusing to run: unknown argument --apply (this script takes none; APPLY=1 applies).\n",
        );
        expect(runScript([], { ...base, APPLY: "yes" }).err).toBe('Refusing to run: APPLY must be "1" or not set.\n');
        expect(runScript([], { ...base, APPLY: "1" }).err).toBe(
            "Refusing to run: APPLY=1 needs EXPECT_COUNT=1 (the dry run's count).\n",
        );
        expect(runScript([], { ...base, APPLY: "1", EXPECT_COUNT: "2" }).err).toBe(
            "Refusing to run: EXPECT_COUNT must be 1: this script changes one circle.\n",
        );
        // A refusal never echoes the URI's password.
        const withPassword = runScript([], { ...base, MONGODB_URI: "mongodb://u:p4ss@127.0.0.1:1/circles" });
        expect(withPassword.code).toBe(1);
        expect(withPassword.err.includes("p4ss")).toBe(false);
    });

    test("one write call in the code, after the dry-run return, filtered on the same shape", () => {
        const code = readFileSync(join(process.cwd(), "scripts/make-venue-identity.ts"), "utf8")
            .replace(/\/\*[\s\S]*?\*\//g, "")
            .replace(/\/\/.*$/gm, "");
        const writes = code.match(
            /\.(deleteMany|deleteOne|updateOne|updateMany|replaceOne|insert\w*|drop\w*|bulkWrite|findOneAnd\w*)\(/g,
        );
        expect(writes?.filter((w) => w !== ".updateOne(")).toEqual([]);
        // The type declaration names updateOne once; the only call is the guarded one.
        expect(code.match(/circles\.updateOne\(/g)).toEqual(["circles.updateOne("]);
        expect(code.indexOf("if (!options.apply)") < code.indexOf("circles.updateOne(")).toBe(true);
        expect(code).toContain("circles.updateOne({ _id: circle._id, ...STILL_PLAIN }, { $set: plan.set })");
    });
});

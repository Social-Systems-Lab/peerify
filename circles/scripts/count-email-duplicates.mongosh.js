// count-email-duplicates.mongosh.js: before deciding on a unique, case-insensitive index on email
// (F23 follow-up, Tim 2026-12-02), how many stored addresses would clash, and how many accounts
// have no address at all.
//
// READ-ONLY: only listDatabases, countDocuments and aggregate (no $out or $merge). It writes nothing.
// PRINTS COUNTS AND ACCOUNT IDS (_id) ONLY: never an email address, name, handle or DID.
//
// What it counts, in the circles collection (every document, since Circle.email is optional on all
// circle types; broken down by personal account vs. other):
//   1. no email: field missing or null, an empty or spaces-only string, or not a string;
//   2. addresses with leading or trailing spaces;
//   3. groups that the index itself would refuse (equal under its collation, locale "en"
//      strength 2, the one login uses): identical, or differing only by case;
//   4. groups that are the same address once leading/trailing spaces are trimmed, but that the
//      index would NOT catch (they differ only by those spaces, with or without case);
//   5. empty-string emails, which a partial index on { email: { $type: "string" } } would still
//      index (and clash on); a filter of { email: { $type: "string", $gt: "" } } leaves them out.
// For 2, 3 and 4 it lists the account IDs (at most MAX_IDS groups or accounts per list).
//
// Run as root, so it can read the backup's own read-only Mongo password (never shown), on the box
// whose database it reads:
//
//   staging (peerify-staging):
//     sudo env EXPECT_DB=peerify_staging mongosh --nodb --norc --quiet --file /home/tim/work/peerify/circles/scripts/count-email-duplicates.mongosh.js
//   prod (peerify-prod), after copying this one file there (it isn't deployed):
//     sudo env EXPECT_DB=circles mongosh --nodb --norc --quiet --file /home/tim/count-email-duplicates.mongosh.js
//
// Guards (it refuses to run otherwise):
//   - EXPECT_DB must be circles on peerify-prod, or peerify_staging on peerify-staging, and must exist;
//   - the login is the backup's read-only user peerify_backup, never an admin.
//
// Settings (environment): EXPECT_DB (required), LIVE_PORT (27017), MONGO_USER (peerify_backup),
// PASSWORD_FILE (/etc/peerify-backup/mongo-backup.yaml, the line "password: ..."), MAX_IDS (200).

const env = typeof process !== "undefined" ? process.env : {};
const refuse = (why) => {
    print(`Refusing to run: ${why}`);
    quit(1);
};

const BOX_DB = { "peerify-prod": "circles", "peerify-staging": "peerify_staging" };
const EXPECT_DB = env.EXPECT_DB;
if (!EXPECT_DB) refuse("set EXPECT_DB to the database name (circles on prod, peerify_staging on staging).");
const host = require("os").hostname();
if (!(host in BOX_DB)) refuse(`this box is "${host}", not peerify-prod or peerify-staging.`);
if (BOX_DB[host] !== EXPECT_DB) refuse(`on ${host} the database is ${BOX_DB[host]}, but EXPECT_DB is "${EXPECT_DB}".`);

const LIVE_PORT = Number(env.LIVE_PORT || 27017);
const MONGO_USER = env.MONGO_USER || "peerify_backup";
const PASSWORD_FILE = env.PASSWORD_FILE || "/etc/peerify-backup/mongo-backup.yaml";
const MAX_IDS = Number(env.MAX_IDS || 200);
if (!Number.isInteger(LIVE_PORT) || !Number.isInteger(MAX_IDS) || MAX_IDS < 0)
    refuse("LIVE_PORT and MAX_IDS must be numbers.");

// The password is read here and never printed.
let password = "";
try {
    const text = require("fs").readFileSync(PASSWORD_FILE, "utf8");
    const m = text.match(/^password: (\S+)\s*$/m);
    password = m ? m[1] : "";
} catch (e) {
    refuse(`can't read ${PASSWORD_FILE} (run it with sudo).`);
}
if (!password) refuse(`${PASSWORD_FILE} has no "password: " line.`);

let client;
try {
    client = new Mongo(`mongodb://127.0.0.1:${LIVE_PORT}/?directConnection=true&serverSelectionTimeoutMS=5000`);
    client.getDB("admin").auth(MONGO_USER, password);
} catch (e) {
    refuse(`can't log in to the mongod on port ${LIVE_PORT} as ${MONGO_USER}.`);
}
password = "";

const names = client
    .getDB("admin")
    .adminCommand({ listDatabases: 1, nameOnly: true })
    .databases.map((d) => d.name);
if (!names.includes(EXPECT_DB)) refuse(`there is no database "${EXPECT_DB}".`);

const circles = client.getDB(EXPECT_DB).getCollection("circles");
// The index's collation, the same as login's (components/forms/login/actions.ts).
const COLLATION = { locale: "en", strength: 2 };

const count = (filter) => circles.countDocuments(filter);
const line = (label, value) => print(`${String(value).padStart(7)}  ${label}`);
const personal = { circleType: "user" };
const other = { circleType: { $ne: "user" } };
const and = (...parts) => ({ $and: parts });
const idsLine = (ids) => ids.map(String).join(", ");

// --- 1. No email --------------------------------------------------------------------------------
const missingOrNull = { email: null }; // also matches a missing field
const blankString = { email: { $type: "string", $regex: /^\s*$/ } };
const notString = { email: { $exists: true, $ne: null, $not: { $type: "string" } } };
const hasAddress = { email: { $type: "string", $regex: /\S/ } };

print(`Database ${EXPECT_DB} on ${host}, ${new Date().toISOString().slice(0, 16)}Z. Counts and account IDs only.\n`);
print("Documents in circles:");
line("in total", count({}));
line("personal accounts (circleType user)", count(personal));
line("other circles", count(other));

print("\n1. No email address:");
for (const [label, scope] of [
    ["personal accounts", personal],
    ["other circles", other],
]) {
    line(`${label}: field missing or null`, count(and(scope, missingOrNull)));
    line(`${label}: empty or only spaces`, count(and(scope, blankString)));
    line(`${label}: not a string`, count(and(scope, notString)));
}
line(
    "personal accounts with no address that the team built (createdByAdminDid set)",
    count(and(personal, { $or: [missingOrNull, blankString, notString] }, { createdByAdminDid: { $nin: [null, ""] } })),
);
line("documents with an address (a string with a non-space character)", count(hasAddress));
line("  of which personal accounts", count(and(personal, hasAddress)));
line("  of which other circles", count(and(other, hasAddress)));

// --- 2. Leading or trailing spaces ----------------------------------------------------------------
const padded = { email: { $type: "string", $regex: /^\s+\S|\S\s+$/ } };
print("\n2. Addresses with leading or trailing spaces:");
line("in total", count(padded));
const paddedIds = circles
    .find(padded, { projection: { _id: 1 } })
    .limit(MAX_IDS)
    .toArray()
    .map((d) => d._id);
if (paddedIds.length) print(`         IDs: ${idsLine(paddedIds)}`);

// --- 3 and 4. Clashing groups ---------------------------------------------------------------------
// $group compares its key under the aggregation's collation, so these groups are exactly "equal for
// the index" (3) and "equal for the index once trimmed" (4). Only the members' _id and circleType come
// back. To tell the kinds of clash apart, distinctValues counts, on the server, how many different
// stored values a group's members have: without a collation the comparison is exact (byte for byte),
// with COLLATION it is the index's. Only the number comes back, never a value.
const groups = (key) =>
    circles
        .aggregate(
            [
                { $match: hasAddress },
                { $group: { _id: key, n: { $sum: 1 }, ids: { $push: "$_id" }, types: { $push: "$circleType" } } },
                { $match: { n: { $gt: 1 } } },
                { $project: { _id: 0, n: 1, ids: 1, types: 1 } },
            ],
            { collation: COLLATION, allowDiskUse: true },
        )
        .toArray();

const distinctValues = (ids, key, collation) => {
    const options = collation ? { collation } : {};
    const result = circles
        .aggregate([{ $match: { _id: { $in: ids } } }, { $group: { _id: key } }, { $count: "n" }], options)
        .toArray();
    return result.length ? result[0].n : 0;
};
const RAW = "$email";
const TRIMMED = { $trim: { input: "$email" } };

const printGroups = (list) => {
    list.slice(0, MAX_IDS).forEach((g, i) => {
        const members = g.ids.map(
            (id, j) => `${String(id)} (${g.types[j] === "user" ? "personal" : g.types[j] || "?"})`,
        );
        print(`         group ${i + 1}, ${g.n} accounts: ${members.join(", ")}`);
    });
    if (list.length > MAX_IDS)
        print(`         ... and ${list.length - MAX_IDS} more groups (raise MAX_IDS to list them)`);
};
const accountsIn = (list) => list.reduce((sum, g) => sum + g.n, 0);
const onlyPersonal = (list) => list.filter((g) => g.types.every((t) => t === "user"));

// 3. Equal under the index's collation as stored.
const indexGroups = groups(RAW);
const identical = indexGroups.filter((g) => distinctValues(g.ids, RAW) === 1);
print("\n3. Addresses the index would refuse (equal ignoring case; it can't be built while any exist):");
line("groups", indexGroups.length);
line("accounts in them", accountsIn(indexGroups));
line("groups made only of personal accounts", onlyPersonal(indexGroups).length);
line("groups whose addresses are all byte-identical (a plain unique index would refuse these too)", identical.length);
line("groups with two or more spellings that differ only by case", indexGroups.length - identical.length);
printGroups(indexGroups);

// 4. Equal under the index's collation once trimmed, but with members the index would see as
// different (more than one stored value even ignoring case): they differ by leading/trailing spaces.
const spacesGroups = groups(TRIMMED).filter((g) => distinctValues(g.ids, RAW, COLLATION) > 1);
const spacesOnly = spacesGroups.filter((g) => distinctValues(g.ids, TRIMMED) === 1);
print("\n4. The same address once leading/trailing spaces are trimmed, differing by those spaces:");
print("   (the index compares stored values as they are, so it would let these through;");
print("   a group here can also hold members already counted in 3)");
line("groups", spacesGroups.length);
line("accounts in them", accountsIn(spacesGroups));
line("groups that differ only by spaces (same case)", spacesOnly.length);
line("groups that differ by spaces and by case", spacesGroups.length - spacesOnly.length);
printGroups(spacesGroups);

// --- 5. Empty strings ------------------------------------------------------------------------------
print("\n5. For the index's filter:");
line('documents with email "" (indexed, and clashing, under { $type: "string" } alone)', count({ email: "" }));
line(
    "documents with an email of only spaces (indexed under either filter)",
    count(and(blankString, { email: { $ne: "" } })),
);

print("\nDone. Nothing was written.");

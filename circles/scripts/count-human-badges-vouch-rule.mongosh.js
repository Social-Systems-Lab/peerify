// count-human-badges-vouch-rule.mongosh.js: before the reviews release (Tim, 2026-12-09), how many
// "✓ Human" badges would disappear under the new vouch rule (reviews, step 2, 1e8dfb7d).
//
// Old rule (prod before this release): a profile shows "✓ Human" with at least one active vouch
// (humanityVerifications without revokedAt), from anyone.
// New rule: only vouches from a voucher who is a complete profile now count: a personal account
// (circleType "user") with verificationStatus "verified" or isVerified true. Nothing is deleted; a
// vouch from someone else just stops counting, and counts again if they complete their profile.
//
// READ-ONLY: only listDatabases and find/aggregate without $out or $merge. It writes nothing.
// PRINTS COUNTS ONLY: no ids, names, handles, emails or DIDs.
//
// Run as root, so it can read the backup's own read-only Mongo password (never shown), on the box
// whose database it reads:
//
//   staging (peerify-staging):
//     sudo env EXPECT_DB=peerify_staging mongosh --nodb --norc --quiet --file /home/tim/work/peerify/circles/scripts/count-human-badges-vouch-rule.mongosh.js
//   prod (peerify-prod), after copying this one file there (it isn't deployed yet):
//     sudo env EXPECT_DB=circles mongosh --nodb --norc --quiet --file /home/tim/count-human-badges-vouch-rule.mongosh.js
//
// Guards (it refuses to run otherwise):
//   - EXPECT_DB must be circles on peerify-prod, or peerify_staging on peerify-staging, and must exist;
//   - the login is the backup's read-only user peerify_backup, never an admin.
//
// Settings (environment): EXPECT_DB (required), LIVE_PORT (27017), MONGO_USER (peerify_backup),
// PASSWORD_FILE (/etc/peerify-backup/mongo-backup.yaml, the line "password: ...").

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
if (!Number.isInteger(LIVE_PORT)) refuse("LIVE_PORT must be a number.");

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

const db = client.getDB(EXPECT_DB);
const line = (label, value) => print(`${String(value).padStart(7)}  ${label}`);

// The same filters as src/lib/data/proof-of-humanity.ts (ACTIVE_VERIFICATION_QUERY, VERIFIED_USER_QUERY).
const ACTIVE = { $or: [{ revokedAt: null }, { revokedAt: { $exists: false } }] };
const active = db
    .getCollection("humanityVerifications")
    .find(ACTIVE, { projection: { _id: 0, subjectDid: 1, verifierDid: 1 } })
    .toArray();

const voucherDids = Array.from(new Set(active.map((v) => v.verifierDid).filter(Boolean)));
const completeVouchers = new Set(
    db
        .getCollection("circles")
        .find(
            {
                did: { $in: voucherDids },
                circleType: "user",
                $or: [{ verificationStatus: "verified" }, { isVerified: true }],
            },
            { projection: { _id: 0, did: 1 } },
        )
        .toArray()
        .map((c) => c.did),
);

const badgeNow = new Set(active.map((v) => v.subjectDid).filter(Boolean));
const badgeAfter = new Set(active.filter((v) => completeVouchers.has(v.verifierDid)).map((v) => v.subjectDid));
const losing = Array.from(badgeNow).filter((did) => !badgeAfter.has(did));
// Of those losing it, how many have a complete profile themselves (a hint at how active they are).
const losingComplete = db.getCollection("circles").countDocuments({
    did: { $in: losing },
    circleType: "user",
    $or: [{ verificationStatus: "verified" }, { isVerified: true }],
});

print(`Database: ${EXPECT_DB} on ${host}`);
print("");
print("Vouches (humanityVerifications)");
line("active vouches", active.length);
line("  from a voucher with a complete profile now (still count)", active.filter((v) => completeVouchers.has(v.verifierDid)).length);
line("  from anyone else (stop counting)", active.filter((v) => !completeVouchers.has(v.verifierDid)).length);
line("people who have vouched", voucherDids.length);
line("  of whom without a complete profile now", voucherDids.filter((did) => !completeVouchers.has(did)).length);
print("");
print("✓ Human badges");
line("shown now (at least one active vouch)", badgeNow.size);
line("shown after the release", badgeAfter.size);
line("WOULD DISAPPEAR", losing.length);
line("  of which on a complete profile", losingComplete);

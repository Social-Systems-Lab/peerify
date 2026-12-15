// Repairs the stored follower numbers (BACKLOG 88, 2026-12-15). A profile's header ("N Followers")
// reads circles.members; the Followers list reads the real membership rows. On staging tim-solo said
// 6 with 4 followers (follows lost before July 2026's deletion fix). Since then follow and unfollow
// set the number from the rows (syncMemberCount in src/lib/data/member.ts); this sets it once for
// every circle whose number is off.
//
// Dry run is the default: it prints numbers only (no ids, names or DIDs) and changes nothing. It
// ends with the EXPECT_COUNT to use. The real run needs APPLY=1 and EXPECT_COUNT equal to the
// number of circles to fix it finds at that moment, so it only ever touches what the dry run showed.
// It only sets circles.members, and only where it still holds the value it read, so a follow or
// unfollow at the same moment (which sets the number itself) is never overwritten.
//
// Usage (staging: as the peerify user, with the app env; prod: the same with EXPECT_DB=circles):
//   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=peerify_staging mongosh --nodb --norc --quiet --file repair-follower-counts.mongosh.js)
//   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=peerify_staging APPLY=1 EXPECT_COUNT=<N> mongosh --nodb --norc --quiet --file repair-follower-counts.mongosh.js)
// EXPECT_DB must match the database the URI points at, so a wrong URI aborts.
//
// It also counts (and leaves alone) membership rows of deleted accounts and duplicate memberships:
// the list doesn't show the first, and the second would stop the app's one-follow-per-person rule.

// The URI is read from the environment, not passed on the command line, so the password
// never appears in argv (visible to every local user via ps).
if (!process.env.MONGODB_URI) {
    print("Refusing to run: MONGODB_URI is not set.");
    quit(1);
}
try {
    db = connect(process.env.MONGODB_URI);
} catch (e) {
    // Only the error's name: a parse error message can carry the URI.
    print(`Refusing to run: could not connect (${e && e.name}).`);
    quit(1);
}

const expectedDb = process.env.EXPECT_DB;
const apply = process.env.APPLY === "1";
if (!expectedDb) {
    print("Refusing to run: set EXPECT_DB to the database name the URI points at.");
    quit(1);
}
if (db.getName() !== expectedDb) {
    print(`Refusing to run: connected to "${db.getName()}", EXPECT_DB is "${expectedDb}".`);
    quit(1);
}

const circles = db.getCollection("circles");
const members = db.getCollection("members");

// The real follower rows per circle, plus deleted-account rows and duplicates (counts only).
const survey = () => {
    const dids = new Set();
    const list = [];
    circles.find({}, { _id: 1, did: 1, members: 1, handle: 1 }).forEach((c) => {
        if (c.did) dids.add(c.did);
        list.push(c);
    });
    const rowsByCircle = new Map();
    const pairs = new Map();
    let deletedAccountRows = 0;
    members.find({}, { circleId: 1, userDid: 1 }).forEach((m) => {
        const circleId = String(m.circleId);
        rowsByCircle.set(circleId, (rowsByCircle.get(circleId) || 0) + 1);
        const pair = circleId + "|" + m.userDid;
        pairs.set(pair, (pairs.get(pair) || 0) + 1);
        if (!dids.has(m.userDid)) deletedAccountRows++;
    });
    let duplicatePairs = 0;
    pairs.forEach((n) => {
        if (n > 1) duplicatePairs++;
    });
    const toFix = [];
    let tim = null;
    for (const c of list) {
        const rows = rowsByCircle.get(String(c._id)) || 0;
        const hasNumber = typeof c.members === "number";
        const stored = hasNumber ? c.members : 0;
        if (c.handle === "tim-solo") tim = { stored, rows };
        if (stored !== rows || (!hasNumber && rows > 0)) toFix.push({ _id: c._id, hasNumber, stored, rows });
    }
    return { total: list.length, toFix, deletedAccountRows, duplicatePairs, tim };
};

const report = (s) => {
    const higher = s.toFix.filter((f) => f.stored > f.rows).length;
    const largest = s.toFix.reduce((max, f) => Math.max(max, Math.abs(f.stored - f.rows)), 0);
    print(`circles:                                 ${s.total}`);
    print(
        `circles whose number is off (to fix):    ${s.toFix.length} (too high: ${higher}, too low: ${s.toFix.length - higher}, largest gap: ${largest})`,
    );
    if (s.tim) print(`tim-solo:                                number ${s.tim.stored}, followers ${s.tim.rows}`);
    print(`rows of deleted accounts (left alone):   ${s.deletedAccountRows}`);
    print(`duplicate memberships (left alone):      ${s.duplicatePairs}`);
};

print(`Database: ${db.getName()}  mode: ${apply ? "APPLY" : "DRY RUN"}`);
const before = survey();
report(before);

if (!apply) {
    print("Dry run only. Nothing was changed.");
    print(`EXPECT_COUNT=${before.toFix.length}`);
    quit(0);
}

const expectedCount = process.env.EXPECT_COUNT;
if (expectedCount === undefined || expectedCount === "" || !/^\d+$/.test(expectedCount)) {
    print("Refusing to apply: set EXPECT_COUNT to the number the dry run printed.");
    quit(1);
}
if (Number(expectedCount) !== before.toFix.length) {
    print(
        `Refusing to apply: ${before.toFix.length} circles to fix now, EXPECT_COUNT is ${expectedCount}. Run the dry run again.`,
    );
    quit(1);
}

let fixed = 0;
let changedMeanwhile = 0;
for (const f of before.toFix) {
    const filter = f.hasNumber ? { _id: f._id, members: f.stored } : { _id: f._id, members: { $exists: false } };
    const result = circles.updateOne(filter, { $set: { members: f.rows } });
    if (result.modifiedCount === 1) fixed++;
    else changedMeanwhile++;
}
print(`fixed: ${fixed}`);
print(`changed by a follow or unfollow meanwhile (left alone): ${changedMeanwhile}`);
print("After:");
const after = survey();
report(after);
print(`circles still off: ${after.toFix.length} (expected 0)`);

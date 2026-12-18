// count-personal-location-before-oct19.mongosh.js: for the F28 record (Tim, 2026-12-18), the period
// before the 2026-10-19 location fixes reached prod. Until then paths 1-5 sent every personal
// profile's stored location as it was: the street and the exact map point, at ANY precision, because
// the map picker always stored both (the precision only changed what was shown). The fixes:
// 57a82f66 (picker name search) and b2473dd4 (chat, event invites and picker, shifts, bookmarks),
// on main as 76d5a9c9 and d21e4a83, both 2026-10-19. The exact prod deploy time isn't in the repo;
// prod already ran them by the 2026-11-02 release (rollback point 03249c6d), so that is the default.
//
// READ-ONLY: only listDatabases, find, countDocuments and aggregate (no $out or $merge). Writes nothing.
// PRINTS COUNTS ONLY: never an id, street, city, coordinate, email, name, handle or DID.
//
// Counted: personal profiles (circleType "user") with a stored map point or street, whose account
// existed before FIX_LIVE (the creation time inside their _id), split by the precision stored today:
//   exact (4), street level (3), and city or coarser (2, 1, 0 or none).
// For each, who could have received it before the fix ("with someone else"):
//   1. chat: a participant of a conversation with at least one other participant, or the sender of at
//      least one message;
//   2a. event invites: invited to at least one event (sent to the event's managers);
//   2b. event invites: following at least one circle someone else created (its invite picker);
//   3. shifts: confirmed someone else's attendance on a shift;
//   4. bookmarks: bookmarked or pinned by another account;
//   5. picker name search: EVERY profile. Before 57a82f66 the search action had no login check, took the
//      query as a pattern and returned any matching circle, personal profiles included, with its stored
//      location. So any signed-in user could find anyone by name (and a crafted request needed no login).
// These are upper bounds, from TODAY's data: conversations, follows, connections and locations as they
// are now. Nothing records who loaded what, or what a location was before it was last changed.
//
// Run as root, so it can read the backup's own read-only Mongo password (never shown), on the box
// whose database it reads:
//
//   staging (peerify-staging):
//     sudo env EXPECT_DB=peerify_staging mongosh --nodb --norc --quiet --file /home/tim/work/peerify/circles/scripts/count-personal-location-before-oct19.mongosh.js
//   prod (peerify-prod), after copying this one file there (it isn't deployed):
//     sudo env EXPECT_DB=circles FIX_LIVE=2026-11-02T15:17:00Z mongosh --nodb --norc --quiet --file /tmp/count-personal-location-before-oct19.mongosh.js
//
// Guards (it refuses to run otherwise):
//   - EXPECT_DB must be circles on peerify-prod, or peerify_staging on peerify-staging, and must exist;
//   - the login is the backup's read-only user peerify_backup, never an admin;
//   - FIX_LIVE, if set, must be a date between 2026-10-19 and 2026-11-03.
//
// Settings (environment): EXPECT_DB (required), FIX_LIVE (2026-11-02T15:17:00Z; set the real deploy time
// if known), LIVE_PORT (27017), MONGO_USER (peerify_backup), PASSWORD_FILE
// (/etc/peerify-backup/mongo-backup.yaml, the line "password: ...").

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

const FIRST_FIX_COMMIT = new Date("2026-10-19T08:42:00Z"); // 57a82f66, 10:42 +02:00
const FIX_LIVE = new Date(env.FIX_LIVE || "2026-11-02T15:17:00Z");
if (isNaN(FIX_LIVE.getTime()) || FIX_LIVE < FIRST_FIX_COMMIT || FIX_LIVE > new Date("2026-11-03T00:00:00Z"))
    refuse("FIX_LIVE must be a date between 2026-10-19 and 2026-11-03, e.g. 2026-10-23T08:00:00Z.");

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
const circles = db.getCollection("circles");
const line = (label, value) => print(`${String(value).padStart(7)}  ${label}`);
const hasText = (field) => ({ [field]: { $type: "string", $regex: /\S/ } });
const hasCoordinates = {
    "location.lngLat.lng": { $type: "number" },
    "location.lngLat.lat": { $type: "number" },
};
const PERSONAL = { circleType: "user" };
const STORED = { $or: [hasCoordinates, hasText("location.street")] };

const CATEGORIES = [
    ["Exact (precision 4)", { "location.precision": 4 }],
    ["Street level (precision 3)", { "location.precision": 3 }],
    ["City or coarser (precision 2, 1, 0 or none)", { "location.precision": { $nin: [3, 4] } }],
];

// Profiles: only _id and did, kept in memory, never printed. In mongosh the projection is the plain
// second argument to find(), not { projection: … } (BACKLOG 98).
const profilesIn = (filter) => circles.find({ $and: [PERSONAL, STORED, filter] }, { _id: 1, did: 1 }).toArray();
const createdBefore = (date) => (p) =>
    !!p._id && typeof p._id.getTimestamp === "function" && p._id.getTimestamp() < date;

// --- Who could receive it: sets of DIDs, built once (same definitions as the F28 exposure count) -----
const didsFrom = (collection, pipeline) =>
    new Set(
        db
            .getCollection(collection)
            .aggregate(pipeline, { allowDiskUse: true })
            .toArray()
            .map((d) => d._id)
            .filter((v) => typeof v === "string" && v.length > 0),
    );

const inSharedConversation = didsFrom("chatConversations", [
    { $match: { "participants.1": { $exists: true } } },
    { $unwind: "$participants" },
    { $group: { _id: "$participants" } },
]);
const sentAMessage = didsFrom("chatMessageDocs", [{ $group: { _id: "$senderDid" } }]);
const invitedToAnEvent = didsFrom("eventInvitations", [{ $group: { _id: "$userDid" } }]);
const followsSomeoneElsesCircle = didsFrom("members", [
    {
        $lookup: {
            from: "circles",
            let: { circle_id: { $convert: { input: "$circleId", to: "objectId", onError: null, onNull: null } } },
            pipeline: [
                { $match: { $expr: { $eq: ["$_id", "$$circle_id"] } } },
                { $project: { _id: 0, circleType: 1, createdBy: 1 } },
            ],
            as: "circle",
        },
    },
    { $unwind: "$circle" },
    { $match: { "circle.circleType": { $ne: "user" }, $expr: { $ne: ["$circle.createdBy", "$userDid"] } } },
    { $group: { _id: "$userDid" } },
]);
const confirmedSomeonesShift = didsFrom("tasks", [
    { $match: { taskType: "shift", "participants.attendanceVerifiedBy": { $type: "string" } } },
    { $unwind: "$participants" },
    {
        $match: {
            "participants.attendanceVerifiedBy": { $type: "string" },
            $expr: { $ne: ["$participants.attendanceVerifiedBy", "$participants.userDid"] },
        },
    },
    { $group: { _id: "$participants.attendanceVerifiedBy" } },
]);
// Bookmarks: returned as circle _id strings, not DIDs.
const bookmarkedIds = new Set(
    circles
        .aggregate(
            [
                {
                    $match: {
                        $or: [{ "bookmarkedCircles.0": { $exists: true } }, { "pinnedCircles.0": { $exists: true } }],
                    },
                },
                {
                    $project: {
                        _id: 1,
                        ids: {
                            $setUnion: [{ $ifNull: ["$bookmarkedCircles", []] }, { $ifNull: ["$pinnedCircles", []] }],
                        },
                    },
                },
                { $unwind: "$ids" },
                { $match: { $expr: { $ne: [{ $toString: "$ids" }, { $toString: "$_id" }] } } },
                { $group: { _id: { $toString: "$ids" } } },
            ],
            { allowDiskUse: true },
        )
        .toArray()
        .map((d) => d._id),
);

const PATHS = [
    [
        "1. chat (shared conversation or sent a message)",
        (p) => inSharedConversation.has(p.did) || sentAMessage.has(p.did),
    ],
    ["2a. event invites: invited to an event", (p) => invitedToAnEvent.has(p.did)],
    ["2b. event invites: follows a circle someone else created", (p) => followsSomeoneElsesCircle.has(p.did)],
    ["3. shifts: confirmed someone else's attendance", (p) => confirmedSomeonesShift.has(p.did)],
    ["4. bookmarked or pinned by another account", (p) => bookmarkedIds.has(String(p._id))],
];

// --- Report ------------------------------------------------------------------------------------------
const day = (d) => d.toISOString().slice(0, 16) + "Z";
print(`Database ${EXPECT_DB} on ${host}, ${day(new Date())}. Counts only.`);
print(`Accounts created before ${day(FIX_LIVE)} (FIX_LIVE). Locations as stored today.\n`);

let all = [];
for (const [label, filter] of CATEGORIES) {
    const profiles = profilesIn(filter).filter(createdBefore(FIX_LIVE));
    all = all.concat(profiles);
    print(`\n${label}, with a stored point or street:`);
    line("profiles", profiles.length);
    line(
        `  of which created before the first fix commit (${day(FIRST_FIX_COMMIT)})`,
        profiles.filter(createdBefore(FIRST_FIX_COMMIT)).length,
    );
    for (const [pathLabel, test] of PATHS) line(pathLabel, profiles.filter(test).length);
    line("5. picker name search: anyone signed in could find them (all)", profiles.length);
    line("on at least one of paths 1-4", profiles.filter((p) => PATHS.some(([, test]) => test(p))).length);
    line(
        "in a chat, an event invite list or a shift with someone else (1-3)",
        profiles.filter((p) => PATHS.slice(0, 4).some(([, test]) => test(p))).length,
    );
    // Guard against the BACKLOG 98 misread: every profile here must have come back with its did.
    const withoutDid = profiles.filter((p) => typeof p.did !== "string" || p.did === "").length;
    if (withoutDid)
        print(`  WARNING: ${withoutDid} of these came back without a did; the path counts 1-3 are not reliable.`);
}

print(`\nAll precisions:`);
line("profiles with a stored point or street", all.length);
const withStreet = new Set(
    circles
        .find({ $and: [PERSONAL, hasText("location.street")] }, { _id: 1 })
        .toArray()
        .map((d) => String(d._id)),
);
line("  of which a street stored", all.filter((p) => withStreet.has(String(p._id))).length);
line("on at least one of paths 1-4", all.filter((p) => PATHS.some(([, test]) => test(p))).length);

print("\nDone. Nothing was written.");

// count-personal-location-exposure.mongosh.js: for the F28 breach record (Tim, 2026-12-05), how many
// personal profiles had a street or a map pin that the app sent to other people, and through which
// of the paths it went out.
//
// READ-ONLY: only listDatabases, countDocuments and aggregate (no $out or $merge). It writes nothing.
// PRINTS COUNTS ONLY: never an id, street, city, coordinate, email, name, handle or DID.
//
// Corrected 2026-12-18 (BACKLOG 98): the first version passed { projection: { _id: 1, did: 1 } } to
// find(). In mongosh the second argument IS the projection, so that asked for a field called
// "projection" and every profile came back with only its _id. Paths 1, 2a, 2b, 3 and 5 compare DIDs,
// so they always counted 0; paths 4 and 6 compare _id and were right. The 5 December run's
// "0 on any of the six paths" is therefore not supported; this version gives the real counts.
//
// Personal profiles (circles with circleType "user"), by how the location was saved:
//   A. exact, ticked: precision 4 with exactConfirmedAt. Sent: the street (if stored) and the exact pin;
//      on the Offers map before the fix also the exact pin (and on main the street and exactConfirmedAt).
//   B. street level: precision 3 with a stored street. Sent: the street.
//   C. exact, not ticked: precision 4 without exactConfirmedAt, with coordinates. Sent: a pin snapped to
//      a ~5 km grid (no street).
// For each it counts who could have received it ("with someone else"):
//   1. chat: a participant of a conversation with at least one other participant, or the sender of at
//      least one message (a message's author is the sender's profile, sent to everyone reading it);
//   2. event invites: invited to at least one event (sent to the event's managers), and, separately,
//      following at least one circle someone else created (sent in that circle's invite picker);
//   3. shifts: confirmed someone else's attendance on a shift (sent to anyone who can open the shift);
//   4. bookmarks: bookmarked or pinned by another account;
//   5. picker search: has at least one accepted connection;
//   6. Offers map: published, offersVisible, and at least one listed Crew offer (anyone, logged out too).
// These are upper bounds on who COULD have received it: the app keeps no record of who loaded what.
//
// Run as root, so it can read the backup's own read-only Mongo password (never shown), on the box
// whose database it reads:
//
//   staging (peerify-staging):
//     sudo env EXPECT_DB=peerify_staging mongosh --nodb --norc --quiet --file /home/tim/work/peerify/circles/scripts/count-personal-location-exposure.mongosh.js
//   prod (peerify-prod), after copying this one file there (it isn't deployed):
//     sudo env EXPECT_DB=circles mongosh --nodb --norc --quiet --file /tmp/count-personal-location-exposure.mongosh.js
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
const circles = db.getCollection("circles");
const line = (label, value) => print(`${String(value).padStart(7)}  ${label}`);
const hasText = (field) => ({ [field]: { $type: "string", $regex: /\S/ } });
const hasCoordinates = {
    "location.lngLat.lng": { $type: "number" },
    "location.lngLat.lat": { $type: "number" },
};
const ticked = { "location.exactConfirmedAt": { $exists: true, $nin: [null, "", false] } };
const notTicked = { "location.exactConfirmedAt": { $in: [null, "", false] } }; // also matches missing

const CATEGORIES = [
    ["A. exact, ticked (street if stored, and the exact pin)", { "location.precision": 4, ...ticked }],
    ["B. street level (the street)", { "location.precision": 3, ...hasText("location.street") }],
    ["C. exact, not ticked (a ~5 km grid pin)", { "location.precision": 4, ...notTicked, ...hasCoordinates }],
];
const PERSONAL = { circleType: "user" };
const PUBLISHED = { $or: [{ publishStatus: "published" }, { publishStatus: { $exists: false } }] };

// Profiles in a category: only _id and did, kept in memory, never printed. In mongosh the projection
// is the plain second argument to find(), not { projection: … } (BACKLOG 98).
const profilesIn = (filter) => circles.find({ $and: [PERSONAL, filter] }, { _id: 1, did: 1 }).toArray();

// --- Who could receive it: sets of DIDs, built once --------------------------------------------------
const didsFrom = (collection, pipeline) =>
    new Set(
        db
            .getCollection(collection)
            .aggregate(pipeline, { allowDiskUse: true })
            .toArray()
            .map((d) => d._id)
            .filter((v) => typeof v === "string" && v.length > 0),
    );

// 1. Chat: in a conversation with at least one other participant, or sent at least one message.
const inSharedConversation = didsFrom("chatConversations", [
    { $match: { "participants.1": { $exists: true } } },
    { $unwind: "$participants" },
    { $group: { _id: "$participants" } },
]);
const sentAMessage = didsFrom("chatMessageDocs", [{ $group: { _id: "$senderDid" } }]);

// 2. Event invites: invited to an event; following a circle someone else created (invite picker).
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

// 3. Shifts: confirmed the attendance of someone other than themselves.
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

// 4. Bookmarks: the circle _id (as a string) in another account's bookmarkedCircles or pinnedCircles.
// Returned as _id strings, not DIDs.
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

// 5. Picker search: someone else has an accepted connection to them.
const hasAcceptedConnection = didsFrom("userRelationships", [
    { $match: { connectStatus: "accepted", $expr: { $ne: ["$fromDid", "$toDid"] } } },
    { $group: { _id: "$toDid" } },
]);

// 6. Offers map: published, offersVisible, at least one offer that isn't a retired type (hosting_show).
const onOffersMap = new Set(
    circles
        .find(
            {
                $and: [
                    PERSONAL,
                    PUBLISHED,
                    { offersVisible: true },
                    { tourTeamOfferings: { $elemMatch: { type: { $ne: "hosting_show" } } } },
                ],
            },
            { _id: 1 },
        )
        .toArray()
        .map((d) => String(d._id)),
);

// --- Report ------------------------------------------------------------------------------------------
print(`Database ${EXPECT_DB} on ${host}, ${new Date().toISOString().slice(0, 16)}Z. Counts only.\n`);
line("personal profiles (circleType user)", circles.countDocuments(PERSONAL));
line(
    "  of which exact, ticked, with no street stored (pin only)",
    circles.countDocuments({ $and: [PERSONAL, CATEGORIES[0][1], { $nor: [hasText("location.street")] }] }),
);
line(
    "  of which street level with no street stored (nothing extra sent)",
    circles.countDocuments({ $and: [PERSONAL, { "location.precision": 3 }, { $nor: [hasText("location.street")] }] }),
);

// Today's data counts profiles and conversations from after the fix too. This narrows it to profiles
// whose account existed while the leak was open (the creation time inside their _id).
const FIX_LIVE = new Date("2026-12-05T16:44:00Z");
const createdBeforeFix = (p) => !!p._id && typeof p._id.getTimestamp === "function" && p._id.getTimestamp() < FIX_LIVE;

const PATHS = [
    [
        "1. chat (shared conversation or sent a message)",
        (p) => inSharedConversation.has(p.did) || sentAMessage.has(p.did),
    ],
    ["2a. event invites: invited to an event", (p) => invitedToAnEvent.has(p.did)],
    ["2b. event invites: follows a circle someone else created", (p) => followsSomeoneElsesCircle.has(p.did)],
    ["3. shifts: confirmed someone else's attendance", (p) => confirmedSomeonesShift.has(p.did)],
    ["4. bookmarked or pinned by another account", (p) => bookmarkedIds.has(String(p._id))],
    ["5. picker search: has an accepted connection", (p) => hasAcceptedConnection.has(p.did)],
    ["6. Offers map: a listed Crew offer, shown", (p) => onOffersMap.has(String(p._id))],
];

for (const [label, filter] of CATEGORIES) {
    const profiles = profilesIn(filter);
    print(`\n${label}:`);
    line("profiles", profiles.length);
    for (const [pathLabel, test] of PATHS) line(pathLabel, profiles.filter(test).length);
    const anyPath = profiles.filter((p) => PATHS.some(([, test]) => test(p)));
    line("on at least one of the paths above", anyPath.length);
    line("on none of them", profiles.length - anyPath.length);
    const chatInviteShift = profiles.filter((p) => PATHS.slice(0, 4).some(([, test]) => test(p)));
    line("in a chat, an event invite list or a shift with someone else (1-3)", chatInviteShift.length);
    line(
        "on a path, and created before the fix went live (2026-12-05 16:44 UTC)",
        anyPath.filter(createdBeforeFix).length,
    );
    // Guard against the BACKLOG 98 misread: every profile here was matched on its location, so each
    // must have come back with its did. If not, the path counts above would be meaningless.
    const withoutDid = profiles.filter((p) => typeof p.did !== "string" || p.did === "").length;
    if (withoutDid)
        print(`  WARNING: ${withoutDid} of these came back without a did; the path counts 1-3 and 5 are not reliable.`);
}

print("\nDone. Nothing was written.");

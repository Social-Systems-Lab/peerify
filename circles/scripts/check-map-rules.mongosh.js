// check-map-rules.mongosh.js: READ-ONLY. Why a venue does or doesn't get a pin on the Explore map.
// Prints pass/fail flags and setting names only: no coordinates, names, emails, dids or ids.
// Only find/findOne/countDocuments; no writes.
//
//
// Corrected 2026-12-18 (BACKLOG 98): the first version wrapped its projections in { projection: … }.
// In mongosh the second argument of find()/findOne() IS the projection, so it read only _id and
// reported every field as unset (on prod, the-secret-lounge looked like a bare circle; it is a
// working venue identity). Projections are now passed directly.
// Prod (the read-only login from prod-ro.env; the password never appears on the command line):
//   (set -a; . /home/tim/.config/peerify/prod-ro.env; set +a; EXPECT_DB=circles FOCUS_HANDLE=the-secret-lounge mongosh --nodb --norc --quiet --file check-map-rules.mongosh.js)
// Staging (the backup's read-only user, run with sudo so mongosh can read its password file):
//   sudo env EXPECT_DB=peerify_staging FOCUS_HANDLE=<handle> mongosh --nodb --norc --quiet --file check-map-rules.mongosh.js
//
// Rules (code at 4a8d17f0+, src/lib/data/circle.ts getSwipeCircles, src/lib/utils.ts redactCircleLocationForViewer,
// src/components/modules/circles/map-explorer.tsx):
//   R1 published (publishStatus "published" or unset)          server, everyone
//   R2 not a personal profile (circleType != "user")           server, everyone
//   R3 a venue identity (managedIdentity + identityType venue) Spaces > Venues pill
//   R4 has a map point (location.lngLat, valid numbers)        needed for any pin
//   R5 address setting "public"                                venues: otherwise no pin for visitors
//   R6 location precision 4 (exact)                            otherwise no pin for visitors
//   R7 exact location confirmed                                yes: exact pin; no: pin snapped to a ~5 km grid

const env = process.env;
const refuse = (why) => {
    print(`Refusing to run: ${why}`);
    quit(1);
};
const expectedDb = env.EXPECT_DB;
if (!expectedDb) refuse("set EXPECT_DB to the database name (circles on prod, peerify_staging on staging).");
if (!/^[A-Za-z0-9_]+$/.test(expectedDb)) refuse("EXPECT_DB may only hold letters, digits and _.");

let uri = env.MONGODB_URI;
if (!uri) {
    // Staging: the backup's read-only user. Only the "password: ..." line is read.
    const file = env.PASSWORD_FILE || "/etc/peerify-backup/mongo-backup.yaml";
    let text = "";
    try {
        text = require("fs").readFileSync(file, "utf8");
    } catch (e) {
        refuse(`MONGODB_URI is not set and ${file} can't be read (run with sudo on staging).`);
    }
    const line = text.split("\n").find((l) => /^password:\s*\S/.test(l));
    if (!line) refuse(`${file} has no "password: " line.`);
    const password = line
        .replace(/^password:\s*/, "")
        .trim()
        .replace(/^["']|["']$/g, "");
    const user = env.MONGO_USER || "peerify_backup";
    uri = `mongodb://${encodeURIComponent(user)}:${encodeURIComponent(password)}@127.0.0.1:${env.MONGO_PORT || 27017}/${expectedDb}?authSource=admin&directConnection=true`;
}
try {
    db = connect(uri);
} catch (e) {
    refuse(`could not connect (${e && e.name}).`);
}
if (db.getName() !== expectedDb) refuse(`connected to "${db.getName()}", EXPECT_DB is "${expectedDb}".`);

const circles = db.getCollection("circles");
const handle = env.FOCUS_HANDLE;
if (!handle || !/^[a-z0-9-_]+$/i.test(handle))
    refuse("set FOCUS_HANDLE to the profile's handle (letters, digits, - and _).");
const matches = circles.countDocuments({ handle });
if (matches !== 1) refuse(`${matches} circles have the handle ${handle}; expected 1.`);
const c = circles.findOne(
    { handle },
    {
        circleType: 1,
        publishStatus: 1,
        "metadata.peerify.managedIdentity": 1,
        "metadata.peerify.identityType": 1,
        "metadata.peerify.venueProfile.addressVisibility": 1,
        "location.precision": 1,
        "location.exactConfirmedAt": 1,
        "location.lngLat": 1,
    },
);
const peerify = (c.metadata && c.metadata.peerify) || {};
const loc = c.location || {};
const ll = loc.lngLat || {};
const num = (v) => typeof v === "number" && isFinite(v);
const visibility = (peerify.venueProfile && peerify.venueProfile.addressVisibility) || "unset";
const R1 = c.publishStatus === "published" || c.publishStatus === undefined;
const R2 = c.circleType !== "user";
const R3 = peerify.managedIdentity === true && peerify.identityType === "venue";
const R4 = num(ll.lng) && num(ll.lat) && Math.abs(ll.lng) <= 180 && Math.abs(ll.lat) <= 90;
const R5 = !R3 || visibility === "public";
const R6 = loc.precision === 4;
const R7 = !!loc.exactConfirmedAt;
const flag = (b) => (b ? "pass" : "FAIL");
print(`Database: ${db.getName()}  (read-only)  profile: ${handle}`);
print(`R1 published:                         ${flag(R1)}`);
print(`R2 not a personal profile:            ${flag(R2)}`);
print(`R3 venue identity (Spaces > Venues):  ${flag(R3)}`);
print(`R4 has a map point:                   ${flag(R4)}`);
print(
    `R5 address setting public (venues):   ${flag(R5)}   (setting: ${["public", "private", "city_area", "unset"].includes(visibility) ? visibility : "other"})`,
);
print(
    `R6 precision exact (4):               ${flag(R6)}   (precision: ${[0, 1, 2, 3, 4].includes(loc.precision) ? loc.precision : "unset"})`,
);
print(`R7 exact location confirmed:          ${R7 ? "yes (exact pin)" : "no (pin on a ~5 km grid)"}`);
const forVisitors = R1 && R2 && R4 && R5 && R6;
print(`=> pin for visitors and signed-in people: ${forVisitors ? "yes" : "no"}`);
print(
    `=> shown under Spaces > Venues:           ${forVisitors && R3 ? "yes" : "no"}  (the map starts on Artists only: turn on Spaces)`,
);
print(`=> pin for platform admins:               ${R1 && R2 && R4 ? "yes" : "no"}`);

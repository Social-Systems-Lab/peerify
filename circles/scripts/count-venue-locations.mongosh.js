// count-venue-locations.mongosh.js: the dry-run count BACKLOG 96 asks for before the venue precision
// slider, the "Show my exact location publicly" tick and the "Public location display" setting are
// removed (written 2026-12-22, for January). Once they are gone, a venue's stored point would be shown
// as one exact public pin. This counts how many venues that would change, so none of their pins goes
// exact and public without the owner choosing a spot first.
//
// READ-ONLY: only listDatabases and countDocuments. It writes nothing.
// PRINTS COUNTS ONLY: never an id, name, handle, DID, email, address, street, city or coordinate.
//
// Venue = a venue identity, as isPeerifyVenueIdentity (lib/peerify/artist-profile.ts) decides it:
// metadata.peerify.managedIdentity true and identityType "venue". Drafts are counted too: they would
// change the same way once published.
// Display setting = metadata.peerify.venueProfile.addressVisibility: "public" (Public), "city_area"
// (Approximate), "private" (Private). Missing or any other value counts as Private, as
// normalizeVenueAddressVisibility reads it.
// Keeps its pin after BACKLOG 96 = display Public, location.precision 4, exactConfirmedAt set and a
// valid point. Every other venue gets no pin and a "Pick a public spot for your venue" prompt.
// Today's pin (signed out) follows redactCircleLocationForViewer (lib/utils.ts) at 1bdec9b2.
//
// Run as root, so it can read the backup's own read-only Mongo password (never shown), on the box
// whose database it reads:
//   staging (peerify-staging):
//     sudo env EXPECT_DB=peerify_staging mongosh --nodb --norc --quiet --file /home/tim/work/peerify/circles/scripts/count-venue-locations.mongosh.js
//   prod (peerify-prod), only with Tim's go-ahead, after copying this one file there (it isn't deployed):
//     sudo env EXPECT_DB=circles mongosh --nodb --norc --quiet --file /tmp/count-venue-locations.mongosh.js
//
// Guards (it refuses to run otherwise): EXPECT_DB must be circles on peerify-prod or peerify_staging on
// peerify-staging, and must exist; the login is the backup's read-only user, never an admin.
// Settings (environment): EXPECT_DB (required), LIVE_PORT (27017), MONGO_USER (peerify_backup),
// PASSWORD_FILE (/etc/peerify-backup/mongo-backup.yaml, the line "password: ...").
//
// Only countDocuments, so no projections (BACKLOG 98 can't bite here).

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
const and = (...parts) => ({ $and: parts });
const count = (...parts) => circles.countDocuments(and(VENUE, ...parts));

const VENUE = { "metadata.peerify.managedIdentity": true, "metadata.peerify.identityType": "venue" };
const PUBLISHED = { $or: [{ publishStatus: "published" }, { publishStatus: { $exists: false } }] };

const DISPLAY = "metadata.peerify.venueProfile.addressVisibility";
const displayPublic = { [DISPLAY]: "public" };
const displayApproximate = { [DISPLAY]: "city_area" };
const displayPrivate = { [DISPLAY]: "private" };
const displayMissing = { [DISPLAY]: { $exists: false } };
const displayOther = { [DISPLAY]: { $exists: true, $nin: ["public", "city_area", "private"] } };
const displayNotPublic = { [DISPLAY]: { $ne: "public" } }; // also matches missing

const hasPoint = { "location.lngLat.lng": { $type: "number" }, "location.lngLat.lat": { $type: "number" } };
const noPoint = { $nor: [hasPoint] };
const confirmed = { "location.exactConfirmedAt": { $exists: true, $nin: [null, "", false] } };
const exactConfirmed = and({ "location.precision": 4 }, confirmed);
const notExactConfirmed = { $nor: [exactConfirmed] };
const hasStreet = { "location.street": { $type: "string", $regex: /\S/ } };
const hasAddress = { "metadata.peerify.venueProfile.address": { $type: "string", $regex: /\S/ } };
const houseVenue = {
    $or: [
        { "metadata.peerify.venueProfile.venueTags": "House venue" },
        {
            "metadata.peerify.venueProfile.venueTags": { $exists: false },
            "metadata.peerify.venueProfile.venueType": "House venue",
        },
    ],
};

const keeps = and(displayPublic, exactConfirmed, hasPoint);
const changes = { $nor: [keeps] };

const total = count();
print(`Database ${EXPECT_DB} on ${host}, ${new Date().toISOString().slice(0, 16)}Z. Counts only.\n`);
print("Venue identities:");
line("all (drafts included)", total);
line("  published", count(PUBLISHED));
line("  not published (draft or pending)", count({ $nor: [PUBLISHED] }));

print('\nBy "Public location display":');
line("Public", count(displayPublic));
line("Approximate (city_area)", count(displayApproximate));
line("Private", count(displayPrivate));
line("missing (counts as Private)", count(displayMissing));
line("another value (counts as Private)", count(displayOther));

print("\nBy stored location:");
line("no valid point stored", count(noPoint));
line("precision 4 (exact), confirmed", count(exactConfirmed));
line("precision 4 (exact), not confirmed", count({ "location.precision": 4 }, { $nor: [confirmed] }));
line("precision 3 (street)", count({ "location.precision": 3 }));
line("precision 2 or coarser (city, region, country)", count({ "location.precision": { $lte: 2 } }));
line("no precision stored", count({ "location.precision": { $exists: false } }));
line("a street stored (location.street)", count(hasStreet));
line("a full address stored (venueProfile.address)", count(hasAddress));
line('tagged "House venue"', count(houseVenue));

print("\nAfter BACKLOG 96 (one exact public pin, no slider, no display setting):");
line("keep their pin as is (Public, confirmed exact, with a point)", count(keeps));
line("no pin until the owner picks a public spot", count(changes));
line("  of which with a point stored (must not become public)", count(changes, hasPoint));
line("    display not Public", count(changes, hasPoint, displayNotPublic));
line("    display Public, but not confirmed exact", count(changes, hasPoint, displayPublic, notExactConfirmed));
line("  of which with no point stored (no pin today either)", count(changes, noPoint));
line('  of which tagged "House venue" (meeting spot, item 96)', count(changes, houseVenue));
line(
    "  of which with a street or full address stored (the clean-up script's job)",
    count(changes, { $or: [hasStreet, hasAddress] }),
);

print("\nToday's pin for a signed-out visitor (published venues only):");
const pub = (...parts) => count(PUBLISHED, hasPoint, ...parts);
const exactPin = pub(displayPublic, exactConfirmed);
const gridPin = pub(displayPublic, { "location.precision": 4 }, { $nor: [confirmed] });
const approxPin = pub(displayApproximate, {
    $or: [{ "location.precision": { $gte: 2 } }, { "location.precision": { $exists: false } }],
});
const published = count(PUBLISHED);
line("exact pin (Public, confirmed exact)", exactPin);
line("pin on the ~5 km grid (Public, exact not confirmed)", gridPin);
line("pin 500 m-1 km away (Approximate)", approxPin);
line("no pin", published - exactPin - gridPin - approxPin);

const kept = count(keeps);
const changed = count(changes);
if (kept + changed !== total) print(`\n  WARNING: ${kept} + ${changed} is not ${total}; the counts are not reliable.`);
print(`\nTotal that would change: ${changed} of ${total}.`);
print("Done. Nothing was written.");

// count-personal-offer-pins.mongosh.js: how many offers on the Offers map belong to personal profiles,
// and how precisely those profiles have their location stored (Tim, 2026-12-18; BACKLOG 99 stopgap).
// Before the stopgap, a personal profile's offer pin was its stored point moved 200–400 m by its
// offerPinOffset (or the ~5 km grid without one), whatever the precision. Since the stopgap it is
// the stored point snapped to the 0.1° grid (getOfferPinLocation, lib/utils.ts).
//
// READ-ONLY: only listDatabases, countDocuments and find. It writes nothing.
// PRINTS COUNTS ONLY: never an id, name, handle, DID, email, street, city or coordinate.
//
// "On the map" is what a signed-out visitor gets from getOfferMapPins (lib/data/circle.ts): published
// (or no publishStatus), a personal profile or a venue, offersVisible true, and at least one offer
// whose type isn't retired (hosting_show). One pin per listed offer.
//
// Run as root, so it can read the backup's own read-only Mongo password (never shown), on the box
// whose database it reads:
//   staging (peerify-staging):
//     sudo env EXPECT_DB=peerify_staging mongosh --nodb --norc --quiet --file /home/tim/work/peerify/circles/scripts/count-personal-offer-pins.mongosh.js
//   prod (peerify-prod), after copying this one file there (it isn't deployed):
//     sudo env EXPECT_DB=circles mongosh --nodb --norc --quiet --file /tmp/count-personal-offer-pins.mongosh.js
//
// Guards (it refuses to run otherwise): EXPECT_DB must be circles on peerify-prod or peerify_staging on
// peerify-staging, and must exist; the login is the backup's read-only user, never an admin.
// Settings (environment): EXPECT_DB (required), LIVE_PORT (27017), MONGO_USER (peerify_backup),
// PASSWORD_FILE (/etc/peerify-backup/mongo-backup.yaml, the line "password: ...").
//
// In mongosh the projection is the plain second argument to find(), not { projection: … } (BACKLOG 98).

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

const RETIRED = ["hosting_show"];
const ON_MAP = {
    $and: [
        { $or: [{ publishStatus: "published" }, { publishStatus: { $exists: false } }] },
        { offersVisible: true },
        { tourTeamOfferings: { $elemMatch: { type: { $nin: RETIRED } } } },
    ],
};
const PERSONAL = { circleType: "user" };
const VENUE = { circleType: "circle", "metadata.peerify.identityType": "venue" };
const and = (...parts) => ({ $and: parts });

const hasStreet = { "location.street": { $type: "string", $regex: /\S/ } };
const hasCoordinates = { "location.lngLat.lng": { $type: "number" }, "location.lngLat.lat": { $type: "number" } };
const ticked = { "location.exactConfirmedAt": { $exists: true, $nin: [null, "", false] } };
const notTicked = { "location.exactConfirmedAt": { $in: [null, "", false] } }; // also matches missing
const hasOffset = { "offerPinOffset.distanceM": { $type: "number" } };

// Pins = listed offers. Only the offer types are read, kept in memory, never printed.
const pinsOf = (filter) => {
    let pins = 0;
    let circlesSeen = 0;
    let withoutOffers = 0;
    circles.find(filter, { _id: 0, "tourTeamOfferings.type": 1 }).forEach((c) => {
        circlesSeen += 1;
        const offers = Array.isArray(c.tourTeamOfferings) ? c.tourTeamOfferings : [];
        if (offers.length === 0) withoutOffers += 1;
        pins += offers.filter((o) => o && typeof o.type === "string" && !RETIRED.includes(o.type)).length;
    });
    // Every circle here matched on having a listed offer; one without any means the read went wrong.
    if (withoutOffers)
        print(
            `  WARNING: ${withoutOffers} of ${circlesSeen} came back without their offers; pin counts are not reliable.`,
        );
    return pins;
};

const personalOnMap = and(ON_MAP, PERSONAL);
const venueOnMap = and(ON_MAP, VENUE);

print(`Database ${EXPECT_DB} on ${host}, ${new Date().toISOString().slice(0, 16)}Z. Counts only.\n`);
print("Offers map, as a signed-out visitor sees it:");
line("personal profiles with offers on the map", circles.countDocuments(personalOnMap));
line("  their pins (one per listed offer)", pinsOf(personalOnMap));
line("venues with offers on the map (unchanged by the stopgap)", circles.countDocuments(venueOnMap));
line("  their pins", pinsOf(venueOnMap));

print("\nPersonal profiles with offers on the map, by stored location:");
line("with a street stored", circles.countDocuments(and(personalOnMap, hasStreet)));
line(
    "precision 4 (exact), ticked to show publicly",
    circles.countDocuments(and(personalOnMap, { "location.precision": 4 }, ticked)),
);
line(
    "precision 4 (exact), not ticked",
    circles.countDocuments(and(personalOnMap, { "location.precision": 4 }, notTicked)),
);
line("precision 3 (street)", circles.countDocuments(and(personalOnMap, { "location.precision": 3 })));
line(
    "precision 2 or coarser (city, region, country)",
    circles.countDocuments(and(personalOnMap, { "location.precision": { $lte: 2 } })),
);
line("no precision stored", circles.countDocuments(and(personalOnMap, { "location.precision": { $exists: false } })));
line(
    "  set to Region or Country: no offer pin since the 18 December stopgap",
    circles.countDocuments(and(personalOnMap, { "location.precision": { $lt: 2 } })),
);
line(
    "street stored or precision 3-4 (more than an area)",
    circles.countDocuments(and(personalOnMap, { $or: [hasStreet, { "location.precision": { $gte: 3 } }] })),
);

print("\nTheir pin before the stopgap (from the stored point):");
line("with coordinates: had a pin", circles.countDocuments(and(personalOnMap, hasCoordinates)));
line(
    "  of which 200-400 m from the stored point (offset stored)",
    circles.countDocuments(and(personalOnMap, hasCoordinates, hasOffset)),
);
line(
    "  of which on the ~5 km grid (no offset stored)",
    circles.countDocuments(and(personalOnMap, hasCoordinates, { $nor: [hasOffset] })),
);
line("without coordinates: no pin drawn", circles.countDocuments(and(personalOnMap, { $nor: [hasCoordinates] })));

print("\nDone. Nothing was written.");

// READ ONLY (counts only; there is no apply mode). 2026-11-29: how many published artist profiles
// (artist, band, DJ, producer) are missing from the Explore map because they were saved below "exact"
// precision? The public view of a profile location (capLocationToPrecision, src/lib/utils.ts) drops the
// coordinates at precision 0-3, and the map can't draw a profile without them. Until the onboarding fix
// (2026-11-29), leaving "Show my exact location publicly" unticked in onboarding saved precision 2 (city),
// so those artists were only on the map for themselves and superadmins. The coordinates are still stored:
// every save path keeps lngLat at any precision. Venues are counted separately, for information: a venue
// whose address visibility isn't "public" is capped at city level on the map by design.
// It prints counts only: no ids, names, handles or DIDs. It writes nothing.
//
// Usage, from the repo root, with the read-only user:
//   (set -a; . /home/tim/.config/peerify/prod-ro.env; set +a; EXPECT_DB=circles mongosh --nodb --norc --quiet --file scripts/count-artists-off-map.mongosh.js)
// EXPECT_DB must match the database the URI points at, so a wrong URI aborts.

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
if (!expectedDb) {
    print("Refusing to run: set EXPECT_DB to the database name the URI points at.");
    quit(1);
}
if (db.getName() !== expectedDb) {
    print(`Refusing to run: connected to "${db.getName()}", EXPECT_DB is "${expectedDb}".`);
    quit(1);
}

const circles = db.getCollection("circles");

// What the Explore map loads (getSwipeCircles): published (or no publishStatus), not a personal profile.
const onMapQuery = {
    circleType: { $ne: "user" },
    $or: [{ publishStatus: "published" }, { publishStatus: { $exists: false } }],
};
const artistTypes = ["artist", "band", "dj", "producer"];
const artists = {
    ...onMapQuery,
    "metadata.peerify.managedIdentity": true,
    "metadata.peerify.identityType": { $in: artistTypes },
};
const hasCoords = { "location.lngLat.lng": { $type: "number" }, "location.lngLat.lat": { $type: "number" } };
const noCoords = {
    $or: [
        { "location.lngLat.lng": { $not: { $type: "number" } } },
        { "location.lngLat.lat": { $not: { $type: "number" } } },
    ],
};
// Below exact: precision 0-3, or no precision at all (the public view treats that as country level).
const belowExact = { $or: [{ "location.precision": { $lt: 4 } }, { "location.precision": { $exists: false } }] };
const and = (...parts) => ({ $and: parts });

const count = (filter) => circles.countDocuments(filter);
const line = (label, value) => print(`${String(value).padStart(6)}  ${label}`);

print("Published artist profiles (artist, band, DJ, producer):");
line("in total", count(artists));
line("no coordinates stored (off the map for another reason: no location set)", count(and(artists, noCoords)));
line("exact precision with coordinates: ON the map", count(and(artists, hasCoords, { "location.precision": 4 })));
line(
    "  of which exact location confirmed public (real pin)",
    count(
        and(artists, hasCoords, { "location.precision": 4, "location.exactConfirmedAt": { $exists: true, $ne: null } }),
    ),
);
const offMap = and(artists, hasCoords, belowExact);
line("coordinates stored but below exact: OFF the map for the public  <-- this issue", count(offMap));
for (const precision of [0, 1, 2, 3]) {
    line(`  precision ${precision}`, count(and(offMap, { "location.precision": precision })));
}
line("  no precision field", count(and(offMap, { "location.precision": { $exists: false } })));
for (const type of artistTypes) {
    line(`  identity ${type}`, count(and(offMap, { "metadata.peerify.identityType": type })));
}
line(
    "  made by the pilot signup (autoProvisionedFromSignup)",
    count(and(offMap, { "metadata.peerify.autoProvisionedFromSignup": true })),
);

const venues = { ...onMapQuery, "metadata.peerify.managedIdentity": true, "metadata.peerify.identityType": "venue" };
const venuePublicAddress = { "metadata.peerify.venueProfile.addressVisibility": "public" };
print("");
print("Published venues (for information; a non-public address is off the map by design):");
line("in total", count(venues));
line("no coordinates stored", count(and(venues, noCoords)));
line(
    "coordinates stored, address visibility not public: off the map for the public",
    count(and(venues, hasCoords, { "metadata.peerify.venueProfile.addressVisibility": { $ne: "public" } })),
);
line(
    "coordinates stored, address public but below exact: off the map for the public",
    count(and(venues, hasCoords, venuePublicAddress, belowExact)),
);

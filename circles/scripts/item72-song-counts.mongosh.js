// READ ONLY, counts only (item 72, 2026-12-14). Prints numbers only: no ids, names, handles,
// titles or DIDs. It writes nothing (find/countDocuments/aggregate with $group only).
//
// The same counts Claude ran on staging (2026-12-14, as the read-only backup user). On prod, Tim runs it
// on peerify-prod as tim with the read-only login, from the folder this file is in:
//   (set -a; . /home/tim/.config/peerify/prod-ro.env; set +a; EXPECT_DB=circles mongosh --nodb --norc --quiet --file item72-song-counts.mongosh.js)
// EXPECT_DB must match the database the URI points at, so a wrong URI aborts.

if (!process.env.MONGODB_URI) {
    print("Refusing to run: MONGODB_URI is not set.");
    quit(1);
}
try {
    db = connect(process.env.MONGODB_URI);
} catch (e) {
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

const tracks = db.getCollection("tracks");
const circles = db.getCollection("circles");
print("tracks total: " + tracks.countDocuments({}));
const per = tracks.aggregate([{ $group: { _id: "$artistProfileId", n: { $sum: 1 } } }]).toArray();
print("artist circles with >=1 song: " + per.length);
const hist = {};
per.forEach((r) => {
    hist[r.n] = (hist[r.n] || 0) + 1;
});
print("songs per circle -> number of circles: " + JSON.stringify(hist));
print("circles with MORE than 3 songs (should be 0): " + per.filter((r) => r.n > 3).length);
const ids = per
    .map((r) => r._id)
    .filter((x) => typeof x === "string" && /^[0-9a-f]{24}$/.test(x))
    .map((x) => ObjectId(x));
print("song-owning circles that still exist: " + circles.countDocuments({ _id: { $in: ids } }));
print(
    "circles with featuredTrackId set (non-null): " + circles.countDocuments({ featuredTrackId: { $type: "string" } }),
);
let dangling = 0;
circles.find({ featuredTrackId: { $type: "string" } }, { featuredTrackId: 1 }).forEach((c) => {
    const ok =
        /^[0-9a-f]{24}$/.test(c.featuredTrackId) &&
        tracks.countDocuments({ _id: ObjectId(c.featuredTrackId), artistProfileId: String(c._id) }) === 1;
    if (!ok) dangling++;
});
print("featuredTrackId pointing at a missing/foreign song: " + dangling);
print("tracks without createdAt: " + tracks.countDocuments({ createdAt: { $exists: false } }));
print(
    "tracks already having an album/featured/order field: " +
        tracks.countDocuments({
            $or: [
                { album: { $exists: true } },
                { featured: { $exists: true } },
                { order: { $exists: true } },
                { sortOrder: { $exists: true } },
            ],
        }),
);
print("circles already having featuredTrackIds: " + circles.countDocuments({ featuredTrackIds: { $exists: true } }));

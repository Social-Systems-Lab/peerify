// Turns ONE song that scripts/takedown-song.mongosh.js held aside (tracksTakenDown) into a song hidden the
// app's way (BACKLOG 101, part 1, 2026-12-24). Run it on prod right after the release with the Hide
// button, once per held song; until then nothing in the app shows held songs.
//
// What it does, for TRACK_ID:
// - puts the song row back into `tracks` exactly as it was held, plus hiddenAt (when it was held aside),
//   hiddenBy (the superadmin named by BY_HANDLE) and hiddenReason = ARTIST_REASON;
// - writes one "hide" entry to trackTakedowns (source "emergency-script"). The emergency script's
//   TAKEDOWN_REASON, who ran it, and its whole trackTakedownLog history go into the entry's PRIVATE note,
//   never into the reason the artist sees. ARTIST_REASON is written fresh here, and must not be the same
//   text as TAKEDOWN_REASON (it may name the reporter);
// - removes the held row. The old trackTakedownLog entries are left as they are.
// It sends no notification or email: the artist was told by hand when the song was held aside.
//
// Dry run is the default: shows the held song, who held it aside and why, and changes nothing.
// APPLY=1 needs ARTIST_REASON and BY_HANDLE (a superadmin's handle, e.g. tim).
//
// Usage (prod: with the app env loaded):
//   (set -a; . <app env file>; set +a; EXPECT_DB=circles mongosh --nodb --norc --quiet --file migrate-emergency-takedowns.mongosh.js)
//      (no TRACK_ID: lists the held songs' ids and titles only)
//   (... EXPECT_DB=circles TRACK_ID=<id> mongosh ...)                                   dry run for one song
//   (... EXPECT_DB=circles TRACK_ID=<id> APPLY=1 BY_HANDLE=tim ARTIST_REASON="<what the artist reads>" mongosh ...)
// Safe to run again: a run cut off half-way is finished by the next run with the same settings.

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

const tracks = db.getCollection("tracks");
const held = db.getCollection("tracksTakenDown");
const oldLog = db.getCollection("trackTakedownLog");
const takedowns = db.getCollection("trackTakedowns");
const circles = db.getCollection("circles");
const iso = (d) => (d instanceof Date ? d.toISOString() : String(d));

const trackId = String(process.env.TRACK_ID || "").trim();
print(`Database: ${db.getName()}  mode: ${process.env.APPLY === "1" ? "APPLY" : "DRY RUN"}`);

if (!trackId) {
    let n = 0;
    held.find({}, { "track.title": 1, hiddenAt: 1 }).forEach((h) => {
        n++;
        print(`held: ${String(h._id)}  "${h.track && h.track.title}"  since ${iso(h.hiddenAt)}`);
    });
    print(`${n} held song(s). Run again with TRACK_ID=<id> for each.`);
    quit(0);
}
if (!/^[0-9a-f]{24}$/.test(trackId)) {
    print("Refusing to run: TRACK_ID must be a song id (24 characters, 0-9 and a-f).");
    quit(1);
}
const _id = ObjectId(trackId);
const hold = held.findOne({ _id });
const live = tracks.findOne({ _id });

if (!hold && live && live.hiddenAt) {
    print("Already migrated: the song is hidden the app's way. Nothing to do.");
    quit(0);
}
if (!hold) {
    print("Refusing to run: this song isn't held aside in tracksTakenDown.");
    quit(1);
}
const artist = circles.findOne({ _id: ObjectId(String(hold.track.artistProfileId)) }, { handle: 1 });
const history = [];
oldLog.find({ trackId }).forEach((e) => history.push(`${iso(e.at)} ${e.action} by ${e.by}: ${e.reason}`));

print(`song:      "${hold.track.title}"`);
print(`artist:    ${artist ? `@${artist.handle}` : "(artist profile not found)"}`);
print(`held:      since ${iso(hold.hiddenAt)}, by ${hold.hiddenBy}`);
print(`private:   ${hold.hiddenReason}`);
print(`log:       ${history.length} entr${history.length === 1 ? "y" : "ies"} in trackTakedownLog`);
if (live) print("An earlier run stopped half-way: the song is already back in tracks.");

if (!artist) {
    print("Refusing to run: the artist profile no longer exists. Delete the held row by hand instead.");
    quit(1);
}
if (process.env.APPLY !== "1") {
    print("Dry run only. Nothing was changed.");
    print(
        'To migrate: the same command with APPLY=1 BY_HANDLE=<superadmin handle> ARTIST_REASON="<what the artist reads>".',
    );
    quit(0);
}

const artistReason = String(process.env.ARTIST_REASON || "").trim();
const byHandle = String(process.env.BY_HANDLE || "").trim();
if (!artistReason || !byHandle) {
    print("Refusing to apply: set ARTIST_REASON (what the artist reads) and BY_HANDLE (a superadmin's handle).");
    quit(1);
}
if (artistReason.length > 1000) {
    print("Refusing to apply: ARTIST_REASON can be up to 1000 characters.");
    quit(1);
}
if (artistReason === String(hold.hiddenReason || "").trim()) {
    print(
        "Refusing to apply: ARTIST_REASON is the emergency script's private reason. Write what the artist should read.",
    );
    quit(1);
}
const admin = circles.findOne({ handle: byHandle, circleType: "user" }, { did: 1, isAdmin: 1 });
if (!admin || admin.isAdmin !== true || !admin.did) {
    print(`Refusing to apply: @${byHandle} isn't a superadmin.`);
    quit(1);
}

const hidden = Object.assign({}, hold.track, {
    hiddenAt: hold.hiddenAt,
    hiddenBy: admin.did,
    hiddenReason: artistReason,
});
if (live) {
    if (JSON.stringify(live) !== JSON.stringify(hidden)) {
        print("Refusing to apply: tracks holds a different copy of this song. Look at both rows by hand.");
        quit(1);
    }
} else {
    tracks.insertOne(hidden);
}
if (!takedowns.findOne({ trackId, source: "emergency-script" })) {
    const note = [
        `Held aside with the emergency script by ${hold.hiddenBy} on ${iso(hold.hiddenAt)}. Its private reason: ${hold.hiddenReason}`,
        ...history.map((h) => `Script log: ${h}`),
    ].join("\n");
    takedowns.insertOne({
        trackId,
        artistProfileId: String(hold.track.artistProfileId),
        title: hold.track.title,
        action: "hide",
        by: admin.did,
        at: hold.hiddenAt,
        reason: artistReason,
        note,
        source: "emergency-script",
    });
}
held.deleteOne({ _id });
print("Migrated: the song is hidden the app's way, and is listed in Admin → Hidden songs.");
quit(0);

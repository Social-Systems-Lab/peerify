// Emergency takedown of ONE song, until the release with the superadmin Hide button (music rights plan,
// 2026-12-24). Nothing in the app knows a "hidden" song yet, so this hides a song the only way today's
// code understands: it moves the song's row out of `tracks` into `tracksTakenDown`, unchanged. Every
// list, link, preview and play button reads `tracks`, so the song is gone everywhere (Music tab, About,
// Discover, map popup, Playlist, share link preview, new play links), as if deleted. Nothing is deleted:
// the audio files stay in storage and the row is kept whole, so MODE=restore puts it back exactly as it
// was (same id: favourites, comments, ovations and the Featured choice come back with it).
// Every hide and restore is written to `trackTakedownLog` (who, when, why).
//
// TAKEDOWN_REASON is a PRIVATE note for superadmins, never shown to the artist. When the release with
// the Hide button comes, scripts/migrate-emergency-takedowns.mongosh.js turns each held song into a
// hidden one: TAKEDOWN_REASON goes into the superadmin-only note, and the reason the artist sees is
// written fresh at that point (ARTIST_REASON). So TAKEDOWN_REASON may name the person who complained.
//
// Limits, until the release:
// - A play link handed out before the hide keeps working for up to an hour (links are signed for an hour
//   and the audio route doesn't look the song up). Someone with the page already open can still play it
//   in that hour.
// - The artist sees the song gone, not "hidden, and why": tell them by email.
// - The artist can upload the same file again. Their song count drops by one while it's held aside.
// - Deleting the artist profile or account deletes the audio files (the whole audio folder) but not the
//   held row: restore or delete that row by hand then. (From the Hide-button release on, deleting a
//   profile or account deletes held rows too.)
//
// Dry run is the default: it shows the song (title, artist handle, upload date) and changes nothing.
// APPLY=1 needs TAKEDOWN_BY (who) and TAKEDOWN_REASON (why) for the log.
//
// Usage (prod: as on staging, with the app env loaded and EXPECT_DB=circles):
//   (set -a; . <app env file>; set +a; EXPECT_DB=circles TRACK_ID=<song id> mongosh --nodb --norc --quiet --file takedown-song.mongosh.js)
//   (... EXPECT_DB=circles TRACK_ID=<id> APPLY=1 TAKEDOWN_BY="Tim" TAKEDOWN_REASON="Rights claim from <label>, 2026-12-27" mongosh ...)
// Undo: the same with MODE=restore (dry run first, then APPLY=1 with TAKEDOWN_BY and TAKEDOWN_REASON).
// The song id is the `track=` value in the song's share link (.../music?track=<id>).
// EXPECT_DB must match the database the URI points at, so a wrong URI aborts.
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

const mode = process.env.MODE || "hide";
if (mode !== "hide" && mode !== "restore") {
    print(`Refusing to run: MODE must be "hide" or "restore", not "${mode}".`);
    quit(1);
}
const apply = process.env.APPLY === "1";
const trackId = String(process.env.TRACK_ID || "").trim();
if (!/^[0-9a-f]{24}$/.test(trackId)) {
    print("Refusing to run: set TRACK_ID to the song's id (24 characters, 0-9 and a-f).");
    quit(1);
}

const tracks = db.getCollection("tracks");
const held = db.getCollection("tracksTakenDown");
const log = db.getCollection("trackTakedownLog");
const circles = db.getCollection("circles");
const _id = ObjectId(trackId);

// A row as stored: two copies are the same song row when they serialise the same (ObjectId and Date
// serialise to their hex and ISO forms; Mongo keeps field order).
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const describe = (track) => {
    const artist = ObjectIdOk(track.artistProfileId)
        ? circles.findOne(
              { _id: ObjectId(String(track.artistProfileId)) },
              { handle: 1, featuredTrackIds: 1, featuredTrackId: 1 },
          )
        : null;
    const featured =
        !!artist && Array.isArray(artist.featuredTrackIds) && artist.featuredTrackIds.map(String).includes(trackId);
    const main = !!artist && String(artist.featuredTrackId || "") === trackId;
    print(`song:      "${track.title}"${track.album ? ` (album "${track.album}")` : ""}`);
    print(
        `artist:    ${artist ? (artist.handle ? `@${artist.handle}` : "(no handle)") : "(artist profile not found)"}`,
    );
    print(`uploaded:  ${track.createdAt instanceof Date ? track.createdAt.toISOString() : String(track.createdAt)}`);
    print(`featured:  ${featured ? "yes" : "no"}${main ? ", Main song" : ""}`);
    return artist;
};

function ObjectIdOk(value) {
    return /^[0-9a-f]{24}$/.test(String(value || ""));
}

const who = String(process.env.TAKEDOWN_BY || "").trim();
const why = String(process.env.TAKEDOWN_REASON || "").trim();
const needWhoAndWhy = () => {
    if (!who || !why) {
        print("Refusing to apply: set TAKEDOWN_BY (who) and TAKEDOWN_REASON (why) for the log.");
        quit(1);
    }
    if (who.length > 100 || why.length > 1000) {
        print("Refusing to apply: TAKEDOWN_BY can be up to 100 characters, TAKEDOWN_REASON up to 1000.");
        quit(1);
    }
};

const writeLog = (action, track, at) => {
    try {
        log.insertOne({
            trackId,
            action,
            by: who,
            reason: why,
            at,
            artistProfileId: String(track.artistProfileId),
            title: track.title,
        });
        print(`Logged in trackTakedownLog: ${action}, by ${who}, ${at.toISOString()}.`);
    } catch (e) {
        print(
            `WARNING: the ${action} worked, but the log entry could not be written (${e && e.name}). Note it by hand: ${action}, ${trackId}, by ${who}, ${at.toISOString()}, reason: ${why}`,
        );
    }
};

print(`Database: ${db.getName()}  mode: ${mode.toUpperCase()}${apply ? " (APPLY)" : " (DRY RUN)"}`);

const live = tracks.findOne({ _id });
const hold = held.findOne({ _id });

if (mode === "hide") {
    if (!live && hold) {
        print(
            `Already hidden (since ${hold.hiddenAt instanceof Date ? hold.hiddenAt.toISOString() : hold.hiddenAt}). Nothing to do.`,
        );
        quit(0);
    }
    if (!live) {
        print("Refusing to run: no song with this id (in tracks or tracksTakenDown).");
        quit(1);
    }
    if (hold && !same(hold.track, live)) {
        print(
            "Refusing to run: tracksTakenDown already holds a different copy of this song. Look at both rows by hand.",
        );
        quit(1);
    }
    describe(live);
    if (hold) print("An earlier hide stopped half-way: the copy is held aside, the song is still live.");
    if (!apply) {
        print("Dry run only. Nothing was changed.");
        print('To hide it: the same command with APPLY=1 TAKEDOWN_BY="<who>" TAKEDOWN_REASON="<why>".');
        quit(0);
    }
    needWhoAndWhy();
    const at = hold ? hold.hiddenAt : new Date();
    if (!hold) held.insertOne({ _id, track: live, hiddenAt: at, hiddenBy: who, hiddenReason: why });
    const check = held.findOne({ _id });
    if (!check || !same(check.track, live)) {
        print("Stopped: the held copy doesn't match the song. Nothing was removed from tracks.");
        quit(1);
    }
    const removed = tracks.deleteOne({ _id });
    if (removed.deletedCount !== 1) {
        print("Stopped: the song could not be removed from tracks (deleted meanwhile?). Run the dry run again.");
        quit(1);
    }
    writeLog("hide", live, new Date());
    print(
        tracks.findOne({ _id })
            ? "ERROR: the song is still in tracks."
            : "Hidden. The song is in tracksTakenDown; its audio files are untouched.",
    );
    print("Play links handed out before now keep working for up to an hour.");
    quit(0);
}

// mode === "restore"
if (!hold && live) {
    print("Not hidden: the song is live. Nothing to restore.");
    quit(0);
}
if (!hold) {
    print("Refusing to run: no song with this id (in tracks or tracksTakenDown).");
    quit(1);
}
if (live && !same(hold.track, live)) {
    print("Refusing to run: tracks holds a different copy of this song. Look at both rows by hand.");
    quit(1);
}
const artist = describe(hold.track);
print(
    `hidden:    since ${hold.hiddenAt instanceof Date ? hold.hiddenAt.toISOString() : hold.hiddenAt}, by ${hold.hiddenBy}: ${hold.hiddenReason}`,
);
if (live) print("An earlier restore stopped half-way: the song is live again, the held copy is still there.");
if (!artist && !live) {
    print("Refusing to restore: the artist profile no longer exists (the song would point at nothing).");
    quit(1);
}
if (!apply) {
    print("Dry run only. Nothing was changed.");
    print('To restore it: the same command with APPLY=1 TAKEDOWN_BY="<who>" TAKEDOWN_REASON="<why>".');
    quit(0);
}
needWhoAndWhy();
if (!live) tracks.insertOne(hold.track);
const back = tracks.findOne({ _id });
if (!back || !same(back, hold.track)) {
    print("Stopped: the restored song doesn't match the held copy. The held copy was kept.");
    quit(1);
}
held.deleteOne({ _id });
writeLog("restore", hold.track, new Date());
print("Restored. The song is live again, exactly as before.");
quit(0);

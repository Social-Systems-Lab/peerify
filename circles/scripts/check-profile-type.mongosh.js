// check-profile-type.mongosh.js: READ-ONLY. What kind of profile a handle is, and whether it is a venue
// identity. Prints types, yes/no flags, counts and a year-month only: no names, handles, emails, dids,
// ids or coordinates. Only find/findOne/countDocuments/distinct; no writes.
//
//
// Corrected 2026-12-18 (BACKLOG 98): the first version wrapped its projections in { projection: … }.
// In mongosh the second argument of find()/findOne() IS the projection, so it read only _id and
// reported every field as unset (on prod, the-secret-lounge looked like a bare circle; it is a
// working venue identity). Projections are now passed directly.
// Prod (the read-only login from prod-ro.env; the password never appears on the command line):
//   (set -a; . /home/tim/.config/peerify/prod-ro.env; set +a; EXPECT_DB=circles FOCUS_HANDLE=the-secret-lounge mongosh --nodb --norc --quiet --file check-profile-type.mongosh.js)
// Staging (the backup's read-only user, run with sudo so mongosh can read its password file):
//   sudo env EXPECT_DB=peerify_staging FOCUS_HANDLE=<handle> mongosh --nodb --norc --quiet --file check-profile-type.mongosh.js
//
// What makes a venue identity (code at 6300f91f, lib/peerify/artist-profile.ts isPeerifyVenueIdentity,
// circle-wizard/actions.ts createPeerifyVenueIdentity): circleType "circle", metadata.peerify.managedIdentity
// true and identityType "venue". The profile switcher and posting as it also need a did and the person in
// the profile's "admins" group (lib/utils/acting-identity.ts, lib/data/acting-identity.ts).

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
        _id: 1,
        did: 1,
        circleType: 1,
        circleLevel: 1,
        publishStatus: 1,
        createdAt: 1,
        createdBy: 1,
        parentCircleId: 1,
        enabledModules: 1,
        "metadata.peerify": 1,
        location: 1,
    },
);
const pick = (value, allowed) =>
    value === undefined || value === null ? "unset" : allowed.includes(value) ? value : "other";
const yes = (b) => (b ? "yes" : "no");
const peerify = (c.metadata && c.metadata.peerify) || {};
const created =
    c.createdAt instanceof Date ? c.createdAt : c._id && c._id.getTimestamp ? c._id.getTimestamp() : undefined;
const before = (iso) => (created ? yes(created < new Date(iso)) : "unknown");
const id = String(c._id);

print("== The profile ==");
print(`circleType:                 ${pick(c.circleType, ["user", "circle", "project"])}`);
print(`circleLevel:                ${pick(c.circleLevel, ["profile_child", "top_level"])}`);
print(`publishStatus:              ${pick(c.publishStatus, ["published", "draft", "pending_verification"])}`);
print(
    `created (year-month):       ${created ? created.toISOString().slice(0, 7) : "unknown"}${c.createdAt instanceof Date ? "" : " (from its id)"}`,
);
print(`  before the publish workflow (2026-04-14):        ${before("2026-04-14")}`);
print(`  before managed artist identities (2026-06-15):   ${before("2026-06-15")}`);
print(`  before venue identities (2026-06-19):            ${before("2026-06-19")}`);
print(`has a did:                  ${yes(typeof c.did === "string" && c.did.trim() !== "")}`);

print("== Peerify flags ==");
print(`metadata.peerify present:   ${yes(!!(c.metadata && c.metadata.peerify))}`);
print(
    `managedIdentity:            ${peerify.managedIdentity === true ? "true" : peerify.managedIdentity === false ? "false" : pick(peerify.managedIdentity, [])}`,
);
print(`identityType:               ${pick(peerify.identityType, ["artist", "band", "dj", "producer", "venue"])}`);
print(`intent:                     ${pick(peerify.intent, ["artist"])}`);
print(`autoProvisionedFromSignup:  ${yes(peerify.autoProvisionedFromSignup === true)}`);
print(`venueProfile present:       ${yes(!!peerify.venueProfile)}`);
print(`artistProfile present:      ${yes(!!peerify.artistProfile)}`);
print(
    `=> venue identity:          ${yes(c.circleType === "circle" && peerify.managedIdentity === true && peerify.identityType === "venue")}`,
);

print("== Parent, location, modules ==");
let parentKind = "none";
if (c.parentCircleId) {
    let parent = null;
    try {
        parent = circles.findOne({ _id: ObjectId(String(c.parentCircleId)) }, { circleType: 1 });
    } catch (e) {
        parent = null;
    }
    parentKind = parent
        ? parent.circleType === "user"
            ? "a personal profile"
            : `a ${pick(parent.circleType, ["circle", "project"])} circle`
        : "missing";
}
print(`parent:                     ${parentKind}`);
const loc = c.location || {};
const locFields = [
    "country",
    "region",
    "city",
    "street",
    "lngLat",
    "precision",
    "exactConfirmedAt",
    "publicSpotAt",
].filter((k) => loc[k] !== undefined && loc[k] !== null && loc[k] !== "");
print(
    `location saved:             ${yes(!!c.location)}${locFields.length ? `  (fields: ${locFields.join(", ")})` : ""}`,
);
const modules = Array.isArray(c.enabledModules)
    ? c.enabledModules.filter((m) => typeof m === "string" && /^[a-z_-]{1,30}$/.test(m))
    : [];
print(`enabled modules:            ${modules.length ? modules.join(", ") : "none"}`);

print("== People and content (counts) ==");
const members = db.getCollection("members");
print(`members:                    ${members.countDocuments({ circleId: id })}`);
print(`admins:                     ${members.countDocuments({ circleId: id, userGroups: "admins" })}`);
print(
    `creator is an admin:        ${c.createdBy ? yes(members.countDocuments({ circleId: id, userDid: c.createdBy, userGroups: "admins" }) > 0) : "unknown (no creator stored)"}`,
);
const feedIds = db.getCollection("feeds").distinct("_id", { circleId: id }).map(String);
print(
    `posts:                      ${feedIds.length ? db.getCollection("posts").countDocuments({ feedId: { $in: feedIds } }) : 0}`,
);
print(`events:                     ${db.getCollection("events").countDocuments({ circleId: id })}`);

print("== Elsewhere (counts only) ==");
const secret = /secret/i;
const others = circles
    .find(
        { _id: { $ne: c._id }, circleType: { $ne: "user" }, $or: [{ name: secret }, { handle: secret }] },
        { "metadata.peerify.managedIdentity": 1, "metadata.peerify.identityType": 1, "location.lngLat": 1 },
    )
    .toArray();
const hasPoint = (o) =>
    !!(
        o.location &&
        o.location.lngLat &&
        typeof o.location.lngLat.lng === "number" &&
        typeof o.location.lngLat.lat === "number"
    );
const isVenue = (o) =>
    !!(
        o.metadata &&
        o.metadata.peerify &&
        o.metadata.peerify.managedIdentity === true &&
        o.metadata.peerify.identityType === "venue"
    );
print(`other profiles with "secret" in the name or handle:  ${others.length}`);
print(`  of which venue identities:                         ${others.filter(isVenue).length}`);
print(`  of which venue identities with a map point:        ${others.filter((o) => isVenue(o) && hasPoint(o)).length}`);
if (c.createdBy) {
    const spaces = db.getCollection("spaces");
    print(`spaces (pop-up/home) of the creator:                 ${spaces.countDocuments({ ownerDid: c.createdBy })}`);
    print(
        `  of which with "secret" in the name:                ${spaces.countDocuments({ ownerDid: c.createdBy, name: secret })}`,
    );
    print(
        `  of which listed on the map:                        ${spaces.countDocuments({ ownerDid: c.createdBy, publiclyListed: true })}`,
    );
}

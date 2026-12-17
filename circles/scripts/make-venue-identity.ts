/**
 * One-off fix: turn one plain circle into a proper venue identity, in place. Dry run by default.
 *
 * Why (Tim, 2026-12-17): on prod, the-secret-lounge is a published circle with members, posts and an
 * event, but it was never made through Create → Add a space → Venue. It has no circleType, creator,
 * modules or Peerify flags, so it isn't a venue (no venue location section in Settings, no map pin),
 * and in the browser every access check on it fails (client-auth isAuthorized refuses a circle with
 * no stored accessRules). This gives it, field by field and only where a field is missing, what a
 * venue made through Create → Venue has (circle-wizard/actions.ts createPeerifyVenueIdentity plus
 * createCircle in lib/data/circle.ts). Fields it already has are kept. Members, posts, the event,
 * its guest list, reviews and chat are other collections: never touched.
 *
 * Guards:
 * - no default database: MONGODB_URI's database must be EXPECT_DB;
 * - FOCUS_HANDLE must match exactly one circle, and that circle must still be plain: circleType
 *   missing or "circle", not a managed identity, no identityType, not a personal account (no email);
 * - it needs exactly one admin in that circle with a personal profile (they become the creator and
 *   the parent, as the person who makes a venue through Create → Venue is);
 * - writes only with APPLY=1 and EXPECT_COUNT=1, in one updateOne on that circle's _id, whose filter
 *   repeats the shape check (so a second run, or a circle changed since the dry run, writes nothing);
 * - any command-line argument refuses;
 * - prints field names, counts and yes/no only: no names, handles, ids, dids, emails or coordinates.
 *
 * Self-contained (only the mongodb package and node's crypto), so it can run from /tmp like
 * backfill-managed-identity-dids.ts. Run sheet: scripts/make-venue-identity.md.
 *   Dry run: (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db> FOCUS_HANDLE=<handle> bun scripts/make-venue-identity.ts)
 *   Apply:   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db> FOCUS_HANDLE=<handle> APPLY=1 EXPECT_COUNT=1 bun scripts/make-venue-identity.ts)
 */

import crypto from "crypto";
import { MongoClient, ObjectId } from "mongodb";

export class Refusal extends Error {}
const refuse = (message: string): never => {
    throw new Refusal(message);
};

// What Create → Venue stores, copied so the script runs alone. make-venue-identity.test.ts checks
// each against the app's own values (getDefaultModules, defaultUserGroups, getDefaultAccessRules,
// PEERIFY_DEFAULT_VENUE_AVATAR_URL), so a change in the app fails the test instead of drifting.
export const VENUE_MODULES = ["home", "feed", "followers", "discussions", "settings", "events"];
export const VENUE_AVATAR_URL = "/peerify/default-venue-avatar.png";
export const DEFAULT_USER_GROUPS = [
    {
        name: "Admins",
        handle: "admins",
        title: "Admin",
        description: "Administrators of the circle",
        accessLevel: 100,
        readOnly: true,
    },
    {
        name: "Moderators",
        handle: "moderators",
        title: "Moderator",
        description: "Moderators of the circle",
        accessLevel: 200,
        readOnly: true,
    },
    {
        name: "Crew",
        handle: "crew",
        title: "Crew",
        description: "Crew member of the circle",
        accessLevel: 250,
        readOnly: true,
    },
    {
        name: "Followers",
        handle: "members",
        title: "Follower",
        description: "Follower of the circle",
        accessLevel: 300,
        readOnly: true,
    },
];
export const DEFAULT_ACCESS_RULES: Record<string, Record<string, string[]>> = {
    general: {
        edit_same_level_user_groups: ["admins"],
        edit_lower_user_groups: ["admins", "moderators"],
        remove_same_level_members: ["admins"],
        remove_lower_members: ["admins", "moderators"],
        manage_membership_requests: ["admins", "moderators"],
        manage_crew_applications: ["admins", "moderators"],
    },
    feed: {
        view: ["admins", "moderators", "members", "everyone"],
        post: ["admins", "moderators"],
        comment: ["admins", "moderators", "members", "everyone"],
        moderate: ["admins", "moderators"],
    },
    chat: { view: ["admins", "moderators", "members", "everyone"], moderate: ["admins", "moderators"] },
    followers: { view: ["admins", "moderators", "members", "everyone"] },
    crew: { view: ["admins", "moderators", "members", "everyone"] },
    reviews: { view: ["admins", "moderators", "members", "everyone"], reply: ["admins"], feature: ["admins"] },
    communities: {
        view: ["admins", "moderators", "members", "everyone"],
        create: ["admins", "moderators", "members"],
        delete: ["admins"],
    },
    projects: {
        view: ["admins", "moderators", "members", "everyone"],
        create: ["admins", "moderators"],
        delete: ["admins"],
    },
    goals: {
        view: ["admins", "moderators", "members", "everyone"],
        update: ["admins", "moderators"],
        create: ["admins", "moderators"],
        review: ["admins", "moderators"],
        resolve: ["admins", "moderators"],
        moderate: ["admins"],
        comment: ["admins", "moderators", "members", "everyone"],
        rank: ["admins", "moderators", "members"],
        follow: ["admins", "moderators", "members", "everyone"],
    },
    tasks: {
        view: ["admins", "moderators", "members", "everyone"],
        update: ["admins", "moderators"],
        create: ["admins", "moderators"],
        review: ["admins", "moderators"],
        assign: ["admins", "moderators"],
        resolve: ["admins", "moderators"],
        moderate: ["admins"],
        comment: ["admins", "moderators", "members", "everyone"],
        rank: ["admins", "moderators", "members"],
    },
    events: {
        view: ["admins", "moderators", "members", "everyone"],
        update: ["admins", "moderators"],
        create: ["admins", "moderators"],
        review: ["admins", "moderators"],
        moderate: ["admins"],
        comment: ["admins", "moderators", "members", "everyone"],
        rsvp: ["admins", "moderators", "members", "everyone"],
        guests: ["admins", "moderators"],
    },
    music: {
        view: ["admins", "moderators", "members", "everyone"],
        upload: ["admins", "moderators"],
        manage: ["admins"],
        comment: ["admins", "moderators", "members", "everyone"],
        react: ["admins", "moderators", "members", "everyone"],
    },
    proposals: {
        view: ["admins", "moderators", "members", "everyone"],
        create: ["admins", "moderators", "members"],
        review: ["admins", "moderators"],
        vote: ["admins", "moderators", "members"],
        resolve: ["admins", "moderators"],
        moderate: ["admins"],
        rank: ["admins", "moderators", "members"],
    },
    issues: {
        view: ["admins", "moderators", "members", "everyone"],
        update: ["admins", "moderators"],
        create: ["admins", "moderators", "members"],
        review: ["admins", "moderators"],
        assign: ["admins", "moderators"],
        resolve: ["admins", "moderators"],
        moderate: ["admins"],
        comment: ["admins", "moderators", "members", "everyone"],
        rank: ["admins", "moderators", "members"],
    },
    settings: {
        view: ["admins"],
        edit_about: ["admins"],
        edit_user_groups: ["admins"],
        edit_pages: ["admins"],
        edit_access_rules: ["admins"],
        edit_causes_and_skills: ["admins"],
        edit_questionnaire: ["admins"],
        edit_critical_settings: ["admins"],
    },
    home: { view: ["admins", "moderators", "members", "everyone"] },
    community: {
        view: ["admins", "moderators", "members", "everyone"],
        post: ["admins", "moderators", "members"],
        moderate: ["admins", "moderators"],
    },
    crew_space: {
        view: ["admins", "moderators", "crew"],
        post: ["admins", "moderators", "crew"],
        moderate: ["admins", "moderators"],
    },
    discussions: {
        view: ["admins", "moderators", "members", "everyone"],
        create: ["admins", "moderators", "members"],
        comment: ["admins", "moderators", "members", "everyone"],
        moderate: ["admins", "moderators"],
    },
};

/** Parses the arguments and env; refuses before any connection when something is off. */
export const readOptions = (argv: string[], env: Record<string, string | undefined>) => {
    if (argv.length > 0) refuse(`unknown argument ${argv[0]} (this script takes none; APPLY=1 applies).`);
    const uri = env.MONGODB_URI ?? refuse("MONGODB_URI is not set (source the app env).");
    const expectDb = env.EXPECT_DB ?? refuse("set EXPECT_DB to the database name the URI points at.");
    let dbName = "";
    try {
        dbName = new URL(uri).pathname.replace(/^\//, "").split("?")[0];
    } catch {
        refuse("MONGODB_URI is not a valid URI.");
    }
    if (!dbName) refuse("MONGODB_URI names no database.");
    if (dbName !== expectDb) refuse(`MONGODB_URI points at database "${dbName}", not EXPECT_DB "${expectDb}".`);
    const handle = env.FOCUS_HANDLE ?? refuse("set FOCUS_HANDLE to the circle's handle.");
    if (!/^[a-z0-9_-]{1,64}$/i.test(handle)) refuse("FOCUS_HANDLE may only hold letters, digits, - and _.");
    const applyRaw = env.APPLY;
    if (applyRaw !== undefined && applyRaw !== "1") refuse('APPLY must be "1" or not set.');
    const apply = applyRaw === "1";
    if (apply) {
        const count = env.EXPECT_COUNT ?? refuse("APPLY=1 needs EXPECT_COUNT=1 (the dry run's count).");
        if (count !== "1") refuse("EXPECT_COUNT must be 1: this script changes one circle.");
    }
    return { uri, dbName, handle, apply };
};

type Doc = Record<string, any>;
const missing = (value: unknown) => value === undefined || value === null;
const isObject = (value: unknown): value is Doc => !!value && typeof value === "object" && !Array.isArray(value);

/** The circle's shape problems, if any: a non-empty list means refuse. */
export const shapeProblems = (circle: Doc): string[] => {
    const problems: string[] = [];
    if (!missing(circle.circleType) && circle.circleType !== "circle")
        problems.push(`circleType is "${String(circle.circleType)}", not missing or "circle"`);
    if (!missing(circle.email)) problems.push("it has an email: a personal account, not a circle");
    const peerify = isObject(circle.metadata) && isObject(circle.metadata.peerify) ? circle.metadata.peerify : {};
    if (peerify.managedIdentity === true) problems.push("it is already a managed identity");
    if (!missing(peerify.identityType)) problems.push("it already has an identityType");
    if (!missing(circle.metadata) && !isObject(circle.metadata)) problems.push("its metadata is not an object");
    if (!missing(peerify) && !isObject(peerify)) problems.push("its metadata.peerify is not an object");
    return problems;
};

// Filter for the write: the same shape, so nothing changes if the circle changed since it was read.
export const STILL_PLAIN = {
    $and: [
        { $or: [{ circleType: { $exists: false } }, { circleType: null }, { circleType: "circle" }] },
        { "metadata.peerify.managedIdentity": { $ne: true } },
        { $or: [{ "metadata.peerify.identityType": { $exists: false } }, { "metadata.peerify.identityType": null }] },
        { $or: [{ email: { $exists: false } }, { email: null }] },
    ],
};

/**
 * The $set for one circle: only fields that are missing, plus the venue marks. Field names in
 * `fields` are what the dry run prints. `admin` is the circle's one admin (did and personal circle id).
 */
export const planVenueFix = (circle: Doc, admin: { did: string; personalCircleId: string }, newDid: () => string) => {
    const set: Doc = {};
    const kept: string[] = [];
    const put = (field: string, value: unknown) => {
        if (missing(circle[field])) set[field] = value;
        else kept.push(field);
    };
    put("circleType", "circle");
    put("parentCircleId", admin.personalCircleId);
    // It has (or now gets) a parent, the admin's personal profile, like a venue made through Create → Venue.
    put("circleLevel", "profile_child");
    // Unset counts as published today (getPublishedCircleQuery): keep it visible. A new venue starts as
    // a draft, but this one is already live with members and an event.
    put("publishStatus", "published");
    put("createdBy", admin.did);
    put("createdAt", circle._id instanceof ObjectId ? circle._id.getTimestamp() : new Date());
    put("enabledModules", VENUE_MODULES);
    put("userGroups", DEFAULT_USER_GROUPS);
    put("accessRules", DEFAULT_ACCESS_RULES);
    put("questionnaire", []);
    put("showAdminsPublicly", false);
    put("picture", { url: VENUE_AVATAR_URL });
    if (missing(circle.did) || circle.did === "") {
        set.did = newDid();
    } else {
        kept.push("did");
    }
    const peerify =
        isObject(circle.metadata) && isObject(circle.metadata.peerify) ? circle.metadata.peerify : undefined;
    const venueMarks: Doc = { managedIdentity: true, identityType: "venue" };
    if (!peerify || missing(peerify.venueProfile)) venueMarks.venueProfile = {};
    if (!isObject(circle.metadata)) {
        set.metadata = { peerify: venueMarks };
    } else if (!peerify) {
        set["metadata.peerify"] = venueMarks;
    } else {
        for (const [key, value] of Object.entries(venueMarks)) set[`metadata.peerify.${key}`] = value;
    }
    return { set, kept, fields: Object.keys(set) };
};

function generateDid(): string {
    const { publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const publicKeyPem = publicKey.export({ type: "pkcs1", format: "pem" }) as string;
    return crypto.createHash("sha256").update(publicKeyPem).digest("hex");
}

type Collection = {
    countDocuments(filter: Doc): Promise<number>;
    findOne(filter: Doc, options?: Doc): Promise<Doc | null>;
    find(filter: Doc, options?: Doc): { toArray(): Promise<Doc[]> };
    updateOne(filter: Doc, update: Doc): Promise<{ matchedCount: number; modifiedCount: number }>;
};
export type Db = { collection(name: string): Collection };

/** The whole run against a db; returns the printed lines. Throws Refusal when it must not go on. */
export const run = async (
    db: Db,
    options: { handle: string; apply: boolean; dbName: string },
    newDid: () => string = generateDid,
): Promise<string[]> => {
    const out: string[] = [];
    const yes = (b: boolean) => (b ? "yes" : "no");
    const circles = db.collection("circles");
    out.push(`Database: ${options.dbName}. Mode: ${options.apply ? "APPLY" : "dry run (nothing is written)"}.`);

    const matches = await circles.countDocuments({ handle: options.handle });
    out.push(`Circles with this handle: ${matches}`);
    if (matches !== 1) refuse(`${matches} circles have this handle; expected exactly 1.`);
    const circle = (await circles.findOne({ handle: options.handle }))!;
    const problems = shapeProblems(circle);
    out.push(`Still a plain circle (not a venue, artist or account): ${yes(problems.length === 0)}`);
    if (problems.length) refuse(`not a plain circle: ${problems.join("; ")}.`);

    const id = String(circle._id);
    const members = db.collection("members");
    const admins = await members.find({ circleId: id, userGroups: "admins" }, { projection: { userDid: 1 } }).toArray();
    out.push(`Members: ${await members.countDocuments({ circleId: id })}. Admins: ${admins.length}.`);
    if (admins.length !== 1)
        refuse(`the circle has ${admins.length} admins; this script needs exactly 1 (they become its creator).`);
    const adminDid = String(admins[0].userDid ?? "");
    const personal = adminDid
        ? await circles.findOne({ did: adminDid, circleType: "user" }, { projection: { _id: 1 } })
        : null;
    out.push(`The admin has a personal profile: ${yes(!!personal)}`);
    if (!personal) refuse("the admin has no personal profile.");

    // Unchanged, counted so the before and after can be compared.
    const feedIds = (
        await db
            .collection("feeds")
            .find({ circleId: id }, { projection: { _id: 1 } })
            .toArray()
    ).map((f) => String(f._id));
    const counts = async () => ({
        posts: feedIds.length ? await db.collection("posts").countDocuments({ feedId: { $in: feedIds } }) : 0,
        events: await db.collection("events").countDocuments({ circleId: id }),
        reviews: await db.collection("reviews").countDocuments({ circleId: id }),
        chatRooms: await db.collection("chatRooms").countDocuments({ circleId: id }),
    });
    const before = await counts();
    out.push(
        `Feeds: ${feedIds.length}. Posts: ${before.posts}. Events: ${before.events}. Reviews: ${before.reviews}. Chat rooms: ${before.chatRooms}. (Not changed.)`,
    );

    const uniqueDid = async () => {
        let value = newDid();
        while ((await circles.countDocuments({ did: value })) > 0) value = newDid();
        return value;
    };
    const generated = missing(circle.did) || circle.did === "" ? await uniqueDid() : undefined;
    const plan = planVenueFix(circle, { did: adminDid, personalCircleId: String(personal!._id) }, () => generated!);
    out.push(`Fields it sets (${plan.fields.length}): ${plan.fields.join(", ")}`);
    out.push(`Fields already there, kept as they are (${plan.kept.length}): ${plan.kept.join(", ") || "none"}`);

    if (!options.apply) {
        out.push("Dry run: nothing written. To apply: APPLY=1 EXPECT_COUNT=1 (same command otherwise).");
        return out;
    }
    const result = await circles.updateOne({ _id: circle._id, ...STILL_PLAIN }, { $set: plan.set });
    out.push(`Applied: circles changed: ${result.modifiedCount} (expected 1).`);
    if (result.modifiedCount !== 1) {
        out.push("Nothing was changed: the circle no longer matches (already fixed, or changed since it was read).");
        return out;
    }
    const after = (await circles.findOne({ _id: circle._id }))!;
    const peerify = after.metadata?.peerify ?? {};
    out.push(
        `Now a venue identity: ${yes(after.circleType === "circle" && peerify.managedIdentity === true && peerify.identityType === "venue")}`,
    );
    out.push(
        `Has a did: ${yes(typeof after.did === "string" && after.did !== "")}. Has access rules: ${yes(isObject(after.accessRules))}.`,
    );
    const afterCounts = await counts();
    out.push(
        `Posts: ${afterCounts.posts}. Events: ${afterCounts.events}. Reviews: ${afterCounts.reviews}. Chat rooms: ${afterCounts.chatRooms}. Members: ${await members.countDocuments({ circleId: id })}. (Same as before: ${yes(JSON.stringify(afterCounts) === JSON.stringify(before))}.)`,
    );
    return out;
};

async function main() {
    const options = readOptions(process.argv.slice(2), process.env);
    const client = new MongoClient(options.uri);
    await client.connect();
    try {
        const lines = await run(client.db(options.dbName) as unknown as Db, options);
        console.log(lines.join("\n"));
    } finally {
        await client.close();
    }
}

if (process.argv[1]?.endsWith("make-venue-identity.ts")) {
    main().catch((err) => {
        // Never print a driver error's details: they can carry the URI.
        console.error(err instanceof Refusal ? `Refusing to run: ${err.message}` : `Failed: ${err?.name ?? "error"}.`);
        process.exit(1);
    });
}

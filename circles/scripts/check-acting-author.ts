/**
 * READ-ONLY check (2026-12-14): can each artist/venue circle be posted *as*?
 *
 * Found on prod: posting in The Marsmallow Valentines' Community while acting as the band showed
 * the post as the person behind it. resolveActingAuthor (src/lib/data/acting-identity.ts) silently
 * falls back to the account's own did unless the circle has ALL of:
 *   1. metadata.peerify.managedIdentity === true
 *   2. a did (managed identities got one at creation only from 2026-07-21, commit c62f3f47; older
 *      ones need scripts/backfill-managed-identity-dids.ts)
 *   3. a members doc { userDid, circleId: <string id> } for the poster whose userGroups has "admins"
 * The profile switcher (client) checks 1 and 3 but not 2, so a circle without a did can be picked
 * in the switcher and still post as the person.
 *
 * Part A lists every artist/venue-looking circle (not a "user" circle, with any Peerify artist/venue
 * metadata, or owning songs) with which of these it lacks, plus: a did shared with another circle,
 * duplicate members docs for one account (getMember's findOne may pick the one without "admins"),
 * and members docs whose circleId is stored as an ObjectId (getMember never finds those).
 *
 * Part B counts content in those circles' feeds (Noticeboard "default", "community", "crew") whose
 * author is a current admin of the circle as a person rather than the circle itself: what the
 * fallback produces. Every composer on a managed identity's page sends that circle as postAsCircleId,
 * so for an admin these posts should have been the circle's. Comments are counted separately: an
 * admin may comment as themselves on purpose, so those are only "possible".
 *
 * Prints counts and circle handles only: no names, DIDs, emails or post text.
 * It only reads: find()/distinct()/countDocuments() with projections. No write calls (a test checks).
 *
 * Self-contained (only the mongodb package), so it can run from /tmp against a checkout without it:
 *   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db name> bun scripts/check-acting-author.ts)
 * EXPECT_DB must equal the database in MONGODB_URI, so the wrong env file refuses to run.
 * Run sheet: scripts/check-acting-author.md.
 */

import { MongoClient, ObjectId } from "mongodb";

export const DID_FIX_DATE = new Date("2026-07-21T00:00:00Z");

export type CircleDoc = {
    _id: ObjectId | string;
    handle?: string;
    did?: unknown;
    circleType?: string;
    metadata?: { peerify?: Record<string, unknown> };
};

export type MemberDoc = { userDid?: string; circleId?: unknown; userGroups?: unknown };

export type CircleRow = {
    handle: string;
    identityType: string;
    problems: string[];
};

const groupsOf = (m: MemberDoc): string[] => (Array.isArray(m.userGroups) ? (m.userGroups as string[]) : []);

/** What this circle lacks for posting-as-the-circle. Empty = fine. */
export const classifyCircle = (
    circle: CircleDoc,
    members: MemberDoc[],
    didCount: Map<string, number>,
    objectIdMemberDocs: number,
): string[] => {
    const peerify = circle.metadata?.peerify ?? {};
    const problems: string[] = [];
    if (peerify.managedIdentity !== true) problems.push("NOT_MANAGED_IDENTITY");
    const did = typeof circle.did === "string" && circle.did.trim() ? circle.did : undefined;
    if (!did) problems.push("NO_DID");
    else if ((didCount.get(did) ?? 0) > 1) problems.push("DID_SHARED_WITH_ANOTHER_CIRCLE");
    const admins = members.filter((m) => groupsOf(m).includes("admins"));
    if (admins.length === 0) problems.push("NO_ADMIN_MEMBER");
    const perUser = new Map<string, number>();
    for (const m of members) if (m.userDid) perUser.set(m.userDid, (perUser.get(m.userDid) ?? 0) + 1);
    if ([...perUser.values()].some((n) => n > 1)) problems.push("DUPLICATE_MEMBER_DOCS");
    if (objectIdMemberDocs > 0) problems.push("MEMBER_DOCS_WITH_OBJECTID_CIRCLEID");
    return problems;
};

export type ContentCounts = {
    // key: `${feedHandle}|${circleHasDid ? "has-did" : "no-did"}|${before ? "before" : "after"}-2026-07-21`
    posts: Map<string, number>;
    postsByHandle: Map<string, number>;
    possibleComments: number;
    possibleSongComments: number;
    commentsByHandle: Map<string, number>;
};

const bump = (m: Map<string, number>, k: string, n = 1) => m.set(k, (m.get(k) ?? 0) + n);

export const formatReport = (dbName: string, rows: CircleRow[], content: ContentCounts): string => {
    const problems = rows.filter((r) => r.problems.length > 0).sort((a, b) => a.handle.localeCompare(b.handle));
    const fine = rows.filter((r) => r.problems.length === 0).sort((a, b) => a.handle.localeCompare(b.handle));
    const tally = new Map<string, number>();
    for (const r of problems) for (const p of r.problems) bump(tally, p);
    const totalPosts = [...content.posts.values()].reduce((a, b) => a + b, 0);
    return [
        `Database: ${dbName}. Read-only; nothing was written.`,
        "",
        "PART A: artist/venue circles and what posting-as-the-circle needs",
        `Circles checked: ${rows.length}. Fine: ${fine.length}. With a problem: ${problems.length}.`,
        ...[...tally.entries()].sort().map(([p, n]) => `  ${p}: ${n}`),
        "",
        "Circles with a problem:",
        ...problems.map((r) => `  ${r.handle}  (${r.identityType})  ${r.problems.join(", ")}`),
        "",
        "Fine:",
        ...fine.map((r) => `  ${r.handle}  (${r.identityType})`),
        "",
        "PART B: content in those circles authored by a current admin as a person (not the circle)",
        `Posts: ${totalPosts}`,
        ...[...content.posts.entries()].sort().map(([k, n]) => `  ${k}: ${n}`),
        "Posts per circle:",
        ...[...content.postsByHandle.entries()].sort().map(([h, n]) => `  ${h}: ${n}`),
        `Possible (may be on purpose) comments on those circles' posts: ${content.possibleComments}`,
        `Possible (may be on purpose) comments on those circles' songs: ${content.possibleSongComments}`,
        "Possible comments per circle:",
        ...[...content.commentsByHandle.entries()].sort().map(([h, n]) => `  ${h}: ${n}`),
    ].join("\n");
};

const refuse = (message: string): never => {
    console.error(`Refusing to run: ${message}`);
    process.exit(1);
};

async function main() {
    if (process.argv.length > 2) refuse(`this script takes no arguments (got ${process.argv[2]}).`);
    const uri = process.env.MONGODB_URI ?? refuse("MONGODB_URI is not set (source the app env).");
    const expectDb = process.env.EXPECT_DB ?? refuse("set EXPECT_DB to the database name the URI points at.");
    const dbName = new URL(uri).pathname.replace(/^\//, "") || "circles";
    if (dbName !== expectDb) refuse(`MONGODB_URI points at database "${dbName}", not EXPECT_DB "${expectDb}".`);

    const client = new MongoClient(uri);
    await client.connect();
    try {
        const db = client.db(dbName);
        const circlesCol = db.collection("circles");
        const membersCol = db.collection("members");

        const songOwnerIds = (await db.collection("tracks").distinct("artistProfileId")).filter(Boolean).map(String);
        const songOwnerObjectIds = songOwnerIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));

        const circles = (await circlesCol
            .find(
                {
                    circleType: { $ne: "user" },
                    $or: [
                        { "metadata.peerify.managedIdentity": { $exists: true } },
                        { "metadata.peerify.identityType": { $exists: true } },
                        { "metadata.peerify.artistProfile": { $exists: true } },
                        { "metadata.peerify.venueProfile": { $exists: true } },
                        { "metadata.peerify.autoProvisionedFromSignup": true },
                        { _id: { $in: songOwnerObjectIds } },
                    ],
                },
                { projection: { _id: 1, handle: 1, did: 1, circleType: 1, metadata: 1 } },
            )
            .toArray()) as unknown as CircleDoc[];

        // How many circles (any type) carry each did these circles use.
        const theirDids = circles.map((c) => c.did).filter((d): d is string => typeof d === "string" && !!d);
        const didCount = new Map<string, number>();
        for (const c of await circlesCol.find({ did: { $in: theirDids } }, { projection: { did: 1 } }).toArray()) {
            bump(didCount, String(c.did));
        }

        const rows: CircleRow[] = [];
        const adminDidsByCircle = new Map<string, Set<string>>();
        for (const circle of circles) {
            const id = String(circle._id);
            const members = (await membersCol
                .find({ circleId: id }, { projection: { userDid: 1, circleId: 1, userGroups: 1 } })
                .toArray()) as MemberDoc[];
            const objectIdDocs = ObjectId.isValid(id)
                ? await membersCol.countDocuments({ circleId: new ObjectId(id) })
                : 0;
            adminDidsByCircle.set(
                id,
                new Set(members.filter((m) => groupsOf(m).includes("admins")).map((m) => String(m.userDid))),
            );
            rows.push({
                handle: circle.handle || `(no handle) ${id}`,
                identityType: String(circle.metadata?.peerify?.identityType ?? "no identityType"),
                problems: classifyCircle(circle, members, didCount, objectIdDocs),
            });
        }

        const content: ContentCounts = {
            posts: new Map(),
            postsByHandle: new Map(),
            possibleComments: 0,
            possibleSongComments: 0,
            commentsByHandle: new Map(),
        };
        for (const circle of circles) {
            const id = String(circle._id);
            const handle = circle.handle || id;
            const admins = [...(adminDidsByCircle.get(id) ?? [])].filter((d) => d !== String(circle.did));
            if (admins.length === 0) continue;
            const hasDid = typeof circle.did === "string" && !!circle.did;
            const feeds = await db
                .collection("feeds")
                .find({ circleId: id }, { projection: { _id: 1, handle: 1 } })
                .toArray();
            const postIds: string[] = [];
            for (const feed of feeds) {
                const posts = await db
                    .collection("posts")
                    .find({ feedId: String(feed._id), createdBy: { $in: admins } }, { projection: { _id: 1, createdAt: 1 } })
                    .toArray();
                for (const p of posts) {
                    const before = p.createdAt instanceof Date && p.createdAt < DID_FIX_DATE;
                    bump(
                        content.posts,
                        `${feed.handle ?? "?"}|${hasDid ? "has-did" : "no-did"}|${before ? "before" : "after"}-2026-07-21`,
                    );
                    bump(content.postsByHandle, handle);
                }
                const allPostIds = await db.collection("posts").distinct("_id", { feedId: String(feed._id) });
                postIds.push(...allPostIds.map(String));
            }
            const comments = postIds.length
                ? await db.collection("comments").countDocuments({ postId: { $in: postIds }, createdBy: { $in: admins } })
                : 0;
            const trackIds = (await db.collection("tracks").distinct("_id", { artistProfileId: id })).map(String);
            const songComments = trackIds.length
                ? await db.collection("comments").countDocuments({ trackId: { $in: trackIds }, createdBy: { $in: admins } })
                : 0;
            content.possibleComments += comments;
            content.possibleSongComments += songComments;
            if (comments + songComments > 0) bump(content.commentsByHandle, handle, comments + songComments);
        }

        console.log(formatReport(dbName, rows, content));
    } finally {
        await client.close();
    }
}

if (process.argv[1]?.endsWith("check-acting-author.ts")) {
    main().catch((err) => {
        console.error(err instanceof Error ? err.message : err);
        process.exit(1);
    });
}

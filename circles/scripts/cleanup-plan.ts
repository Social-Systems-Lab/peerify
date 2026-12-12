/**
 * READ-ONLY cleanup plan (2026-12-12): what accounts and artist circles that no longer exist have left
 * behind, in counts and dates only. Nothing is cleaned up: Tim decides per server after reading it.
 *
 * A. Chat leftovers of accounts that no longer exist (mostly from the admin Users-tab delete, which
 *    removed only the account row until 3e2a46e3): their messages, chats nobody is left in, their
 *    entries in other chats' participant lists, chat membership rows, read markers, circle
 *    memberships, and chats about profiles that no longer exist.
 * B. Songs of artist circles that no longer exist (deleteCircle left them until 5e6738b0): the track
 *    rows, their comments and reactions, and their audio files in the private bucket; also audio
 *    folders of deleted circles with no song row, and files no song uses.
 *
 * It only reads: find() with projections, aggregate() with $match/$group, and listObjectsV2() on the
 * private bucket's "audio/" folder (names, sizes and dates). It never opens, writes, copies or deletes
 * a file or a document. It prints no ids, names, titles, emails or message text: counts, sizes, dates.
 *
 * Self-contained (only the mongodb and minio packages, no app modules), so it can run from /tmp
 * against a checkout that doesn't have it. Run as peerify on the box, with the app env:
 *   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db name> bun scripts/cleanup-plan.ts)
 * EXPECT_DB must equal the database in MONGODB_URI, so the wrong env file refuses to run.
 * Run sheet: scripts/cleanup-plan.md.
 */

import { MongoClient } from "mongodb";
import { Client as MinioClient } from "minio";

export type DateRange = { first?: Date; last?: Date };
export type Group = { key: string; n: number } & DateRange;
export type Conversation = {
    type?: string;
    source?: string;
    circleId?: string;
    participants: string[];
    createdAt?: Date;
    messages: number;
};
export type TrackRow = {
    id: string;
    artistProfileId: string;
    originalKey?: string;
    previewKey?: string;
    createdAt?: Date;
};
export type AudioObject = { key: string; size: number; lastModified?: Date };

export type PlanInput = {
    dbName: string;
    bucket: string;
    accountDids: string[]; // every circle's did (people and profiles)
    circleIds: string[];
    messageSenders: Group[]; // key: senderDid
    conversations: Conversation[];
    chatMembers: Group[]; // key: userDid, dates: joinedAt
    readMarkers: Group[]; // key: userDid, dates: updatedAt
    circleMembers: Group[]; // key: userDid, dates: joinedAt
    tracks: TrackRow[];
    trackComments: Group[]; // key: trackId
    trackReactions: (Group & { reactionType: string })[]; // key: contentId
    audioObjects: AudioObject[] | { error: string };
};

// Ids that are never an account: the erasure placeholder and system senders.
export const isPlaceholder = (did: unknown): boolean =>
    typeof did !== "string" || did === "deleted-user" || did.startsWith("system:");
export const isAccountShaped = (did: string): boolean => /^[0-9a-f]{64}$/.test(did);

export const kindOf = (c: Pick<Conversation, "type" | "source" | "circleId">): string => {
    if (c.source === "system_welcome") return "Welcome";
    if (c.type === "announcement") return "Announcements";
    if (c.type === "dm") return "DM";
    if (c.source === "circle_contact") return "contact thread";
    if (c.source === "peerify_booking_enquiry") return "booking enquiry";
    return c.circleId ? "circle chat" : "group chat";
};

const merge = (a: DateRange, d?: Date): DateRange => {
    if (!d || Number.isNaN(new Date(d).getTime())) return a;
    const x = new Date(d);
    return {
        first: !a.first || x < a.first ? x : a.first,
        last: !a.last || x > a.last ? x : a.last,
    };
};
const rangeOf = (dates: (Date | undefined)[]): DateRange => dates.reduce<DateRange>(merge, {});
const rangeOfGroups = (groups: DateRange[]): DateRange =>
    groups.reduce<DateRange>((r, g) => merge(merge(r, g.first), g.last), {});
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const countBy = <T>(xs: T[], key: (x: T) => string): Record<string, number> =>
    xs.reduce<Record<string, number>>((acc, x) => ((acc[key(x)] = (acc[key(x)] ?? 0) + 1), acc), {});

export type Plan = ReturnType<typeof buildPlan>;

export const buildPlan = (input: PlanInput) => {
    const accounts = new Set(input.accountDids);
    const circles = new Set(input.circleIds);
    const gone = (did: unknown): did is string => !isPlaceholder(did) && !accounts.has(did as string);
    const goneGroups = (groups: Group[]) => groups.filter((g) => gone(g.key));
    const groupSummary = (groups: Group[]) => {
        const g = goneGroups(groups);
        return {
            accounts: g.length,
            accountShaped: g.filter((x) => isAccountShaped(x.key)).length,
            rows: sum(g.map((x) => x.n)),
            ...rangeOfGroups(g),
        };
    };

    // --- A. Chats -----------------------------------------------------------------------------------
    const real = (c: Conversation) => [...new Set(c.participants.filter((p) => !isPlaceholder(p)))];
    const withGone = input.conversations.filter((c) => real(c).some(gone));
    const nobodyLeft = withGone.filter((c) => real(c).every(gone));
    const someoneLeft = withGone.filter((c) => !real(c).every(gone));
    const aboutGoneCircle = input.conversations.filter((c) => c.circleId && !circles.has(c.circleId));
    const goneIdsListed = new Set(withGone.flatMap((c) => real(c).filter(gone)));

    // --- B. Songs -------------------------------------------------------------------------------------
    const orphanTracks = input.tracks.filter((t) => !circles.has(t.artistProfileId));
    const orphanIds = new Set(orphanTracks.map((t) => t.id));
    const orphanTrackKeys = new Set(
        orphanTracks.flatMap((t) => [t.originalKey, t.previewKey]).filter((k): k is string => !!k),
    );
    const allTrackKeys = new Set(
        input.tracks.flatMap((t) => [t.originalKey, t.previewKey]).filter((k): k is string => !!k),
    );
    const reactionsOnOrphans = input.trackReactions.filter((r) => orphanIds.has(r.key));

    let audio:
        | { error: string }
        | {
              total: { files: number; bytes: number };
              orphanSongFiles: { found: number; missing: number; bytes: number } & DateRange;
              goneFolders: { folders: number; files: number; bytes: number } & DateRange;
              unusedInLiveFolders: { files: number; bytes: number } & DateRange;
          };
    if ("error" in input.audioObjects) {
        audio = { error: input.audioObjects.error };
    } else {
        const objects = input.audioObjects;
        const byKey = new Map(objects.map((o) => [o.key, o]));
        const found = [...orphanTrackKeys].filter((k) => byKey.has(k)).map((k) => byKey.get(k)!);
        const folderOf = (key: string) => key.split("/")[1] ?? "";
        const notInAnySong = objects.filter((o) => !allTrackKeys.has(o.key));
        const inGoneFolders = notInAnySong.filter((o) => !circles.has(folderOf(o.key)));
        const inLiveFolders = notInAnySong.filter((o) => circles.has(folderOf(o.key)));
        audio = {
            total: { files: objects.length, bytes: sum(objects.map((o) => o.size)) },
            orphanSongFiles: {
                found: found.length,
                missing: orphanTrackKeys.size - found.length,
                bytes: sum(found.map((o) => o.size)),
                ...rangeOf(found.map((o) => o.lastModified)),
            },
            goneFolders: {
                folders: new Set(inGoneFolders.map((o) => folderOf(o.key))).size,
                files: inGoneFolders.length,
                bytes: sum(inGoneFolders.map((o) => o.size)),
                ...rangeOf(inGoneFolders.map((o) => o.lastModified)),
            },
            unusedInLiveFolders: {
                files: inLiveFolders.length,
                bytes: sum(inLiveFolders.map((o) => o.size)),
                ...rangeOf(inLiveFolders.map((o) => o.lastModified)),
            },
        };
    }

    return {
        dbName: input.dbName,
        bucket: input.bucket,
        accountsLoaded: accounts.size,
        chat: {
            messages: groupSummary(input.messageSenders),
            nobodyLeft: {
                chats: nobodyLeft.length,
                byKind: countBy(nobodyLeft, kindOf),
                messages: sum(nobodyLeft.map((c) => c.messages)),
                ...rangeOf(nobodyLeft.map((c) => c.createdAt)),
            },
            stillListed: {
                chats: someoneLeft.length,
                byKind: countBy(someoneLeft, kindOf),
                entries: sum(someoneLeft.map((c) => real(c).filter(gone).length)),
                ...rangeOf(someoneLeft.map((c) => c.createdAt)),
            },
            goneAccountsListed: goneIdsListed.size,
            goneAccountsListedShaped: [...goneIdsListed].filter(isAccountShaped).length,
            chatMembers: groupSummary(input.chatMembers),
            readMarkers: groupSummary(input.readMarkers),
            circleMembers: groupSummary(input.circleMembers),
            aboutGoneCircle: {
                chats: aboutGoneCircle.length,
                byKind: countBy(aboutGoneCircle, kindOf),
                messages: sum(aboutGoneCircle.map((c) => c.messages)),
                ...rangeOf(aboutGoneCircle.map((c) => c.createdAt)),
            },
        },
        songs: {
            tracks: orphanTracks.length,
            circles: new Set(orphanTracks.map((t) => t.artistProfileId)).size,
            ...rangeOf(orphanTracks.map((t) => t.createdAt)),
            comments: sum(input.trackComments.filter((c) => orphanIds.has(c.key)).map((c) => c.n)),
            reactions: Object.fromEntries(
                Object.entries(
                    reactionsOnOrphans.reduce<Record<string, number>>(
                        (acc, r) => ((acc[r.reactionType] = (acc[r.reactionType] ?? 0) + r.n), acc),
                        {},
                    ),
                ).sort(),
            ),
            audio,
        },
    };
};

const day = (d?: Date) => (d ? d.toISOString().slice(0, 10) : "-");
const range = (r: DateRange) => (r.first ? `${day(r.first)} → ${day(r.last)}` : "no dates");
const kinds = (byKind: Record<string, number>) =>
    Object.entries(byKind)
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => `${n} ${k}`)
        .join(", ") || "-";
const size = (bytes: number) =>
    bytes >= 1024 ** 3
        ? `${(bytes / 1024 ** 3).toFixed(2)} GB`
        : bytes >= 1024 ** 2
          ? `${(bytes / 1024 ** 2).toFixed(1)} MB`
          : `${Math.round(bytes / 1024)} KB`;

/** The printed plan: counts, sizes and dates only. */
export const formatPlan = (p: Plan): string => {
    const c = p.chat;
    const rows = (label: string, g: Plan["chat"]["messages"], dates: string) =>
        `${label}: ${g.rows} from ${g.accounts} account(s) that no longer exist (${g.accountShaped} real-looking ids, ${g.accounts - g.accountShaped} other ids); ${dates} ${range(g)}`;
    const a = p.songs.audio;
    return [
        `Database: ${p.dbName}. Bucket: ${p.bucket}. Read-only; nothing was written or deleted.`,
        `Accounts and profiles loaded: ${p.accountsLoaded} (if this is 0 or 1, the check is broken: stop).`,
        "",
        "=== A. Chat leftovers of accounts that no longer exist ===",
        `A1 ${rows("Messages", c.messages, "sent")}`,
        `A2 Chats nobody is left in: ${c.nobodyLeft.chats} (${kinds(c.nobodyLeft.byKind)}); ${c.nobodyLeft.messages} messages in them; created ${range(c.nobodyLeft)}`,
        `A3 Chats where they are still listed next to people who exist: ${c.stillListed.chats} (${kinds(c.stillListed.byKind)}); ${c.stillListed.entries} entries; created ${range(c.stillListed)}`,
        `   (accounts that no longer exist, listed in any chat: ${c.goneAccountsListed}, of which ${c.goneAccountsListedShaped} real-looking ids)`,
        `A4 ${rows("Chat membership rows", c.chatMembers, "joined")}`,
        `A5 ${rows("Read markers", c.readMarkers, "updated")}`,
        `A6 ${rows("Circle memberships", c.circleMembers, "joined")}`,
        `A7 Chats about a profile that no longer exists: ${c.aboutGoneCircle.chats} (${kinds(c.aboutGoneCircle.byKind)}); ${c.aboutGoneCircle.messages} messages in them; created ${range(c.aboutGoneCircle)}`,
        "",
        "=== B. Songs of artist circles that no longer exist ===",
        `B1 Songs: ${p.songs.tracks} from ${p.songs.circles} deleted circle(s); uploaded ${range(p.songs)}`,
        `B2 On those songs: ${p.songs.comments} comments; reactions: ${
            Object.entries(p.songs.reactions)
                .map(([t, n]) => `${n} ${t}`)
                .join(", ") || "none"
        }`,
        ...("error" in a
            ? [`B3 Audio files: not checked (${a.error})`]
            : [
                  `B3 Their audio files: ${a.orphanSongFiles.found} in the bucket (${size(a.orphanSongFiles.bytes)}), ${a.orphanSongFiles.missing} already missing; stored ${range(a.orphanSongFiles)}`,
                  `B4 Audio folders of deleted circles with no song row: ${a.goneFolders.folders} folder(s), ${a.goneFolders.files} file(s), ${size(a.goneFolders.bytes)}; stored ${range(a.goneFolders)}`,
                  `B5 Files in existing circles' folders that no song uses: ${a.unusedInLiveFolders.files} file(s), ${size(a.unusedInLiveFolders.bytes)}; stored ${range(a.unusedInLiveFolders)}`,
                  `   (all audio files: ${a.total.files}, ${size(a.total.bytes)})`,
              ]),
        "",
        "Done (read only).",
    ].join("\n");
};

const refuse = (message: string): never => {
    console.error(`Refusing to run: ${message}`);
    process.exit(1);
};

const groupRows = (rows: any[]): Group[] =>
    rows.map((r) => ({ key: String(r._id), n: r.n, first: r.first ?? undefined, last: r.last ?? undefined }));

async function main() {
    if (process.argv.length > 2) refuse("this script takes no arguments.");
    const uri = process.env.MONGODB_URI ?? refuse("MONGODB_URI is not set (source the app env).");
    const expectDb = process.env.EXPECT_DB ?? refuse("set EXPECT_DB to the database name the URI points at.");
    const dbName = new URL(uri).pathname.replace(/^\//, "") || "circles";
    if (dbName !== expectDb) refuse(`MONGODB_URI points at database "${dbName}", not EXPECT_DB "${expectDb}".`);
    const accessKey = process.env.MINIO_ROOT_USERNAME ?? refuse("MINIO_ROOT_USERNAME is not set (source the app env).");
    const secretKey = process.env.MINIO_ROOT_PASSWORD ?? refuse("MINIO_ROOT_PASSWORD is not set (source the app env).");
    const bucket = process.env.MINIO_PRIVATE_BUCKET || "peerify-media";

    const minio = new MinioClient({
        endPoint: process.env.MINIO_HOST || "127.0.0.1",
        port: parseInt(process.env.MINIO_PORT || "9000"),
        useSSL: false,
        accessKey,
        secretKey,
    });

    const client = new MongoClient(uri);
    await client.connect();
    try {
        const db = client.db(dbName);
        const byUser = (dateField: string) => [
            { $group: { _id: "$userDid", n: { $sum: 1 }, first: { $min: dateField }, last: { $max: dateField } } },
        ];

        const circleDocs = await db.collection("circles").find({}, { projection: { _id: 1, did: 1 } }).toArray();
        const messageCounts = new Map(
            (
                await db
                    .collection("chatMessageDocs")
                    .aggregate([{ $group: { _id: "$conversationId", n: { $sum: 1 } } }])
                    .toArray()
            ).map((r) => [String(r._id), r.n as number]),
        );
        const conversations = (
            await db
                .collection("chatConversations")
                .find(
                    {},
                    { projection: { _id: 1, type: 1, "metadata.source": 1, circleId: 1, participants: 1, createdAt: 1 } },
                )
                .toArray()
        ).map((c) => ({
            type: c.type,
            source: c.metadata?.source,
            circleId: c.circleId ? String(c.circleId) : undefined,
            participants: Array.isArray(c.participants) ? c.participants.map(String) : [],
            createdAt: c.createdAt,
            messages: messageCounts.get(String(c._id)) ?? 0,
        }));
        const tracks = (
            await db
                .collection("tracks")
                .find({}, { projection: { _id: 1, artistProfileId: 1, originalKey: 1, previewKey: 1, createdAt: 1 } })
                .toArray()
        ).map((t) => ({
            id: String(t._id),
            artistProfileId: String(t.artistProfileId ?? ""),
            originalKey: t.originalKey,
            previewKey: t.previewKey,
            createdAt: t.createdAt,
        }));

        let audioObjects: AudioObject[] | { error: string };
        try {
            if (!(await minio.bucketExists(bucket))) throw new Error(`bucket "${bucket}" doesn't exist`);
            const list: AudioObject[] = [];
            for await (const o of minio.listObjectsV2(bucket, "audio/", true)) {
                if (o.name) list.push({ key: o.name, size: o.size ?? 0, lastModified: o.lastModified });
            }
            audioObjects = list;
        } catch (error) {
            audioObjects = { error: error instanceof Error ? error.message : String(error) };
        }

        const plan = buildPlan({
            dbName,
            bucket,
            accountDids: circleDocs.map((c) => c.did).filter((d): d is string => typeof d === "string"),
            circleIds: circleDocs.map((c) => String(c._id)),
            messageSenders: groupRows(
                await db
                    .collection("chatMessageDocs")
                    .aggregate([
                        { $group: { _id: "$senderDid", n: { $sum: 1 }, first: { $min: "$createdAt" }, last: { $max: "$createdAt" } } },
                    ])
                    .toArray(),
            ),
            conversations,
            chatMembers: groupRows(await db.collection("chatRoomMembers").aggregate(byUser("$joinedAt")).toArray()),
            readMarkers: groupRows(await db.collection("chatReadStates").aggregate(byUser("$updatedAt")).toArray()),
            circleMembers: groupRows(await db.collection("members").aggregate(byUser("$joinedAt")).toArray()),
            tracks,
            trackComments: groupRows(
                await db
                    .collection("comments")
                    .aggregate([
                        { $match: { trackId: { $exists: true, $ne: null } } },
                        { $group: { _id: "$trackId", n: { $sum: 1 } } },
                    ])
                    .toArray(),
            ),
            trackReactions: (
                await db
                    .collection("reactions")
                    .aggregate([
                        { $match: { contentType: "track" } },
                        { $group: { _id: { c: "$contentId", t: "$reactionType" }, n: { $sum: 1 } } },
                    ])
                    .toArray()
            ).map((r) => ({ key: String(r._id.c), reactionType: String(r._id.t), n: r.n })),
            audioObjects,
        });
        console.log(formatPlan(plan));
    } finally {
        await client.close();
    }
}

// Only when run as a script, not when the test imports it.
if ((import.meta as ImportMeta & { main?: boolean }).main) {
    main().catch((error) => {
        console.error("cleanup-plan failed:", error instanceof Error ? error.message : error);
        process.exit(2);
    });
}

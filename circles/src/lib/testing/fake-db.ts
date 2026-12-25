// A complete stand-in for "@/lib/data/db": every collection it exports, each backed by a fake
// collection (fake-collection.ts), so whole modules (data layer, server actions, routes) can be
// imported in tests without a database. Bun refuses a mocked module that lacks any name another
// module imports, so this lists every export of db.ts; keep it in sync when collections are added.
// aggregate() has no pipeline engine: a test sets the documents a collection's aggregate returns.

import { createFakeCollection, matchesFilter, type FakeCollection } from "./fake-collection";

const COLLECTION_NAMES = [
    "Circles",
    "ServerSettingsCollection",
    "Members",
    "MembershipRequests",
    "CrewApplications",
    "AdminInvitations",
    "Feeds",
    "Posts",
    "Comments",
    "Reactions",
    "Skills",
    "Sdgs",
    "ChatRooms",
    "ChatMessages",
    "ChatRoomMembers",
    "Challenges",
    "Proposals",
    "Issues",
    "Tasks",
    "Tracks",
    "TrackTakedowns",
    "TracksTakenDown",
    "AudioDeletions",
    "FundingAsks",
    "Goals",
    "Events",
    "EventRsvps",
    "EventInvitations",
    "EventHostChangeRequests",
    "GoalMembers",
    "RankedLists",
    "AggregateRanks",
    "UserNotificationSettings",
    "DefaultNotificationSettings",
    "Notifications",
    "PushSubscriptions",
    "ChatConversations",
    "ChatMessageDocs",
    "ChatReadStates",
    "MessageEmailReminders",
    "PlatformBroadcastMessages",
    "StripeWebhookEvents",
    "UserRelationships",
    "HumanityVerifications",
    "Reviews",
    "HostFeedbacks",
    "Reports",
    "PlatformSettingsCollection",
    "RateLimits",
    "UsedAltchaChallenges",
    "CapturedEmails",
    "Spaces",
] as const;

// Each read gets its own copy, as from a real database: a later write must not show through a document
// read earlier (nested arrays and objects included). Dates, ObjectIds and other class instances are
// kept as they are.
const deepCopy = <T>(value: T): T => {
    if (Array.isArray(value)) return value.map((item) => deepCopy(item)) as T;
    if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
        return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deepCopy(v)])) as T;
    }
    return value;
};

export type CollectionName = (typeof COLLECTION_NAMES)[number];
type Doc = Record<string, any>;

export const createFakeDb = () => {
    let cols = {} as Record<CollectionName, FakeCollection>;
    let aggregateResults = {} as Partial<Record<CollectionName, Doc[]>>;
    // Collections whose preset aggregate results get the pipeline's leading $match applied.
    let aggregateLeadingMatch = new Set<CollectionName>();

    // Fresh, empty collections; seed some with documents.
    const reset = (seed: Partial<Record<CollectionName, Doc[]>> = {}) => {
        cols = Object.fromEntries(COLLECTION_NAMES.map((n) => [n, createFakeCollection(seed[n] ?? [])])) as typeof cols;
        aggregateResults = {};
        aggregateLeadingMatch = new Set();
    };
    reset();

    // Each property reads the current fake, so reset() between tests takes effect.
    const collection = (n: CollectionName) => ({
        find: (...a: any[]) => (cols[n] as any).find(...a),
        findOne: (...a: any[]) => (cols[n] as any).findOne(...a),
        countDocuments: (...a: any[]) => (cols[n] as any).countDocuments(...a),
        insertOne: (...a: any[]) => (cols[n] as any).insertOne(...a),
        insertMany: (...a: any[]) => (cols[n] as any).insertMany(...a),
        deleteOne: (...a: any[]) => (cols[n] as any).deleteOne(...a),
        deleteMany: (...a: any[]) => (cols[n] as any).deleteMany(...a),
        updateOne: (...a: any[]) => (cols[n] as any).updateOne(...a),
        updateMany: (...a: any[]) => (cols[n] as any).updateMany(...a),
        findOneAndUpdate: (...a: any[]) => (cols[n] as any).findOneAndUpdate(...a),
        // The distinct values of a top-level field among the matching documents (arrays flattened).
        distinct: async (field: string, filter: Doc = {}) => {
            const values = (cols[n] as any).docs
                .filter((d: Doc) => matchesFilter(d, filter))
                .flatMap((d: Doc) => (Array.isArray(d[field]) ? d[field] : d[field] === undefined ? [] : [d[field]]));
            return values.filter(
                (v: unknown, i: number) => values.findIndex((w: unknown) => String(w) === String(v)) === i,
            );
        },
        aggregate: (pipeline: Doc[] = []) => ({
            toArray: async () => {
                const firstMatch = aggregateLeadingMatch.has(n) ? pipeline[0]?.$match : undefined;
                return (aggregateResults[n] ?? [])
                    .filter((d) => !firstMatch || matchesFilter(d, firstMatch))
                    .map((d) => deepCopy(d));
            },
        }),
        // Some modules create indexes at import time.
        createIndex: async () => "fake-index",
        createIndexes: async () => [],
    });

    const dbModule = {
        ...Object.fromEntries(COLLECTION_NAMES.map((n) => [n, collection(n)])),
        client: undefined,
        db: undefined,
        getDb: async () => {
            throw new Error("fake-db: no real database in tests");
        },
    };

    return {
        module: dbModule,
        reset,
        col: (n: CollectionName) => cols[n],
        // options.applyLeadingMatch: the preset docs stand for the pipeline's output, but a leading
        // $match stage is still applied to them (e.g. a by-id read scoped to a circle).
        setAggregateResult: (n: CollectionName, docs: Doc[], options?: { applyLeadingMatch?: boolean }) => {
            aggregateResults[n] = docs;
            if (options?.applyLeadingMatch) aggregateLeadingMatch.add(n);
            else aggregateLeadingMatch.delete(n);
        },
    };
};

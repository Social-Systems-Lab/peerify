// Run: IS_BUILD=true bun test src/lib/data/noticeboard-order.test.ts
// Tim, 2026-12-16: a profile's Noticeboard is strictly newest by date posted; a comment never moves a
// post. getPostsWithMetrics with "new" and no postType (the Noticeboard's call) orders by createdAt
// only, even when a post carries lastActivityAt (set by every comment). The aggregate Feed
// (getPostsFromMultipleFeedsWithMetrics) is unchanged. The database is in-memory fakes; the
// aggregate's output stands for what the posts pipeline returns.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const { getPostsWithMetrics, getPostsFromMultipleFeedsWithMetrics } = await import("./feed");

const CIRCLE = "64f500000000000000000001";
const FEED = "64f5000000000000000000f1";
const AUTHOR = {
    _id: "64f5000000000000000000a1",
    did: "did:test:band",
    name: "Band",
    handle: "band",
    isVerified: true,
};
const day = (d: string) => new Date(`2026-${d}T12:00:00Z`);
const post = (id: string, createdAt: Date, lastActivityAt?: Date) => ({
    _id: id,
    feedId: FEED,
    content: id,
    createdBy: AUTHOR.did,
    author: AUTHOR,
    createdAt,
    ...(lastActivityAt ? { lastActivityAt } : {}),
    reactions: {},
    comments: lastActivityAt ? 1 : 0,
    userGroups: ["everyone"],
});

// Note: today's pipelines don't load lastActivityAt, so this order was already what people saw;
// the check makes sure it stays so if a pipeline ever loads it.
// Newest posted first, as the pipeline sorts them; "older-commented" got a comment after the others.
const PIPELINE_OUTPUT = [
    post("newest", day("12-10")),
    post("older-commented", day("12-01"), day("12-15")),
    post("oldest", day("11-20")),
];

beforeEach(() => {
    fakeDb.reset({
        Feeds: [{ _id: new ObjectId(FEED), circleId: CIRCLE, handle: "default" }],
        Circles: [{ _id: new ObjectId(CIRCLE), handle: "band", circleType: "circle" }],
    });
    fakeDb.setAggregateResult("Posts", PIPELINE_OUTPUT);
});

const ids = (posts: { _id?: string }[]) => posts.map((p) => p._id);

describe("Noticeboard order: newest by date posted", () => {
    test("a comment doesn't move an older post up", async () => {
        const posts = await getPostsWithMetrics(FEED, undefined, 20, 0, "new");
        expect(ids(posts)).toEqual(["newest", "older-commented", "oldest"]);
    });

    test("the same order whatever order the posts arrive in", async () => {
        fakeDb.setAggregateResult("Posts", [...PIPELINE_OUTPUT].reverse());
        const posts = await getPostsWithMetrics(FEED, undefined, 20, 0, "new");
        expect(ids(posts)).toEqual(["newest", "older-commented", "oldest"]);
    });

    test("a leftover ?sort= still ranks as before (only 'new' changed)", async () => {
        const posts = await getPostsWithMetrics(FEED, undefined, 20, 0, "activity");
        expect(ids(posts)[0]).toBe("older-commented");
    });
});

describe("Community and the aggregate Feed are unchanged", () => {
    test("Community's 'new' keeps the rank", async () => {
        const posts = await getPostsWithMetrics(FEED, undefined, 20, 0, "new", undefined, "community");
        expect(ids(posts)).toEqual(["older-commented", "newest", "oldest"]);
    });

    test("the aggregate Feed's 'new' still ranks a post with a newer comment first", async () => {
        const posts = await getPostsFromMultipleFeedsWithMetrics([FEED], "", 20, 0, "new");
        expect(ids(posts)).toEqual(["older-commented", "newest", "oldest"]);
    });
});

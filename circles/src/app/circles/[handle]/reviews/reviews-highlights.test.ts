// Run: IS_BUILD=true bun test "src/app/circles/[handle]/reviews/reviews-highlights.test.ts"
// "Reviews highlights" on an artist's About page (reviews, step 9, 2026-12-08):
// - up to 3 featured reviews, newest first; if none is featured, the 3 latest public reviews;
// - only public, live reviews whose authors still meet the rules; nothing private, nothing of the
//   viewer's own markers, no anonymous author;
// - nothing when the Reviews module is off, or the artist limits who may view reviews.
// In-memory fakes; session stubbed; real access rules.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => undefined }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({ ...realNavigation, useRouter: () => ({ refresh: () => undefined }) }));

const { getReviewHighlights } = await import("@/lib/data/review");
const { default: ReviewsHighlightsCard } = await import("@/components/modules/reviews/reviews-highlights-card");

const ARTIST_ID = "64e9000000000000000000a1";
const MEMBER = "did:test:member";
const STRANGER = "did:test:stranger";
const ANON = "did:test:canary-anon-did";
const ANON_NAME = "CANARY ANON NAME";
const NAMED = "did:test:named";
const VOUCHER = "did:test:voucher";
const PRIVATE_TEXT = "CANARY_PRIVATE_TEXT";

const user = (did: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":")[2],
    name: did.split(":")[2],
    circleType: "user",
    verificationStatus: "verified",
    isVerified: true,
    ...extra,
});
const DAY = 24 * 60 * 60 * 1000;
let n = 0;
const review = (text: string, extra: Record<string, unknown> = {}) => {
    n++;
    return {
        _id: new ObjectId(),
        kind: "member",
        subjectCircleId: ARTIST_ID,
        authorDid: `did:test:author-${n}`,
        authorRole: "member",
        text,
        visibility: "public_anonymous",
        createdAt: new Date(Date.now() - (100 - n) * DAY),
        updatedAt: new Date(),
        ...extra,
    };
};

let artistDoc: Record<string, any>;
const seed = (reviews: Record<string, unknown>[], artistExtra: Record<string, unknown> = {}) => {
    artistDoc = {
        _id: new ObjectId(ARTIST_ID),
        handle: "artist",
        name: "The Artist",
        circleType: "circle",
        enabledModules: ["home", "reviews"],
        metadata: { peerify: { managedIdentity: true, identityType: "band" } },
        ...artistExtra,
    };
    const authors = reviews.map((r) => r.authorDid as string);
    fakeDb.reset({
        Circles: [
            artistDoc,
            user(ANON, { name: ANON_NAME }),
            user(NAMED, { name: "Nadia Named" }),
            user(VOUCHER),
            ...[MEMBER, STRANGER].map((did) => user(did)),
            ...authors.filter((did) => did.startsWith("did:test:author-")).map((did) => user(did)),
        ],
        Members: [{ userDid: MEMBER, circleId: ARTIST_ID, userGroups: ["members"] }],
        HumanityVerifications: authors.map((did) => ({
            _id: new ObjectId(),
            subjectDid: did,
            verifierDid: VOUCHER,
            level: "real_person",
        })),
        Reviews: reviews,
    });
};
const texts = async (viewer?: string) => (await getReviewHighlights(artistDoc, viewer)).map((r) => r.text);

beforeEach(() => {
    n = 0;
});

describe("which reviews", () => {
    test("none featured: the 3 latest public reviews, newest first", async () => {
        seed([review("one"), review("two"), review("three"), review("four")]);
        expect(await texts()).toEqual(["four", "three", "two"]);
    });

    test("featured ones only (up to 3), even if older", async () => {
        seed([
            review("old featured", { featuredAt: new Date() }),
            review("new"),
            review("newer featured", { featuredAt: new Date() }),
            review("newest"),
        ]);
        expect(await texts()).toEqual(["newer featured", "old featured"]);
    });

    test("never private, hidden or removed reviews, nor a featured one that went private", async () => {
        seed([
            review(PRIVATE_TEXT, { visibility: "private", featuredAt: new Date() }),
            review("hidden", { hiddenAt: new Date() }),
            review("removed", { removedAt: new Date() }),
            review("public"),
        ]);
        expect(await texts(MEMBER)).toEqual(["public"]);
    });

    test("not a member review whose author lost their vouch (G5)", async () => {
        seed([review("vouched"), review("unvouched")]);
        fakeDb.col("HumanityVerifications").docs.pop();
        expect(await texts()).toEqual(["vouched"]);
    });

    test("the author viewing gets no 'Yours' markers; the anonymous author is not named", async () => {
        seed([
            review("by anon", { authorDid: ANON }),
            review("by named", { authorDid: NAMED, visibility: "public_named" }),
        ]);
        const out = await getReviewHighlights(artistDoc, ANON);
        expect(out.map((r) => r.authorName)).toEqual(["Nadia Named", "Anonymous member"]);
        const json = JSON.stringify(out);
        for (const canary of [ANON, ANON_NAME, "isMine", "visibility"]) expect(json).not.toContain(canary);
    });
});

describe("when there's no card", () => {
    test("the Reviews module is off", async () => {
        seed([review("one")], { enabledModules: ["home"] });
        expect(await texts()).toEqual([]);
    });

    test("no public reviews: no card", async () => {
        seed([review(PRIVATE_TEXT, { visibility: "private" })]);
        expect(await texts()).toEqual([]);
        expect(
            renderToStaticMarkup(React.createElement(ReviewsHighlightsCard, { circleHandle: "artist", reviews: [] })),
        ).toBe("");
    });

    test("the artist limits viewing reviews to members: strangers and signed-out visitors get nothing", async () => {
        seed([review("one")], { accessRules: { reviews: { view: ["admins", "moderators", "members"] } } });
        expect(await texts()).toEqual([]);
        expect(await texts(STRANGER)).toEqual([]);
        expect(await texts(MEMBER)).toEqual(["one"]);
    });
});

describe("the card", () => {
    test("the reviews, their labels and 'See all reviews'", async () => {
        seed([
            review("by anon", { authorDid: ANON }),
            review("by named", { authorDid: NAMED, visibility: "public_named" }),
        ]);
        const html = renderToStaticMarkup(
            React.createElement(ReviewsHighlightsCard, {
                circleHandle: "artist",
                artistName: "The Artist",
                reviews: await getReviewHighlights(artistDoc, undefined),
            }),
        );
        expect(html).toContain("Reviews highlights");
        expect(html).toContain('href="/circles/artist/reviews"');
        expect(html).toContain("See all reviews");
        expect(html).toContain("by named");
        expect(html).toContain("Anonymous member");
        expect(html).toContain("Member review");
        for (const canary of [ANON, ANON_NAME]) expect(html).not.toContain(canary);
    });
});

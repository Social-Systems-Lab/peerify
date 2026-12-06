// Run: IS_BUILD=true bun test "src/app/circles/[handle]/home/offers-needs-hidden.test.ts"
// Legacy Kamooni "Offers and needs" hidden (Tim, 2026-12-06): an artist's or plain circle's
// opportunities (offers.text), current needs (needs.text) and needs skills (needs.tags) never leave
// the server for anyone but the owner, and search no longer matches on them. Checks what the server
// really sends: the profile page's props to AboutPage, the list shaping, searchDiscoverableCircles
// and GET /api/circles/search. A personal profile's skills (offers.skills) still go out. The stored
// data is untouched. The database is in-memory fakes; the session is stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realCircle = await import("@/lib/data/circle");
mock.module("@/lib/data/circle", () => ({
    ...realCircle,
    getCircleByHandle: async (handle: string) => fakeDb.col("Circles").docs.find((c) => c.handle === handle) ?? null,
}));
// The client component isn't under test: a stub that only carries its props.
mock.module("@/components/modules/home/AboutPage", () => ({
    default: Object.assign(() => null, { displayName: "AboutPage" }),
}));

const { default: CircleHomePage } = await import("./page");
const { toPublicCircle, toPublicCircleListItem } = await import("@/lib/utils/public-circle");
const { searchDiscoverableCircles } = await import("@/lib/data/search");
const { GET: searchRoute } = await import("@/app/api/circles/search/route");
const { LEGACY_OFFERS_NEEDS_SHOWN, toPublicOffers, usesPresenceSettings } = await import("@/lib/legacy-offers-needs");

const OWNER = "did:test:band-owner";
const STRANGER = "did:test:stranger";
const BAND_ID = "64fb00000000000000000001";
const CLUB_ID = "64fb00000000000000000002";
const LEGACY = {
    offers: { text: "CANARYOPPORTUNITY help us tour", visibility: "public" },
    needs: { text: "CANARYNEED a van", tags: ["canaryneedskill"], visibility: "public" },
};

const seed = () => {
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(BAND_ID),
                did: "did:test:band",
                handle: "the-band",
                name: "The Band",
                circleType: "circle",
                publishStatus: "published",
                isPublic: true,
                createdBy: OWNER,
                description: "A band anyone may read about",
                metadata: { peerify: { managedIdentity: true, identityType: "band" } },
                ...LEGACY,
            },
            {
                _id: new ObjectId(CLUB_ID),
                did: "did:test:club",
                handle: "club",
                name: "Club",
                circleType: "circle",
                publishStatus: "published",
                isPublic: true,
                createdBy: OWNER,
                ...LEGACY,
            },
            { _id: new ObjectId(), did: OWNER, handle: "band-owner", name: "Band Owner", circleType: "user" },
            { _id: new ObjectId(), did: STRANGER, handle: "stranger", name: "Stranger", circleType: "user" },
        ],
    });
};

beforeEach(() => {
    sessionDid = undefined;
    seed();
});

const aboutProps = async (handle: string) => {
    const element = (await CircleHomePage({ params: Promise.resolve({ handle }) })) as any;
    expect(element.type.displayName).toBe("AboutPage");
    return element.props;
};
const expectNoLegacy = (payload: unknown) => {
    const text = JSON.stringify(payload);
    expect(text).not.toContain("CANARYOPPORTUNITY");
    expect(text).not.toContain("CANARYNEED");
    expect(text).not.toContain("canaryneedskill");
};

describe("the profile page's data (AboutPage props)", () => {
    test("logged out and a signed-in stranger: no opportunities, no needs, for a band and a plain circle", async () => {
        for (const viewer of [undefined, STRANGER]) {
            sessionDid = viewer;
            for (const handle of ["the-band", "club"]) {
                const props = await aboutProps(handle);
                expectNoLegacy(props);
                expect(props.circle.name.length > 0).toBe(true);
            }
        }
    });

    test("the owner still gets what is stored", async () => {
        sessionDid = OWNER;
        const text = JSON.stringify(await aboutProps("the-band"));
        expect(text).toContain("CANARYOPPORTUNITY");
        expect(text).toContain("CANARYNEED");
    });

    test("the stored record is untouched", async () => {
        await aboutProps("the-band");
        const stored = fakeDb.col("Circles").docs.find((c: any) => c.handle === "the-band")!;
        expect(stored.offers.text).toBe(LEGACY.offers.text);
        expect(stored.needs).toEqual(LEGACY.needs);
    });
});

describe("shaping for others", () => {
    const band = () => fakeDb.col("Circles").docs.find((c: any) => c.handle === "the-band") as any;

    test("toPublicCircle and toPublicCircleListItem drop needs and offers.text", () => {
        const page = toPublicCircle(band(), {
            viewerDid: STRANGER,
            viewerIsPlatformAdmin: false,
            viewerCanManage: false,
        });
        const item = toPublicCircleListItem(band(), { viewerDid: undefined, viewerIsPlatformAdmin: false });
        for (const shaped of [page, item] as any[]) {
            expect("needs" in shaped).toBe(false);
            expect("offers" in shaped).toBe(false);
        }
    });

    test("a personal profile's skills (offers.skills) still go out, without any offers text", () => {
        const person = {
            _id: "64fb00000000000000000009",
            did: "did:test:person",
            handle: "person",
            circleType: "user",
            offers: { text: "CANARYOPPORTUNITY", skills: ["guitar"], visibility: "public" },
        } as any;
        const item = toPublicCircleListItem(person, { viewerDid: STRANGER, viewerIsPlatformAdmin: false }) as any;
        expect(item.offers).toEqual({ skills: ["guitar"], visibility: "public" });
        expect(toPublicOffers({ text: "x", visibility: "public" } as any)).toBeUndefined();
    });

    test("platform admins still get everything", () => {
        expect(toPublicCircle(band(), { viewerIsPlatformAdmin: true, viewerCanManage: false })).toBe(band());
    });
});

describe("search", () => {
    test("no match on the hidden needs or opportunities text, or the needs skills", async () => {
        for (const query of ["canaryneed", "canaryopportunity", "canaryneedskill"]) {
            expect(await searchDiscoverableCircles({ query })).toEqual([]);
        }
    });

    test("found by name, with no legacy fields in the result or the API response", async () => {
        const results = await searchDiscoverableCircles({ query: "the band" });
        expect(results.map((c) => c.handle)).toContain("the-band");
        expectNoLegacy(results);
        const response = await (
            await searchRoute(new Request("http://test/api/circles/search?q=band&limit=25") as any)
        ).json();
        expect(response.circles.map((c: any) => c.handle)).toContain("the-band");
        expectNoLegacy(response);
    });
});

describe("the switches", () => {
    test("the profile cards are off", () => {
        expect(LEGACY_OFFERS_NEEDS_SHOWN).toBe(false);
    });

    test("the Settings Offers page is for personal profiles and venues only", () => {
        const managed = (identityType: string) => ({
            circleType: "circle" as const,
            metadata: { peerify: { managedIdentity: true, identityType } },
        });
        expect(usesPresenceSettings({ circleType: "user" })).toBe(true);
        expect(usesPresenceSettings(managed("venue") as any)).toBe(true);
        for (const type of ["artist", "band", "dj", "producer"]) {
            expect(usesPresenceSettings(managed(type) as any)).toBe(false);
        }
        expect(usesPresenceSettings({ circleType: "circle" })).toBe(false);
        expect(usesPresenceSettings({ circleType: "project" })).toBe(false);
        expect(usesPresenceSettings(null)).toBe(false);
    });
});

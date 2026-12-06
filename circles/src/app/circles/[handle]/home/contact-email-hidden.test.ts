// Run: IS_BUILD=true bun test "src/app/circles/[handle]/home/contact-email-hidden.test.ts"
// Public contact email (Tim, 2026-12-06): the address never leaves the server except through the
// "Email" button's action. Checks what the server really sends to a logged-out visitor and a
// signed-in stranger: the profile page's props to AboutPage, the page's OpenGraph metadata, list
// shaping (chat, invites, bookmarks), the Explore map (getSwipeCircles), search and
// GET /api/circles/search, and the identity shape notifications use. Others only get
// hasPublicContactEmail. The owner still gets the stored circle. In-memory fakes; session stubbed.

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
mock.module("@/components/modules/home/AboutPage", () => ({
    default: Object.assign(() => null, { displayName: "AboutPage" }),
}));

const { default: CircleHomePage } = await import("./page");
const { generateMetadata } = await import("../layout");
const { toPublicCircleListItem, toIdentityCircle } = await import("@/lib/utils/public-circle");
const { getSwipeCircles } = await import("@/lib/data/circle");
const { searchDiscoverableCircles } = await import("@/lib/data/search");
const { GET: searchRoute } = await import("@/app/api/circles/search/route");

const OWNER = "did:test:band-owner";
const STRANGER = "did:test:stranger";
const EMAIL = "canary-booking@canary-band.example";
const BAND_ID = "64fe00000000000000000001";

beforeEach(() => {
    sessionDid = undefined;
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(BAND_ID),
                did: "did:test:band",
                handle: "the-band",
                name: "The Band",
                description: "A band anyone may read about",
                circleType: "circle",
                publishStatus: "published",
                isPublic: true,
                mapVisible: true,
                createdBy: OWNER,
                location: {
                    city: "Cape Town",
                    country: "South Africa",
                    precision: 2,
                    lngLat: { lng: 18.4, lat: -33.9 },
                },
                metadata: {
                    peerify: {
                        managedIdentity: true,
                        identityType: "band",
                        artistProfile: { musicLinks: {}, publicContactEmail: EMAIL },
                    },
                },
            },
            { _id: new ObjectId(), did: OWNER, handle: "band-owner", name: "Band Owner", circleType: "user" },
            { _id: new ObjectId(), did: STRANGER, handle: "stranger", name: "Stranger", circleType: "user" },
        ],
    });
});

const band = () => fakeDb.col("Circles").docs.find((c: any) => c.handle === "the-band") as any;
const expectNoAddress = (payload: unknown) => {
    const text = JSON.stringify(payload);
    expect(text).not.toContain("canary-booking");
    expect(text).not.toContain("canary-band.example");
    expect(text).not.toContain("publicContactEmail");
};
const aboutProps = async () => {
    const element = (await CircleHomePage({ params: Promise.resolve({ handle: "the-band" }) })) as any;
    expect(element.type.displayName).toBe("AboutPage");
    return element.props;
};

describe("the profile page", () => {
    test("logged out and a stranger: no address in the page data, only the flag", async () => {
        for (const viewer of [undefined, STRANGER]) {
            sessionDid = viewer;
            const props = await aboutProps();
            expectNoAddress(props);
            expect(props.circle.metadata.peerify.artistProfile.hasPublicContactEmail).toBe(true);
        }
    });

    test("the owner gets the stored circle", async () => {
        sessionDid = OWNER;
        expect(JSON.stringify(await aboutProps())).toContain(EMAIL);
    });

    test("OpenGraph and the title carry no address", async () => {
        for (const viewer of [undefined, STRANGER]) {
            sessionDid = viewer;
            expectNoAddress(await generateMetadata({ params: Promise.resolve({ handle: "the-band" }) } as any));
        }
    });
});

describe("lists, the map, search and notifications", () => {
    test("list items and the identity shape", () => {
        for (const viewerDid of [undefined, STRANGER]) {
            const item = toPublicCircleListItem(band(), { viewerDid, viewerIsPlatformAdmin: false }) as any;
            expectNoAddress(item);
            expect(item.metadata.peerify.artistProfile.hasPublicContactEmail).toBe(true);
        }
        expectNoAddress(toIdentityCircle(band()));
    });

    test("the Explore map", async () => {
        for (const viewer of [undefined, STRANGER]) {
            const circles = await getSwipeCircles(viewer);
            expect(circles.map((c) => c.handle)).toContain("the-band");
            expectNoAddress(circles);
        }
    });

    test("search finds the band by name, not by its address; the API response has no address", async () => {
        expect((await searchDiscoverableCircles({ query: "the band" })).map((c) => c.handle)).toContain("the-band");
        expect(await searchDiscoverableCircles({ query: "canary-booking" })).toEqual([]);
        const response = await (
            await searchRoute(new Request("http://test/api/circles/search?q=band&limit=25") as any)
        ).json();
        expect(response.circles.map((c: any) => c.handle)).toContain("the-band");
        expectNoAddress(response);
    });
});

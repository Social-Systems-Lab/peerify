// Run: IS_BUILD=true bun test src/app/offer-spots.test.ts
// Offer spots (Tim, 2026-12-18): a personal profile picks one public spot for all its offer pins.
// Server side, with the database in memory (testing/fake-db.ts) and the session and permission checks
// stubbed:
//   - setOfferSpotAction: only the owner (edit_about), only a personal profile, only point and label;
//   - the Offers map, logged out: pins exactly on the spot with its label; no spot keeps the 0.1° grid;
//     Region/Country without a spot get no pin; venue offers are unchanged;
//   - the person's stored home point and street never reach the client, on the map or anywhere a
//     profile is read, and the spot itself never appears with the profile (that would link a person
//     to their anonymous offer pins);
//   - the Offers settings page starts the spot map on the area grid point, not the stored point.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

process.env.CIRCLES_JWT_SECRET = "test-only-secret-for-offer-spots-0123456789abcdef";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const grants = new Set<string>(); // "did|circleId"
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async (did: string | undefined, circleId: string) => !!did && grants.has(`${did}|${circleId}`),
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    redirect: (to: string) => {
        throw new Error(`redirect ${to}`);
    },
}));

const { setOfferSpotAction } = await import("@/app/circles/[handle]/settings/presence/offer-spot-actions");
const { getOfferMapPinsAction } = await import("@/components/modules/circles/map-explorer-actions");
const { getCircleById, getCircleByHandle, updateCircle, SAFE_CIRCLE_PROJECTION } = await import("@/lib/data/circle");
const { toPublicCircleListItem } = await import("@/lib/utils/public-circle");
const { default: PresenceSettingsPage } = await import("@/app/circles/[handle]/settings/presence/page");
const { PresenceSettingsForm } = await import("@/components/forms/circle-settings/presence-settings-form");

const PERSON_ID = "64b100000000000000000001";
const OTHER_ID = "64b100000000000000000002";
const VENUE_ID = "64b100000000000000000003";
const PERSON = "did:test:person";
const OTHER = "did:test:other";
const VENUE_ADMIN = "did:test:venue-admin";
const HOME = { lng: 18.064312, lat: 59.334591 };
const STREET = "Hemgatan 12";
const SPOT = { lng: 18.071234, lat: 59.312345 };
const GRID_POINT = { lng: 18.1, lat: 59.3 };

const person = (extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(PERSON_ID),
    did: PERSON,
    handle: "person",
    name: "Person",
    circleType: "user",
    publishStatus: "published",
    location: { precision: 2, street: STREET, city: "Stockholm", country: "Sweden", lngLat: { ...HOME } },
    offersVisible: true,
    offerPinOffset: { bearingDeg: 45, distanceM: 300 },
    tourTeamOfferings: [
        { id: "o1", type: "custom", label: "Sofa" },
        { id: "o2", type: "meal" },
    ],
    ...extra,
});
const other = (extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(OTHER_ID),
    did: OTHER,
    handle: "other",
    circleType: "user",
    publishStatus: "published",
    location: { precision: 2, city: "Uppsala", lngLat: { lng: 17.64, lat: 59.86 } },
    offersVisible: true,
    tourTeamOfferings: [{ id: "x1", type: "meal" }],
    ...extra,
});
const venue = () => ({
    _id: new ObjectId(VENUE_ID),
    did: "did:test:venue",
    handle: "venue",
    name: "Venue",
    circleType: "circle",
    publishStatus: "published",
    metadata: { peerify: { identityType: "venue", venueProfile: { addressVisibility: "public" } } },
    location: { precision: 4, exactConfirmedAt: new Date(), city: "Stockholm", lngLat: { lng: 18.05, lat: 59.32 } },
    offersVisible: true,
    tourTeamOfferings: [{ id: "v1", type: "meal" }],
    offerSpot: { lngLat: SPOT, label: "Not for venues", setAt: new Date() },
});

const storedSpot = async (id = PERSON_ID) =>
    ((await (fakeDb.module as any).Circles.findOne({ _id: new ObjectId(id) })) as any)?.offerSpot;

const expectNoHome = (value: unknown) => {
    const json = JSON.stringify(value);
    expect(json).not.toContain(STREET);
    expect(json).not.toContain(String(HOME.lng));
    expect(json).not.toContain(String(HOME.lat));
};

beforeEach(() => {
    sessionDid = undefined;
    grants.clear();
    fakeDb.reset({ Circles: [person(), other(), venue()] });
});

describe("setOfferSpotAction", () => {
    test("the owner saves a spot: only the point and the label are stored", async () => {
        sessionDid = PERSON;
        grants.add(`${PERSON}|${PERSON_ID}`);
        const result = await setOfferSpotAction(PERSON_ID, {
            lngLat: SPOT,
            label: " Vasaparken ",
            street: STREET,
            city: "Stockholm",
        } as never);
        expect(result.success).toBe(true);
        expect(result.data).toEqual({ lngLat: SPOT, label: "Vasaparken" });
        const spot = await storedSpot();
        expect(Object.keys(spot).sort()).toEqual(["label", "lngLat", "setAt"]);
        expect(spot.lngLat).toEqual(SPOT);
        expect(spot.label).toBe("Vasaparken");
    });

    test("null removes it", async () => {
        sessionDid = PERSON;
        grants.add(`${PERSON}|${PERSON_ID}`);
        await setOfferSpotAction(PERSON_ID, { lngLat: SPOT, label: "Park" });
        expect((await setOfferSpotAction(PERSON_ID, null)).success).toBe(true);
        expect(await storedSpot()).toBeUndefined();
    });

    test("logged out, or without edit_about on that profile: refused, nothing stored", async () => {
        expect((await setOfferSpotAction(PERSON_ID, { lngLat: SPOT, label: "Park" })).success).toBe(false);
        sessionDid = OTHER;
        grants.add(`${OTHER}|${OTHER_ID}`);
        expect((await setOfferSpotAction(PERSON_ID, { lngLat: SPOT, label: "Park" })).success).toBe(false);
        expect(await storedSpot()).toBeUndefined();
    });

    test("a venue can't get an offer spot (venue offers unchanged)", async () => {
        fakeDb.reset({ Circles: [person(), { ...venue(), offerSpot: undefined }] });
        sessionDid = VENUE_ADMIN;
        grants.add(`${VENUE_ADMIN}|${VENUE_ID}`);
        const result = await setOfferSpotAction(VENUE_ID, { lngLat: SPOT, label: "Park" });
        expect(result.success).toBe(false);
        expect(await storedSpot(VENUE_ID)).toBeUndefined();
    });

    test("an invalid spot is refused", async () => {
        sessionDid = PERSON;
        grants.add(`${PERSON}|${PERSON_ID}`);
        expect((await setOfferSpotAction(PERSON_ID, { lngLat: SPOT, label: "" })).success).toBe(false);
        expect((await setOfferSpotAction(PERSON_ID, { lngLat: { lng: 999, lat: 0 }, label: "x" })).success).toBe(false);
        expect(await storedSpot()).toBeUndefined();
    });

    test("updateCircle (every other save) can't set or change it", async () => {
        await updateCircle(
            { _id: PERSON_ID, offerSpot: { lngLat: SPOT, label: "Sneaky", setAt: new Date() } } as any,
            PERSON,
        );
        expect(await storedSpot()).toBeUndefined();
    });
});

describe("the Offers map, logged out", () => {
    test("with a spot: every offer exactly on the spot, with its label; no home point, street or town", async () => {
        fakeDb.reset({
            Circles: [
                person({ offerSpot: { lngLat: SPOT, label: "Vasaparken", setAt: new Date() } }),
                other(),
                venue(),
            ],
        });
        const pins = await getOfferMapPinsAction();
        const mine = pins.filter((pin) => pin.spotLabel === "Vasaparken");
        expect(mine).toHaveLength(2);
        for (const pin of mine) {
            expect(pin.location).toEqual({ precision: 2, lngLat: SPOT, exactPin: true } as never);
            expect(pin.circleHandle).toBeUndefined();
        }
        expectNoHome(pins);
        expect(JSON.stringify(mine)).not.toContain("Stockholm");
    });

    test("without a spot: the 0.1° grid point as before, no label", async () => {
        const pins = await getOfferMapPinsAction();
        const mine = pins.filter((pin) => pin.location?.lngLat?.lng === GRID_POINT.lng);
        expect(mine).toHaveLength(2);
        expect(mine.every((pin) => pin.spotLabel === undefined)).toBe(true);
        expectNoHome(pins);
    });

    test("Region or Country without a spot: no pins; with a spot: the spot", async () => {
        for (const precision of [0, 1]) {
            const location = { ...person().location, precision };
            fakeDb.reset({ Circles: [person({ location })] });
            expect(await getOfferMapPinsAction()).toEqual([]);
            fakeDb.reset({
                Circles: [person({ location, offerSpot: { lngLat: SPOT, label: "Park", setAt: new Date() } })],
            });
            const pins = await getOfferMapPinsAction();
            expect(pins.map((pin) => pin.location?.lngLat)).toEqual([SPOT, SPOT]);
            expectNoHome(pins);
        }
    });

    test("a venue's offer pin is unchanged by a stray offerSpot", async () => {
        const pins = await getOfferMapPinsAction();
        const venuePin = pins.find((pin) => pin.circleHandle === "venue");
        expect(venuePin?.location?.lngLat).toEqual({ lng: 18.05, lat: 59.32 });
        expect(venuePin?.spotLabel).toBeUndefined();
    });

    test("offersVisible off: no pins, spot or not", async () => {
        fakeDb.reset({
            Circles: [person({ offersVisible: false, offerSpot: { lngLat: SPOT, label: "Park", setAt: new Date() } })],
        });
        expect(await getOfferMapPinsAction()).toEqual([]);
    });
});

describe("the spot never appears with the profile", () => {
    test("not in the safe projection, getCircleById, getCircleByHandle or the public list shape", async () => {
        fakeDb.reset({
            Circles: [person({ offerSpot: { lngLat: SPOT, label: "Vasaparken", setAt: new Date() } })],
        });
        expect("offerSpot" in SAFE_CIRCLE_PROJECTION).toBe(false);
        const byId = await getCircleById(PERSON_ID);
        const byHandle = await getCircleByHandle("person");
        for (const circle of [byId, byHandle]) {
            expect(JSON.stringify(circle)).not.toContain("Vasaparken");
            expect(JSON.stringify(circle)).not.toContain(String(SPOT.lng));
        }
        const listed = toPublicCircleListItem(byHandle as any, { viewerDid: OTHER, viewerIsPlatformAdmin: false });
        expect(JSON.stringify(listed)).not.toContain("Vasaparken");
        expectNoHome(listed);
    });
});

describe("the Offers settings page", () => {
    const findForm = (node: any): any => {
        if (!node || typeof node !== "object") return undefined;
        if (node.type === PresenceSettingsForm) return node;
        const children = node.props?.children;
        for (const child of Array.isArray(children) ? children : [children]) {
            const found = findForm(child);
            if (found) return found;
        }
        return undefined;
    };
    const page = () =>
        PresenceSettingsPage({ params: Promise.resolve({ handle: "person" }), searchParams: Promise.resolve({}) });

    test("the owner: the saved spot, and the map starts on the area grid point, not the stored point", async () => {
        fakeDb.reset({
            Circles: [person({ offerSpot: { lngLat: SPOT, label: "Vasaparken", setAt: new Date() } })],
        });
        sessionDid = PERSON;
        grants.add(`${PERSON}|${PERSON_ID}`);
        const form = findForm(await page());
        expect(form.props.offerSpot).toEqual({ lngLat: SPOT, label: "Vasaparken" });
        expect(form.props.offerSpotCenter).toEqual(GRID_POINT);
    });

    test("anyone else is sent away before anything is read", async () => {
        fakeDb.reset({
            Circles: [person({ offerSpot: { lngLat: SPOT, label: "Vasaparken", setAt: new Date() } })],
        });
        sessionDid = OTHER;
        let error = "";
        try {
            await page();
        } catch (e) {
            error = String(e);
        }
        expect(error).toContain("redirect /circles/person/access-denied");
    });
});

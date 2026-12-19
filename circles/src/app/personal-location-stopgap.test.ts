// Run: IS_BUILD=true bun test src/app/personal-location-stopgap.test.ts
// Personal location stopgap (Tim, 2026-12-18, before BACKLOG 99 in January): every save of a personal
// profile's location stores only an area: precision at most City, no street, no exactConfirmedAt or
// publicSpotAt. The point is stored exactly as tapped (Tim, 2026-12-19: no 0.1° snap). Checked on every save
// path (Settings → About, the onboarding location step, the pilot onboarding, the circle wizard, and
// updateCircle/createCircle directly for any other caller), with the database in memory
// (testing/fake-db.ts) and the session and permission checks stubbed. Artists, venues and other
// circles keep what they send; stored data isn't touched until the person saves their location; the
// offer spot (BACKLOG 100) is unaffected.
// Display cap (Tim, 2026-12-18): whatever is stored, everyone but the owner, platform admins included,
// sees a personal profile's location at City at most: no street, no point (no pin, no distance).

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

process.env.CIRCLES_JWT_SECRET = "test-only-secret-for-personal-location-0123456789abcdef";

const fakeDb = createFakeDb();
// saveAbout sets its unset text fields to undefined; the fake refuses an explicit undefined, so it is
// dropped here (only $set on Circles, nothing to do with the location).
const circlesCollection = (fakeDb.module as any).Circles;
const fakeUpdateOne = circlesCollection.updateOne;
circlesCollection.updateOne = (filter: unknown, update: any, ...rest: unknown[]) =>
    fakeUpdateOne(
        filter,
        update?.$set
            ? {
                  ...update,
                  $set: Object.fromEntries(Object.entries(update.$set).filter(([, v]) => v !== undefined)),
              }
            : update,
        ...rest,
    );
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

const { updateCircle, createCircle } = await import("@/lib/data/circle");
const { saveAbout } = await import("@/app/circles/[handle]/settings/about/actions");
const { saveLocationAction: saveOnboardingLocation } = await import("@/components/onboarding/actions");
const { savePilotLocationAction } = await import("@/app/onboarding/pilot/actions");
const { saveLocationAction: saveWizardLocation } = await import("@/components/circle-wizard/actions");
const { setOfferSpotAction } = await import("@/app/circles/[handle]/settings/presence/offer-spot-actions");
const { toPersonalAreaLocation } = await import("@/lib/personal-location");
const { redactCircleLocationForViewer, capPersonalLocationForOthers } = await import("@/lib/utils");
const { toPublicCircle, toPublicCircleListItem } = await import("@/lib/utils/public-circle");
const { getMembers } = await import("@/lib/data/member");

const PERSON_ID = "64b200000000000000000001";
const VENUE_ID = "64b200000000000000000002";
const ARTIST_ID = "64b200000000000000000003";
const PERSON = "did:test:person";
const ADMIN = "did:test:admin";
const STREET = "Hemgatan 12";
const TAPPED = { lng: 18.064312, lat: 59.334591 };
const OLD_HOME = { lng: 17.951234, lat: 59.401234 };

// What the map picker sends for a tap at Exact with the old tick.
const tappedExact = () => ({
    precision: 4,
    country: "Sweden",
    countryCode: "SE",
    region: "Stockholm",
    city: "Stockholm",
    street: STREET,
    lngLat: { ...TAPPED },
    exactConfirmedAt: new Date(),
    publicSpotAt: new Date(),
    exactPin: true,
    extra: "anything",
});

const person = () => ({
    _id: new ObjectId(PERSON_ID),
    did: PERSON,
    handle: "person",
    name: "Person",
    circleType: "user",
    completedOnboardingSteps: [],
    // Existing data from before the stopgap: Exact, ticked, with a street.
    location: {
        precision: 4,
        city: "Solna",
        country: "Sweden",
        street: "Gamla vägen 3",
        lngLat: { ...OLD_HOME },
        exactConfirmedAt: new Date("2026-10-01"),
    },
});
const venue = () => ({
    _id: new ObjectId(VENUE_ID),
    did: "did:test:venue",
    handle: "venue",
    name: "Venue",
    circleType: "circle",
    metadata: { peerify: { managedIdentity: true, identityType: "venue" } },
});
const artist = () => ({
    _id: new ObjectId(ARTIST_ID),
    did: "did:test:artist",
    handle: "artist",
    name: "Artist",
    circleType: "circle",
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
});

const stored = async (id: string) =>
    ((await (fakeDb.module as any).Circles.findOne({ _id: new ObjectId(id) })) as any)?.location;

const expectArea = (location: any, precision = 2) => {
    expect(location === undefined).toBe(false);
    expect(location.precision).toBe(precision);
    expect(location.lngLat).toEqual(TAPPED);
    expect(Object.keys(location).sort()).toEqual(
        ["city", "country", "countryCode", "lngLat", "precision", "region"].filter((k) => k in location).sort(),
    );
    const json = JSON.stringify(location);
    expect(json).not.toContain(STREET);
    expect("street" in location).toBe(false);
    expect("exactConfirmedAt" in location).toBe(false);
    expect("publicSpotAt" in location).toBe(false);
};

beforeEach(() => {
    sessionDid = PERSON;
    grants.clear();
    grants.add(`${PERSON}|${PERSON_ID}`);
    grants.add(`${ADMIN}|${VENUE_ID}`);
    grants.add(`${ADMIN}|${ARTIST_ID}`);
    fakeDb.reset({ Circles: [person(), venue(), artist()] });
});

describe("toPersonalAreaLocation", () => {
    test("Exact with a street becomes City, names kept, the point exactly as tapped", () => {
        expect(toPersonalAreaLocation(tappedExact() as any)).toEqual({
            precision: 2,
            country: "Sweden",
            countryCode: "SE",
            region: "Stockholm",
            city: "Stockholm",
            lngLat: TAPPED,
        });
    });
    test("Country, Region and City are kept as chosen; a missing or odd precision is City", () => {
        expect(toPersonalAreaLocation({ precision: 0, country: "Sweden", lngLat: TAPPED })?.precision).toBe(0);
        expect(toPersonalAreaLocation({ precision: 1, region: "Stockholm", lngLat: TAPPED })?.precision).toBe(1);
        expect(toPersonalAreaLocation({ precision: 3, city: "Stockholm" })?.precision).toBe(2);
        expect(toPersonalAreaLocation({ precision: Number.NaN, city: "x" } as any)?.precision).toBe(2);
        expect(toPersonalAreaLocation({ precision: -5, city: "x" })?.precision).toBe(0);
    });
    test("null and undefined pass through (a cleared location)", () => {
        expect(toPersonalAreaLocation(null)).toBeNull();
        expect(toPersonalAreaLocation(undefined)).toBeUndefined();
    });
    test("an invalid point is dropped, not stored", () => {
        const area = toPersonalAreaLocation({ precision: 2, city: "x", lngLat: { lng: "a", lat: 1 } as any });
        expect(area).toEqual({ precision: 2, city: "x" });
    });
});

describe("every save path stores only the area for a personal profile", () => {
    test("Settings → About (saveAbout)", async () => {
        const result = await saveAbout({ _id: PERSON_ID, name: "Person", handle: "person", location: tappedExact() });
        expect(result.success).toBe(true);
        expectArea(await stored(PERSON_ID));
    });

    test("the onboarding location step", async () => {
        const result = await saveOnboardingLocation(tappedExact(), PERSON_ID);
        expect(result.success).toBe(true);
        expectArea(await stored(PERSON_ID));
    });

    test("the pilot onboarding location step", async () => {
        const result = await savePilotLocationAction(PERSON_ID, tappedExact() as any);
        expect(result.success).toBe(true);
        expectArea(await stored(PERSON_ID));
    });

    test("the circle wizard location step", async () => {
        const result = await saveWizardLocation(tappedExact(), PERSON_ID);
        expect(result.success).toBe(true);
        expectArea(await stored(PERSON_ID));
    });

    test("updateCircle directly (any other caller or API)", async () => {
        await updateCircle({ _id: PERSON_ID, location: tappedExact() as any }, PERSON);
        expectArea(await stored(PERSON_ID));
    });

    test("createCircle for a personal profile", async () => {
        const created = await createCircle(
            { name: "New", handle: "new-person", circleType: "user", location: tappedExact() as any } as any,
            "did:test:new",
        );
        expectArea(await stored(String(created._id)));
    });

    test("Region and Country stay as chosen, the point as tapped", async () => {
        await updateCircle({ _id: PERSON_ID, location: { ...tappedExact(), precision: 1 } as any }, PERSON);
        expectArea(await stored(PERSON_ID), 1);
        await updateCircle({ _id: PERSON_ID, location: { ...tappedExact(), precision: 0 } as any }, PERSON);
        expectArea(await stored(PERSON_ID), 0);
    });

    test("clearing the location still removes it", async () => {
        const result = await saveAbout({
            _id: PERSON_ID,
            name: "Person",
            handle: "person",
            location: { precision: 2 },
        });
        expect(result.success).toBe(true);
        expect(await stored(PERSON_ID)).toBeNull();
    });
});

describe("what's not touched", () => {
    test("existing data stays as stored until the person saves a location (the January script removes stored streets and exact opt-ins)", async () => {
        await updateCircle({ _id: PERSON_ID, name: "Renamed" }, PERSON);
        const location = await stored(PERSON_ID);
        expect(location.precision).toBe(4);
        expect(location.lngLat).toEqual(OLD_HOME);
    });

    test("a venue keeps the exact point and precision it sends", async () => {
        const location = { precision: 4, city: "Stockholm", street: STREET, lngLat: { ...TAPPED } };
        await updateCircle({ _id: VENUE_ID, location } as any, ADMIN);
        const saved = await stored(VENUE_ID);
        expect(saved.precision).toBe(4);
        expect(saved.lngLat).toEqual(TAPPED);
        expect(saved.street).toBe(STREET);
    });

    test("an artist profile keeps its exact public spot", async () => {
        const at = new Date();
        await updateCircle(
            { _id: ARTIST_ID, location: { precision: 4, city: "Stockholm", lngLat: { ...TAPPED }, publicSpotAt: at } },
            ADMIN,
        );
        const saved = await stored(ARTIST_ID);
        expect(saved.lngLat).toEqual(TAPPED);
        expect(saved.precision).toBe(4);
        expect(saved.publicSpotAt).toEqual(at);
    });

    test("the offer spot (BACKLOG 100) is still stored exactly", async () => {
        const result = await setOfferSpotAction(PERSON_ID, { lngLat: { ...TAPPED }, label: "Vasaparken" });
        expect(result.success).toBe(true);
        const doc = (await (fakeDb.module as any).Circles.findOne({ _id: new ObjectId(PERSON_ID) })) as any;
        expect(doc.offerSpot.lngLat).toEqual(TAPPED);
    });
});

describe("display cap: others see at most the city, whatever is stored", () => {
    const OLD_STREET = "Gamla vägen 3";
    const storedExact = () => person() as any;
    const expectCityAtMost = (location: any, precision = 2) => {
        expect(location === undefined).toBe(false);
        expect(location.precision).toBe(precision);
        expect(location.street === undefined).toBe(true);
        expect(location.lngLat === undefined).toBe(true);
        expect(location.exactConfirmedAt === undefined).toBe(true);
        const json = JSON.stringify(location);
        expect(json).not.toContain(OLD_STREET);
        expect(json).not.toContain(String(OLD_HOME.lng));
        expect(json).not.toContain(String(OLD_HOME.lat));
    };

    test("a stored, ticked Exact with a street: another person, signed in or not, gets the city only", () => {
        for (const viewerDid of ["did:test:someone", undefined]) {
            const location = redactCircleLocationForViewer(storedExact(), { viewerDid, viewerIsAdmin: false });
            expectCityAtMost(location);
            expect(location?.city).toBe("Solna");
            expect(location?.country).toBe("Sweden");
        }
    });

    test("a newly saved tapped point stays where it was put for the owner, and is hidden from everyone else", async () => {
        await saveAbout({ _id: PERSON_ID, name: "Person", handle: "person", location: tappedExact() });
        const circle = { ...person(), location: await stored(PERSON_ID) } as any;
        expect(redactCircleLocationForViewer(circle, { viewerDid: PERSON })?.lngLat).toEqual(TAPPED);
        for (const viewer of [
            { viewerDid: "did:test:someone", viewerIsAdmin: false },
            { viewerDid: undefined, viewerIsAdmin: false },
            { viewerDid: ADMIN, viewerIsAdmin: true },
        ]) {
            const location = redactCircleLocationForViewer(circle, viewer);
            expect(location?.precision).toBe(2);
            expect(location?.city).toBe("Stockholm");
            expect(location?.lngLat === undefined).toBe(true);
            const json = JSON.stringify(location);
            expect(json).not.toContain(String(TAPPED.lng));
            expect(json).not.toContain(String(TAPPED.lat));
            expect(json).not.toContain(STREET);
        }
        const page = toPublicCircle(circle, {
            viewerDid: ADMIN,
            viewerIsPlatformAdmin: true,
            viewerCanManage: false,
        } as any);
        expect(JSON.stringify(page)).not.toContain(String(TAPPED.lng));
    });

    test("Street, unticked Exact and City with a stored street: the city only", () => {
        for (const location of [
            { precision: 3, city: "Solna", street: OLD_STREET, lngLat: { ...OLD_HOME } },
            { precision: 4, city: "Solna", street: OLD_STREET, lngLat: { ...OLD_HOME } },
            { precision: 2, city: "Solna", street: OLD_STREET, lngLat: { ...OLD_HOME } },
        ]) {
            expectCityAtMost(
                redactCircleLocationForViewer({ ...storedExact(), location }, { viewerDid: "did:test:x" }),
            );
        }
    });

    test("Region and Country stay coarser, with no city or point", () => {
        const region = capPersonalLocationForOthers({
            precision: 1,
            region: "Stockholm",
            city: "Solna",
            country: "Sweden",
            lngLat: { ...OLD_HOME },
        });
        expectCityAtMost(region, 1);
        expect(region.city === undefined).toBe(true);
        const country = capPersonalLocationForOthers({ precision: 0, region: "x", country: "Sweden" });
        expect(country.precision).toBe(0);
        expect(country.region === undefined).toBe(true);
    });

    test("only the owner gets the stored value; a platform admin gets the city", () => {
        const owner = redactCircleLocationForViewer(storedExact(), { viewerDid: PERSON });
        expect(owner?.lngLat).toEqual(OLD_HOME);
        expect(owner?.street).toBe(OLD_STREET);
        const admin = redactCircleLocationForViewer(storedExact(), { viewerDid: ADMIN, viewerIsAdmin: true });
        expectCityAtMost(admin);
    });

    test("a platform admin's whole-profile and list shapes: the city at most; the owner's are whole", () => {
        const page = toPublicCircle(storedExact(), {
            viewerDid: ADMIN,
            viewerIsPlatformAdmin: true,
            viewerCanManage: false,
        });
        expectCityAtMost(page.location);
        expect(page.handle).toBe("person");
        const item = toPublicCircleListItem(storedExact(), { viewerDid: ADMIN, viewerIsPlatformAdmin: true });
        expectCityAtMost(item.location);
        const own = toPublicCircle(storedExact(), {
            viewerDid: PERSON,
            viewerIsPlatformAdmin: false,
            viewerCanManage: true,
        });
        expect(own.location?.lngLat).toEqual(OLD_HOME);
        const ownItem = toPublicCircleListItem(storedExact(), { viewerDid: PERSON, viewerIsPlatformAdmin: false });
        expect(ownItem.location?.street).toBe(OLD_STREET);
    });

    test("profile page and list shapes for another person: the city at most", () => {
        const page = toPublicCircle(storedExact(), {
            viewerDid: "did:test:x",
            viewerIsPlatformAdmin: false,
            viewerCanManage: false,
        });
        expectCityAtMost(page.location);
        const item = toPublicCircleListItem(storedExact(), { viewerDid: "did:test:x", viewerIsPlatformAdmin: false });
        expectCityAtMost(item.location);
    });

    test("member rows (followers, crew): the city at most for another person, full for the member", async () => {
        fakeDb.setAggregateResult("Members", [
            { _id: new ObjectId(), circleId: VENUE_ID, userDid: PERSON, location: storedExact().location },
        ]);
        const [row] = await getMembers(VENUE_ID, "did:test:x");
        expectCityAtMost(row.location);
        const [own] = await getMembers(VENUE_ID, PERSON);
        expect(own.location?.lngLat).toEqual(OLD_HOME);
        await (fakeDb.module as any).Circles.insertOne({
            _id: new ObjectId(),
            did: ADMIN,
            handle: "admin",
            circleType: "user",
            isAdmin: true,
        });
        const [asAdmin] = await getMembers(VENUE_ID, ADMIN);
        expectCityAtMost(asAdmin.location);
    });

    test("a platform admin still gets a venue's stored location", () => {
        const location = redactCircleLocationForViewer(
            {
                ...venue(),
                location: { precision: 4, city: "Stockholm", street: STREET, lngLat: { ...TAPPED } },
            } as any,
            { viewerDid: ADMIN, viewerIsAdmin: true },
        );
        expect(location?.street).toBe(STREET);
        expect(location?.lngLat).toEqual(TAPPED);
    });

    test("venues and artists are not capped", () => {
        const venueLocation = redactCircleLocationForViewer(
            {
                ...venue(),
                did: "did:test:venue",
                metadata: {
                    peerify: {
                        managedIdentity: true,
                        identityType: "venue",
                        venueProfile: { addressVisibility: "public" },
                    },
                },
                location: {
                    precision: 4,
                    city: "Stockholm",
                    street: STREET,
                    lngLat: { ...TAPPED },
                    exactConfirmedAt: new Date(),
                },
            } as any,
            { viewerDid: "did:test:x" },
        );
        expect(venueLocation?.lngLat).toEqual(TAPPED);
        const artistLocation = redactCircleLocationForViewer(
            {
                ...artist(),
                location: { precision: 4, city: "Stockholm", lngLat: { ...TAPPED }, publicSpotAt: new Date() },
            } as any,
            { viewerDid: "did:test:x" },
        );
        expect(artistLocation?.lngLat).toEqual(TAPPED);
    });
});

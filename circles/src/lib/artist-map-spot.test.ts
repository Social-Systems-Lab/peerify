// Run: IS_BUILD=true bun test src/lib/artist-map-spot.test.ts
// Artist map spots (2026-11-30): an artist, band, DJ or producer profile's picked spot (publicSpotAt)
// is shown to the public as an exact pin with the city and no street. An exact location confirmed
// under the old checkbox gets the same. Anything else saved before keeps the grid pin (precision 4) or
// no pin (0-3). The marker is stripped on save for venues, personal profiles and other circles.
// The wizard's real saveLocationAction writes through updateCircle into the in-memory fake database;
// the session and the permission check are stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => "did:test:owner",
    isAuthorized: async () => true,
}));

const { saveLocationAction } = await import("@/components/circle-wizard/actions");
const { getSwipeCircles } = await import("@/lib/data/circle");
const { redactCircleLocationForViewer, coarsenLngLat } = await import("@/lib/utils");
const {
    ARTIST_SPOT_NOTICE_APPROXIMATE,
    ARTIST_SPOT_NOTICE_DRAFT,
    ARTIST_SPOT_NOTICE_OFF_MAP,
    normalizeArtistSpotMarker,
    usesArtistMapSpot,
} = await import("./artist-map-spot");
const { ARTIST_SPOT_PUBLIC_NOTE } = await import("./profile-location-copy");
const { getFocusZoom, MAX_FOCUSED_PIN_ZOOM } = await import("./map-focus-zoom");

const SPOT = { lng: 18.07123, lat: 59.33456 };
const PICKED = new Date("2026-11-30T10:00:00Z");
const base = { country: "Sweden", city: "Stockholm", street: "Hornsgatan 12", lngLat: SPOT };
const ANON = {};
const identity = (identityType: string) => ({ peerify: { managedIdentity: true, identityType } });
const band = { circleType: "circle" as const, did: "did:test:band", metadata: identity("band") };

describe("which profiles use an artist map spot", () => {
    test("artist, band, DJ and producer identities do", () => {
        for (const type of ["artist", "band", "dj", "producer"]) {
            expect(usesArtistMapSpot({ circleType: "circle", metadata: identity(type) })).toBe(true);
        }
    });

    test("venues, personal profiles (even artist-marked) and plain circles don't", () => {
        expect(usesArtistMapSpot({ circleType: "circle", metadata: identity("venue") })).toBe(false);
        expect(usesArtistMapSpot({ circleType: "user", metadata: { peerify: { intent: "artist" } } })).toBe(false);
        expect(usesArtistMapSpot({ circleType: "user", metadata: identity("band") })).toBe(false);
        expect(usesArtistMapSpot({ circleType: "circle" })).toBe(false);
    });
});

describe("what the public sees of an artist's location", () => {
    test("a picked spot: the exact pin and the city, no street, no marker", () => {
        const location = { ...base, precision: 4, publicSpotAt: PICKED };
        const shown = redactCircleLocationForViewer({ ...band, location }, ANON)!;
        expect(shown.lngLat).toEqual(SPOT);
        expect(shown.city).toBe("Stockholm");
        expect(shown.street).toBeUndefined();
        expect(shown.precision).toBe(2);
        expect("publicSpotAt" in shown).toBe(false);
    });

    test("an exact location ticked under the old checkbox: exact pin kept, street now hidden", () => {
        const location = { ...base, precision: 4, exactConfirmedAt: PICKED };
        const shown = redactCircleLocationForViewer({ ...band, location }, ANON)!;
        expect(shown.lngLat).toEqual(SPOT);
        expect(shown.street).toBeUndefined();
        expect("exactConfirmedAt" in shown).toBe(false);
    });

    test("precision 4 saved under the old wording, no marker: still the grid pin", () => {
        const shown = redactCircleLocationForViewer({ ...band, location: { ...base, precision: 4 } }, ANON)!;
        expect(shown.lngLat).toEqual(coarsenLngLat(SPOT));
        expect(shown.lngLat).not.toEqual(SPOT);
        expect(shown.street).toBeUndefined();
    });

    test("city level saved under the old wording, no marker: still no pin", () => {
        const shown = redactCircleLocationForViewer({ ...band, location: { ...base, precision: 2 } }, ANON)!;
        expect(shown.lngLat).toBeUndefined();
        expect(shown.city).toBe("Stockholm");
    });

    test("a marker on a lower precision is not a spot: no pin", () => {
        const location = { ...base, precision: 2, publicSpotAt: PICKED };
        const shown = redactCircleLocationForViewer({ ...band, location }, ANON)!;
        expect(shown.lngLat).toBeUndefined();
        expect("publicSpotAt" in shown).toBe(false);
    });

    test("a marker that somehow reached a venue or a personal profile changes nothing", () => {
        const location = { ...base, precision: 4, publicSpotAt: PICKED };
        const venue = { circleType: "circle" as const, did: "did:test:venue", metadata: identity("venue") };
        const person = { circleType: "user" as const, did: "did:test:person", metadata: undefined };
        for (const circle of [venue, person]) {
            const shown = redactCircleLocationForViewer({ ...circle, location }, ANON)!;
            expect(shown.lngLat).not.toEqual(SPOT);
            expect("publicSpotAt" in shown).toBe(false);
        }
    });

    test("the owner still sees everything", () => {
        const location = { ...base, precision: 4, publicSpotAt: PICKED };
        const shown = redactCircleLocationForViewer({ ...band, location }, { viewerDid: band.did });
        expect(shown).toBe(location);
    });
});

// F25 (Tim, 2026-12-05): the note under the map and the three Settings notices must match what an
// anonymous visitor really gets for a picked spot: the exact pin, zoomed by "Zoom in" to street level,
// and a label at the town or city. None may suggest the street is hidden.
describe("the wording matches what the public gets", () => {
    const shown = redactCircleLocationForViewer(
        { ...band, location: { ...base, precision: 4, publicSpotAt: PICKED } },
        ANON,
    )!;
    const texts = [
        ARTIST_SPOT_PUBLIC_NOTE,
        ARTIST_SPOT_NOTICE_APPROXIMATE,
        ARTIST_SPOT_NOTICE_OFF_MAP,
        ARTIST_SPOT_NOTICE_DRAFT,
    ];

    test("the pin is exact and zooms to street level: every text says so", () => {
        expect(shown.lngLat).toEqual(SPOT);
        expect(getFocusZoom(shown)).toBe(MAX_FOCUSED_PIN_ZOOM);
        expect(ARTIST_SPOT_PUBLIC_NOTE).toContain("including people who aren't logged in");
        expect(ARTIST_SPOT_PUBLIC_NOTE).toContain("exactly where you put it and zoom in to the street");
        for (const text of [ARTIST_SPOT_NOTICE_APPROXIMATE, ARTIST_SPOT_NOTICE_OFF_MAP, ARTIST_SPOT_NOTICE_DRAFT]) {
            expect(text).toContain("exactly there on the map, where anyone can zoom in to it");
        }
    });

    test("the label stops at the town or city: every text says so", () => {
        expect(shown.precision).toBe(2);
        expect(shown.city).toBe("Stockholm");
        expect(shown.street).toBeUndefined();
        expect(ARTIST_SPOT_PUBLIC_NOTE).toContain("Your profile shows only your town or city.");
        for (const text of [ARTIST_SPOT_NOTICE_APPROXIMATE, ARTIST_SPOT_NOTICE_OFF_MAP, ARTIST_SPOT_NOTICE_DRAFT]) {
            expect(text).toContain("labelled with your town or city.");
        }
    });

    test("no text says the street is hidden", () => {
        for (const text of texts) {
            expect(text.toLowerCase()).not.toContain("never the street");
            expect(text.toLowerCase()).not.toContain("street is hidden");
        }
    });
});

describe("the marker on save", () => {
    test("kept on an artist identity, stored at precision 4", () => {
        const saved = normalizeArtistSpotMarker({ ...base, precision: 2, publicSpotAt: PICKED }, band);
        expect(saved?.precision).toBe(4);
        expect(saved?.publicSpotAt).toEqual(PICKED);
    });

    test("stripped for a venue, a personal profile and a plain circle", () => {
        const location = { ...base, precision: 4, publicSpotAt: PICKED };
        for (const circle of [
            { circleType: "circle" as const, metadata: identity("venue") },
            { circleType: "user" as const, metadata: identity("band") },
            { circleType: "circle" as const },
        ]) {
            const saved = normalizeArtistSpotMarker(location, circle)!;
            expect("publicSpotAt" in saved).toBe(false);
            expect(saved.precision).toBe(4);
        }
    });

    test("stripped without coordinates or with an invalid date", () => {
        const noPin = normalizeArtistSpotMarker({ city: "Stockholm", precision: 4, publicSpotAt: PICKED }, band)!;
        expect("publicSpotAt" in noPin).toBe(false);
        const badDate = normalizeArtistSpotMarker({ ...base, precision: 4, publicSpotAt: new Date("nonsense") }, band)!;
        expect("publicSpotAt" in badDate).toBe(false);
    });

    test("a location without the marker is returned untouched", () => {
        const location = { ...base, precision: 4 };
        expect(normalizeArtistSpotMarker(location, band)).toBe(location);
    });
});

describe("end to end: wizard save, then the Explore map", () => {
    const bandId = new ObjectId();
    const venueId = new ObjectId();
    const published = { publishStatus: "published", isPublic: true };

    beforeEach(() => {
        fakeDb.reset({
            Circles: [
                {
                    _id: bandId,
                    did: "did:test:band",
                    handle: "the-band",
                    name: "The Band",
                    circleType: "circle",
                    ...published,
                    metadata: identity("band"),
                },
                {
                    _id: venueId,
                    did: "did:test:venue",
                    handle: "the-venue",
                    name: "The Venue",
                    circleType: "circle",
                    ...published,
                    metadata: identity("venue"),
                },
            ],
        });
    });

    test("a band's picked spot is stored and shown exactly, without the street", async () => {
        const result = await saveLocationAction({ ...base, precision: 4, publicSpotAt: PICKED }, bandId.toString());
        expect(result.success).toBe(true);
        const stored = fakeDb.col("Circles").docs.find((d: any) => String(d._id) === String(bandId))!;
        expect(stored.location.publicSpotAt).toEqual(PICKED);

        const onMap = (await getSwipeCircles()).find((c) => c.handle === "the-band")!;
        expect(onMap.location?.lngLat).toEqual(SPOT);
        expect(onMap.location?.street).toBeUndefined();
        expect(JSON.stringify(onMap)).not.toContain("Hornsgatan");
    });

    test("a venue sending the marker has it stripped on save", async () => {
        await saveLocationAction({ ...base, precision: 4, publicSpotAt: PICKED }, venueId.toString());
        const stored = fakeDb.col("Circles").docs.find((d: any) => String(d._id) === String(venueId))!;
        expect("publicSpotAt" in stored.location).toBe(false);
    });
});

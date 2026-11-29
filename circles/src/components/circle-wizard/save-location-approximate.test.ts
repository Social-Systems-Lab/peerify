// Run: IS_BUILD=true bun test src/components/circle-wizard/save-location-approximate.test.ts
// 2026-11-29: the circle wizard and the quick-create artist dialog use the approximate-pin picker, so
// leaving "Show my exact location publicly" unticked saves precision 4 without the opt-in. Here the
// wizard's real saveLocationAction stores such a location, and the Explore map (getSwipeCircles) gives
// an anonymous visitor the city and a grid-snapped pin, not the exact spot or the street. The session
// and the permission check are stubbed; the database is the in-memory fake.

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

const { saveLocationAction } = await import("./actions");
const { getSwipeCircles } = await import("@/lib/data/circle");
const { getCompactProfilePrecision } = await import("@/lib/profile-location-copy");

const SPOT = { lng: 18.07123, lat: 59.33456 };
const circleId = new ObjectId();

describe("circle wizard: unticked location keeps an approximate public pin", () => {
    beforeEach(() => {
        fakeDb.reset({
            Circles: [
                {
                    _id: circleId,
                    did: "did:test:circle",
                    handle: "night-owls",
                    name: "Night Owls",
                    circleType: "circle",
                    publishStatus: "published",
                },
            ],
        });
    });

    test("saved unticked: on the map at the city with a snapped pin, no street", async () => {
        const location = {
            precision: getCompactProfilePrecision("map-approximate", false),
            street: "Hornsgatan",
            city: "Stockholm",
            country: "Sweden",
            lngLat: { ...SPOT },
        };
        const result = await saveLocationAction(location, String(circleId));
        expect(result.success).toBe(true);

        const onMap = (await getSwipeCircles()).find((c) => c.handle === "night-owls")!;
        expect(onMap.location?.city).toBe("Stockholm");
        expect(onMap.location?.street).toBeUndefined();
        const pin = onMap.location?.lngLat;
        expect(pin === undefined).toBe(false);
        expect(pin!.lng === SPOT.lng && pin!.lat === SPOT.lat).toBe(false);

        // The same pin on every load: snapped to the grid, not a fresh random shift.
        const again = (await getSwipeCircles()).find((c) => c.handle === "night-owls")!;
        expect(again.location?.lngLat).toEqual(pin);
    });
});

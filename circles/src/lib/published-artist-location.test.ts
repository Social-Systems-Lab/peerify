// Run: IS_BUILD=true bun test src/lib/published-artist-location.test.ts
// 2026-11-29: while an artist or band profile is published, its map location can be moved but not
// removed (Settings → About, the circle wizard's location save and onboarding's). The refusal says to
// unpublish first. Drafts can still be saved without a location; venues and personal profiles are not
// affected. The session and permission checks are stubbed; the database is the in-memory fake, with
// updateCircle storing what the action hands it (as in act-format-save.test.ts).

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const OWNER = "did:test:owner";
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => OWNER,
    isAuthorized: async () => true,
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realCircle = await import("@/lib/data/circle");
mock.module("@/lib/data/circle", () => ({
    ...realCircle,
    updateCircle: async (update: Record<string, unknown>) => {
        const { _id, ...rest } = update;
        const set = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
        await fakeDb.col("Circles").updateOne({ _id: new ObjectId(String(_id)) }, { $set: set });
        return update;
    },
}));

const { checkPublishedArtistLocation, PUBLISHED_ARTIST_NEEDS_LOCATION_MESSAGE } = await import(
    "./published-artist-location"
);
const { saveLocationAction } = await import("@/components/circle-wizard/actions");
const { saveAbout } = await import("@/app/circles/[handle]/settings/about/actions");
const { savePilotLocationAction } = await import("@/app/onboarding/pilot/actions");

const ID = "bbbbbbbbbbbbbbbbbbbbbbb1";
const PIN = { precision: 4, city: "Stockholm", lngLat: { lng: 18.07, lat: 59.33 } };
const MOVED = { precision: 4, city: "Uppsala", lngLat: { lng: 17.64, lat: 59.86 } };
const band = (extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(ID),
    did: "did:test:band",
    handle: "night-owls",
    name: "Night Owls",
    circleType: "circle",
    createdBy: OWNER,
    publishStatus: "published",
    location: { ...PIN },
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
    ...extra,
});
const stored = () => fakeDb.col("Circles").docs.find((d) => d.handle === "night-owls")!;

describe("checkPublishedArtistLocation", () => {
    test("published artist: removing, or a location without a pin, is refused; moving is fine", () => {
        expect(checkPublishedArtistLocation(band() as any, null)).toBe(PUBLISHED_ARTIST_NEEDS_LOCATION_MESSAGE);
        expect(checkPublishedArtistLocation(band() as any, { precision: 2, city: "Stockholm" })).toBe(
            PUBLISHED_ARTIST_NEEDS_LOCATION_MESSAGE,
        );
        expect(checkPublishedArtistLocation(band() as any, MOVED)).toBeNull();
        expect(checkPublishedArtistLocation(band() as any, undefined)).toBeNull();
    });
    test("no publishStatus counts as published (older circles)", () => {
        const { publishStatus: _p, ...legacy } = band();
        expect(checkPublishedArtistLocation(legacy as any, null)).toBe(PUBLISHED_ARTIST_NEEDS_LOCATION_MESSAGE);
    });
    test("drafts, venues, signup artist circles and plain circles", () => {
        expect(checkPublishedArtistLocation(band({ publishStatus: "draft" }) as any, null)).toBeNull();
        expect(
            checkPublishedArtistLocation(
                band({ metadata: { peerify: { managedIdentity: true, identityType: "venue" } } }) as any,
                null,
            ),
        ).toBeNull();
        expect(
            checkPublishedArtistLocation(
                band({ metadata: { peerify: { autoProvisionedFromSignup: true } } }) as any,
                null,
            ),
        ).toBe(PUBLISHED_ARTIST_NEEDS_LOCATION_MESSAGE);
        expect(checkPublishedArtistLocation(band({ metadata: {} }) as any, null)).toBeNull();
    });
    test("the message says to unpublish first", () => {
        expect(PUBLISHED_ARTIST_NEEDS_LOCATION_MESSAGE).toContain("unpublish it first");
    });
});

describe("Settings → About (saveAbout)", () => {
    const save = (location: unknown) =>
        saveAbout({ _id: ID, name: "Night Owls", handle: "night-owls", location } as any);

    beforeEach(() => fakeDb.reset({ Circles: [band()] }));

    test("published: Clear is refused, the pin stays", async () => {
        const result = await save({ precision: 4 });
        expect(result.success).toBe(false);
        expect(result.message).toContain("unpublish it first");
        expect(stored().location).toEqual(PIN);
    });
    test("published: moving the pin is saved", async () => {
        expect((await save(MOVED)).success).toBe(true);
        expect(stored().location.city).toBe("Uppsala");
    });
    test("published: saving other fields with the form's {} location leaves it alone", async () => {
        expect((await save({})).success).toBe(true);
        expect(stored().location).toEqual(PIN);
    });
    test("draft: Clear removes the location", async () => {
        fakeDb.reset({ Circles: [band({ publishStatus: "draft" })] });
        expect((await save({ precision: 4 })).success).toBe(true);
        expect(stored().location).toBeNull();
    });
});

describe("circle wizard and onboarding saves", () => {
    beforeEach(() => fakeDb.reset({ Circles: [band()] }));

    test("wizard: a pin-less location on a published artist is refused; a moved one is saved", async () => {
        expect((await saveLocationAction({ precision: 2 }, ID)).success).toBe(false);
        expect(stored().location).toEqual(PIN);
        expect((await saveLocationAction(MOVED, ID)).success).toBe(true);
        expect(stored().location.city).toBe("Uppsala");
    });
    test("onboarding: same rule", async () => {
        expect((await savePilotLocationAction(ID, { precision: 2 } as any)).success).toBe(false);
        expect(stored().location).toEqual(PIN);
        expect((await savePilotLocationAction(ID, MOVED as any)).success).toBe(true);
    });
});

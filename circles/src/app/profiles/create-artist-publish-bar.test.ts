// Run: IS_BUILD=true bun test src/app/profiles/create-artist-publish-bar.test.ts
// 2026-11-29: artist profiles made through Create → Artist (managed identities: artist, band, DJ,
// producer) pass the same server-side publish bar as the pilot signup's artist circle: a custom
// picture, About text, a map pin and the creator's Community Guidelines agreement. Both publish
// actions are checked: publishManagedPeerifyIdentityAction (profiles page, draft banner) and
// publishCircleAction (Settings → About). Venues are not gated.
// The session and the permission check are stubbed; the database is the in-memory fake.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const OWNER = "did:test:owner";
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => OWNER,
    isAuthorized: async () => true,
}));

const { publishManagedPeerifyIdentityAction } = await import("./actions");
const { publishCircleAction } = await import("@/app/circles/[handle]/settings/about/actions");
const { requiresArtistPublishBar, PEERIFY_DEFAULT_BAND_AVATAR_URL } = await import("@/lib/peerify/artist-profile");

const agreed = Object.fromEntries(
    ["truth", "constructive", "respect", "privacy", "responsibility"].map((id) => [
        id,
        { accepted: true, acceptedAt: new Date() },
    ]),
);

const artistId = new ObjectId();
// A Create → Artist draft (createPeerifyManagedArtistIdentityAction's shape).
const quickCreateArtist = (extra: Record<string, unknown> = {}) => ({
    _id: artistId,
    did: "did:test:artist",
    handle: "night-owls",
    name: "Night Owls",
    circleType: "circle",
    circleLevel: "profile_child",
    createdBy: OWNER,
    publishStatus: "draft",
    description: "We play loud.",
    picture: { url: PEERIFY_DEFAULT_BAND_AVATAR_URL },
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
    ...extra,
});
const complete = {
    picture: { url: "/storage/night-owls/photo.png" },
    location: { precision: 4, city: "Stockholm", lngLat: { lng: 18.07, lat: 59.33 } },
};
const owner = (extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did: OWNER,
    circleType: "user",
    handle: "owner",
    ...extra,
});

const status = () => fakeDb.col("Circles").docs.find((d) => d.handle === "night-owls")!.publishStatus;
const formData = () => {
    const data = new FormData();
    data.set("circleId", String(artistId));
    return data;
};

describe("requiresArtistPublishBar", () => {
    test("signup artist circles and Create → Artist identities; not venues or plain circles", () => {
        expect(requiresArtistPublishBar({ metadata: { peerify: { autoProvisionedFromSignup: true } } } as any)).toBe(
            true,
        );
        for (const identityType of ["artist", "band", "dj", "producer"]) {
            expect(
                requiresArtistPublishBar({ metadata: { peerify: { managedIdentity: true, identityType } } } as any),
            ).toBe(true);
        }
        expect(
            requiresArtistPublishBar({
                metadata: { peerify: { managedIdentity: true, identityType: "venue" } },
            } as any),
        ).toBe(false);
        expect(requiresArtistPublishBar({ circleType: "circle" } as any)).toBe(false);
    });
});

for (const [label, publish] of [
    ["publishManagedPeerifyIdentityAction", () => publishManagedPeerifyIdentityAction(String(artistId))],
    ["publishCircleAction", () => publishCircleAction(formData())],
] as const) {
    describe(`${label}: a Create → Artist draft`, () => {
        test("default picture, no map pin: refused, stays a draft", async () => {
            fakeDb.reset({ Circles: [owner({ communityGuidelinesAcceptance: agreed }), quickCreateArtist()] });
            const result = await publish();
            expect(result.success).toBe(false);
            expect(result.message).toContain("map location");
            expect(status()).toBe("draft");
        });

        test("everything but the map pin: refused", async () => {
            fakeDb.reset({
                Circles: [
                    owner({ communityGuidelinesAcceptance: agreed }),
                    quickCreateArtist({ picture: complete.picture }),
                ],
            });
            expect((await publish()).success).toBe(false);
            expect(status()).toBe("draft");
        });

        test("map pin but still the default picture: refused", async () => {
            fakeDb.reset({
                Circles: [
                    owner({ communityGuidelinesAcceptance: agreed }),
                    quickCreateArtist({ location: complete.location }),
                ],
            });
            expect((await publish()).success).toBe(false);
            expect(status()).toBe("draft");
        });

        test("creator hasn't agreed to the guidelines: refused", async () => {
            fakeDb.reset({ Circles: [owner(), quickCreateArtist(complete)] });
            expect((await publish()).success).toBe(false);
            expect(status()).toBe("draft");
        });

        test("complete: published", async () => {
            fakeDb.reset({ Circles: [owner({ communityGuidelinesAcceptance: agreed }), quickCreateArtist(complete)] });
            expect((await publish()).success).toBe(true);
            expect(status()).toBe("published");
        });
    });
}

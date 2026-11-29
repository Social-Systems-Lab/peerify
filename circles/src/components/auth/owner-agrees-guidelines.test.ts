// Run: IS_BUILD=true bun test src/components/auth/owner-agrees-guidelines.test.ts
// Accounts a superadmin made (Admin → Users → Create account), 2026-11-29 (F5): the team building the
// profile must not agree to the Community Guidelines for the owner.
// - until the owner claims the account (claimedAt, set at their first email verification), both accept
//   actions refuse and write nothing;
// - so the artist profile can't be published: the publish bar checks its creator's agreement;
// - once claimed, the owner agrees as usual, and publishing opens up;
// - /onboarding/pilot opens on the guidelines for a claimed owner who hasn't agreed yet.
// The database is in-memory fakes and the session is stubbed; the actions and the publish bar are the real code.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
}));

const { acceptCodeOfConductAction, acceptCommunityGuidelineAction } = await import("./actions");
const { isPilotArtistCircleReadyToPublish } = await import("@/lib/data/circle");
const { getPilotGuidelinesMode, getPilotOnboardingInitialStep } = await import("@/lib/verification-readiness");

const OWNER_DID = "did-owner";

const owner = (extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did: OWNER_DID,
    circleType: "user",
    handle: "owls-owner",
    createdByAdminDid: "did-superadmin",
    createdByAdminAt: new Date("2026-11-29T10:00:00Z"),
    ...extra,
});

// An artist circle with everything but the guidelines done.
const artistCircle = {
    _id: new ObjectId(),
    did: "did-artist",
    circleType: "circle",
    handle: "rehearsal-owls",
    createdBy: OWNER_DID,
    publishStatus: "draft",
    picture: { url: "/storage/owls/picture.png" },
    description: "We play loud.",
    location: { precision: 2, city: "Stockholm", lngLat: { lng: 18.07, lat: 59.33 } },
    metadata: { peerify: { autoProvisionedFromSignup: true } },
};

const ownerDoc = () => fakeDb.col("Circles").docs.find((doc) => doc.did === OWNER_DID)!;

describe("Community Guidelines on a superadmin-made account", () => {
    beforeEach(() => {
        sessionDid = OWNER_DID;
    });

    test("not claimed yet: both accept actions refuse and write nothing; publishing stays blocked", async () => {
        fakeDb.reset({ Circles: [owner(), { ...artistCircle }] });

        const all = await acceptCodeOfConductAction();
        expect(all.success).toBe(false);
        expect(all.message).toContain("first time they log in");

        const one = await acceptCommunityGuidelineAction("truth");
        expect(one.success).toBe(false);

        expect(ownerDoc().communityGuidelinesAcceptance).toBeUndefined();
        expect(ownerDoc().communityGuidelinesAcceptedAt).toBeUndefined();
        expect(await isPilotArtistCircleReadyToPublish(artistCircle as any)).toBe(false);
    });

    test("claimed: the owner agrees, and publishing opens up", async () => {
        fakeDb.reset({ Circles: [owner({ claimedAt: new Date() }), { ...artistCircle }] });

        expect(await isPilotArtistCircleReadyToPublish(artistCircle as any)).toBe(false);
        const result = await acceptCodeOfConductAction();
        expect(result.success).toBe(true);
        expect(ownerDoc().communityGuidelinesAcceptedAt instanceof Date).toBe(true);
        expect(await isPilotArtistCircleReadyToPublish(artistCircle as any)).toBe(true);
    });

    test("an ordinary account (not admin-made) agrees as before", async () => {
        const { createdByAdminDid: _a, createdByAdminAt: _b, ...ordinary } = owner();
        fakeDb.reset({ Circles: [ordinary] });
        expect((await acceptCodeOfConductAction()).success).toBe(true);
        expect((await acceptCommunityGuidelineAction("truth")).success).toBe(true);
    });
});

describe("/onboarding/pilot: guidelines mode and first frame", () => {
    const agreed = {
        communityGuidelinesAcceptance: Object.fromEntries(
            ["truth", "constructive", "respect", "privacy", "responsibility"].map((id) => [
                id,
                { accepted: true, acceptedAt: new Date() },
            ]),
        ),
    };
    const profileDone = {
        picture: { url: "/storage/owner/me.png" },
        description: "Hi",
        location: { precision: 2, lngLat: { lng: 18.07, lat: 59.33 } },
    };

    test("not claimed: the team gets the note, and the personal phase counts as done without the guidelines", () => {
        expect(getPilotGuidelinesMode(owner() as any)).toBe("owner-agrees-later");
        expect(getPilotOnboardingInitialStep(owner() as any, true)).toBe("photo");
        expect(getPilotOnboardingInitialStep(owner(profileDone) as any, true)).toBe("artist-solo-band");
    });

    test("claimed, not agreed: the guidelines come first, for fans and artists alike", () => {
        const claimed = owner({ claimedAt: new Date(), ...profileDone });
        expect(getPilotGuidelinesMode(claimed as any)).toBe("owner-agrees-first");
        expect(getPilotOnboardingInitialStep(claimed as any, true)).toBe("guidelines");
        expect(getPilotOnboardingInitialStep(claimed as any, false)).toBe("guidelines");
    });

    test("claimed and agreed, or an ordinary account: unchanged", () => {
        const done = owner({ claimedAt: new Date(), ...profileDone, ...agreed });
        expect(getPilotGuidelinesMode(done as any)).toBe("agree");
        expect(getPilotOnboardingInitialStep(done as any, true)).toBe("artist-solo-band");

        const ordinary = { circleType: "user", ...profileDone };
        expect(getPilotGuidelinesMode(ordinary as any)).toBe("agree");
        expect(getPilotOnboardingInitialStep(ordinary as any, true)).toBe("photo");
        expect(getPilotOnboardingInitialStep({ ...ordinary, ...agreed } as any, true)).toBe("artist-solo-band");
    });
});

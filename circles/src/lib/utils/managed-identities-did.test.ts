// Run: IS_BUILD=true bun test src/lib/utils/managed-identities-did.test.ts
// The profile switcher only offers artist/venue identities that have a did (2026-12-14). On prod an
// old band without a did could be picked as "acting as", the composer showed the band, and the post
// went up as the person behind it. The server now refuses those; the switcher no longer offers them
// until the band has a did (scripts/backfill-managed-identity-dids.ts).

import { describe, expect, test } from "bun:test";
import type { Circle, UserPrivate } from "@/models/models";
import { canActAsCircle, getManagedIdentities } from "./acting-identity";

const band = (id: string, did?: string, groups = ["admins", "members"]) => ({
    circleId: id,
    userGroups: groups,
    circle: {
        _id: id,
        ...(did !== undefined ? { did } : {}),
        name: id,
        metadata: { peerify: { managedIdentity: true, identityType: "band" } },
    },
});
const user = (memberships: unknown[]) => ({ _id: "me", did: "did:test:me", memberships }) as unknown as UserPrivate;

describe("getManagedIdentities", () => {
    test("a band you run with a did: offered", () => {
        expect(getManagedIdentities(user([band("good", "did:test:good")])).map((c) => c._id)).toEqual(["good"]);
    });

    test("a band without a did (or an empty one): not offered", () => {
        expect(getManagedIdentities(user([band("old"), band("blank", "  ")]))).toEqual([]);
    });

    test("as before: not offered when you're not an admin, or it isn't a managed identity", () => {
        const notManaged = { ...band("plain", "did:test:plain"), circle: { _id: "plain", did: "did:test:plain" } };
        expect(getManagedIdentities(user([band("fan", "did:test:fan", ["members"]), notManaged]))).toEqual([]);
    });

    test("canActAsCircle follows it", () => {
        const u = user([band("good", "did:test:good"), band("old")]);
        expect(canActAsCircle(u, { _id: "good" } as Circle)).toBe(true);
        expect(canActAsCircle(u, { _id: "old" } as Circle)).toBe(false);
    });
});

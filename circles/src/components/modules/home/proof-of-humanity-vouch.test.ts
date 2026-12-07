// Run: IS_BUILD=true bun test src/components/modules/home/proof-of-humanity-vouch.test.ts
// Only verified accounts can vouch (reviews, step 2, 2026-12-07). The save action refuses an
// unverified voucher (superadmins included); removing a vouch is always allowed. Existing vouches
// from unverified accounts are kept but don't count: the summary's counts and public list, and
// countVerifiedVouches, only use vouchers who are verified now. In-memory fakes; session stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const sent: string[] = [];
mock.module("@/lib/data/notifications", () => ({
    sendNotifications: async (type: string) => {
        sent.push(type);
    },
}));

const { saveProofOfHumanityVerificationAction, removeProofOfHumanityVerificationAction } = await import(
    "./proof-of-humanity-actions"
);
const { countVerifiedVouches, getHumanityVerificationSummary } = await import("@/lib/data/proof-of-humanity");

const SUBJECT = "did:test:subject";
const VERIFIED = "did:test:verified";
const VERIFIED_2 = "did:test:verified2";
const UNVERIFIED = "did:test:unverified";
const ADMIN = "did:test:admin";

const person = (did: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":")[2],
    name: did.split(":")[2],
    circleType: "user",
    ...extra,
});
const verified = { verificationStatus: "verified", isVerified: true };
const vouch = (verifierDid: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    verifierDid,
    subjectDid: SUBJECT,
    level: "real_person",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...extra,
});

const seed = (vouches: Record<string, unknown>[] = []) => {
    fakeDb.reset({
        Circles: [
            person(SUBJECT, verified),
            person(VERIFIED, verified),
            person(VERIFIED_2, { verificationStatus: "verified" }),
            person(UNVERIFIED, { verificationStatus: "unverified", isVerified: false }),
            // A superadmin whose own profile isn't verified: no exemption.
            person(ADMIN, { isAdmin: true, verificationStatus: "unverified" }),
        ],
        HumanityVerifications: vouches,
    });
};
const unverify = (did: string) => {
    const doc = fakeDb.col("Circles").docs.find((circle: any) => circle.did === did)!;
    doc.verificationStatus = "unverified";
    doc.isVerified = false;
};
const save = () =>
    saveProofOfHumanityVerificationAction({ subjectDid: SUBJECT, level: "real_person", acknowledgedPublic: true });
const activeVouches = () =>
    fakeDb.col("HumanityVerifications").docs.filter((doc: any) => !doc.revokedAt) as { verifierDid: string }[];

beforeEach(() => {
    sent.length = 0;
    seed();
});

describe("who can vouch", () => {
    test("a verified account can vouch, and the subject is told", async () => {
        sessionDid = VERIFIED;
        expect((await save()).success).toBe(true);
        expect(activeVouches().map((doc) => doc.verifierDid)).toEqual([VERIFIED]);
        expect(sent).toEqual(["proof_of_humanity_verified"]);
    });

    test("an unverified account can't, and nothing is stored or sent", async () => {
        sessionDid = UNVERIFIED;
        const result = await save();
        expect(result.success).toBe(false);
        expect(result.message).toContain("Only verified profiles");
        expect(activeVouches()).toHaveLength(0);
        expect(sent).toEqual([]);
    });

    test("an unverified superadmin can't either", async () => {
        sessionDid = ADMIN;
        expect((await save()).success).toBe(false);
        expect(activeVouches()).toHaveLength(0);
    });

    test("an unverified account can still remove an old vouch", async () => {
        seed([vouch(UNVERIFIED)]);
        sessionDid = UNVERIFIED;
        expect((await removeProofOfHumanityVerificationAction(SUBJECT)).success).toBe(true);
        expect(activeVouches()).toHaveLength(0);
    });
});

describe("what counts", () => {
    test("only vouches whose voucher is verified now count; the records stay", async () => {
        seed([vouch(VERIFIED), vouch(VERIFIED_2, { level: "met_in_real_life" }), vouch(UNVERIFIED)]);
        expect(await countVerifiedVouches(SUBJECT)).toBe(2);
        unverify(VERIFIED);
        expect(await countVerifiedVouches(SUBJECT)).toBe(1);
        expect(activeVouches()).toHaveLength(3);
    });

    test("revoked vouches don't count", async () => {
        seed([vouch(VERIFIED, { revokedAt: new Date() }), vouch(VERIFIED_2)]);
        expect(await countVerifiedVouches(SUBJECT)).toBe(1);
    });

    test("the summary counts and lists verified vouchers only", async () => {
        seed([vouch(VERIFIED), vouch(VERIFIED_2, { level: "met_in_real_life" }), vouch(UNVERIFIED)]);
        const summary = await getHumanityVerificationSummary(SUBJECT, undefined);
        expect(summary.totalActiveCount).toBe(2);
        expect(summary.realPersonCount).toBe(1);
        expect(summary.metInRealLifeCount).toBe(1);
        expect(summary.verifications.map((v) => v.verifierDid).sort()).toEqual([VERIFIED, VERIFIED_2].sort());
        expect(summary.canCurrentViewerVerify).toBe(false);
        expect(summary.viewerNeedsVerificationToVouch).toBe(false);
    });

    test("a voucher who loses verification drops out of the summary", async () => {
        seed([vouch(VERIFIED), vouch(VERIFIED_2)]);
        unverify(VERIFIED_2);
        const summary = await getHumanityVerificationSummary(SUBJECT, undefined);
        expect(summary.totalActiveCount).toBe(1);
        expect(summary.verifications.map((v) => v.verifierDid)).toEqual([VERIFIED]);
    });
});

describe("the viewer", () => {
    test("a verified viewer may vouch", async () => {
        const summary = await getHumanityVerificationSummary(SUBJECT, VERIFIED);
        expect(summary.canCurrentViewerVerify).toBe(true);
        expect(summary.viewerNeedsVerificationToVouch).toBe(false);
    });

    test("an unverified viewer may not, and is told why; their own old vouch is shown to them but not counted", async () => {
        seed([vouch(UNVERIFIED)]);
        const summary = await getHumanityVerificationSummary(SUBJECT, UNVERIFIED);
        expect(summary.canCurrentViewerVerify).toBe(false);
        expect(summary.viewerNeedsVerificationToVouch).toBe(true);
        expect(summary.viewerVerification?.verifierDid).toBe(UNVERIFIED);
        expect(summary.totalActiveCount).toBe(0);
        expect(summary.verifications).toHaveLength(0);
    });

    test("on their own profile, nobody is asked to get verified to vouch", async () => {
        const summary = await getHumanityVerificationSummary(SUBJECT, SUBJECT);
        expect(summary.isOwnProfile).toBe(true);
        expect(summary.canCurrentViewerVerify).toBe(false);
        expect(summary.viewerNeedsVerificationToVouch).toBe(false);
    });
});

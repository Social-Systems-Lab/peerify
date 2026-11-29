// Run: IS_BUILD=true bun test src/lib/data/publish-email-gate.test.ts
// 2026-11-29: publishing any profile (artist, band, venue or other circle) needs its creator's email
// confirmed, checked on the server in every path that makes a circle public:
// - the Publish profile button (publishManagedPeerifyIdentityAction);
// - Settings → About Publish (publishCircleAction; republish shares updateCirclePublishStatus);
// - Submit for verification, refused before a request is created or admins are notified;
// - a superadmin approving a request that was submitted before this check existed.
// Only an explicit isEmailVerified: false is refused; accounts from before email verification (no
// field) keep publishing. The session and permission check are stubbed; the database is in-memory.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";
import { createFakeCollection, type FakeCollection } from "@/lib/testing/fake-collection";

const fakeDb = createFakeDb();
let verifications: FakeCollection = createFakeCollection();
mock.module("@/lib/data/db", () => ({
    ...fakeDb.module,
    db: { collection: (name: string) => (name === "verifications" ? verifications : createFakeCollection()) },
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));

const OWNER = "did:test:owner";
let sessionDid = OWNER;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
    isAuthorized: async () => true,
}));

const {
    checkCreatorEmailBeforePublishing,
    CONFIRM_EMAIL_BEFORE_PUBLISHING_MESSAGE,
    CREATOR_MUST_CONFIRM_EMAIL_MESSAGE,
} = await import("./publish-email-gate");
const { publishManagedPeerifyIdentityAction } = await import("@/app/profiles/actions");
const { publishCircleAction, submitCircleForVerificationAction } = await import(
    "@/app/circles/[handle]/settings/about/actions"
);
const { approveVerificationRequest } = await import("./verification-workflow");

const agreed = Object.fromEntries(
    ["truth", "constructive", "respect", "privacy", "responsibility"].map((id) => [
        id,
        { accepted: true, acceptedAt: new Date() },
    ]),
);
const owner = (isEmailVerified?: boolean) => ({
    _id: new ObjectId(),
    did: OWNER,
    circleType: "user",
    handle: "owner",
    communityGuidelinesAcceptance: agreed,
    ...(isEmailVerified === undefined ? {} : { isEmailVerified }),
});

const ID = "ccccccccccccccccccccccc1";
// A complete Create → Artist draft, so the completion check passes and only the email decides.
const artistDraft = () => ({
    _id: new ObjectId(ID),
    did: "did:test:band",
    handle: "night-owls",
    name: "Night Owls",
    circleType: "circle",
    circleLevel: "profile_child",
    createdBy: OWNER,
    publishStatus: "draft",
    description: "We play loud.",
    picture: { url: "/storage/night-owls/photo.png" },
    location: { precision: 4, city: "Stockholm", lngLat: { lng: 18.07, lat: 59.33 } },
    metadata: { peerify: { managedIdentity: true, identityType: "band" } },
});
// A top-level circle (verification flow), deliberately not complete.
const topLevelDraft = () => ({
    _id: new ObjectId(ID),
    did: "did:test:circle",
    handle: "night-owls",
    name: "Night Owls",
    circleType: "circle",
    circleLevel: "top_level",
    createdBy: OWNER,
    publishStatus: "draft",
});
const status = () => fakeDb.col("Circles").docs.find((d) => d.handle === "night-owls")!.publishStatus;
const form = () => {
    const data = new FormData();
    data.set("circleId", ID);
    return data;
};

beforeEach(() => {
    sessionDid = OWNER;
    verifications = createFakeCollection();
});

describe("checkCreatorEmailBeforePublishing", () => {
    test("unconfirmed creator publishing: told to confirm; someone else publishing: told the creator must", async () => {
        fakeDb.reset({ Circles: [owner(false)] });
        expect(await checkCreatorEmailBeforePublishing({ createdBy: OWNER }, OWNER)).toBe(
            CONFIRM_EMAIL_BEFORE_PUBLISHING_MESSAGE,
        );
        expect(await checkCreatorEmailBeforePublishing({ createdBy: OWNER }, "did:test:co-admin")).toBe(
            CREATOR_MUST_CONFIRM_EMAIL_MESSAGE,
        );
    });
    test("confirmed, or an account from before email verification: fine", async () => {
        fakeDb.reset({ Circles: [owner(true)] });
        expect(await checkCreatorEmailBeforePublishing({ createdBy: OWNER }, OWNER)).toBeNull();
        fakeDb.reset({ Circles: [owner()] });
        expect(await checkCreatorEmailBeforePublishing({ createdBy: OWNER }, OWNER)).toBeNull();
    });
    test("no createdBy: the person publishing is checked", async () => {
        fakeDb.reset({ Circles: [owner(false)] });
        expect(await checkCreatorEmailBeforePublishing({}, OWNER)).toBe(CONFIRM_EMAIL_BEFORE_PUBLISHING_MESSAGE);
    });
    test("the message says to confirm the email first", () => {
        expect(CONFIRM_EMAIL_BEFORE_PUBLISHING_MESSAGE.startsWith("Confirm your email address before publishing")).toBe(
            true,
        );
    });
});

for (const [label, publish] of [
    ["Publish profile button", () => publishManagedPeerifyIdentityAction(ID)],
    ["Settings → About Publish", () => publishCircleAction(form())],
] as const) {
    describe(label, () => {
        test("complete profile, creator's email unconfirmed: refused, stays a draft", async () => {
            fakeDb.reset({ Circles: [owner(false), artistDraft()] });
            const result = await publish();
            expect(result.success).toBe(false);
            expect(result.message).toBe(CONFIRM_EMAIL_BEFORE_PUBLISHING_MESSAGE);
            expect(status()).toBe("draft");
        });
        test("confirmed: published", async () => {
            fakeDb.reset({ Circles: [owner(true), artistDraft()] });
            expect((await publish()).success).toBe(true);
            expect(status()).toBe("published");
        });
    });
}

describe("Submit for verification", () => {
    test("unconfirmed: refused before any request is created", async () => {
        fakeDb.reset({ Circles: [owner(false), topLevelDraft()] });
        const result = await submitCircleForVerificationAction(form());
        expect(result.success).toBe(false);
        expect(result.message).toBe(CONFIRM_EMAIL_BEFORE_PUBLISHING_MESSAGE);
        expect(verifications.docs).toHaveLength(0);
        expect(status()).toBe("draft");
    });
    test("confirmed: gets past the email check (refused here only because the circle isn't complete)", async () => {
        fakeDb.reset({ Circles: [owner(true), topLevelDraft()] });
        const result = await submitCircleForVerificationAction(form());
        expect(result.message === CONFIRM_EMAIL_BEFORE_PUBLISHING_MESSAGE).toBe(false);
        expect(verifications.docs).toHaveLength(0);
    });
});

describe("a superadmin approving an older request", () => {
    test("creator still unconfirmed: the approval is refused and the circle stays unpublished", async () => {
        const requestId = new ObjectId();
        fakeDb.reset({
            Circles: [
                owner(false),
                { _id: new ObjectId(), did: "did:test:admin", circleType: "user", handle: "boss", isAdmin: true },
                { ...topLevelDraft(), publishStatus: "pending_verification" },
            ],
        });
        verifications = createFakeCollection([
            {
                _id: requestId,
                userDid: OWNER,
                requestType: "independent_circle",
                targetCircleId: ID,
                status: "pending",
            },
        ]);
        let error = "";
        try {
            await approveVerificationRequest({ requestId: String(requestId), adminDid: "did:test:admin" });
        } catch (e) {
            error = e instanceof Error ? e.message : String(e);
        }
        expect(error).toBe(CREATOR_MUST_CONFIRM_EMAIL_MESSAGE);
        expect(status()).toBe("pending_verification");
    });
});

// Run: IS_BUILD=true bun test src/app/artist-contact-email.test.tsx
// Public contact email for artist profiles (Tim, 2026-12-06):
// - the address check, and Settings › About (saveAbout) storing it, refusing a bad one and removing
//   an empty one; onboarding keeps it; it's never filled from the login email;
// - the Settings card with the note, empty by default, with the error on a bad stored value;
// - the profile shows an "Email" button, never the address, even to the owner;
// - revealArtistContactEmailAction: the address for a published artist only, rate limited per IP
//   (X-Real-IP, never X-Forwarded-For) with 20 free reveals, every call counted; refused without
//   X-Real-IP rather than putting everyone in one bucket.
// The database is in-memory fakes; session, permissions, headers and the limiter are stubbed (the
// limiter's real schedule is tested in lib/data/rate-limit.test.ts).

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { renderToStaticMarkup } from "react-dom/server";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const OWNER = "did:test:owner";
const OWNER_LOGIN_EMAIL = "owner-login@example.test";
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => OWNER,
    isAuthorized: async (did: string | undefined) => did === OWNER,
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    useRouter: () => ({ push: () => undefined, refresh: () => undefined, replace: () => undefined }),
    usePathname: () => "/circles/the-band/settings/about",
    useSearchParams: () => new URLSearchParams(),
}));
let realIp: string | null = "203.0.113.7";
mock.module("next/headers", () => ({
    headers: async () => {
        const h = new Headers({ "x-forwarded-for": "198.51.100.66" });
        if (realIp) h.set("x-real-ip", realIp);
        return h;
    },
}));
// Each reveal counts; a key is refused once it has as many as the free count the action passed to
// recordFailure (the real limiter delays instead; its schedule is tested in rate-limit.test.ts).
const counts = new Map<string, number>();
const freeFor = new Map<string, number>();
const keysChecked: string[] = [];
mock.module("@/lib/data/rate-limit", () => ({
    rateLimitKey: (scope: string, value: string) => `${scope}:${value}`,
    checkFailureDelay: async (key: string) => {
        keysChecked.push(key);
        const free = freeFor.get(key) ?? 5;
        return (counts.get(key) ?? 0) >= free ? { allowed: false, retryAfterSeconds: 30 } : { allowed: true };
    },
    recordFailure: async (key: string, _now?: Date, options: { freeAttempts?: number } = {}) => {
        freeFor.set(key, options.freeAttempts ?? 5);
        counts.set(key, (counts.get(key) ?? 0) + 1);
        return { failures: counts.get(key) };
    },
}));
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

const {
    checkPublicContactEmail,
    PUBLIC_CONTACT_EMAIL_ERROR,
    PUBLIC_CONTACT_EMAIL_NOTE,
    REVEAL_CONTACT_EMAIL_FREE,
    REVEAL_CONTACT_EMAIL_NONE,
    REVEAL_CONTACT_EMAIL_TOO_MANY,
    REVEAL_CONTACT_EMAIL_UNAVAILABLE,
} = await import("@/lib/peerify/artist-contact-email");
const { saveAbout } = await import("./circles/[handle]/settings/about/actions");
const { saveArtistActFormatAction } = await import("./onboarding/pilot/actions");
const { normalizePeerifyArtistProfile } = await import("@/lib/peerify/artist-profile");
const { revealArtistContactEmailAction } = await import("@/components/modules/home/artist-contact-email-actions");
const { AboutSettingsForm } = await import("@/components/forms/circle-settings/about-settings-form");
const { default: AboutPage } = await import("@/components/modules/home/AboutPage");
const { toPublicCircle } = await import("@/lib/utils/public-circle");

const EMAIL = "booking@canary-band.example";
const BAND_ID = "64fd00000000000000000001";
const managed = (id: string, handle: string, identityType: string, extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(id),
    did: `did:test:${handle}`,
    handle,
    name: handle,
    circleType: "circle",
    publishStatus: "published",
    createdBy: OWNER,
    metadata: {
        peerify: { managedIdentity: true, identityType, artistProfile: { musicLinks: {}, publicContactEmail: EMAIL } },
    },
    ...extra,
});
const DRAFT_ID = "64fd00000000000000000002";
const VENUE_ID = "64fd00000000000000000003";
const PERSON_ID = "64fd00000000000000000004";
const NONE_ID = "64fd00000000000000000005";

const seed = () => {
    fakeDb.reset({
        Circles: [
            managed(BAND_ID, "the-band", "band"),
            managed(DRAFT_ID, "draft-band", "band", { publishStatus: "draft" }),
            managed(VENUE_ID, "a-venue", "venue"),
            {
                _id: new ObjectId(PERSON_ID),
                did: OWNER,
                handle: "owner",
                circleType: "user",
                email: OWNER_LOGIN_EMAIL,
                metadata: { peerify: { artistProfile: { publicContactEmail: EMAIL } } },
            },
            {
                ...managed(NONE_ID, "no-email", "artist"),
                metadata: {
                    peerify: { managedIdentity: true, identityType: "artist", artistProfile: { musicLinks: {} } },
                },
            },
        ],
    });
};
const stored = async (id = BAND_ID) => (await fakeDb.col("Circles").findOne({ _id: new ObjectId(id) })) as any;
const plain = (circle: unknown) => JSON.parse(JSON.stringify(circle));

beforeEach(() => {
    seed();
    counts.clear();
    freeFor.clear();
    keysChecked.length = 0;
    realIp = "203.0.113.7";
});

describe("checkPublicContactEmail", () => {
    test("accepts an address, trimmed; empty means none", () => {
        expect(checkPublicContactEmail("  booking@band.example ")).toEqual({ ok: true, email: "booking@band.example" });
        for (const value of ["", "  ", undefined, null]) {
            expect(checkPublicContactEmail(value)).toEqual({ ok: true, email: "" });
        }
    });

    test("refuses what isn't an address, or would break a mailto: link", () => {
        for (const value of [
            "booking",
            "booking@",
            "@band.example",
            "two words@band.example",
            "a@b.example?subject=x",
            "a@b.example&cc=x@y.example",
            "<a@b.example>",
            "mailto:a@b.example",
            `${"a".repeat(250)}@b.example`,
        ]) {
            expect(checkPublicContactEmail(value)).toEqual({ ok: false, error: PUBLIC_CONTACT_EMAIL_ERROR });
        }
    });
});

describe("saving it", () => {
    const save = (artistProfile: Record<string, unknown>) =>
        saveAbout({
            _id: BAND_ID,
            name: "the-band",
            handle: "the-band",
            peerifyArtistProfile: normalizePeerifyArtistProfile(artistProfile),
        } as any);

    test("stored trimmed", async () => {
        expect((await save({ publicContactEmail: "  new@band.example " })).success).toBe(true);
        expect((await stored()).metadata.peerify.artistProfile.publicContactEmail).toBe("new@band.example");
    });

    test("an empty value removes it", async () => {
        expect((await save({ publicContactEmail: "" })).success).toBe(true);
        expect("publicContactEmail" in (await stored()).metadata.peerify.artistProfile).toBe(false);
    });

    test("a bad value is refused and nothing changes", async () => {
        const result = await save({ publicContactEmail: "not an address" });
        expect(result.success).toBe(false);
        expect(result.message).toBe(`Public contact email: ${PUBLIC_CONTACT_EMAIL_ERROR}`);
        expect((await stored()).metadata.peerify.artistProfile.publicContactEmail).toBe(EMAIL);
    });

    test("onboarding's format step keeps it", async () => {
        expect((await saveArtistActFormatAction(BAND_ID, "band" as any)).success).toBe(true);
        expect((await stored()).metadata.peerify.artistProfile.publicContactEmail).toBe(EMAIL);
    });
});

describe("the Settings card", () => {
    const render = (circle: unknown) => renderToStaticMarkup(<AboutSettingsForm circle={plain(circle)} />);

    test("the field and the note; empty by default, never the login email", async () => {
        const band = await stored(NONE_ID);
        const html = render(band);
        expect(html).toContain("Public contact email");
        // The wording Tim approved on 2026-12-07, word for word.
        expect(PUBLIC_CONTACT_EMAIL_NOTE).toBe(
            "Anyone, including people who aren't logged in, can see this address. It can be the same as the email you log in with, but a separate one (for bookings, say) keeps your login address private. Leave it empty if you don't want to share one.",
        );
        expect(html).toContain(PUBLIC_CONTACT_EMAIL_NOTE.replaceAll("'", "&#x27;"));
        expect(html).not.toContain(OWNER_LOGIN_EMAIL);
        expect(html).not.toContain(PUBLIC_CONTACT_EMAIL_ERROR);
    });

    test("the stored address in the field; a bad stored one shows the error", async () => {
        expect(render(await stored())).toContain(`value="${EMAIL}"`);
        const bad = await stored();
        bad.metadata.peerify.artistProfile.publicContactEmail = "not an address";
        expect(render(bad)).toContain(PUBLIC_CONTACT_EMAIL_ERROR);
    });

    test("not on a venue's or a personal profile's Settings", async () => {
        for (const id of [VENUE_ID, PERSON_ID]) {
            expect(render(await stored(id))).not.toContain("Public contact email");
        }
    });
});

describe("the profile", () => {
    const render = (circle: unknown) => renderToStaticMarkup(<AboutPage circle={plain(circle)} />);

    test("an Email button, never the address: for others (public copy) and for the owner (stored copy)", async () => {
        const band = await stored();
        const publicCopy = toPublicCircle(band, {
            viewerDid: undefined,
            viewerIsPlatformAdmin: false,
            viewerCanManage: false,
        });
        for (const circle of [publicCopy, band]) {
            const html = render(circle);
            expect(html).toContain(">Email<");
            expect(html).not.toContain(EMAIL);
            expect(html).not.toContain("mailto:");
        }
    });

    test("no button for a draft, a profile without an address, or a venue", async () => {
        for (const id of [DRAFT_ID, NONE_ID, VENUE_ID]) {
            expect(render(await stored(id))).not.toContain(">Email<");
        }
    });
});

describe("revealArtistContactEmailAction", () => {
    test("a published artist profile: the address", async () => {
        expect(await revealArtistContactEmailAction(BAND_ID)).toEqual({ email: EMAIL });
    });

    test("a draft, a venue, a personal profile, none stored, unknown or malformed ids: no address", async () => {
        for (const id of [DRAFT_ID, VENUE_ID, PERSON_ID, NONE_ID, "64fd00000000000000000099", "nope", "", {} as any]) {
            counts.clear(); // each case on its own, under the limit
            expect(await revealArtistContactEmailAction(id)).toEqual({ error: REVEAL_CONTACT_EMAIL_NONE });
        }
    });

    test("20 free reveals per IP, not the login's 5", () => {
        expect(REVEAL_CONTACT_EMAIL_FREE).toBe(20);
    });

    test("rate limited per X-Real-IP, every call counted, X-Forwarded-For ignored", async () => {
        for (let i = 0; i < REVEAL_CONTACT_EMAIL_FREE - 1; i++) await revealArtistContactEmailAction(NONE_ID);
        expect(await revealArtistContactEmailAction(BAND_ID)).toEqual({ email: EMAIL });
        expect(await revealArtistContactEmailAction(BAND_ID)).toEqual({ error: REVEAL_CONTACT_EMAIL_TOO_MANY });
        expect(new Set(keysChecked)).toEqual(new Set(["artist-contact-email:ip:203.0.113.7"]));
        realIp = "203.0.113.8";
        expect(await revealArtistContactEmailAction(BAND_ID)).toEqual({ email: EMAIL });
    });

    test("without X-Real-IP: refused, nothing counted, no shared bucket", async () => {
        for (const missing of [null, "", "   "]) {
            realIp = missing;
            for (let i = 0; i < 3; i++) {
                expect(await revealArtistContactEmailAction(BAND_ID)).toEqual({
                    error: REVEAL_CONTACT_EMAIL_UNAVAILABLE,
                });
            }
        }
        expect(keysChecked).toEqual([]);
        expect(counts.size).toBe(0);
        // A real client's reveals are unaffected.
        realIp = "203.0.113.9";
        expect(await revealArtistContactEmailAction(BAND_ID)).toEqual({ email: EMAIL });
    });
});

import { z } from "zod";
import type { Circle } from "@/models/models";
import { PEERIFY_ARTIST_IDENTITY_TYPES } from "@/lib/peerify/artist-profile";

// Public contact email for artist profiles (Tim, 2026-12-06): metadata.peerify.artistProfile
// .publicContactEmail. Optional and empty by default. Only the artist's Settings writes it; nothing
// fills it from, compares it to or links it to the login email.
// - Anyone, logged out included, can get it, but only by clicking "Email" on a published artist
//   profile: revealArtistContactEmailAction (rate limited) returns it, never the page.
// - It never leaves the server otherwise: it isn't on the public artist profile allowlist
//   (lib/utils/public-circle.ts), which gives others only hasPublicContactEmail, so the button can
//   show. Owners, the circle's managers and platform admins get the stored circle, as for everything.

export const PUBLIC_CONTACT_EMAIL_MAX_LENGTH = 254;

export const PUBLIC_CONTACT_EMAIL_NOTE =
    "Anyone, including people who aren't logged in, can see this address. It can be the same as the email you log in with, but a separate one (for bookings, say) keeps your login address private. Leave it empty if you don't want to share one.";

// Free reveals per IP before the growing delay starts (Tim, 2026-12-06: 20, so a venue's Wi-Fi or a
// mobile network's shared address isn't held up; login and password reset keep their own 5).
export const REVEAL_CONTACT_EMAIL_FREE = 20;

// What revealArtistContactEmailAction answers instead of an address.
export const REVEAL_CONTACT_EMAIL_TOO_MANY = "Too many requests. Please try again in a few minutes.";
export const REVEAL_CONTACT_EMAIL_NONE = "This profile has no contact email.";
// No X-Real-IP: the request didn't come through our nginx, so there's no client to count.
export const REVEAL_CONTACT_EMAIL_UNAVAILABLE = "Couldn't get the email address. Please try again later.";

export const PUBLIC_CONTACT_EMAIL_ERROR = "Enter an email address, like booking@yourband.com, or leave it empty.";

const emailSchema = z.string().email().max(PUBLIC_CONTACT_EMAIL_MAX_LENGTH);

export type PublicContactEmailCheck = { ok: true; email: string } | { ok: false; error: string };

// An empty value is fine (no address). zod's email check refuses spaces, "?", "&", "<" and the like,
// so a valid address can go into a mailto: link as is.
export const checkPublicContactEmail = (value: unknown): PublicContactEmailCheck => {
    const trimmed = typeof value === "string" ? value.trim() : "";
    if (!trimmed) return { ok: true, email: "" };
    return emailSchema.safeParse(trimmed).success
        ? { ok: true, email: trimmed }
        : { ok: false, error: PUBLIC_CONTACT_EMAIL_ERROR };
};

type ProfileShape = Pick<Partial<Circle>, "circleType" | "metadata" | "publishStatus">;

const rawArtistProfile = (circle: ProfileShape | null | undefined): Record<string, unknown> | undefined => {
    const peerify = (circle?.metadata as { peerify?: unknown } | undefined)?.peerify as
        | { artistProfile?: unknown; managedIdentity?: unknown; identityType?: unknown }
        | undefined;
    const profile = peerify?.artistProfile;
    return profile && typeof profile === "object" && !Array.isArray(profile)
        ? (profile as Record<string, unknown>)
        : undefined;
};

// Managed artist identities only (artist, band, DJ, producer), published (unset counts as published,
// as elsewhere). Not venues, not personal profiles, not drafts.
export const canShowPublicContactEmail = (circle: ProfileShape | null | undefined): boolean => {
    if (!circle || circle.circleType === "user") return false;
    const peerify = (circle.metadata as { peerify?: { managedIdentity?: unknown; identityType?: unknown } })?.peerify;
    return (
        peerify?.managedIdentity === true &&
        (PEERIFY_ARTIST_IDENTITY_TYPES as readonly string[]).includes(String(peerify.identityType ?? "")) &&
        (circle.publishStatus ?? "published") === "published"
    );
};

// The stored address, if it's valid (server side, or the owner's own copy).
export const getStoredPublicContactEmail = (circle: ProfileShape | null | undefined): string => {
    const check = checkPublicContactEmail(rawArtistProfile(circle)?.publicContactEmail);
    return check.ok ? check.email : "";
};

// Whether the profile shows the "Email" button: from the stored address (owner, managers) or from the
// flag the public copy carries instead of it.
export const hasPublicContactEmail = (circle: ProfileShape | null | undefined): boolean =>
    canShowPublicContactEmail(circle) &&
    (rawArtistProfile(circle)?.hasPublicContactEmail === true || getStoredPublicContactEmail(circle) !== "");

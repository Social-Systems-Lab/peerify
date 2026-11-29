import crypto from "crypto";
import { createCircle, getCircleByHandle } from "@/lib/data/circle";
import { addMember } from "@/lib/data/member";
import { generateSlug } from "@/lib/utils";
import { generateLocalDidAndPublicKey } from "@/lib/auth/local-identity";
import { getDefaultModules } from "@/lib/data/constants";
import {
    PEERIFY_DEFAULT_ARTIST_AVATAR_URL,
    normalizePeerifyArtistProfile,
    type PeerifyArtistIdentityType,
} from "@/lib/peerify/artist-profile";

// Shared by the public signup (src/components/forms/signup/actions.ts) and the superadmin
// "Create account" action (src/lib/data/admin-create-account.ts), so both make accounts the same way.

// The handle clean-up the signup form's handle goes through: lowercase, a-z0-9 and "-" only.
export const normalizeSignupHandle = (value: unknown): string =>
    String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s_-]+/g, "")
        .replace(/[\s_]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-+|-+$/g, "");

// Derives a unique, valid circle handle from a free-text artist/band name, matching
// the same handle rules the CircleWizard's managed-identity creation enforces
// (lowercase, a-z0-9-, 3-20 chars) — falls back to "artist"/a random suffix if the
// name sanitizes down to nothing usable.
export const generateUniqueArtistHandle = async (baseName: string): Promise<string> => {
    let base = generateSlug(baseName)
        .replace(/_/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 20)
        .replace(/-+$/g, "");
    if (base.length < 3 || !/^[a-z0-9-]+$/.test(base)) {
        base = "artist";
    }

    let candidate = base;
    for (let suffix = 2; suffix <= 50; suffix++) {
        if (!(await getCircleByHandle(candidate))) {
            return candidate;
        }
        const suffixStr = `-${suffix}`;
        candidate = `${base.slice(0, Math.max(1, 20 - suffixStr.length))}${suffixStr}`;
    }
    // Exhausted the readable suffix range (extremely unlikely) — fall back to a random one.
    return `artist-${crypto.randomBytes(3).toString("hex")}`;
};

// Auto-provisions a public, top-level artist circle alongside the personal circle,
// when the pilot signup role was "Artist / Band". Independent of the
// personal circle (no parentCircleId — the artist profile is meant to be primary, the
// personal circle the auto-generated afterthought). Reuses the same createCircle() +
// addMember() path the CircleWizard "Create" button uses, rather than extending
// createUserAccount/createNewUser. Starts as publishStatus "draft"; see
// isPilotArtistCircleReadyToPublish in src/lib/data/circle.ts for the readiness bar
// (picture + About text + map location + Community Guidelines) that gates the manual
// "Publish circle" button once all of it is complete.
export const createPilotArtistCircle = async (
    userDid: string,
    bandOrVenueName: string,
    identityType: Extract<PeerifyArtistIdentityType, "artist" | "band"> = "artist",
): Promise<void> => {
    const handle = await generateUniqueArtistHandle(bandOrVenueName);
    const { did } = generateLocalDidAndPublicKey();

    const artistCircle = await createCircle(
        {
            name: bandOrVenueName,
            handle,
            did,
            isPublic: true,
            description: "",
            content: "",
            mission: "",
            circleType: "circle",
            circleLevel: "top_level",
            createdBy: userDid,
            publishStatus: "draft",
            enabledModules: Array.from(
                new Set([...getDefaultModules("circle").filter((module) => module !== "discussions"), "music"]),
            ),
            picture: { url: PEERIFY_DEFAULT_ARTIST_AVATAR_URL },
            causes: [],
            skills: [],
            metadata: {
                peerify: {
                    managedIdentity: true,
                    identityType,
                    autoProvisionedFromSignup: true,
                    artistProfile: normalizePeerifyArtistProfile({}),
                },
            },
        },
        userDid,
    );

    await addMember(userDid, artistCircle._id!, ["admins", "moderators", "members"]);
};

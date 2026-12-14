// acting-identity.ts - server-side resolution of "which persona is this account acting as"
//
// Mirrors src/lib/utils/acting-identity.ts's client-side derivation (the profile
// switcher's own "Current" logic: your own personal profile, or one of your
// admin-managed artist/venue identities) but never trusts the client's claim —
// independently re-verifies membership + managed-identity status before honoring it.
import { Circle } from "@/models/models";
import { getCircleById, getCircleByDid } from "./circle";
import { getMember } from "./member";
import { isPeerifyManagedIdentity } from "@/lib/peerify/artist-profile";

export type ActingAuthor = { ok: true; authorDid: string; actingCircle?: Circle } | { ok: false; message: string };

// Shown when an account asks to act as a circle it can't act as. Never falls back to the
// account's own identity (2026-12-14): on prod a band without a did posted in its Community
// as the person behind it, revealing who runs the band.
const NOTHING_SENT = "Nothing was sent under your own name.";
export const actingRefusal = (reason: "missing" | "not-admin" | "not-ready", circleName?: string): string => {
    const name = circleName?.trim() || "that profile";
    if (reason === "missing") return `That profile no longer exists. ${NOTHING_SENT}`;
    if (reason === "not-admin") return `You're not an admin of ${name}, so you can't act as it. ${NOTHING_SENT}`;
    return `${name} isn't set up for posting as it yet. Please contact Peerify support. ${NOTHING_SENT}`;
};

// postAsCircleId is the identity the composer shows: omitted or your own circle means you;
// any other circle must be a managed identity (with a did) you administer, or it's refused.
export const resolveActingAuthor = async (userDid: string, postAsCircleId?: string): Promise<ActingAuthor> => {
    if (!postAsCircleId) {
        return { ok: true, authorDid: userDid };
    }

    const actingCircle = await getCircleById(postAsCircleId);
    if (!actingCircle) {
        console.warn(`resolveActingAuthor: refused, circle ${postAsCircleId} not found`);
        return { ok: false, message: actingRefusal("missing") };
    }

    // Acting "as yourself" — your own personal circle's did is your own did.
    if (actingCircle.did && actingCircle.did === userDid) {
        return { ok: true, authorDid: userDid, actingCircle };
    }

    // Acting as a managed identity — only valid if you administer it.
    const membership = await getMember(userDid, postAsCircleId);
    const isAdmin = membership?.userGroups?.includes("admins") ?? false;
    if (!isAdmin) {
        console.warn(`resolveActingAuthor: refused, not an admin of circle ${postAsCircleId}`);
        return { ok: false, message: actingRefusal("not-admin", actingCircle.name) };
    }
    if (!isPeerifyManagedIdentity(actingCircle) || !actingCircle.did) {
        console.warn(
            `resolveActingAuthor: refused, circle ${postAsCircleId} ${actingCircle.did ? "isn't a managed identity" : "has no did"}`,
        );
        return { ok: false, message: actingRefusal("not-ready", actingCircle.name) };
    }
    return { ok: true, authorDid: actingCircle.did, actingCircle };
};

// Reverse of resolveActingAuthor's admin check: given content already attributed to
// authorDid, does userDid have the same standing to act on it (edit/etc.) as it did to
// create it — either by being that author directly, or by administering the
// managed-identity circle that authorDid belongs to.
export const canActAsAuthor = async (userDid: string, authorDid: string): Promise<boolean> => {
    if (userDid === authorDid) {
        return true;
    }

    const authorCircle = await getCircleByDid(authorDid);
    if (!authorCircle || !authorCircle._id || !isPeerifyManagedIdentity(authorCircle)) {
        return false;
    }

    const membership = await getMember(userDid, authorCircle._id);
    return membership?.userGroups?.includes("admins") ?? false;
};

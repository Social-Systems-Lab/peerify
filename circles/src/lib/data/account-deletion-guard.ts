import { getSoleAdminCircles } from "@/lib/data/member";
import { planAccountErasure } from "@/lib/data/account-erasure";

// Circles this account is the only admin of, which block deleting it. A personal profile's own artist
// circles (auto-created at signup, no other members) are erased with the account (account-erasure.ts),
// so being their only admin doesn't block. Used by self-service deletion and the admin Users tab.
export const getBlockingSoleAdminCircles = async (circle: { _id?: unknown; did?: string; circleType?: string }) => {
    if (!circle.did) return [];
    const soleAdminCircles = await getSoleAdminCircles(circle.did, String(circle._id));
    if (circle.circleType !== "user" || soleAdminCircles.length === 0) return soleAdminCircles;
    const { ownCircleIds } = await planAccountErasure(circle.did);
    return soleAdminCircles.filter((c) => !ownCircleIds.includes(String(c._id)));
};

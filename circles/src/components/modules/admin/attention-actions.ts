"use server";

// The count on the Admin icon (2026-12-09). Superadmins only (isAdmin); anyone else gets null.

import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getUserPrivate } from "@/lib/data/user";
import { getAdminAttention, type AdminAttention } from "@/lib/data/admin-attention";

export async function getAdminAttentionAction(): Promise<AdminAttention | null> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) return null;
    const user = await getUserPrivate(userDid).catch(() => null);
    if (user?.isAdmin !== true) return null;
    return await getAdminAttention();
}

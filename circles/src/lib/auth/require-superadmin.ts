import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getUserPrivate } from "@/lib/data/user";

// Server-side superadmin gate: the logged-in user must have isAdmin === true (the admin tab's
// "Super admins" toggle). Throws "Unauthorized" otherwise. Call it first in an admin server action,
// before reading input or the database: hiding a form on /admin doesn't stop a direct call.
export const requireSuperAdmin = async (): Promise<string> => {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        throw new Error("Unauthorized");
    }
    const user = await getUserPrivate(userDid);
    if (user?.isAdmin !== true) {
        throw new Error("Unauthorized");
    }
    return userDid;
};

import type { Circle } from "@/models/models";
import { PEERIFY_DEFAULT_PROFILE_AVATAR_URL } from "@/lib/peerify/artist-profile";

// Someone whose account no longer exists: shown as "Deleted account" with the neutral avatar, never as
// their raw account id or a chat's internal "dm-<id>-<id>" name (backlog item 26, Tim 2026-12-12).
export const DELETED_ACCOUNT_NAME = "Deleted account";
export const DELETED_ACCOUNT_CHAT_NOTICE = "This account has been deleted.";
export const DELETED_ACCOUNT_ID = "deleted-account";

export const deletedAccountAuthor = (): Circle =>
    ({
        _id: DELETED_ACCOUNT_ID,
        name: DELETED_ACCOUNT_NAME,
        picture: { url: PEERIFY_DEFAULT_PROFILE_AVATAR_URL },
        circleType: "user",
    }) as Circle;

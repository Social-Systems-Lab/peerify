import type { Circle } from "@/models/models";
import { Circles } from "@/lib/data/db";

// Publishing a profile (artist, band, venue or any other circle) needs its creator's email address
// confirmed (2026-11-29), checked on the server in every path that makes a circle public: Publish
// (Settings → About and the Publish profile button), republishing a draft, submitting for
// verification, and a superadmin approving that request. A bot that signs up with a stranger's
// address can't put a profile in public view.
// The creator is circle.createdBy; a circle without one is checked against the person publishing.
// Only an explicit isEmailVerified: false is refused: accounts from before email verification have no
// field and keep publishing, as they keep their digests (actionable-email-digests.ts, option b).

export const CONFIRM_EMAIL_BEFORE_PUBLISHING_MESSAGE =
    "Confirm your email address before publishing: open the link in the confirmation email we sent you. Need a new one? Log out, then log in with the email-link option, and we'll send a fresh confirmation link.";

export const CREATOR_MUST_CONFIRM_EMAIL_MESSAGE =
    "This profile can't be published yet: the person who created it hasn't confirmed their email address. They need to confirm it first.";

// Returns the refusal message, or null when publishing may go ahead.
export const checkCreatorEmailBeforePublishing = async (
    circle: Pick<Circle, "createdBy">,
    actingDid: string,
): Promise<string | null> => {
    const creatorDid = circle.createdBy || actingDid;
    const creator = await Circles.findOne({ did: creatorDid }, { projection: { isEmailVerified: 1 } });
    if (creator?.isEmailVerified !== false) {
        return null;
    }
    return creatorDid === actingDid ? CONFIRM_EMAIL_BEFORE_PUBLISHING_MESSAGE : CREATOR_MUST_CONFIRM_EMAIL_MESSAGE;
};

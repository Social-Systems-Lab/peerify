// The Draft banner on a draft profile's home page (F24, Tim 2026-12-01): what's still needed before it
// can be published, worded as on the publish checklist, the creator's email confirmation included;
// "Publish when you're ready" only when nothing is.

export const DRAFT_BANNER_READY = "Publish when you're ready to share it.";
// For the team looking at someone else's draft: it's the creator's email the publish check needs.
export const CREATOR_CONFIRM_EMAIL_ITEM = "Its creator confirms their email";

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export const draftBannerStillNeeded = (missing: string[]): string =>
    `Still needed before it can be published: ${missing.map(lowerFirst).join(", ")}.`;

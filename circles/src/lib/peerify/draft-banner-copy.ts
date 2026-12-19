// The Draft banner on a draft profile's home page (F24, Tim 2026-12-01): what's still needed before it
// can be published, worded as on the publish checklist, the creator's email confirmation included;
// "Publish when you're ready" only when nothing is.

export const DRAFT_BANNER_READY = "Publish when you're ready to share it.";
// For the team looking at someone else's draft: it's the creator's email the publish check needs.
export const CREATOR_CONFIRM_EMAIL_ITEM = "Its creator confirms their email";

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export const draftBannerStillNeeded = (missing: string[]): string =>
    `Still needed before it can be published: ${missing.map(lowerFirst).join(", ")}.`;

// BACKLOG 45 (Tim, 19 December 2026): every draft circle's own pages tell its admins, in one clear
// line, that nobody else can see it yet, with a way to where they publish.
export const DRAFT_NOT_VISIBLE = "Draft — not visible to others yet.";
// Settings → About holds the publish (or "Submit for verification") card for every circle type.
export const DRAFT_PUBLISH_ANCHOR = "publish";
export const draftPublishHref = (handle: string): string =>
    `/circles/${encodeURIComponent(handle)}/settings/about#${DRAFT_PUBLISH_ANCHOR}`;

// Shown only to those who can edit the circle (edit_about: the ones who can publish it), on a
// draft that isn't a personal profile. Pending verification and published circles get nothing.
export const showsDraftCircleBanner = (
    circle: { circleType?: string; publishStatus?: string } | null | undefined,
    authorizedToEdit: boolean,
): boolean => Boolean(authorizedToEdit && circle && circle.circleType !== "user" && circle.publishStatus === "draft");

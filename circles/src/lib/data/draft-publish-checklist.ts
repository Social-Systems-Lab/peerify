import type { Circle } from "@/models/models";
import { getPilotArtistCircleReadiness } from "@/lib/data/circle";
import { checkCreatorEmailBeforePublishing } from "@/lib/data/publish-email-gate";
import { requiresArtistPublishBar } from "@/lib/peerify/artist-profile";
import { CREATOR_CONFIRM_EMAIL_ITEM } from "@/lib/peerify/draft-banner-copy";

// What a draft profile still needs before it can be published, for the Draft banner (F24, Tim
// 2026-12-01): the same items, in the same words, as the publish checklist
// (getPilotArtistCircleReadiness) for artist profiles; for any other profile, only the creator's email
// confirmation, which the server's publish check (publish-email-gate.ts) asks of every profile.
// An empty list means it can be published.
export const getDraftPublishMissing = async (
    circle: Partial<Circle>,
    viewerDid: string | undefined,
): Promise<string[]> => {
    const viewerIsCreator = !circle.createdBy || circle.createdBy === viewerDid;
    const emailLabel = (label: string) => (viewerIsCreator ? label : CREATOR_CONFIRM_EMAIL_ITEM);

    if (requiresArtistPublishBar(circle)) {
        const readiness = await getPilotArtistCircleReadiness(circle);
        return readiness.items
            .filter((item) => !item.complete)
            .map((item) => (item.key === "email" ? emailLabel(item.label) : item.label));
    }
    if (!viewerDid) return [];
    const emailRefusal = await checkCreatorEmailBeforePublishing(circle, viewerDid);
    return emailRefusal ? [emailLabel("Confirm your email")] : [];
};

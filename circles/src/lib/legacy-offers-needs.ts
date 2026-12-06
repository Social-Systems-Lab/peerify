import type { Circle } from "@/models/models";
import { isPeerifyVenueIdentity } from "@/lib/peerify/artist-profile";

// Legacy Kamooni "Offers and needs" (Tim, 2026-12-06): an artist's or plain circle's "Opportunities"
// (offers.text, "Why get involved"), "Current needs" (needs.text) and needs skills (needs.tags).
// Hidden everywhere, not deleted: the stored data and the form code stay as they are.
// - Settings: the Offers page (settings/presence) is only for personal profiles and venues, which
//   use it for Crew offers (tourTeamOfferings) and the Offers map toggle.
// - Profile pages: no "Needs / Matching" card, no "Our offers & skills" card, nothing in the preview.
// - Search no longer matches on these texts, and they never leave the server for anyone but the
//   owner, the circle's managers and platform admins.
// A personal profile's skills (offers.skills, from signup) are a different thing and stay.

// Profile pages and the preview panel. Off: the cards are kept in the code, not shown.
export const LEGACY_OFFERS_NEEDS_SHOWN: boolean = false;

// Who still has the Settings Offers page: personal profiles and venues.
export const usesPresenceSettings = (
    circle: Pick<Partial<Circle>, "circleType" | "metadata"> | null | undefined,
): boolean => !!circle && (circle.circleType === "user" || isPeerifyVenueIdentity(circle as Partial<Circle>));

// What others get of `offers`: the skills only, never the legacy text. Undefined when no skills
// are left, so an object with only a visibility flag doesn't go out either.
export const toPublicOffers = (offers: Circle["offers"]): Circle["offers"] => {
    if (!offers || !Array.isArray(offers.skills) || offers.skills.length === 0) return undefined;
    const { text: _text, ...rest } = offers;
    return rest as Circle["offers"];
};

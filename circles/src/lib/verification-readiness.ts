import type { Circle } from "@/models/models";
import { getCustomCoverImages } from "@/lib/default-heroes";
import {
    PEERIFY_DEFAULT_ARTIST_AVATAR_URL,
    PEERIFY_DEFAULT_BAND_AVATAR_URL,
    PEERIFY_DEFAULT_PROFILE_AVATAR_URL,
    PEERIFY_DEFAULT_VENUE_AVATAR_URL,
} from "@/lib/peerify/artist-profile";
import {
    isAwaitingOwnerGuidelinesAgreement,
    isCommunityGuidelinesCompleted,
    type AdminCreatedAccountMarkers,
} from "@/lib/community-guidelines";

export type VerificationReadinessItem = {
    key: "picture" | "coverImage" | "aboutText" | "location" | "guidelines" | "email";
    label: string;
    complete: boolean;
};

export type VerificationReadiness = {
    isReady: boolean;
    title: string;
    items: VerificationReadinessItem[];
};

const DEFAULT_PICTURE_URLS = new Set([
    "/images/default-picture.png",
    "/images/default-user-picture.png",
    PEERIFY_DEFAULT_PROFILE_AVATAR_URL,
    PEERIFY_DEFAULT_ARTIST_AVATAR_URL,
    PEERIFY_DEFAULT_BAND_AVATAR_URL,
    PEERIFY_DEFAULT_VENUE_AVATAR_URL,
]);

export const hasCustomPicture = (circle?: Partial<Circle> | null): boolean => {
    const url = circle?.picture?.url?.trim();
    return Boolean(url && !DEFAULT_PICTURE_URLS.has(url));
};

const hasCustomCoverImage = (circle?: Partial<Circle> | null): boolean => getCustomCoverImages(circle?.images).length > 0;

export const hasAboutText = (circle?: Partial<Circle> | null): boolean => {
    if (circle?.circleType === "user") {
        return Boolean(circle.content?.trim() || circle.description?.trim());
    }

    return Boolean(circle?.content?.trim() || circle?.description?.trim());
};

// Same check the artist-circle equivalent already uses (getPilotArtistCircleReadinessFlags,
// src/lib/data/circle.ts) — verifies every individual Community Guidelines rule was actually
// accepted, not just that some acceptance timestamp exists.
export const hasAcceptedGuidelines = (circle?: Partial<Circle> | null): boolean =>
    isCommunityGuidelinesCompleted(circle?.communityGuidelinesAcceptance as any);

// A "set" location means an actual map pin (lngLat), not just a precision default —
// LocationPicker (src/components/forms/location-picker.tsx) always writes lngLat when a
// place is picked (map click, search suggestion, or "Use Current Location"), and clearing
// it (handleClearLocation) writes back `{ precision }` with lngLat omitted.
export const hasLocationSet = (circle?: Partial<Circle> | null): boolean => {
    const lngLat = circle?.location?.lngLat;
    return Boolean(
        lngLat && Number.isFinite(lngLat.lat) && Number.isFinite(lngLat.lng),
    );
};

// The shared "Personal profile" onboarding phase's own completion bar (Frames 1a-1d: photo/
// about/location/guidelines) — distinct from getVerificationReadiness's "user" branch below,
// which checks picture+about+guidelines for the participation gate but deliberately excludes
// location (location was never part of what's required to post/comment/message). Single source
// of truth for every /onboarding/pilot entry point that needs to decide whether to open on
// Frame 1a or skip straight to the artist phase (Frame A2) — currently page.tsx (used by
// all three "Complete profile"/"Continue setup" links: the Home-tab banner, the posting-gate
// dialog, and the artist Draft-profile banner, which all just link to the same plain
// /onboarding/pilot URL and rely on this same server-side check, not per-entry-point logic).
export const isPilotPersonalPhaseComplete = (personalCircle?: Partial<Circle> | null): boolean =>
    hasCustomPicture(personalCircle) &&
    hasAboutText(personalCircle) &&
    hasLocationSet(personalCircle) &&
    hasAcceptedGuidelines(personalCircle);

// How /onboarding/pilot handles the Community Guidelines step (Frame 1d):
// - "agree": the usual step (or "already agreed" once done);
// - "owner-agrees-later": a superadmin-made account its owner hasn't claimed yet. The team building
//   the profile sees a note and Save and continue; the server refuses their agreement anyway
//   (acceptCodeOfConductAction);
// - "owner-agrees-first": that account after the owner claimed it, not agreed yet. The flow opens on
//   the guidelines, before anything else.
export type PilotGuidelinesMode = "agree" | "owner-agrees-later" | "owner-agrees-first";

type PilotPersonalCircle = Partial<Circle> & AdminCreatedAccountMarkers;

export const getPilotGuidelinesMode = (personalCircle?: PilotPersonalCircle | null): PilotGuidelinesMode => {
    if (hasAcceptedGuidelines(personalCircle)) return "agree";
    if (isAwaitingOwnerGuidelinesAgreement(personalCircle)) return "owner-agrees-later";
    if (personalCircle?.createdByAdminDid) return "owner-agrees-first";
    return "agree";
};

// The artist setup counts as done once the artist profile has a picture, About text and a location
// (Tim, 2026-12-01, F12): the publish bar without the guidelines, which are agreed on the personal
// profile. A location saved at city level before the artist spot change counts too.
export const isPilotArtistSetupDone = (artistCircle?: Partial<Circle> | null): boolean =>
    Boolean(artistCircle) &&
    hasCustomPicture(artistCircle) &&
    hasAboutText(artistCircle) &&
    hasLocationSet(artistCircle);

const hasPersonalProfileFields = (personalCircle?: Partial<Circle> | null): boolean =>
    hasCustomPicture(personalCircle) && hasAboutText(personalCircle) && hasLocationSet(personalCircle);

// The frame /onboarding/pilot opens on. Guidelines first for an owner who hasn't agreed yet. "done"
// (F12) when there's nothing left to set up: the personal phase is done and, for an artist, so is the
// artist setup; the page then goes to the artist page (with the Publish banner while it's a draft), or
// a fan's profile home. Otherwise the artist phase once the personal phase is done (for an unclaimed
// account the guidelines are the owner's, so the team's personal phase is done without them), else
// Frame 1a.
export type PilotOnboardingStart = "photo" | "guidelines" | "artist-solo-band" | "done";

export const getPilotOnboardingInitialStep = (
    personalCircle: PilotPersonalCircle | null | undefined,
    hasArtistCircle: boolean,
    artistSetupDone = false,
): PilotOnboardingStart => {
    const mode = getPilotGuidelinesMode(personalCircle);
    if (mode === "owner-agrees-first") return "guidelines";
    const personalDone =
        mode === "owner-agrees-later"
            ? hasPersonalProfileFields(personalCircle)
            : isPilotPersonalPhaseComplete(personalCircle);
    if (!personalDone) return "photo";
    if (!hasArtistCircle || artistSetupDone) return "done";
    return "artist-solo-band";
};

// The personal profile's "Complete profile" links (the participation banner and dialog, and the
// organiser and guest-list notes) open the guided setup on the personal step that's still missing
// (F18, Tim 2026-12-01), never the artist setup or the artist page: PERSONAL_SETUP_PATH, read by
// /onboarding/pilot. The guidelines come first for a claimed owner who hasn't agreed (as
// getPilotOnboardingInitialStep); on an unclaimed team-built account the guidelines step is the one
// with the team's note. null when nothing is missing: the page then goes to the profile home.
export const PERSONAL_SETUP_PATH = "/onboarding/pilot?step=personal";

export type PilotPersonalStep = "photo" | "about" | "location" | "guidelines";

export const getFirstMissingPersonalStep = (
    personalCircle: PilotPersonalCircle | null | undefined,
): PilotPersonalStep | null => {
    if (getPilotGuidelinesMode(personalCircle) === "owner-agrees-first") return "guidelines";
    if (!hasCustomPicture(personalCircle)) return "photo";
    if (!hasAboutText(personalCircle)) return "about";
    if (!hasLocationSet(personalCircle)) return "location";
    if (!hasAcceptedGuidelines(personalCircle)) return "guidelines";
    return null;
};

// Where the flow goes once the guidelines are agreed (F12). An artist whose artist setup is already done
// goes to the artist page instead of through the artist setup again. A fan goes to their profile home
// when the profile was built for them (the owner of a superadmin-made account agreeing first) and its
// picture, About and location are there. Anyone else carries on as before, to the explainer.
export const getPilotStepAfterGuidelines = (params: {
    personalCircle: Partial<Circle> | null | undefined;
    guidelinesMode: PilotGuidelinesMode;
    hasArtistCircle: boolean;
    artistSetupDone: boolean;
}): "artist-page" | "profile-home" | "explainer" => {
    const { personalCircle, guidelinesMode, hasArtistCircle, artistSetupDone } = params;
    if (hasArtistCircle) return artistSetupDone ? "artist-page" : "explainer";
    if (guidelinesMode === "owner-agrees-first" && hasPersonalProfileFields(personalCircle)) return "profile-home";
    return "explainer";
};

export const getVerificationReadiness = (circle?: Partial<Circle> | null): VerificationReadiness => {
    const isUserProfile = circle?.circleType === "user";

    const items: VerificationReadinessItem[] = isUserProfile
        ? [
              {
                  key: "picture",
                  label: "Add a profile picture",
                  complete: hasCustomPicture(circle),
              },
              {
                  key: "aboutText",
                  label: "Add About text",
                  complete: hasAboutText(circle),
              },
              {
                  key: "guidelines",
                  label: "Sign the Community Guidelines",
                  complete: hasAcceptedGuidelines(circle),
              },
          ]
        : [
              {
                  key: "picture",
                  label: "Add a circle picture",
                  complete: hasCustomPicture(circle),
              },
              {
                  key: "coverImage",
                  label: "Add a cover image - the wide banner image at the top of the page",
                  complete: hasCustomCoverImage(circle),
              },
              {
                  key: "aboutText",
                  label: "Add About text",
                  complete: hasAboutText(circle),
              },
          ];

    return {
        isReady: items.every((item) => item.complete),
        title: isUserProfile
            ? "Complete your profile."
            : "Complete this circle before requesting verification.",
        items,
    };
};

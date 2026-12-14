"use client";

import React from "react";
import { LEGACY_OFFERS_NEEDS_SHOWN } from "@/lib/legacy-offers-needs";
import Link from "next/link";
import { Circle, EventDisplay } from "@/models/models";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MapPin, ExternalLink, Globe, Mail, Phone, CalendarRange, CheckCircle2 } from "lucide-react";
import {
    SiSpotify,
    SiBandcamp,
    SiSoundcloud,
    SiApplemusic,
    SiYoutube,
    SiLinktree,
    SiFacebook,
    SiInstagram,
} from "react-icons/si";
import { artistWebsiteLabel, getDisplayableArtistLinks } from "@/lib/peerify/artist-links";
import { hasPublicContactEmail } from "@/lib/peerify/artist-contact-email";
import { ArtistContactEmailButton } from "./artist-contact-email-button";
import { getInterestLabel } from "@/lib/data/interests";
import { getSkillDefinitionByHandle, skillCategoryLabels } from "@/lib/data/skills";
import { useIsCompact } from "@/components/utils/use-is-compact";
import RichText from "../feeds/RichText";
import SdgList from "../sdgs/SdgList";
import { useAtom } from "jotai";
import { userAtom } from "@/lib/data/atoms";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { contactCircleAdminsAction, sendPeerifyArtistEnquiryAction } from "@/components/modules/chat/mongo-actions";
import { canShowAboutContactForm, canStartCircleAdminContact } from "@/lib/peerify/venue-contact";
import PledgeDialog from "@/components/modules/home/pledge-dialog";
import { isAuthorized, isOwnerOrCircleAdmin } from "@/lib/auth/client-auth";
import { features } from "@/lib/data/constants";
import { CommunityParticipationBanner } from "@/components/modules/community/community-participation-banner";
import OffersCard from "./offers-card";
import TourTeamOfferingsCard from "./tour-team-offerings-card";
import AudioPlayer from "@/components/modules/music/audio-player";
import TrackFavoriteButton from "@/components/modules/music/track-favorite-button";
import { TrackPreviewRow } from "@/components/modules/music/track-preview-row";
import VerifiedContributionsPanel, { type VerifiedContributionItem } from "./VerifiedContributionsPanel";
import { VERIFIED_CONTRIBUTIONS_PANEL_ENABLED } from "./verified-contributions-config";
import { FundingPanel } from "@/components/modules/funding/funding-panel";
import { UpcomingShiftsPanel } from "./upcoming-shifts-panel";
import type { FundingAskDisplay, TaskDisplay } from "@/models/models";
import TeamCard, { shouldShowTeamCard } from "./team-card";
import MemberReview from "@/components/modules/reviews/member-review";
import ReviewsHighlightsCard from "@/components/modules/reviews/reviews-highlights-card";
import type { PublicReview } from "@/lib/data/review";
import type { TeamCardData, TeamCardRole } from "@/lib/peerify/team-card";
import { ProofOfHumanityCard } from "./proof-of-humanity-card";
import type { HumanityVerificationSummary } from "@/lib/data/proof-of-humanity";
import { useProfileRelationshipState } from "./message-button";
import {
    getPeerifyArtistProfile,
    getPeerifyArtistIdentityLabel,
    getPeerifyVenueProfile,
    formatVenueTagLabel,
    hasPeerifyVenueProfileContent,
    PEERIFY_BOOKING_ENQUIRIES_ENABLED,
    PEERIFY_BOOKING_SUPPORT_OPTIONS,
    isPeerifyArtistIdentity,
    isPeerifyVenueIdentity,
    PEERIFY_MUSIC_LINK_LABELS,
    type PeerifyMusicLinkKey,
} from "@/lib/peerify/artist-profile";

interface AboutPageProps {
    circle: Circle;
    verifiedContributions?: VerifiedContributionItem[];
    verifiedContributionPublicCount?: number;
    fundingPreviewAsks?: FundingAskDisplay[];
    fundingPanelVisibility?: "visible" | "sign_in" | "members_only";
    upcomingShiftTasks?: TaskDisplay[];
    venueUpcomingEvents?: EventDisplay[];
    upcomingShiftsVisibility?: "visible" | "sign_in" | "members_only";
    canCreateFundingAsk?: boolean;
    canCreateVenueEvent?: boolean;
    showFundingPanel?: boolean;
    showUpcomingShiftsPanel?: boolean;
    teamCard?: TeamCardData | null;
    viewerTeamRole?: TeamCardRole | null;
    viewerOnTeamCard?: boolean;
    proofOfHumanitySummary?: HumanityVerificationSummary | null;
    featuredTracks?: FeaturedTrack[];
    // Item 72: the artist's other songs, grouped by album (lib/data/profile-songs.ts). Empty hides the card.
    moreSongGroups?: { album: string | null; songs: MoreSong[] }[];
    // Reviews highlights (reviews, step 9): from getReviewHighlights; empty hides the card.
    reviewHighlights?: PublicReview[];
}

type FeaturedTrack = {
    id: string;
    title: string;
    album?: string;
    durationSec?: number;
    streamUrl: string;
    // The song star (Playlist, item 73), decided on the server for this viewer.
    canFavorite?: boolean;
    isFavorite?: boolean;
};

type MoreSong = FeaturedTrack & { commentCount: number };

type BookingFormState = {
    bookerLocation: string;
    eventType: string;
    expectedAudienceSize: string;
    possibleDateRange: string;
    setting: string;
    accommodationAvailable: boolean;
    localTransportAvailable: boolean;
    foodHospitalityAvailable: boolean;
    soundEquipmentAvailable: boolean;
    message: string;
};

const PEERIFY_SOCIAL_LINK_ICONS: Partial<Record<PeerifyMusicLinkKey, React.ComponentType<{ className?: string }>>> = {
    spotify: SiSpotify,
    bandcamp: SiBandcamp,
    soundcloud: SiSoundcloud,
    appleMusic: SiApplemusic,
    youtube: SiYoutube,
    linktree: SiLinktree,
    facebook: SiFacebook,
    instagram: SiInstagram,
};

// No existing URL-to-display-text utility found elsewhere in the codebase (social-links.tsx's
// SocialLinks component renders icon-only, no text; social-links.ts's helpers normalize/infer
// platform, not format for display) - scoped here since only the venue Contact card's website
// link needs it today. Strips the scheme and one trailing slash only; the href keeps the
// original, unmodified URL.
const formatWebsiteDisplayUrl = (url: string): string => url.replace(/^https?:\/\//i, "").replace(/\/$/, "");

const EMPTY_BOOKING_FORM: BookingFormState = {
    bookerLocation: "",
    eventType: "",
    expectedAudienceSize: "",
    possibleDateRange: "",
    setting: "",
    accommodationAvailable: false,
    localTransportAvailable: false,
    foodHospitalityAvailable: false,
    soundEquipmentAvailable: false,
    message: "",
};

export default function AboutPage({
    circle,
    verifiedContributions = [],
    verifiedContributionPublicCount = 0,
    fundingPreviewAsks = [],
    fundingPanelVisibility = "sign_in",
    upcomingShiftTasks = [],
    venueUpcomingEvents = [],
    upcomingShiftsVisibility = "sign_in",
    canCreateFundingAsk = false,
    canCreateVenueEvent = false,
    showFundingPanel = false,
    showUpcomingShiftsPanel = false,
    teamCard = null,
    viewerTeamRole = null,
    viewerOnTeamCard = false,
    proofOfHumanitySummary = null,
    featuredTracks = [],
    moreSongGroups = [],
    reviewHighlights = [],
}: AboutPageProps) {
    const isCompact = useIsCompact();
    const router = useRouter();
    const { toast } = useToast();
    const [user] = useAtom(userAtom);
    const [isSkillsExpanded, setIsSkillsExpanded] = React.useState(false);
    const [isInterestsExpanded, setIsInterestsExpanded] = React.useState(false);
    const [isNeedsExpanded, setIsNeedsExpanded] = React.useState(false);
    const [isBookingDetailsExpanded, setIsBookingDetailsExpanded] = React.useState(false);
    const [isContactDialogOpen, setIsContactDialogOpen] = React.useState(false);
    const [contactType, setContactType] = React.useState<"offer_help" | "ask_question">("offer_help");
    const [contactMessage, setContactMessage] = React.useState("");
    const [contactError, setContactError] = React.useState("");
    const [isSendingContactMessage, setIsSendingContactMessage] = React.useState(false);
    const [isPledgeDialogOpen, setIsPledgeDialogOpen] = React.useState(false);
    const [isBookDialogOpen, setIsBookDialogOpen] = React.useState(false);
    const [bookingForm, setBookingForm] = React.useState<BookingFormState>(EMPTY_BOOKING_FORM);
    const [bookingError, setBookingError] = React.useState("");
    const [isSubmittingBooking, setIsSubmittingBooking] = React.useState(false);
    const isOwner = user?.did === circle.did;
    // Offers-section-specific gate (Edit + Add an offer) — admin-inclusive, unlike the strict
    // isOwner check above (which stays as-is for canContactCircle/OffersCard below).
    const canManageOffers = isOwnerOrCircleAdmin(user, circle);
    const canEditAbout = isAuthorized(user, circle, features.settings.edit_about);
    const isUserProfile = circle.circleType === "user";
    const [relationshipState] = useProfileRelationshipState(circle, user?.did);
    const isPeerifyArtistProfile = isPeerifyArtistIdentity(circle);
    const isPeerifyVenueProfile = isPeerifyVenueIdentity(circle);
    const peerifyArtistProfile = getPeerifyArtistProfile(circle);
    const peerifyVenueProfile = getPeerifyVenueProfile(circle);
    // Every real venue's location lives in circle.location (the map-based "Map location" field
    // in settings) - peerifyVenueProfile.address/publicCity are separate, always-empty manual
    // text fields in practice (confirmed across all 5 staging venue circles). Mirrors the exact
    // city/region/country join the generic "Overview" sidebar card already uses for circle.location
    // (hasOverviewDetails below, gated off for venues, so no duplicate render).
    const venueLocation = circle.location
        ? [circle.location.city, circle.location.region, circle.location.country].filter(Boolean).join(", ")
        : "";
    const peerifyIdentityLabel = getPeerifyArtistIdentityLabel(circle);
    const bookingSettings = peerifyArtistProfile.bookingSettings;
    // Only links that pass the https host check (lib/peerify/artist-links.ts): an old stored value that
    // fails is shown to its owner in Settings with the error, never here.
    const peerifyMusicLinks = getDisplayableArtistLinks(peerifyArtistProfile.musicLinks);
    const peerifyBandInfoWebsite = peerifyMusicLinks.find(([key]) => key === "website")?.[1];
    const peerifyBandInfoSocialLinks = peerifyMusicLinks.filter(([key]) => key !== "website");
    // The "Email" button: published artist profiles with a public contact email. Only the flag is in
    // the page for others; the address comes from the server on click (artist-contact-email-button).
    const showContactEmailButton = isPeerifyArtistProfile && hasPublicContactEmail(circle) && !!circle._id;
    // The website as a button beside "Email" (Tim, 2026-12-07), labelled with its host name without
    // "www.", cut short with an ellipsis if long. Only a link that passed the https check gets here.
    const peerifyBandInfoWebsiteLabel = peerifyBandInfoWebsite ? artistWebsiteLabel(peerifyBandInfoWebsite) : "";
    const peerifyBandInfoWebsiteButton =
        peerifyBandInfoWebsite && peerifyBandInfoWebsiteLabel ? (
            <Button asChild variant="outline" size="sm" className="min-w-0 max-w-full">
                <a
                    href={peerifyBandInfoWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={peerifyBandInfoWebsiteLabel}
                >
                    <Globe className="mr-2 h-4 w-4 flex-shrink-0" />
                    <span className="truncate">{peerifyBandInfoWebsiteLabel}</span>
                </a>
            </Button>
        ) : null;
    const hasBandInfoContent =
        isPeerifyArtistProfile &&
        Boolean(peerifyBandInfoWebsite || peerifyBandInfoSocialLinks.length > 0 || showContactEmailButton);
    const profileOfferSkills = circle.offers?.skills?.length ? circle.offers.skills : circle.skills || [];
    const currentUserOfferSkills = !isUserProfile
        ? user?.offers?.skills?.length
            ? user.offers.skills
            : user?.skills || []
        : [];
    const currentUserOfferSkillSet = new Set(currentUserOfferSkills);
    const profileInterests = isUserProfile
        ? circle.interests?.length
            ? circle.interests
            : circle.engagements?.interests || []
        : [];
    const circleNeeds = !isUserProfile ? circle.needs?.tags || [] : [];
    const matchingOfferNeedHandles = !isUserProfile
        ? Array.from(new Set(circleNeeds.filter((handle) => currentUserOfferSkillSet.has(handle))))
        : [];
    const matchingOfferNeedSet = new Set(matchingOfferNeedHandles);
    const nonMatchingNeedHandles = circleNeeds.filter((handle) => !matchingOfferNeedSet.has(handle));
    const orderedNeeds = [...matchingOfferNeedHandles, ...nonMatchingNeedHandles];
    const hasMatchingOfferNeeds = !isUserProfile && !!user && matchingOfferNeedHandles.length > 0;
    const hasMoreSkills = profileOfferSkills.length > 4;
    const hasMoreInterests = profileInterests.length > 6;
    const hasMoreNeeds = hasMatchingOfferNeeds ? nonMatchingNeedHandles.length > 0 : circleNeeds.length > 4;
    const visibleSkills = isSkillsExpanded ? profileOfferSkills : profileOfferSkills.slice(0, 4);
    const visibleInterests = isInterestsExpanded ? profileInterests : profileInterests.slice(0, 6);
    const visibleNeeds = isNeedsExpanded
        ? orderedNeeds
        : hasMatchingOfferNeeds
          ? matchingOfferNeedHandles
          : circleNeeds.slice(0, 4);
    const remainingSkillsCount = Math.max(profileOfferSkills.length - 4, 0);
    const remainingInterestsCount = Math.max(profileInterests.length - 6, 0);
    const remainingNeedsCount = hasMatchingOfferNeeds
        ? nonMatchingNeedHandles.length
        : Math.max(circleNeeds.length - 4, 0);
    const matchedNeedBadgeClassName =
        "border-transparent bg-[hsl(var(--button-primary))] text-[hsl(var(--button-primary-foreground))] hover:bg-[hsl(var(--button-primary-hover))]";

    const renderSkillPopoverBadge = (
        handle: string,
        key: string,
        variant: "skill" | "need" = "skill",
        badgeClassName?: string,
    ) => {
        const skill = getSkillDefinitionByHandle(handle);
        const skillName = skill?.name || handle;
        const categoryLabel = skill?.category ? skillCategoryLabels[skill.category] : null;

        return (
            <Popover key={key}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        aria-label={`View details for ${skillName}`}
                    >
                        <Badge
                            variant={variant}
                            className={`cursor-pointer text-sm font-medium ${badgeClassName ?? ""}`}
                        >
                            {skillName}
                        </Badge>
                    </button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-64 p-3">
                    <div className="space-y-1.5">
                        <p className="text-sm font-semibold">{skillName}</p>
                        {categoryLabel && (
                            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{categoryLabel}</p>
                        )}
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            {skill?.description || "Description not available for this skill yet."}
                        </p>
                    </div>
                </PopoverContent>
            </Popover>
        );
    };

    const hasOverviewDetails =
        !isPeerifyArtistProfile &&
        !isPeerifyVenueProfile &&
        (!!circle.mission ||
            !!(circle.location && (circle.location.city || circle.location.region || circle.location.country)) ||
            !!(!isUserProfile && circle.causes && circle.causes.length > 0) ||
            !!circle.websiteUrl ||
            !!(isUserProfile && (profileOfferSkills.length > 0 || profileInterests.length > 0)));
    // Legacy "Offers and needs" (Tim, 2026-12-06): the Needs / Matching card is off for everyone.
    const hasNeedsMatchingDetails =
        LEGACY_OFFERS_NEEDS_SHOWN &&
        !isUserProfile &&
        !isPeerifyVenueProfile &&
        (visibleNeeds.length > 0 || hasMatchingOfferNeeds);
    // Hidden per request: re-enable via VERIFIED_CONTRIBUTIONS_PANEL_ENABLED (shared with home/page.tsx,
    // which skips loading the panel's data while it's off).
    const shouldShowVerifiedContributions =
        VERIFIED_CONTRIBUTIONS_PANEL_ENABLED && isUserProfile && !isPeerifyArtistProfile;
    const shouldShowProofOfHumanity = isUserProfile && !!proofOfHumanitySummary && !isPeerifyArtistProfile;
    const shouldShowFundingPanel = showFundingPanel;
    const shouldShowUpcomingShiftsPanel = showUpcomingShiftsPanel;
    const followerCount = circle.members ? Math.max(circle.members - 1, 0) : 0;
    const followMembership = user?.memberships?.find((membership) => membership.circleId === circle._id);
    const relationshipStatusLabel = (() => {
        if (!isUserProfile) {
            return null;
        }

        if (user?.did && circle.did === user.did) {
            return "Your profile";
        }

        if (relationshipState?.connectStatus === "accepted") {
            return "Connected";
        }

        if (relationshipState?.connectStatus === "pending_sent") {
            return "Requested";
        }

        if (followMembership) {
            return "Following";
        }

        return null;
    })();
    const memberStatusLabel = (() => {
        if (!isUserProfile) {
            return null;
        }

        if (circle.isFoundingMember) {
            return "Founding Member";
        }

        return "Member";
    })();
    const profileStatusChips = [
        relationshipStatusLabel
            ? {
                  key: "relationship",
                  label: relationshipStatusLabel,
                  className:
                      relationshipStatusLabel === "Requested"
                          ? "bg-slate-100 text-slate-600 hover:bg-slate-100 hover:text-slate-600"
                          : relationshipStatusLabel === "Connected"
                            ? "bg-[#f3f7f4] text-[#45604d] hover:bg-[#f3f7f4] hover:text-[#45604d]"
                            : "bg-[#edf4e7] text-[#42553b] hover:bg-[#edf4e7] hover:text-[#42553b]",
              }
            : null,
        memberStatusLabel
            ? {
                  key: "member-status",
                  label: memberStatusLabel,
                  className:
                      memberStatusLabel === "Founding Member"
                          ? "bg-[hsl(var(--founding-member-bg))] text-[hsl(var(--founding-member-foreground))] hover:bg-[hsl(var(--founding-member-bg))] hover:text-[hsl(var(--founding-member-foreground))]"
                          : "bg-slate-50 text-slate-700 hover:bg-slate-50 hover:text-slate-700",
              }
            : null,
        {
            key: "followers",
            label: `${followerCount} ${followerCount === 1 ? "follower" : "followers"}`,
            className: "bg-slate-100 text-slate-600 hover:bg-slate-100 hover:text-slate-600",
        },
    ].filter((chip): chip is { key: string; label: string; className: string } => Boolean(chip));
    const shouldShowProfileStatus =
        isUserProfile && !isPeerifyArtistProfile && (relationshipStatusLabel || followerCount > 0 || memberStatusLabel);
    // Data layer (home/page.tsx) already caps this at 3 - already within the desired 3-5 range,
    // no fetch change needed. Independent of hasVenueProfileContent (VenueAboutSection's own
    // gate, which never referenced events) so a venue with events but no other profile content
    // still gets this sidebar card even when the main "Venue overview" card doesn't render.
    const sidebarUpcomingEvents = venueUpcomingEvents.slice(0, 3);
    const hasVenueEventsContent = isPeerifyVenueProfile && sidebarUpcomingEvents.length > 0;
    // Location moved here from VenueAboutSection's old venueOverviewDetails (removed - it only
    // ever carried Location) so it now gates the card alongside venueTags, the multi-select
    // replacement for the old single-select venueType. Also widened (Phase 1b) to include the
    // "View booking details" link folded in below — a venue with no location/tags but with
    // booking-page content still needs the card to render so that link isn't silently dropped.
    const hasVenueInfoContent =
        isPeerifyVenueProfile &&
        Boolean(
            venueLocation || peerifyVenueProfile.venueTags?.length || hasPeerifyVenueProfileContent(peerifyVenueProfile),
        );
    // Mirrors hasBandInfoContent's shape (isPeerifyVenueProfile + at least one populated field) —
    // gates the new venue sidebar contact card (website/contact email/phone/other info; see
    // AboutPage sidebar JSX).
    const hasVenueContactContent =
        isPeerifyVenueProfile &&
        Boolean(
            peerifyVenueProfile.website ||
                peerifyVenueProfile.contactEmail ||
                peerifyVenueProfile.phone ||
                peerifyVenueProfile.otherInfo,
        );
    // Booking-enquiries-enabled callout, relocated into the sidebar (Phase 1b) — same gate it
    // always had, just no longer coupled to whatever else is or isn't in the sidebar alongside it.
    // The enquiry goes through the same group with the venue's admins, so it stays off for venues
    // too (canStartCircleAdminContact), whatever the flag says.
    const hasVenueBookingCalloutContent =
        PEERIFY_BOOKING_ENQUIRIES_ENABLED &&
        canStartCircleAdminContact(circle) &&
        isPeerifyVenueProfile &&
        peerifyVenueProfile.bookingEnquiriesEnabled === true;
    const showArtistBookingCard =
        PEERIFY_BOOKING_ENQUIRIES_ENABLED && isPeerifyArtistProfile && peerifyArtistProfile.bookingEnabled;
    const hasTeamCard = !isUserProfile && !!teamCard && shouldShowTeamCard(teamCard, viewerTeamRole);
    const shouldShowReviewHighlights = isPeerifyArtistProfile && reviewHighlights.length > 0 && !!circle.handle;
    const hasSidebarContent =
        isPeerifyArtistProfile ||
        shouldShowReviewHighlights ||
        hasTeamCard ||
        hasBandInfoContent ||
        shouldShowProfileStatus ||
        hasOverviewDetails ||
        hasNeedsMatchingDetails ||
        shouldShowProofOfHumanity ||
        shouldShowVerifiedContributions ||
        shouldShowFundingPanel ||
        shouldShowUpcomingShiftsPanel ||
        hasVenueEventsContent ||
        hasVenueBookingCalloutContent ||
        hasVenueInfoContent ||
        hasVenueContactContent;

    const hasMainContent = isPeerifyVenueProfile
        ? !!circle.content
        : isUserProfile
          ? !!circle.content
          : !!circle.content || !!circle.description;
    const shouldShowAboutCard = !isPeerifyVenueProfile || !!circle.content || canEditAbout;
    // Never for a venue: the form starts a group with its admins (canShowAboutContactForm).
    const canContactCircle = canShowAboutContactForm(circle, { hasMatchingOfferNeeds, isOwner });
    // Split from a single shouldShowPeerifyArtistSupportCards flag (used only by these two cards)
    // so TourTeamOfferingsCard could gain its own isPeerifyVenueProfile branch — a Peerify-managed
    // venue already creates/persists structured tourTeamOfferings (OfferManager, presence-settings-
    // form.tsx) and already appears on the Explore map (getOfferMapPins), but had no display path
    // on its own profile page until now. OffersCard's condition is unchanged from before the split.
    // isPeerifyArtistProfile is preserved as an explicit exclusion on the TourTeamOfferingsCard side
    // even though every current managed-identity creation path (circle-wizard/actions.ts) already
    // hardcodes circleType: "circle" for artist identities too (so isUserProfile alone already
    // excludes them in practice) — kept explicit in case that invariant ever changes.
    // Legacy "Offers and needs" (Tim, 2026-12-06): "Our offers & skills" (offers.text) is off too.
    const shouldShowOffersCard =
        LEGACY_OFFERS_NEEDS_SHOWN && !isUserProfile && !isPeerifyArtistProfile && !isPeerifyVenueProfile;
    const shouldShowTourTeamOfferingsCard = (isUserProfile && !isPeerifyArtistProfile) || isPeerifyVenueProfile;
    const aboutHeading = isPeerifyArtistProfile
        ? circle.name
            ? `About ${circle.name}`
            : `About the ${peerifyIdentityLabel}`
        : isPeerifyVenueProfile
          ? "About the venue"
          : "About";
    const emptyAboutText = isPeerifyArtistProfile
        ? "This artist hasn't added a longer background or story yet."
        : isPeerifyVenueProfile
          ? "This venue hasn't added a longer description yet."
          : isUserProfile
            ? "This profile hasn't added an About section yet."
            : "This circle hasn't added a description yet.";

    const openContactDialog = (nextContactType: "offer_help" | "ask_question" = "offer_help") => {
        setContactType(nextContactType);
        setContactError("");
        setContactMessage("");
        setIsContactDialogOpen(true);
    };

    const openVenueBookingContact = () => {
        if (!user?.did) {
            router.push(`/login?redirectTo=${encodeURIComponent(`/circles/${circle.handle}/home`)}`);
            return;
        }

        setContactType("ask_question");
        setContactError("");
        setContactMessage(
            `Hi${circle.name ? ` ${circle.name}` : ""}, I'd like to send a booking enquiry for a possible show.`,
        );
        setIsContactDialogOpen(true);
    };

    const closeContactDialog = (open: boolean) => {
        setIsContactDialogOpen(open);
        if (!open) {
            setContactError("");
        }
    };

    const sendContactMessage = async () => {
        const trimmed = contactMessage.trim();
        if (!trimmed) {
            setContactError("Please add a message before sending.");
            return;
        }

        setIsSendingContactMessage(true);
        setContactError("");
        try {
            const result = await contactCircleAdminsAction(
                String(circle._id || ""),
                trimmed,
                matchingOfferNeedHandles,
                contactType,
            );
            if (!result.success || !result.roomId) {
                setContactError(result.message || "Could not start the conversation.");
                return;
            }

            setContactMessage("");
            setIsContactDialogOpen(false);
            router.push(`/chat/${result.roomId}`);
        } catch (error) {
            console.error("Failed to contact circle admins:", error);
            toast({
                title: "Could not send message",
                description: "Please try again.",
                variant: "destructive",
                icon: "error",
            });
        } finally {
            setIsSendingContactMessage(false);
        }
    };

    const openBookDialog = React.useCallback(() => {
        // Also covers the ?artistAction=booking link and the peerify:open-artist-enquiry event.
        if (!PEERIFY_BOOKING_ENQUIRIES_ENABLED || !peerifyArtistProfile.bookingEnabled) {
            return;
        }
        if (!user?.did) {
            router.push(`/login?redirectTo=${encodeURIComponent(`/circles/${circle.handle}/home`)}`);
            return;
        }
        setBookingError("");
        setIsBookDialogOpen(true);
    }, [circle.handle, peerifyArtistProfile.bookingEnabled, router, user?.did]);

    // Reached from the Pledge buttons' event and the ?artistAction=pledge link, so it checks
    // pledgesEnabled itself: an old link must not open the dialog once Pledges are off.
    const openPledgeDialog = React.useCallback(() => {
        if (circle.pledgesEnabled === false) {
            return;
        }
        if (!user?.did) {
            router.push(`/login?redirectTo=${encodeURIComponent(`/circles/${circle.handle}/home`)}`);
            return;
        }
        setIsPledgeDialogOpen(true);
    }, [circle.handle, circle.pledgesEnabled, router, user?.did]);

    React.useEffect(() => {
        const openArtistEnquiry = (event: Event) => {
            const detail = (event as CustomEvent<{ type?: string }>).detail;
            if (detail?.type === "booking") {
                openBookDialog();
                return;
            }

            if (detail?.type === "pledge") {
                openPledgeDialog();
            }
        };

        window.addEventListener("peerify:open-artist-enquiry", openArtistEnquiry);
        return () => window.removeEventListener("peerify:open-artist-enquiry", openArtistEnquiry);
    }, [openBookDialog, openPledgeDialog]);

    React.useEffect(() => {
        const artistAction = new URLSearchParams(window.location.search).get("artistAction");
        if (artistAction === "booking") {
            openBookDialog();
        } else if (artistAction === "pledge") {
            openPledgeDialog();
        }
    }, [openBookDialog, openPledgeDialog]);

    const updateBookingSupport = (
        key: keyof Pick<
            BookingFormState,
            | "accommodationAvailable"
            | "localTransportAvailable"
            | "foodHospitalityAvailable"
            | "soundEquipmentAvailable"
        >,
        checked: boolean,
    ) => {
        setBookingForm((current) => ({
            ...current,
            [key]: checked,
        }));
    };

    const isVenueBookingContact =
        PEERIFY_BOOKING_ENQUIRIES_ENABLED && isPeerifyVenueProfile && contactType === "ask_question";

    const submitBookingEnquiry = async () => {
        if (!user?.did) {
            router.push(`/login?redirectTo=${encodeURIComponent(`/circles/${circle.handle}/home`)}`);
            return;
        }

        setIsSubmittingBooking(true);
        setBookingError("");

        try {
            const result = await sendPeerifyArtistEnquiryAction({
                artistCircleId: String(circle._id || ""),
                enquiryType: "booking",
                booking: bookingForm,
            });

            if (!result.success || !result.roomId) {
                setBookingError(result.message || "Could not send your booking enquiry.");
                return;
            }

            setBookingForm(EMPTY_BOOKING_FORM);
            setIsBookDialogOpen(false);
            toast({
                title: "Booking enquiry sent",
                description: "Your booking enquiry has been sent to the artist.",
            });
            router.push(`/chat/${result.roomId}`);
        } catch (error) {
            console.error("Failed to send Peerify booking enquiry:", error);
            setBookingError("Could not send your booking enquiry. Please try again.");
        } finally {
            setIsSubmittingBooking(false);
        }
    };

    return (
        <div className="formatted mx-auto max-w-[1100px] px-0 py-0 md:px-4 md:py-6">
            <CommunityParticipationBanner
                circle={circle}
                viewerPersonalProfile={user}
                isViewerOwnerOrAdmin={isOwnerOrCircleAdmin(user, circle)}
            />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {/* --- Main Content Column --- */}
                {/* Adjust column span based on sidebar visibility */}
                <div className={hasSidebarContent ? "md:col-span-2" : "md:col-span-3"}>
                    <div className="space-y-6">
                        {shouldShowAboutCard && (
                            <div
                                className={`bg-white p-6 ${isCompact ? "rounded-none" : "rounded-[15px] border-0 shadow-lg"}`}
                            >
                                {/* Main Content */}
                                {hasMainContent ? (
                                    <>
                                        <div className="flex flex-row items-center justify-between gap-4">
                                            <h1 className="my-4">{aboutHeading}</h1>
                                            {canEditAbout && (
                                                <Button
                                                    variant="outline"
                                                    onClick={() =>
                                                        router.push(`/circles/${circle.handle}/settings/about`)
                                                    }
                                                >
                                                    Edit
                                                </Button>
                                            )}
                                        </div>
                                        {circle.content ? (
                                            <RichText content={circle.content} />
                                        ) : isUserProfile ? (
                                            <p className="mb-6 text-base text-muted-foreground">{emptyAboutText}</p>
                                        ) : (
                                            <p className="mb-6 text-base">{circle.description}</p>
                                        )}
                                    </>
                                ) : (
                                    // Default text if no content or description
                                    <>
                                        <div className="flex flex-row items-center justify-between gap-4">
                                            <h1 className="my-4">{aboutHeading}</h1>
                                            {canEditAbout && (
                                                <Button
                                                    variant="outline"
                                                    onClick={() =>
                                                        router.push(`/circles/${circle.handle}/settings/about`)
                                                    }
                                                >
                                                    Edit
                                                </Button>
                                            )}
                                        </div>
                                        <p className="mb-6 text-base text-muted-foreground">{emptyAboutText}</p>
                                    </>
                                )}
                            </div>
                        )}
                        {/* Reviews highlights on mobile: directly after the About text (Tim, 2026-12-08). On
                            desktop the sidebar copy shows instead. */}
                        {shouldShowReviewHighlights && circle.handle && (
                            <div className="md:hidden">
                                <ReviewsHighlightsCard
                                    circleHandle={circle.handle}
                                    artistName={circle.name}
                                    reviews={reviewHighlights}
                                    isCompact={isCompact}
                                />
                            </div>
                        )}
                        {isPeerifyArtistProfile && featuredTracks.length > 0 && (
                            <div
                                className={`bg-white p-6 ${isCompact ? "rounded-none" : "rounded-[15px] border-0 shadow-lg"}`}
                            >
                                <ul className="flex flex-col">
                                    {featuredTracks.map((track) => (
                                        <li
                                            key={track.id}
                                            className="flex flex-col gap-2 border-t border-border/60 py-4 first:border-t-0 first:pt-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                                        >
                                            <div className="flex min-w-0 items-center gap-1">
                                                <span className="flex min-w-0 flex-col">
                                                    <span className="truncate text-[15px] font-medium text-foreground">
                                                        {track.title}
                                                    </span>
                                                    {track.album && (
                                                        <span className="truncate text-xs text-muted-foreground">
                                                            {track.album}
                                                        </span>
                                                    )}
                                                </span>
                                                {track.canFavorite && (
                                                    <TrackFavoriteButton
                                                        trackId={track.id}
                                                        title={track.title}
                                                        initialIsFavorite={!!track.isFavorite}
                                                        showLabel
                                                    />
                                                )}
                                            </div>
                                            <div className="sm:w-64 sm:shrink-0">
                                                <AudioPlayer src={track.streamUrl} durationSec={track.durationSec} />
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {/* Item 72: the artist's other songs, compact rows grouped by album. Shown only when
                            there are songs beyond the Featured ones, so profiles with up to 3 songs look as before. */}
                        {isPeerifyArtistProfile && moreSongGroups.length > 0 && (
                            <div
                                className={`bg-white p-6 ${isCompact ? "rounded-none" : "rounded-[15px] border-0 shadow-lg"}`}
                            >
                                <h2 className="mb-3 text-base font-semibold text-foreground">More songs</h2>
                                <div className="flex flex-col gap-4">
                                    {moreSongGroups.map((group) => (
                                        <div key={group.album ?? ""}>
                                            {moreSongGroups.some((g) => g.album !== null) && (
                                                <h3 className="mb-1.5 text-xs font-medium uppercase text-gray-500">
                                                    {group.album ?? "Other songs"}
                                                </h3>
                                            )}
                                            <ul className="flex flex-col gap-0.5">
                                                {group.songs.map((song) => (
                                                    <TrackPreviewRow
                                                        key={song.id}
                                                        trackId={song.id}
                                                        title={song.title}
                                                        durationSec={song.durationSec}
                                                        streamUrl={song.streamUrl}
                                                        commentCount={song.commentCount}
                                                        canFavorite={song.canFavorite}
                                                        isFavorite={song.isFavorite}
                                                        circle={circle}
                                                        user={user ?? null}
                                                    />
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {shouldShowOffersCard && <OffersCard circle={circle} isOwner={isOwner} />}
                        {shouldShowTourTeamOfferingsCard && (
                            <TourTeamOfferingsCard circle={circle} canManage={canManageOffers} />
                        )}
                    </div>
                </div>
                {/* --- Sidebar Column (Conditionally Rendered) --- */}
                {hasSidebarContent && (
                    <div className="md:col-span-1">
                        <div className="flex flex-col gap-6">
                            {/* Reviews highlights (reviews, step 9; first card on desktop, Tim 2026-12-08). It
                                carries "Write a review". On mobile the copy in the main column shows instead. */}
                            {shouldShowReviewHighlights && circle.handle && (
                                <div className="hidden md:order-[1] md:block">
                                    <ReviewsHighlightsCard
                                        circleHandle={circle.handle}
                                        artistName={circle.name}
                                        reviews={reviewHighlights}
                                        isCompact={isCompact}
                                    />
                                </div>
                            )}
                            {hasVenueEventsContent && (
                                <div
                                    className={`flex flex-col bg-white p-6 md:order-[5] ${
                                        isCompact ? "rounded-none" : "rounded-[15px] border-0 bg-muted/20 shadow-lg"
                                    }`}
                                >
                                    <div className="mb-4 flex items-center justify-between gap-2">
                                        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                            Events
                                        </div>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => router.push(`/circles/${circle.handle}/events`)}
                                        >
                                            View all
                                        </Button>
                                    </div>
                                    <div className="flex flex-col gap-3">
                                        {sidebarUpcomingEvents.map((event) => {
                                            const eventId = String(event._id ?? "");
                                            const startAt = event.startAt ? new Date(event.startAt) : null;

                                            return (
                                                <button
                                                    key={eventId || event.title}
                                                    type="button"
                                                    className="flex w-full items-start gap-3 rounded-xl border bg-muted/20 p-4 text-left transition hover:bg-muted/40"
                                                    onClick={() =>
                                                        eventId
                                                            ? router.push(`/circles/${circle.handle}/events/${eventId}`)
                                                            : router.push(`/circles/${circle.handle}/events`)
                                                    }
                                                >
                                                    <CalendarRange className="mt-0.5 h-5 w-5 flex-shrink-0 text-muted-foreground" />
                                                    <span className="min-w-0">
                                                        <span className="block text-sm font-medium text-foreground">
                                                            {event.title}
                                                        </span>
                                                        {startAt ? (
                                                            <span className="mt-1 block text-xs text-muted-foreground">
                                                                {startAt.toLocaleDateString("en-US", {
                                                                    month: "short",
                                                                    day: "numeric",
                                                                    year: "numeric",
                                                                })}
                                                            </span>
                                                        ) : null}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {hasBandInfoContent && (
                                <div
                                    className={`flex flex-col bg-white p-6 md:order-[10] ${
                                        isCompact ? "rounded-none" : "rounded-[15px] border-0 bg-muted/20 shadow-lg"
                                    }`}
                                >
                                    <div className="mb-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Band Info
                                    </div>

                                    {(peerifyBandInfoWebsiteButton || showContactEmailButton) && (
                                        <div className="mb-6 flex w-full flex-col text-sm text-muted-foreground">
                                            <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                Contact
                                            </div>
                                            {showContactEmailButton ? (
                                                <ArtistContactEmailButton
                                                    circleId={String(circle._id)}
                                                    before={peerifyBandInfoWebsiteButton}
                                                />
                                            ) : (
                                                <div className="flex flex-wrap gap-2">
                                                    {peerifyBandInfoWebsiteButton}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {peerifyBandInfoSocialLinks.length > 0 && (
                                        <div className="flex w-full flex-col text-sm text-muted-foreground">
                                            <div className="mb-2 text-xs font-medium uppercase text-muted-foreground">
                                                Listen & Follow
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {peerifyBandInfoSocialLinks.map(([key, url]) => {
                                                    const Icon = PEERIFY_SOCIAL_LINK_ICONS[key];
                                                    return (
                                                        <a
                                                            key={key}
                                                            href={url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            aria-label={PEERIFY_MUSIC_LINK_LABELS[key]}
                                                            title={PEERIFY_MUSIC_LINK_LABELS[key]}
                                                            className="inline-flex h-10 w-10 items-center justify-center rounded-full border text-foreground hover:bg-muted"
                                                        >
                                                            {Icon && <Icon className="h-4 w-4" />}
                                                        </a>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {hasVenueBookingCalloutContent && (
                                <div className="flex flex-col rounded-xl border border-[#e7d8c7] bg-[#f6efe6] p-4 md:order-[11]">
                                    <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#8f5a2a]">
                                        <CheckCircle2 className="h-4 w-4" />
                                        Booking enquiries enabled
                                    </div>
                                    <p className="mb-3 text-sm text-[#6a4728]">
                                        Artists can send this venue a booking enquiry.
                                    </p>
                                    <Button type="button" size="sm" onClick={openVenueBookingContact}>
                                        Send booking enquiry
                                    </Button>
                                </div>
                            )}

                            {hasVenueInfoContent && (
                                <div
                                    className={`flex flex-col bg-white p-6 md:order-[12] ${
                                        isCompact ? "rounded-none" : "rounded-[15px] border-0 bg-muted/20 shadow-lg"
                                    }`}
                                >
                                    <div className="mb-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Venue Info
                                    </div>
                                    {venueLocation && (
                                        <div className="mb-6 flex w-full flex-col text-sm text-muted-foreground last:mb-0">
                                            <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                Location
                                            </div>
                                            <div className="flex items-center gap-2 text-[15px] text-foreground">
                                                <MapPin className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                                                <span>{venueLocation}</span>
                                            </div>
                                        </div>
                                    )}

                                    {peerifyVenueProfile.venueTags && peerifyVenueProfile.venueTags.length > 0 && (
                                        <div className="mb-6 flex w-full flex-col text-sm text-muted-foreground last:mb-0">
                                            <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                Venue tags
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {peerifyVenueProfile.venueTags.map((tag) => (
                                                    <Badge
                                                        key={tag}
                                                        className="rounded-full bg-primary px-3 py-1 text-primary-foreground"
                                                    >
                                                        {formatVenueTagLabel(tag, peerifyVenueProfile.venueTagsOther)}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {hasPeerifyVenueProfileContent(peerifyVenueProfile) && (
                                        <div className="flex w-full flex-col text-sm text-muted-foreground">
                                            <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                Booking info
                                            </div>
                                            <Link
                                                href={`/circles/${circle.handle}/home/booking`}
                                                className="text-[15px] text-foreground underline"
                                            >
                                                View booking details
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            )}

                            {hasVenueContactContent && (
                                <div
                                    className={`flex flex-col bg-white p-6 md:order-[15] ${
                                        isCompact ? "rounded-none" : "rounded-[15px] border-0 bg-muted/20 shadow-lg"
                                    }`}
                                >
                                    <div className="mb-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Contact
                                    </div>

                                    {peerifyVenueProfile.website && (
                                        <div className="mb-6 flex w-full flex-col text-sm text-muted-foreground">
                                            <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                Website
                                            </div>
                                            <a
                                                href={peerifyVenueProfile.website}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-2 break-all text-[15px] text-foreground underline"
                                            >
                                                <ExternalLink className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                                                <span>{formatWebsiteDisplayUrl(peerifyVenueProfile.website)}</span>
                                            </a>
                                        </div>
                                    )}

                                    {peerifyVenueProfile.contactEmail && (
                                        <div className="mb-6 flex w-full flex-col text-sm text-muted-foreground">
                                            <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                Contact email
                                            </div>
                                            <a
                                                href={`mailto:${peerifyVenueProfile.contactEmail}`}
                                                className="flex items-center gap-2 break-all text-[15px] text-foreground underline"
                                            >
                                                <Mail className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                                                <span>{peerifyVenueProfile.contactEmail}</span>
                                            </a>
                                        </div>
                                    )}

                                    {peerifyVenueProfile.phone && (
                                        <div className="mb-6 flex w-full flex-col text-sm text-muted-foreground">
                                            <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                Phone
                                            </div>
                                            <a
                                                href={`tel:${peerifyVenueProfile.phone}`}
                                                className="flex items-center gap-2 break-all text-[15px] text-foreground underline"
                                            >
                                                <Phone className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                                                <span>{peerifyVenueProfile.phone}</span>
                                            </a>
                                        </div>
                                    )}

                                    {peerifyVenueProfile.otherInfo && (
                                        <div className="flex w-full flex-col text-sm text-muted-foreground">
                                            <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                Other info
                                            </div>
                                            <div className="whitespace-pre-wrap text-[15px] text-foreground">
                                                {peerifyVenueProfile.otherInfo}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {showArtistBookingCard && (
                                <div
                                    className={`flex flex-col bg-white p-6 md:order-[20] ${
                                        isCompact ? "rounded-none" : "rounded-[15px] border-0 bg-muted/20 shadow-lg"
                                    }`}
                                >
                                    <div className="mb-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Booking
                                    </div>

                                    <div className="mb-6 flex w-full flex-col text-sm text-muted-foreground">
                                        <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                            Base fee
                                        </div>
                                        <div className="text-[15px] text-foreground">
                                            {typeof bookingSettings.baseFee === "number" && bookingSettings.baseFee > 0
                                                ? `${bookingSettings.currency ? `${bookingSettings.currency} ` : ""}${bookingSettings.baseFee}`
                                                : "Contact for rate"}
                                        </div>
                                    </div>

                                    {typeof bookingSettings.travelRadiusKm === "number" && (
                                        <div className="mb-6 flex w-full flex-col text-sm text-muted-foreground">
                                            <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                Travel radius
                                            </div>
                                            <div className="text-[15px] text-foreground">
                                                {bookingSettings.travelRadiusKm} km
                                            </div>
                                        </div>
                                    )}

                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={openBookDialog}
                                        className="mb-3 self-start"
                                    >
                                        Book Enquiry
                                    </Button>

                                    <button
                                        type="button"
                                        className="self-start text-sm font-medium text-foreground underline-offset-2 hover:underline"
                                        aria-expanded={isBookingDetailsExpanded}
                                        onClick={() => setIsBookingDetailsExpanded((prev) => !prev)}
                                    >
                                        {isBookingDetailsExpanded ? "See less" : "See more"}
                                    </button>

                                    {isBookingDetailsExpanded && (
                                        <div className="mt-4 flex flex-col gap-4 border-t border-border/60 pt-4">
                                            {bookingSettings.localBookingsOnly && (
                                                <div className="text-[15px] text-foreground">Local bookings only</div>
                                            )}
                                            {bookingSettings.preferredEventTypes?.length ? (
                                                <div className="flex w-full flex-col text-sm text-muted-foreground">
                                                    <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                        Preferred events
                                                    </div>
                                                    <div className="text-[15px] text-foreground">
                                                        {bookingSettings.preferredEventTypes.join(", ")}
                                                    </div>
                                                </div>
                                            ) : null}
                                        </div>
                                    )}
                                </div>
                            )}

                            {isPeerifyArtistProfile && (
                                <div
                                    className={`flex flex-col bg-white p-6 md:order-[25] ${
                                        isCompact ? "rounded-none" : "rounded-[15px] border-0 bg-muted/20 shadow-lg"
                                    }`}
                                >
                                    <div className="mb-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Get Involved
                                    </div>
                                    <div className="mb-3 text-sm font-semibold text-foreground">
                                        Ways to get involved
                                    </div>
                                    <p className="mb-3 text-sm text-muted-foreground">
                                        Fans who pitch in are helping build a fairer, more sustainable ecosystem for
                                        artists — not donating to a cause.
                                    </p>
                                    <ul className="mb-4 list-disc space-y-1 pl-5 text-[15px] text-foreground">
                                        <li>Help make a show happen</li>
                                        <li>Join a tour crew</li>
                                        <li>Volunteer</li>
                                    </ul>
                                    <div className="text-xs text-muted-foreground">
                                        More ways to get involved are coming soon.
                                    </div>
                                </div>
                            )}

                            {/* Team card: right column, below Get Involved (2026-11-07). */}
                            {hasTeamCard && teamCard && circle._id && (
                                <div className="md:order-[26]">
                                    <TeamCard
                                        circleId={String(circle._id)}
                                        data={teamCard}
                                        viewerRole={viewerTeamRole}
                                        viewerOnCard={viewerOnTeamCard}
                                        isCompact={isCompact}
                                    />
                                </div>
                            )}

                            {/* Member reviews (reviews, step 7), when there are no highlights: renders only for
                                people who may write one. */}
                            {isPeerifyArtistProfile && !shouldShowReviewHighlights && circle.handle && (
                                <div className="empty:hidden md:order-[27]">
                                    <MemberReview
                                        circleHandle={circle.handle}
                                        artistName={circle.name}
                                        variant="card"
                                    />
                                </div>
                            )}

                            {shouldShowFundingPanel && (
                                <div className="md:order-[30]">
                                    <FundingPanel
                                        circleHandle={circle.handle || ""}
                                        asks={fundingPreviewAsks}
                                        canCreate={canCreateFundingAsk}
                                        visibility={fundingPanelVisibility}
                                    />
                                </div>
                            )}

                            {shouldShowUpcomingShiftsPanel && (
                                <div className="md:order-[40]">
                                    <UpcomingShiftsPanel
                                        circleHandle={circle.handle || ""}
                                        shifts={upcomingShiftTasks}
                                        visibility={upcomingShiftsVisibility}
                                    />
                                </div>
                            )}

                            {hasNeedsMatchingDetails && (
                                <div
                                    className={`flex flex-col bg-white p-6 md:order-[50] ${
                                        isCompact ? "rounded-none" : "rounded-[15px] border-0 bg-muted/20 shadow-lg"
                                    }`}
                                >
                                    <div className="mb-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Needs / Matching
                                    </div>

                                    {visibleNeeds.length > 0 && (
                                        <div className={hasMatchingOfferNeeds ? "mb-6 w-full" : "w-full"}>
                                            <div className="mb-2 text-xs font-medium uppercase text-muted-foreground">
                                                Needs
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {visibleNeeds.map((handle, index) => {
                                                    return renderSkillPopoverBadge(
                                                        handle,
                                                        `${handle}-${index}`,
                                                        "need",
                                                        matchingOfferNeedSet.has(handle)
                                                            ? matchedNeedBadgeClassName
                                                            : undefined,
                                                    );
                                                })}
                                                {hasMoreNeeds && (
                                                    <Badge
                                                        variant="outline"
                                                        className="cursor-pointer border-gray-300 bg-gray-100 text-sm font-medium text-gray-700 hover:bg-gray-200"
                                                        role="button"
                                                        tabIndex={0}
                                                        aria-expanded={isNeedsExpanded}
                                                        aria-label={
                                                            isNeedsExpanded
                                                                ? "Show fewer needs"
                                                                : `Show ${remainingNeedsCount} more needs`
                                                        }
                                                        onClick={() => setIsNeedsExpanded((prev) => !prev)}
                                                        onKeyDown={(event) => {
                                                            if (event.key === "Enter" || event.key === " ") {
                                                                event.preventDefault();
                                                                setIsNeedsExpanded((prev) => !prev);
                                                            }
                                                        }}
                                                    >
                                                        {isNeedsExpanded ? "Show less" : `+${remainingNeedsCount} more`}
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {hasMatchingOfferNeeds && (
                                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
                                            <div className="text-sm text-muted-foreground">
                                                You have {matchingOfferNeedHandles.length} matching{" "}
                                                {matchingOfferNeedHandles.length === 1 ? "skill" : "skills"}
                                            </div>
                                            {canContactCircle && (
                                                <div className="flex flex-wrap items-center gap-3">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        onClick={() => openContactDialog("offer_help")}
                                                    >
                                                        Offer Help
                                                    </Button>
                                                    <button
                                                        type="button"
                                                        className="text-xs text-muted-foreground underline-offset-2 hover:underline"
                                                        onClick={() => openContactDialog("ask_question")}
                                                    >
                                                        Ask a question first
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {shouldShowProfileStatus && (
                                <div
                                    className={`flex flex-col bg-white p-6 md:order-[60] ${
                                        isCompact ? "rounded-none" : "rounded-[15px] border-0 bg-muted/20 shadow-lg"
                                    }`}
                                >
                                    <div className="mb-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Relationship
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {profileStatusChips.map((chip) => (
                                            <Badge
                                                key={chip.key}
                                                variant="outline"
                                                className={`rounded-full border-0 px-3 py-1 text-sm font-medium shadow-none ${chip.className}`}
                                            >
                                                {chip.label}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {hasOverviewDetails && (
                                <div
                                    className={`flex flex-col bg-white p-6 md:order-[70] ${
                                        isCompact ? "rounded-none" : "rounded-[15px] border-0 bg-muted/20 shadow-lg"
                                    }`}
                                >
                                    <div className="mb-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        Overview
                                    </div>
                                    {circle.mission && (
                                        <div className="mb-6 flex w-full flex-col text-sm text-muted-foreground">
                                            <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                Mission
                                            </div>
                                            <div className="text-[15px] text-foreground">{circle.mission}</div>
                                        </div>
                                    )}

                                    {circle.location &&
                                        (circle.location.city || circle.location.region || circle.location.country) && (
                                            <div className="mb-6 flex w-full flex-col text-sm text-muted-foreground">
                                                <div className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                                                    Location
                                                </div>
                                                <div className="flex flex-row items-center text-foreground">
                                                    <MapPin className="mr-1.5 h-5 w-5 flex-shrink-0 text-muted-foreground" />
                                                    <span className="text-[15px]">
                                                        {[
                                                            circle.location.city,
                                                            circle.location.region,
                                                            circle.location.country,
                                                        ]
                                                            .filter(Boolean)
                                                            .join(", ")}
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                    {!isUserProfile && circle.causes && circle.causes.length > 0 && (
                                        <div className="mb-6 w-full">
                                            <div className="mb-2 text-xs font-medium uppercase text-muted-foreground">
                                                SDGs
                                            </div>
                                            <SdgList sdgHandles={circle.causes} className="grid-cols-4" />
                                        </div>
                                    )}

                                    {isUserProfile && visibleSkills.length > 0 && (
                                        <div className="mb-6 w-full">
                                            <div className="mb-2 text-xs font-medium uppercase text-muted-foreground">
                                                Top Skills & Offers
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {visibleSkills.map((handle) => {
                                                    return renderSkillPopoverBadge(handle, handle);
                                                })}
                                                {hasMoreSkills && (
                                                    <Badge
                                                        variant="outline"
                                                        className="cursor-pointer border-gray-300 bg-gray-100 text-sm font-medium text-gray-700 hover:bg-gray-200"
                                                        role="button"
                                                        tabIndex={0}
                                                        aria-expanded={isSkillsExpanded}
                                                        aria-label={
                                                            isSkillsExpanded
                                                                ? "Show fewer skills"
                                                                : `Show ${remainingSkillsCount} more skills`
                                                        }
                                                        onClick={() => setIsSkillsExpanded((prev) => !prev)}
                                                        onKeyDown={(event) => {
                                                            if (event.key === "Enter" || event.key === " ") {
                                                                event.preventDefault();
                                                                setIsSkillsExpanded((prev) => !prev);
                                                            }
                                                        }}
                                                    >
                                                        {isSkillsExpanded
                                                            ? "Show less"
                                                            : `+${remainingSkillsCount} more`}
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {isUserProfile && visibleInterests.length > 0 && (
                                        <div className="mb-6 w-full">
                                            <div className="mb-2 text-xs font-medium uppercase text-muted-foreground">
                                                Interests
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {visibleInterests.map((handle) => (
                                                    <Badge
                                                        key={handle}
                                                        variant="interest"
                                                        className="px-3 py-1 text-sm font-medium"
                                                    >
                                                        {getInterestLabel(handle)}
                                                    </Badge>
                                                ))}
                                                {hasMoreInterests && (
                                                    <Badge
                                                        variant="outline"
                                                        className="cursor-pointer border-gray-300 bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-200"
                                                        role="button"
                                                        tabIndex={0}
                                                        aria-expanded={isInterestsExpanded}
                                                        aria-label={
                                                            isInterestsExpanded
                                                                ? "Show fewer interests"
                                                                : `Show ${remainingInterestsCount} more interests`
                                                        }
                                                        onClick={() => setIsInterestsExpanded((prev) => !prev)}
                                                        onKeyDown={(event) => {
                                                            if (event.key === "Enter" || event.key === " ") {
                                                                event.preventDefault();
                                                                setIsInterestsExpanded((prev) => !prev);
                                                            }
                                                        }}
                                                    >
                                                        {isInterestsExpanded
                                                            ? "Show less"
                                                            : `+${remainingInterestsCount} more`}
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {circle.websiteUrl && (
                                        <div className="mb-6 w-full">
                                            <div className="mb-2 text-xs font-medium uppercase text-muted-foreground">
                                                Website
                                            </div>
                                            <a
                                                href={circle.websiteUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-2 break-all text-[15px] text-foreground underline"
                                            >
                                                <ExternalLink className="h-4 w-4 text-muted-foreground" />
                                                <span>{circle.websiteUrl}</span>
                                            </a>
                                        </div>
                                    )}
                                </div>
                            )}

                            {shouldShowVerifiedContributions && (
                                <div
                                    className={`bg-white p-6 md:order-[80] ${
                                        isCompact ? "rounded-none" : "rounded-[15px] border-0 bg-muted/20 shadow-lg"
                                    }`}
                                >
                                    <VerifiedContributionsPanel
                                        items={verifiedContributions}
                                        totalPublicCount={verifiedContributionPublicCount}
                                    />
                                </div>
                            )}

                            {shouldShowProofOfHumanity && proofOfHumanitySummary && (
                                <div className="md:order-[90]">
                                    <ProofOfHumanityCard circle={circle} summary={proofOfHumanitySummary} />
                                </div>
                            )}
                        </div>
                    </div>
                )}{" "}
                {/* <-- Added missing closing parenthesis */}
            </div>
            <Dialog open={isContactDialogOpen} onOpenChange={closeContactDialog}>
                <DialogContent className="sm:max-w-[520px]">
                    <DialogHeader>
                        <DialogTitle>
                            {isVenueBookingContact
                                ? `Send booking enquiry to ${circle.name}`
                                : contactType === "ask_question"
                                  ? "Ask the admins a question"
                                  : `Offer Help to ${circle.name}`}
                        </DialogTitle>
                        <DialogDescription>
                            {isVenueBookingContact
                                ? "Your enquiry will create a shared thread with this venue's admins."
                                : contactType === "ask_question"
                                  ? "Your question will create a shared thread with this circle&apos;s admins."
                                  : "Your message will create a shared thread with this circle&apos;s admins."}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <Textarea
                            className="focus-visible:border-[hsl(var(--button-primary))] focus-visible:ring-[hsl(var(--button-primary))]"
                            value={contactMessage}
                            onChange={(event) => {
                                setContactMessage(event.target.value);
                                if (contactError) {
                                    setContactError("");
                                }
                            }}
                            rows={5}
                            placeholder={
                                isVenueBookingContact
                                    ? "Share the artist, event idea, date range, audience size, and any production notes."
                                    : contactType === "ask_question"
                                      ? "What would you like to know about helping with this circle?"
                                      : "Write a short message about how you can help..."
                            }
                        />
                        {contactError && <p className="text-sm text-destructive">{contactError}</p>}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => closeContactDialog(false)}
                            disabled={isSendingContactMessage}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={sendContactMessage}
                            disabled={isSendingContactMessage || !contactMessage.trim()}
                        >
                            {isSendingContactMessage
                                ? "Sending..."
                                : isVenueBookingContact
                                  ? "Send Enquiry"
                                  : contactType === "ask_question"
                                    ? "Send Question"
                                    : "Send Message"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <PledgeDialog circle={circle} open={isPledgeDialogOpen} onOpenChange={setIsPledgeDialogOpen} />
            <Dialog
                open={isBookDialogOpen}
                onOpenChange={(open) => {
                    setIsBookDialogOpen(open);
                    if (!open) {
                        setBookingError("");
                    }
                }}
            >
                <DialogContent className="sm:max-w-[620px]">
                    <DialogHeader>
                        <DialogTitle>Booking enquiry for {circle.name}</DialogTitle>
                        <DialogDescription>
                            This is a booking enquiry only. It is not a confirmed booking and does not create a binding
                            agreement.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="space-y-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            void submitBookingEnquiry();
                        }}
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                placeholder="Booker location"
                                value={bookingForm.bookerLocation}
                                onChange={(event) =>
                                    setBookingForm((current) => ({ ...current, bookerLocation: event.target.value }))
                                }
                            />
                            <Input
                                placeholder="Event type"
                                value={bookingForm.eventType}
                                onChange={(event) =>
                                    setBookingForm((current) => ({ ...current, eventType: event.target.value }))
                                }
                            />
                            <Input
                                placeholder="Expected audience size"
                                type="number"
                                min="0"
                                value={bookingForm.expectedAudienceSize}
                                onChange={(event) =>
                                    setBookingForm((current) => ({
                                        ...current,
                                        expectedAudienceSize: event.target.value,
                                    }))
                                }
                            />
                            <Input
                                placeholder="Possible date or date range"
                                value={bookingForm.possibleDateRange}
                                onChange={(event) =>
                                    setBookingForm((current) => ({ ...current, possibleDateRange: event.target.value }))
                                }
                            />
                        </div>
                        <Input
                            placeholder="Venue / home setting"
                            value={bookingForm.setting}
                            onChange={(event) =>
                                setBookingForm((current) => ({ ...current, setting: event.target.value }))
                            }
                        />
                        <div className="grid gap-3 sm:grid-cols-2">
                            {PEERIFY_BOOKING_SUPPORT_OPTIONS.map((option) => (
                                <label key={option} className="flex items-start gap-3 rounded-lg border p-3 text-sm">
                                    <Checkbox
                                        checked={
                                            option === "Accommodation available"
                                                ? bookingForm.accommodationAvailable
                                                : option === "Local transport available"
                                                  ? bookingForm.localTransportAvailable
                                                  : option === "Food / hospitality available"
                                                    ? bookingForm.foodHospitalityAvailable
                                                    : bookingForm.soundEquipmentAvailable
                                        }
                                        onCheckedChange={(checked) =>
                                            updateBookingSupport(
                                                option === "Accommodation available"
                                                    ? "accommodationAvailable"
                                                    : option === "Local transport available"
                                                      ? "localTransportAvailable"
                                                      : option === "Food / hospitality available"
                                                        ? "foodHospitalityAvailable"
                                                        : "soundEquipmentAvailable",
                                                checked === true,
                                            )
                                        }
                                    />
                                    <span>{option}</span>
                                </label>
                            ))}
                        </div>
                        <Textarea
                            rows={5}
                            placeholder="Message to artist"
                            value={bookingForm.message}
                            onChange={(event) =>
                                setBookingForm((current) => ({ ...current, message: event.target.value }))
                            }
                        />
                        {bookingError && <p className="text-sm text-destructive">{bookingError}</p>}
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsBookDialogOpen(false)}
                                disabled={isSubmittingBooking}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmittingBooking}>
                                {isSubmittingBooking ? "Sending..." : "Send Booking Enquiry"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

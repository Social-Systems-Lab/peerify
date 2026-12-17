"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { Circle, FormSubmitResponse } from "@/models/models";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useForm, Controller, Control, FieldValues } from "react-hook-form";
import { saveAbout, setCrewEnabledAction, setPledgesEnabledAction } from "@/app/circles/[handle]/settings/about/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { CommunityGuidelinesSettingsCard } from "@/components/forms/circle-settings/community-guidelines-settings-card";
import { EventTagsSettings } from "@/components/forms/controls/event-tags-settings";
import { normalizeEventTags, type EventTagsValue } from "@/lib/peerify/event-tags";
import { isCommunityGuidelinesCompleted } from "@/lib/community-guidelines";
import { hasAboutText, hasCustomPicture, type VerificationReadiness } from "@/lib/verification-readiness";
import { VerificationReadinessChecklist } from "@/components/modules/verification/verification-readiness-checklist";
import {
    DynamicField,
    DynamicTextField,
    DynamicTextareaField,
    DynamicImageField,
    DynamicSwitchField,
    DynamicLocationField,
    DynamicArrayField,
    DynamicTagsField,
} from "@/components/forms/dynamic-field";
import { getUserPrivateAction } from "@/components/modules/home/actions";
import { useAtom } from "jotai";
import { userAtom } from "@/lib/data/atoms";
import { MultiImageUploader, ImageItem } from "@/components/forms/controls/multi-image-uploader";
import { socialPlatforms } from "@/lib/data/social";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckboxGroup } from "@/components/forms/genre-checkbox-group";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    getPeerifyArtistProfile,
    getPeerifyVenueProfile,
    hasPeerifyArtistIntent,
    isPeerifyArtistIdentity,
    isPeerifyManagedIdentity,
    isPeerifyVenueIdentity,
    getPeerifyActFormat,
    PEERIFY_ACT_FORMAT_OPTIONS,
    PEERIFY_ACT_OFFER_LABELS,
    PEERIFY_ACT_OFFERS,
    PEERIFY_BOOKING_ENQUIRIES_ENABLED,
    PEERIFY_CURRENCY_OPTIONS,
    PEERIFY_EVENT_TYPE_OPTIONS,
    PRIMARY_GENRE_OPTIONS,
    PRIMARY_GENRE_MAX_SELECTIONS,
    PEERIFY_MUSIC_LINK_LABELS,
    VENUE_TAG_OPTIONS,
    type PeerifyActFormat,
    type PeerifyMusicLinkKey,
    type PeerifyActOffer,
    type PeerifyArtistProfile,
    type PeerifyVenueProfile,
} from "@/lib/peerify/artist-profile";
import { canClearProfileLocation, getArtistSpotNotice, usesArtistMapSpot } from "@/lib/artist-map-spot";
import { ARTIST_LINK_RULES, describeInvalidArtistLinks, findInvalidArtistLinks } from "@/lib/peerify/artist-links";
import { checkPublicContactEmail, PUBLIC_CONTACT_EMAIL_NOTE } from "@/lib/peerify/artist-contact-email";
import { ArtistSpotNoticeBox } from "./artist-spot-notice";
import {
    ARTIST_SPOT_HINT,
    NEUTRAL_SPOT_HINT,
    VENUE_ADDRESS_VISIBILITY_HELP,
    VENUE_ADDRESS_VISIBILITY_OPTIONS,
} from "@/lib/profile-location-copy";
import { ABOUT_IMAGE_UPLOAD_MAX_BYTES, ABOUT_IMAGE_UPLOAD_MAX_MB } from "@/lib/image-upload-limits";
import { getCustomCoverImages } from "@/lib/default-heroes";

type AboutSettingsFormValues = {
    _id: any;
    name?: string;
    handle?: string;
    description?: string;
    content?: string;
    mission?: string;
    crewWelcomeMessage?: string;
    picture?: any;
    images?: ImageItem[];
    isPublic?: boolean;
    showAdminsPublicly?: boolean;
    mapVisible?: boolean;
    searchable?: boolean;
    location?: any;
    socialLinks?: any;
    websiteUrl?: string;
    representsOrganization?: boolean;
    organizationName?: string;
    officialEmail?: string;
    peerifyArtistIntent?: boolean;
    primaryGenres?: string[];
    primaryGenreOther?: string;
    defaultEventTags?: EventTagsValue;
    peerifyArtistProfile: {
        // "" = not chosen yet (the fallback from identityType applies).
        actFormat: PeerifyActFormat | "";
        actOffers: PeerifyActOffer[];
        artistTypes: string[];
        artistTypeOtherLabels: string[];
        genresText: string;
        baseCity: string;
        musicLinks: Record<string, string>;
        publicContactEmail: string;
        lookingFor: string[];
        bookingEnabled: boolean;
        bookingSettings: {
            localBookingsOnly: boolean;
            travelRadiusKm: string;
            preferredEventTypes: string[];
            minimumAudienceSize: string;
            preferredAudienceSize: string;
            baseFee: string;
            currency: string;
            needsAccommodation: boolean;
            needsTransport: boolean;
            needsMeal: boolean;
            technicalNeeds: string;
            notes: string;
        };
        availability: string;
    };
    peerifyVenueProfile: PeerifyVenueProfile;
};

const parseDelimitedList = (value?: string): string[] =>
    (value || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

const stringifyOptionalNumber = (value?: number): string => (typeof value === "number" ? String(value) : "");

const parseOptionalNumber = (value?: string): number | undefined => {
    if (!value?.trim()) {
        return undefined;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
};

const buildArtistProfileFormDefaults = (circle: Circle): AboutSettingsFormValues["peerifyArtistProfile"] => {
    const artistProfile = getPeerifyArtistProfile(circle);

    return {
        // Pre-selects the format identityType implies when none was chosen yet; saving stores it.
        actFormat: getPeerifyActFormat(circle) ?? "",
        actOffers: artistProfile.actOffers,
        artistTypes: artistProfile.artistTypes,
        artistTypeOtherLabels: artistProfile.artistTypeOtherLabels || [],
        genresText: artistProfile.genres.join(", "),
        baseCity: artistProfile.baseCity,
        musicLinks: {
            spotify: artistProfile.musicLinks.spotify || "",
            bandcamp: artistProfile.musicLinks.bandcamp || "",
            soundcloud: artistProfile.musicLinks.soundcloud || "",
            appleMusic: artistProfile.musicLinks.appleMusic || "",
            youtube: artistProfile.musicLinks.youtube || "",
            linktree: artistProfile.musicLinks.linktree || "",
            facebook: artistProfile.musicLinks.facebook || "",
            instagram: artistProfile.musicLinks.instagram || "",
            website: artistProfile.musicLinks.website || "",
        },
        // Only ever the stored public address: never the login email (Tim, 2026-12-06).
        publicContactEmail: artistProfile.publicContactEmail || "",
        lookingFor: artistProfile.lookingFor,
        bookingEnabled: artistProfile.bookingEnabled,
        bookingSettings: {
            localBookingsOnly: artistProfile.bookingSettings.localBookingsOnly === true,
            travelRadiusKm: stringifyOptionalNumber(artistProfile.bookingSettings.travelRadiusKm),
            preferredEventTypes: artistProfile.bookingSettings.preferredEventTypes || [],
            minimumAudienceSize: stringifyOptionalNumber(artistProfile.bookingSettings.minimumAudienceSize),
            preferredAudienceSize: stringifyOptionalNumber(artistProfile.bookingSettings.preferredAudienceSize),
            baseFee: stringifyOptionalNumber(artistProfile.bookingSettings.baseFee),
            currency: artistProfile.bookingSettings.currency || "",
            needsAccommodation: artistProfile.bookingSettings.needsAccommodation === true,
            needsTransport: artistProfile.bookingSettings.needsTransport === true,
            needsMeal: artistProfile.bookingSettings.needsMeal === true,
            technicalNeeds: artistProfile.bookingSettings.technicalNeeds || "",
            notes: artistProfile.bookingSettings.notes || "",
        },
        availability: artistProfile.availability || "",
    };
};

const buildVenueProfileFormDefaults = (circle: Circle): PeerifyVenueProfile => {
    const venueProfile = getPeerifyVenueProfile(circle);

    return {
        venueTags: venueProfile.venueTags || [],
        venueTagsOther: venueProfile.venueTagsOther || "",
        publicCity: venueProfile.publicCity || "",
        address: venueProfile.address || "",
        addressVisibility: venueProfile.addressVisibility || "private",
        capacityStanding: venueProfile.capacityStanding || "",
        capacitySeated: venueProfile.capacitySeated || "",
        typicalShowCapacity: venueProfile.typicalShowCapacity || "",
        accessibilityNotes: venueProfile.accessibilityNotes || "",
        agePolicy: venueProfile.agePolicy || "",
        paAvailable: venueProfile.paAvailable === true,
        inHouseEngineer: venueProfile.inHouseEngineer === true,
        backline: venueProfile.backline || "",
        lighting: venueProfile.lighting || "",
        loadInNotes: venueProfile.loadInNotes || "",
        parkingNotes: venueProfile.parkingNotes || "",
        minimumFee: venueProfile.minimumFee || "",
        doorSplit: venueProfile.doorSplit || "",
        houseCut: venueProfile.houseCut || "",
        peerifyFeeCoveredBy: venueProfile.peerifyFeeCoveredBy || "not_specified",
        availableDays: venueProfile.availableDays || "",
        typicalResponseTime: venueProfile.typicalResponseTime || "",
        bookingNote: venueProfile.bookingNote || "",
        bookingEnquiriesEnabled: venueProfile.bookingEnquiriesEnabled === true,
        greenRoom: venueProfile.greenRoom === true,
        foodDrink: venueProfile.foodDrink || "",
        accommodationHelp: venueProfile.accommodationHelp || "",
        localTransportHelp: venueProfile.localTransportHelp || "",
        merchTable: venueProfile.merchTable === true,
        guestListPolicy: venueProfile.guestListPolicy || "",
        houseRules: venueProfile.houseRules || "",
        soundCurfew: venueProfile.soundCurfew || "",
        cancellationPolicy: venueProfile.cancellationPolicy || "",
        safetyPolicy: venueProfile.safetyPolicy || "",
        website: venueProfile.website || "",
        contactEmail: venueProfile.contactEmail || "",
        phone: venueProfile.phone || "",
        otherInfo: venueProfile.otherInfo || "",
    };
};

const ArtistTextField = ({
    label,
    placeholder,
    description,
    value,
    onChange,
    type = "text",
    error,
}: {
    label: string;
    placeholder?: string;
    description?: string;
    value?: string;
    onChange: (value: string) => void;
    type?: string;
    error?: string;
}) => (
    <div className="space-y-2">
        <Label>{label}</Label>
        <Input
            type={type}
            placeholder={placeholder}
            value={value || ""}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(event.target.value)}
        />
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        {error ? (
            <p role="alert" className="text-sm text-destructive">
                {error}
            </p>
        ) : null}
    </div>
);

const ArtistTextareaField = ({
    label,
    placeholder,
    description,
    value,
    onChange,
    rows = 4,
}: {
    label: string;
    placeholder?: string;
    description?: string;
    value?: string;
    onChange: (value: string) => void;
    rows?: number;
}) => (
    <div className="space-y-2">
        <Label>{label}</Label>
        <Textarea
            rows={rows}
            placeholder={placeholder}
            value={value || ""}
            onChange={(event) => onChange(event.target.value)}
        />
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
    </div>
);

const PeerifySelectField = ({
    label,
    description,
    value,
    onChange,
    options,
}: {
    label: string;
    description?: string;
    value?: string;
    onChange: (value: string) => void;
    options: Array<{ value: string; label: string }>;
}) => (
    <div className="space-y-2">
        <Label>{label}</Label>
        <select
            className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={value || ""}
            onChange={(event) => onChange(event.target.value)}
        >
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
    </div>
);

const PeerifyCheckboxField = ({
    label,
    description,
    value,
    onChange,
}: {
    label: string;
    description?: string;
    value?: boolean;
    onChange: (value: boolean) => void;
}) => (
    <label className="flex items-start gap-3 rounded-lg border p-3 text-sm">
        <Checkbox checked={value === true} onCheckedChange={(checked) => onChange(checked === true)} />
        <span>
            <span className="block">{label}</span>
            {description ? <span className="mt-1 block text-muted-foreground">{description}</span> : null}
        </span>
    </label>
);

// Deliberately NOT part of the react-hook-form state the rest of this form shares — these
// toggles auto-save on click via their own server action (setCrewEnabledAction,
// setPledgesEnabledAction), the same pattern crew-member-rail.tsx's crewVisible Switch already
// uses (optimistic flip, revert + toast only on failure, no success toast for something this
// minor). Staying out of the shared form means neither direction of accidental interference is
// possible: clicking one never saves/discards unrelated unsaved Description/Content/Welcome
// Message edits, and clicking the form's own Save Changes button never resets one back to a stale
// default value.
const AutoSaveSwitch = ({
    id,
    label,
    onDescription,
    offDescription,
    errorMessage,
    initialValue,
    save,
}: {
    id: string;
    label: string;
    onDescription: string;
    offDescription: string;
    errorMessage: string;
    initialValue: boolean;
    save: (checked: boolean) => Promise<FormSubmitResponse>;
}) => {
    const { toast } = useToast();
    const [enabled, setEnabled] = useState(initialValue);
    const [isSaving, setIsSaving] = useState(false);
    const [justSaved, setJustSaved] = useState(false);

    const onToggle = async (checked: boolean) => {
        setIsSaving(true);
        setJustSaved(false);
        setEnabled(checked);
        const res = await save(checked);
        setIsSaving(false);
        if (!res.success) {
            setEnabled(!checked);
            toast({
                title: "Error",
                description: res.message || errorMessage,
                variant: "destructive",
            });
            return;
        }
        setJustSaved(true);
        window.setTimeout(() => setJustSaved(false), 1500);
    };

    return (
        <div className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
            <Label htmlFor={id}>
                <span className="block font-medium">{label}</span>
                <span className="mt-1 block text-muted-foreground">{enabled ? onDescription : offDescription}</span>
            </Label>
            <div className="flex shrink-0 items-center gap-2">
                {justSaved && <span className="text-xs text-muted-foreground">Saved</span>}
                <Switch
                    id={id}
                    checked={enabled}
                    onCheckedChange={onToggle}
                    disabled={isSaving}
                    // Scoped to this instance only (not switch.tsx's default styling) — matches the
                    // brand green used by Save Changes/Post (--button-primary), not Switch's own
                    // default on-color (--primary, a dark navy). Every other Switch in the app
                    // renders bare with no className override, so none is affected.
                    className="data-[state=checked]:bg-[hsl(var(--button-primary))]"
                />
            </div>
        </div>
    );
};

const CrewEnabledToggle = ({ circleId, initialValue }: { circleId: string; initialValue: boolean }) => (
    <AutoSaveSwitch
        id="crew-enabled-toggle"
        label="Enable Crew"
        onDescription="Fans can apply to join your Crew and see your Crew page."
        offDescription="Crew is hidden from your page. Existing Crew members and applications are kept — just not visible to fans."
        errorMessage="Failed to update Crew setting"
        initialValue={initialValue}
        save={(checked) => setCrewEnabledAction(circleId, checked)}
    />
);

const PledgesEnabledToggle = ({ circleId, initialValue }: { circleId: string; initialValue: boolean }) => (
    <AutoSaveSwitch
        id="pledges-enabled-toggle"
        label="Enable Pledges"
        onDescription="Fans can pledge interest in a show near them."
        offDescription="The Pledge button is hidden and new pledges are turned away. Existing pledges are kept on your Pledges dashboard."
        errorMessage="Failed to update Pledges setting"
        initialValue={initialValue}
        save={(checked) => setPledgesEnabledAction(circleId, checked)}
    />
);

const ADDRESS_VISIBILITY_OPTIONS = [...VENUE_ADDRESS_VISIBILITY_OPTIONS];

const PEERIFY_FEE_COVERED_BY_OPTIONS = [
    { value: "not_specified", label: "Not specified" },
    { value: "venue", label: "Venue" },
    { value: "artist", label: "Artist" },
    { value: "shared", label: "Shared" },
];

// Shared with anywhere else that needs the same list — see PEERIFY_CURRENCY_OPTIONS in
// artist-profile.ts for why this isn't the full ISO 4217 list.
const CURRENCY_OPTIONS: Array<{ value: string; label: string }> = [...PEERIFY_CURRENCY_OPTIONS];

interface AboutSettingsFormProps {
    circle: Circle;
    // The viewer's own pilot-signup-provisioned artist circle (see getAutoProvisionedArtistCircle
    // in src/lib/data/circle.ts), passed down only when this IS the viewer's own personal profile
    // and only while that artist circle is still unpublished — drives the "Step 1 of 2"/"Step 2 of
    // 2" onboarding framing below. Undefined/null for everyone else (fans, other viewers, or
    // artists who have already finished onboarding), in which case this form renders exactly as it
    // always has.
    ownAutoProvisionedArtistCircle?: Pick<Circle, "handle" | "name" | "publishStatus"> | null;
}

export function AboutSettingsForm({
    circle,
    ownAutoProvisionedArtistCircle,
}: AboutSettingsFormProps): React.ReactElement {
    const { toast } = useToast();
    const [user, setUser] = useAtom(userAtom);
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [bannerDismissed, setBannerDismissed] = useState(false);
    // Purely visual — collapsing/expanding never touches form state. Every field inside stays
    // mounted and registered with the shared form.control regardless of open state, so it still
    // submits with everything else on Save Changes. Defaults collapsed per request; no auto-expand
    // on error since nothing in this section has validation/error display today (no Zod schema for
    // PeerifyVenueProfile — see the field-by-field normalization in artist-profile.ts) and no other
    // Collapsible in the app auto-expands on error either.
    const [isVenueDetailsOpen, setIsVenueDetailsOpen] = useState(false);

    useEffect(() => {
        try {
            if (localStorage.getItem("peerify_personal_profile_banner_dismissed") === "true") {
                setBannerDismissed(true);
            }
        } catch {
            // localStorage unavailable (private mode etc.) — show banner
        }
    }, []);
    const isIndependentCircle = circle.circleType !== "user" && circle.circleLevel !== "profile_child";
    const isUserProfile = circle.circleType === "user";
    // Two-step pilot onboarding framing — mirrors the same completion bar
    // isPilotArtistCircleReadyToPublish (src/lib/data/circle.ts) checks server-side for the
    // artist circle, just evaluated here against the PERSONAL profile's own fields plus the
    // viewer's own communityGuidelinesAcceptance (read off userAtom, same as
    // CommunityGuidelinesSettingsCard does, since SAFE_CIRCLE_PROJECTION excludes that field).
    // Defensive on top of the caller's own filtering (page.tsx only passes this prop while the
    // artist circle isn't published yet) — checked again here so this component is correct on
    // its own terms regardless of what any caller passes: once the artist circle is published,
    // there's no meaningful "next step" left, so the Step 1/Step 2 onboarding framing below
    // (including the persistent "Continue to Step 2" banner) must not keep showing.
    const isArtistOnboarding =
        isUserProfile &&
        Boolean(ownAutoProvisionedArtistCircle) &&
        ownAutoProvisionedArtistCircle?.publishStatus !== "published";
    const step1PictureDone = hasCustomPicture(circle);
    const step1AboutDone = hasAboutText(circle);
    const step1GuidelinesDone = isCommunityGuidelinesCompleted(user?.communityGuidelinesAcceptance);
    const step1Ready = isArtistOnboarding && step1PictureDone && step1AboutDone && step1GuidelinesDone;
    const step1Readiness: VerificationReadiness = {
        isReady: step1Ready,
        title: "Step 1 of 2: Complete your personal profile",
        items: [
            { key: "picture", label: "Add a profile picture", complete: step1PictureDone },
            { key: "aboutText", label: "Add About text", complete: step1AboutDone },
            { key: "guidelines", label: "Sign the Community Guidelines", complete: step1GuidelinesDone },
        ],
    };
    // One-time celebratory modal for reaching step1Ready, tracked per-handle in localStorage
    // (same pattern as the welcome dialog in home-content.tsx). Once dismissed, the page still
    // shows a minimal persistent "Step 1 complete" line below so returning users don't lose
    // track of where they are — see the step1Ready render branch further down.
    const [showStep1Celebration, setShowStep1Celebration] = useState(false);
    const step1CelebrationStorageKey = circle.handle ? `peerify_step1_celebration_seen:${circle.handle}` : null;

    useEffect(() => {
        if (!step1Ready || !step1CelebrationStorageKey) {
            return;
        }

        try {
            if (!localStorage.getItem(step1CelebrationStorageKey)) {
                setShowStep1Celebration(true);
            }
        } catch {
            // localStorage unavailable (private mode etc.) — show the celebration anyway
            setShowStep1Celebration(true);
        }
    }, [step1Ready, step1CelebrationStorageKey]);

    const dismissStep1Celebration = () => {
        setShowStep1Celebration(false);
        if (step1CelebrationStorageKey) {
            try {
                localStorage.setItem(step1CelebrationStorageKey, "true");
            } catch {
                // localStorage unavailable — celebration just won't remember it was seen
            }
        }
    };
    const isPeerifyManagedVenueCircle = isPeerifyVenueIdentity(circle);
    const isPeerifyManagedArtistCircle = isPeerifyManagedIdentity(circle) && !isPeerifyManagedVenueCircle;
    const canEditPeerifyVenueProfile = isPeerifyManagedVenueCircle;
    // Broader than isPeerifyManagedArtistCircle — also covers non-managed circles with artist
    // intent, matching the same check Crew's own eligibility/force-enable logic uses
    // (isModuleEnabled, circle-tabs.tsx), so this field shows up for every circle that can
    // actually have a Crew.
    const isCrewEligibleCircle = isPeerifyArtistIdentity(circle);
    const artistProfileDefaults = buildArtistProfileFormDefaults(circle);
    const venueProfileDefaults = buildVenueProfileFormDefaults(circle);

    const form = useForm<AboutSettingsFormValues>({
        defaultValues: {
            _id: circle._id,
            name: circle.name || "",
            handle: circle.handle || "",
            description: circle.description || "",
            content: circle.content || "",
            mission: circle.mission || "",
            crewWelcomeMessage: circle.crewWelcomeMessage || "",
            picture: (circle.picture as any) || undefined, // Keep current picture for preview/update
            // cover: undefined as any, // Remove cover
            // Only real uploads: saved stock/default covers never show as an existing image
            images: getCustomCoverImages(circle.images).map(
                (media): ImageItem => ({
                    id: media.fileInfo.url, // Use URL as ID for existing
                    preview: media.fileInfo.url,
                    existingMediaUrl: media.fileInfo.url,
                }),
            ), // Initialize images state
            isPublic: circle.isPublic !== false, // Default to true if not set
            showAdminsPublicly: circle.showAdminsPublicly !== false, // Keep existing circles visible unless explicitly turned off
            // Opposite polarity from isPublic/showAdminsPublicly above: default OFF unless explicitly true.
            mapVisible: circle.mapVisible === true,
            searchable: circle.searchable === true,
            location: circle.location || {},
            socialLinks: circle.socialLinks || [],
            websiteUrl: circle.websiteUrl || "",
            representsOrganization: circle.representsOrganization === true,
            organizationName: circle.organizationName || "",
            officialEmail: circle.officialEmail || "",
            peerifyArtistIntent: hasPeerifyArtistIntent(circle),
            primaryGenres: getPeerifyArtistProfile(circle).primaryGenres || [],
            primaryGenreOther: getPeerifyArtistProfile(circle).primaryGenreOther || "",
            defaultEventTags: normalizeEventTags(circle.defaultEventTags) || {},
            peerifyArtistProfile: artistProfileDefaults,
            peerifyVenueProfile: venueProfileDefaults,
        },
    });

    const representsOrganization = form.watch("representsOrganization");
    const peerifyArtistIntent = form.watch("peerifyArtistIntent");
    const primaryGenres = form.watch("primaryGenres");
    const bookingEnabled = form.watch("peerifyArtistProfile.bookingEnabled");
    const venueBookingEnabled = form.watch("peerifyVenueProfile.bookingEnquiriesEnabled");
    const venueAddressVisibility = form.watch("peerifyVenueProfile.addressVisibility");
    const venueTags = form.watch("peerifyVenueProfile.venueTags");
    // Artist profiles whose location isn't a picked public spot yet (lib/artist-map-spot.ts). From the
    // form's value, so it goes away as soon as a spot is picked.
    const watchedLocation = form.watch("location");
    const artistSpotNotice = usesArtistMapSpot(circle)
        ? getArtistSpotNotice(watchedLocation, (circle.publishStatus ?? "published") === "published")
        : null;

    // Artist links (Tim, 2026-12-06): the error shows under a typed or stored value that fails the
    // https host check, and the form won't save until it's fixed or cleared (the server refuses too).
    // Only on artist profiles (the card is theirs; the old personal-profile artist path has no card).
    const watchedArtistLinks = form.watch("peerifyArtistProfile.musicLinks");
    const invalidArtistLinks = findInvalidArtistLinks(watchedArtistLinks);
    const watchedContactEmail = form.watch("peerifyArtistProfile.publicContactEmail");
    const contactEmailCheck = checkPublicContactEmail(watchedContactEmail);

    const onSubmit = async (data: AboutSettingsFormValues) => {
        const invalidLinks = findInvalidArtistLinks(data.peerifyArtistProfile?.musicLinks);
        if (isPeerifyManagedArtistCircle && Object.keys(invalidLinks).length > 0) {
            toast({
                title: "Error",
                description: describeInvalidArtistLinks(invalidLinks, PEERIFY_MUSIC_LINK_LABELS),
                variant: "destructive",
            });
            return;
        }
        const submittedContactEmail = checkPublicContactEmail(data.peerifyArtistProfile?.publicContactEmail);
        if (isPeerifyManagedArtistCircle && !submittedContactEmail.ok) {
            toast({
                title: "Error",
                description: `Public contact email: ${submittedContactEmail.error}`,
                variant: "destructive",
            });
            return;
        }
        setIsSubmitting(true);
        try {
            const peerifyArtistProfile: PeerifyArtistProfile = {
                ...(data.peerifyArtistProfile.actFormat ? { actFormat: data.peerifyArtistProfile.actFormat } : {}),
                actOffers: data.peerifyArtistProfile.actOffers,
                // No longer edited here (act format replaced the checkboxes); passed through as stored.
                artistTypes: data.peerifyArtistProfile.artistTypes,
                artistTypeOtherLabels: data.peerifyArtistProfile.artistTypeOtherLabels,
                baseCity: data.peerifyArtistProfile.baseCity?.trim() || "",
                genres: parseDelimitedList(data.peerifyArtistProfile.genresText),
                primaryGenres: (data.primaryGenres || []).slice(0, PRIMARY_GENRE_MAX_SELECTIONS),
                primaryGenreOther: (data.primaryGenres || []).includes("Other")
                    ? data.primaryGenreOther?.trim() || undefined
                    : undefined,
                musicLinks: Object.fromEntries(
                    Object.entries(data.peerifyArtistProfile.musicLinks).filter(
                        ([, value]) => (value?.trim().length ?? 0) > 0,
                    ),
                ),
                ...(data.peerifyArtistProfile.publicContactEmail?.trim()
                    ? { publicContactEmail: data.peerifyArtistProfile.publicContactEmail.trim() }
                    : {}),
                lookingFor: data.peerifyArtistProfile.lookingFor,
                bookingEnabled: data.peerifyArtistProfile.bookingEnabled,
                bookingSettings: {
                    localBookingsOnly: data.peerifyArtistProfile.bookingSettings.localBookingsOnly || undefined,
                    travelRadiusKm: parseOptionalNumber(data.peerifyArtistProfile.bookingSettings.travelRadiusKm),
                    preferredEventTypes: data.peerifyArtistProfile.bookingSettings.preferredEventTypes,
                    minimumAudienceSize: parseOptionalNumber(
                        data.peerifyArtistProfile.bookingSettings.minimumAudienceSize,
                    ),
                    preferredAudienceSize: parseOptionalNumber(
                        data.peerifyArtistProfile.bookingSettings.preferredAudienceSize,
                    ),
                    baseFee: parseOptionalNumber(data.peerifyArtistProfile.bookingSettings.baseFee),
                    currency: data.peerifyArtistProfile.bookingSettings.currency?.trim() || undefined,
                    needsAccommodation: data.peerifyArtistProfile.bookingSettings.needsAccommodation || undefined,
                    needsTransport: data.peerifyArtistProfile.bookingSettings.needsTransport || undefined,
                    needsMeal: data.peerifyArtistProfile.bookingSettings.needsMeal || undefined,
                    technicalNeeds: data.peerifyArtistProfile.bookingSettings.technicalNeeds?.trim() || undefined,
                    notes: data.peerifyArtistProfile.bookingSettings.notes?.trim() || undefined,
                },
                availability: data.peerifyArtistProfile.availability?.trim() || undefined,
            };
            const peerifyVenueProfile: PeerifyVenueProfile = {
                ...data.peerifyVenueProfile,
                venueTags: data.peerifyVenueProfile.venueTags || [],
                venueTagsOther: data.peerifyVenueProfile.venueTagsOther?.trim() || undefined,
                publicCity: data.peerifyVenueProfile.publicCity?.trim() || undefined,
                address: data.peerifyVenueProfile.address?.trim() || undefined,
                capacityStanding: data.peerifyVenueProfile.capacityStanding?.trim() || undefined,
                capacitySeated: data.peerifyVenueProfile.capacitySeated?.trim() || undefined,
                typicalShowCapacity: data.peerifyVenueProfile.typicalShowCapacity?.trim() || undefined,
                accessibilityNotes: data.peerifyVenueProfile.accessibilityNotes?.trim() || undefined,
                agePolicy: data.peerifyVenueProfile.agePolicy?.trim() || undefined,
                backline: data.peerifyVenueProfile.backline?.trim() || undefined,
                lighting: data.peerifyVenueProfile.lighting?.trim() || undefined,
                loadInNotes: data.peerifyVenueProfile.loadInNotes?.trim() || undefined,
                parkingNotes: data.peerifyVenueProfile.parkingNotes?.trim() || undefined,
                minimumFee: data.peerifyVenueProfile.minimumFee?.trim() || undefined,
                doorSplit: data.peerifyVenueProfile.doorSplit?.trim() || undefined,
                houseCut: data.peerifyVenueProfile.houseCut?.trim() || undefined,
                availableDays: data.peerifyVenueProfile.availableDays?.trim() || undefined,
                typicalResponseTime: data.peerifyVenueProfile.typicalResponseTime?.trim() || undefined,
                bookingNote: data.peerifyVenueProfile.bookingNote?.trim() || undefined,
                foodDrink: data.peerifyVenueProfile.foodDrink?.trim() || undefined,
                accommodationHelp: data.peerifyVenueProfile.accommodationHelp?.trim() || undefined,
                localTransportHelp: data.peerifyVenueProfile.localTransportHelp?.trim() || undefined,
                guestListPolicy: data.peerifyVenueProfile.guestListPolicy?.trim() || undefined,
                houseRules: data.peerifyVenueProfile.houseRules?.trim() || undefined,
                soundCurfew: data.peerifyVenueProfile.soundCurfew?.trim() || undefined,
                cancellationPolicy: data.peerifyVenueProfile.cancellationPolicy?.trim() || undefined,
                safetyPolicy: data.peerifyVenueProfile.safetyPolicy?.trim() || undefined,
                website: data.peerifyVenueProfile.website?.trim() || undefined,
                contactEmail: data.peerifyVenueProfile.contactEmail?.trim() || undefined,
                phone: data.peerifyVenueProfile.phone?.trim() || undefined,
                otherInfo: data.peerifyVenueProfile.otherInfo?.trim() || undefined,
            };

            const result = await saveAbout({
                ...data,
                peerifyArtistIntent: data.peerifyArtistIntent,
                peerifyArtistProfile,
                peerifyVenueProfile,
            });
            if (result.success) {
                toast({
                    title: "Success",
                    description: isUserProfile
                        ? "Personal profile updated successfully"
                        : `${circle.name || "Circle"} profile updated successfully`,
                });
                let userData = await getUserPrivateAction();
                setUser(userData);

                if (result.newHandle) {
                    const newPath = `/circles/${result.newHandle}/settings/about`;
                    console.log(`Handle changed, redirecting to: ${newPath}`);
                    router.push(newPath);
                } else {
                    router.refresh();
                }
            } else {
                toast({
                    title: "Error",
                    description: result.message || "Failed to update circle profile",
                    variant: "destructive",
                });
            }
        } catch (error) {
            // This catch block is what actually renders the "Error" toast — including for any
            // bare-.trim()-on-undefined crash before saveAbout() is ever called (e.g. a
            // Controller field with no seeded defaultValue). It previously swallowed the error
            // with no console.error, which is why such a crash showed nothing in devtools.
            console.error("AboutSettingsForm onSubmit failed:", error);
            const message = error instanceof Error ? error.message : "An unexpected error occurred";
            const hasPendingImageUploads =
                form.getValues("picture") instanceof File ||
                form.getValues("images")?.some((imageItem) => imageItem.file instanceof File);
            const uploadMessage =
                hasPendingImageUploads && message === "An unexpected response was received from the server."
                    ? `The image upload was rejected by the server. Please upload images under ${ABOUT_IMAGE_UPLOAD_MAX_MB} MB.`
                    : message;
            toast({
                title: "Error",
                description: uploadMessage,
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderSaveButton = () => (
        <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save Changes"}
        </Button>
    );

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="formatted space-y-6">
                {isArtistOnboarding ? (
                    step1Ready ? (
                        <>
                            <Dialog
                                open={showStep1Celebration}
                                onOpenChange={(open) => {
                                    if (!open) {
                                        dismissStep1Celebration();
                                    }
                                }}
                            >
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Step 1 of 2 complete — your personal profile is ready</DialogTitle>
                                        <DialogDescription>
                                            Next, finish your public artist profile: add a picture, add About text, and
                                            set your map location.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <DialogFooter>
                                        <Button asChild size="sm" onClick={dismissStep1Celebration}>
                                            <Link
                                                href={`/circles/${ownAutoProvisionedArtistCircle?.handle}/settings/about`}
                                            >
                                                Continue to Step 2: Complete your artist profile &rarr;
                                            </Link>
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                            <p className="text-sm text-emerald-900">
                                Step 1 complete —{" "}
                                <Link
                                    href={`/circles/${ownAutoProvisionedArtistCircle?.handle}/settings/about`}
                                    className="font-medium underline"
                                >
                                    Continue to Step 2 &rarr;
                                </Link>
                            </p>
                        </>
                    ) : (
                        <VerificationReadinessChecklist readiness={step1Readiness} />
                    )
                ) : (
                    isUserProfile &&
                    !bannerDismissed && (
                        <div className="rounded-lg border border-l-4 border-amber-200 border-l-amber-500 bg-amber-50 p-4 text-sm text-amber-950">
                            <p className="font-medium">This is your personal profile</p>
                            <p className="mt-1 text-amber-900">
                                It&apos;s private by default and represents you as a person.
                            </p>
                            <p className="mt-1 text-amber-900">
                                Artists, bands, and venues are separate identities. To create one, use the + Create
                                button in the left sidebar.
                            </p>
                            <div className="mt-3 flex justify-end">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-auto p-0 text-xs text-amber-700 hover:bg-transparent hover:text-amber-900"
                                    onClick={() => {
                                        setBannerDismissed(true);
                                        try {
                                            localStorage.setItem("peerify_personal_profile_banner_dismissed", "true");
                                        } catch {
                                            // localStorage unavailable — dismiss for this session only
                                        }
                                    }}
                                >
                                    Don&apos;t show me this again
                                </Button>
                            </div>
                        </div>
                    )
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Basic Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Controller
                            name="name"
                            control={form.control as unknown as Control}
                            render={({ field }) => (
                                <DynamicTextField
                                    field={{ name: "name", type: "text", label: "Name", required: true }}
                                    formField={field}
                                    control={form.control as unknown as Control}
                                />
                            )}
                        />

                        <Controller
                            name="handle"
                            control={form.control as unknown as Control}
                            render={({ field }) => (
                                <DynamicTextField
                                    field={{
                                        name: "handle",
                                        type: "text",
                                        label: "Handle",
                                        placeholder: "handle",
                                        description: {
                                            circle: "Choose a unique handle that will identify the circle on the platform.",
                                            user: "Choose a unique handle to identify yourself on Peerify.",
                                        },
                                        required: true,
                                    }}
                                    formField={field}
                                    control={form.control as unknown as Control}
                                    isUser={isUserProfile}
                                />
                            )}
                        />

                        {(!isIndependentCircle || !representsOrganization) && !isPeerifyManagedVenueCircle ? (
                            <Controller
                                name="websiteUrl"
                                control={form.control as unknown as Control}
                                render={({ field }) => (
                                    <DynamicTextField
                                        field={{
                                            name: "websiteUrl",
                                            type: "text",
                                            label: "Website",
                                            placeholder: "https://your-website.org",
                                            description: {
                                                circle: "Your community or organization website.",
                                                user: "Add your personal website, if you have one.",
                                            },
                                        }}
                                        formField={field}
                                        control={form.control as unknown as Control}
                                        isUser={isUserProfile}
                                    />
                                )}
                            />
                        ) : null}

                        {isIndependentCircle ? (
                            <div className="space-y-4 rounded-lg border bg-slate-50 p-4">
                                <div className="space-y-1">
                                    <h3 className="font-medium">Organization Claim</h3>
                                    <p className="text-sm text-muted-foreground">
                                        Independent circles that represent an existing organization may require extra
                                        verification, such as an official email tied to that organization.
                                    </p>
                                </div>

                                <Controller
                                    name="representsOrganization"
                                    control={form.control as unknown as Control}
                                    render={({ field }) => (
                                        <DynamicSwitchField
                                            field={{
                                                name: "representsOrganization",
                                                type: "switch",
                                                label: "This circle represents an existing organization",
                                            }}
                                            formField={field}
                                            control={form.control as unknown as Control}
                                        />
                                    )}
                                />

                                {representsOrganization ? (
                                    <div className="space-y-4">
                                        <Controller
                                            name="organizationName"
                                            control={form.control as unknown as Control}
                                            render={({ field }) => (
                                                <DynamicTextField
                                                    field={{
                                                        name: "organizationName",
                                                        type: "text",
                                                        label: "Official organization name",
                                                        placeholder: "Official organization name",
                                                        description:
                                                            "Store the formal organization name exactly as admins should review it.",
                                                    }}
                                                    formField={field}
                                                    control={form.control as unknown as Control}
                                                />
                                            )}
                                        />

                                        <Controller
                                            name="websiteUrl"
                                            control={form.control as unknown as Control}
                                            render={({ field }) => (
                                                <DynamicTextField
                                                    field={{
                                                        name: "websiteUrl",
                                                        type: "text",
                                                        label: "Official website",
                                                        placeholder: "https://organization.org",
                                                        description:
                                                            "This website is used as organization-claim evidence during verification review.",
                                                    }}
                                                    formField={field}
                                                    control={form.control as unknown as Control}
                                                />
                                            )}
                                        />

                                        <Controller
                                            name="officialEmail"
                                            control={form.control as unknown as Control}
                                            render={({ field }) => (
                                                <DynamicTextField
                                                    field={{
                                                        name: "officialEmail",
                                                        type: "text",
                                                        label: "Official email",
                                                        placeholder: "name@organization.org",
                                                        description:
                                                            "Use an email address connected to the organization if available.",
                                                    }}
                                                    formField={field}
                                                    control={form.control as unknown as Control}
                                                />
                                            )}
                                        />
                                    </div>
                                ) : null}
                            </div>
                        ) : null}

                        <Controller
                            name="description"
                            control={form.control as unknown as Control}
                            render={({ field }) => (
                                <DynamicTextareaField
                                    field={{
                                        name: "description",
                                        type: "textarea",
                                        label: "Description",
                                        placeholder: isUserProfile
                                            ? "A brief introduction to me, one or two sentences long."
                                            : "Description",
                                        description: {
                                            circle: "Describe the circle in a few words.",
                                            user: "This is the text that will show up under your name on your profile page.",
                                        },
                                        maxLength: 200,
                                    }}
                                    formField={field}
                                    control={form.control as unknown as Control}
                                    isUser={isUserProfile}
                                />
                            )}
                        />

                        {/* Hidden for personal, Artist, and Venue profiles per request: re-enable by removing this condition */}
                        {!isUserProfile && !isPeerifyManagedArtistCircle && !isPeerifyManagedVenueCircle && (
                            <Controller
                                name="mission"
                                control={form.control as unknown as Control}
                                render={({ field }) => (
                                    <DynamicTextareaField
                                        field={{
                                            name: "mission",
                                            type: "textarea",
                                            label: { user: "Your Mission", circle: "Mission" },
                                            placeholder: "Description",
                                            description: {
                                                circle: "Define the circle's purpose and the change it wants to see in the world.",
                                                user: "Define your purpose and the change you want to see in the world.",
                                            },
                                            maxLength: 500,
                                        }}
                                        formField={field}
                                        control={form.control as unknown as Control}
                                    />
                                )}
                            />
                        )}

                        <Controller
                            name="content"
                            control={form.control as unknown as Control}
                            render={({ field }) => (
                                <DynamicTextareaField
                                    field={{
                                        name: "content",
                                        type: "textarea",
                                        label: "Content",
                                        placeholder: isUserProfile
                                            ? "A longer description for the About section."
                                            : "Detailed information about your circle",
                                        description: isUserProfile
                                            ? "This is your longer presentation text."
                                            : undefined,
                                    }}
                                    formField={field}
                                    control={form.control as unknown as Control}
                                />
                            )}
                        />
                    </CardContent>
                </Card>

                {/* Section-level checkpoint after Basic Information. Renders for every circle type. */}
                {renderSaveButton()}

                {/* Venue-only: a circle-level default only makes sense for a fixed venue space.
                    Personal profiles and Artist-type circles (Solo Artist/Band/DJ/Producer) host
                    one-off or infrequent events in varying spaces, so they tag each event
                    individually instead (see event-form.tsx's per-event tag picker). Snapshotted
                    onto each new Event at creation (createEventAction,
                    circles/[handle]/events/actions.ts) via circle.defaultEventTags; independently
                    overridable per event afterward. */}
                {isPeerifyManagedVenueCircle && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Default event tags</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Controller
                                name="defaultEventTags"
                                control={form.control}
                                render={({ field }) => (
                                    // This card only ever renders for venue circles (isPeerifyManagedVenueCircle
                                    // above), so hiding "Venue type" here is unconditional - it's always
                                    // redundant with the venue's own venueTags in this context.
                                    <EventTagsSettings value={field.value} onChange={field.onChange} hideVenueType />
                                )}
                            />
                        </CardContent>
                    </Card>
                )}

                {/* Venue's form is long enough that the top Save Changes button scrolls out of
                    view by the time the tags section is filled in — a second one here (gated the
                    same as the tags card, so it only shows where that scroll distance exists)
                    saves a trip back to the top. Same renderSaveButton() as every other call site
                    in this form, not a separate submit path. */}
                {isPeerifyManagedVenueCircle && renderSaveButton()}

                {isCrewEligibleCircle && (
                    // Moved to sit directly before Artist Identity (was previously inline between
                    // Description and Content in Basic Information) — reads as artist-facing
                    // configuration alongside Artist Identity rather than a general About field.
                    // isCrewEligibleCircle is broader than isPeerifyManagedArtistCircle (also
                    // covers non-managed circles with artist intent), so this can render even when
                    // the Artist Identity card below doesn't — still a sensible position either
                    // way, right after the Basic Information checkpoint.
                    // id + scrollMarginTop let the "Edit your Crew welcome message" link on the
                    // Crew Applications settings page (crew-applications.tsx) deep-link straight
                    // here via #crew-welcome-message — same scroll-offset convention post-list.tsx
                    // uses for its #post-{id} anchors, so the field doesn't land tucked under the
                    // fixed header. Next.js's router already scrolls a navigated-to hash into view
                    // on its own; this just gives it a target and clears the header.
                    // Bordered container matches the Organization Claim section's convention
                    // (space-y-4 rounded-lg border bg-slate-50 p-4 + heading/description) — this is
                    // a distinct, Crew-specific setting, not just another general About field.
                    <div
                        id="crew-welcome-message"
                        style={{ scrollMarginTop: "140px" }}
                        className="space-y-4 rounded-lg border bg-slate-50 p-4"
                    >
                        <div className="space-y-1">
                            <h3 className="font-medium">Crew</h3>
                            <p className="text-sm text-muted-foreground">
                                Shown to fans before they apply to join your Crew.
                            </p>
                        </div>
                        <CrewEnabledToggle circleId={circle._id ?? ""} initialValue={circle.crewEnabled !== false} />
                        <Controller
                            name="crewWelcomeMessage"
                            control={form.control as unknown as Control}
                            render={({ field }) => (
                                <DynamicTextareaField
                                    field={{
                                        name: "crewWelcomeMessage",
                                        type: "textarea",
                                        label: "Welcome Message",
                                        placeholder:
                                            "Thanks for wanting to help support us on tour! Tell us a bit about how you'd like to get involved and we'll be in touch.",
                                        description:
                                            "Leave blank to use the default message shown above as a placeholder.",
                                        maxLength: 300,
                                    }}
                                    formField={field}
                                    control={form.control as unknown as Control}
                                />
                            )}
                        />
                    </div>
                )}

                {/* Same circles that show the Pledge button (isPeerifyArtistIdentity). */}
                {isCrewEligibleCircle && (
                    <div className="space-y-4 rounded-lg border bg-slate-50 p-4">
                        <div className="space-y-1">
                            <h3 className="font-medium">Pledges</h3>
                            <p className="text-sm text-muted-foreground">
                                A pledge is not a ticket purchase. It shows you where fans would come to a show.
                            </p>
                        </div>
                        <PledgesEnabledToggle circleId={circle._id ?? ""} initialValue={circle.pledgesEnabled !== false} />
                    </div>
                )}

                {isPeerifyManagedArtistCircle ? (
                    <Card>
                        <CardHeader>
                            <CardTitle>Artist Identity</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="rounded-lg border bg-slate-50 p-4 text-sm text-muted-foreground">
                                This managed identity is published as a public Peerify artist.
                            </div>

                            {peerifyArtistIntent || isPeerifyManagedArtistCircle ? (
                                <>
                                    <Controller
                                        name="peerifyArtistProfile.actFormat"
                                        control={form.control}
                                        render={({ field }) => (
                                            <div className="space-y-3">
                                                <div>
                                                    <Label>Act format</Label>
                                                    <p className="mt-1 text-sm text-muted-foreground">
                                                        How this act performs. Also sets the default picture.
                                                    </p>
                                                </div>
                                                <div className="grid gap-3 sm:grid-cols-3">
                                                    {PEERIFY_ACT_FORMAT_OPTIONS.map((option) => (
                                                        <button
                                                            key={option.value}
                                                            type="button"
                                                            aria-pressed={field.value === option.value}
                                                            onClick={() => field.onChange(option.value)}
                                                            className={cn(
                                                                "rounded-lg border p-3 text-left text-sm font-medium transition-colors",
                                                                field.value === option.value
                                                                    ? "border-primary bg-primary/5"
                                                                    : "hover:border-primary/40",
                                                            )}
                                                        >
                                                            {option.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    />

                                    <Controller
                                        name="peerifyArtistProfile.actOffers"
                                        control={form.control}
                                        render={({ field }) => (
                                            <CheckboxGroup
                                                label="What you do"
                                                description="Pick everything this act offers. Fans and hosts can filter by these."
                                                options={PEERIFY_ACT_OFFERS}
                                                values={field.value || []}
                                                onChange={field.onChange}
                                                getOptionLabel={(option) =>
                                                    PEERIFY_ACT_OFFER_LABELS[option as keyof typeof PEERIFY_ACT_OFFER_LABELS]
                                                }
                                            />
                                        )}
                                    />

                                    <Controller
                                        name="peerifyArtistProfile.artistTypeOtherLabels"
                                        control={form.control}
                                        render={({ field }) => (
                                            <DynamicTagsField
                                                field={{
                                                    name: "peerifyArtistProfile.artistTypeOtherLabels",
                                                    type: "tags",
                                                    label: "Describe your act (optional)",
                                                    description:
                                                        "Add one or more labels — press Enter after each (e.g. Comedian, Poet).",
                                                }}
                                                formField={field}
                                                control={form.control as unknown as Control}
                                            />
                                        )}
                                    />

                                    <Controller
                                        name="primaryGenres"
                                        control={form.control}
                                        render={({ field }) => (
                                            <CheckboxGroup
                                                label="Primary genre"
                                                labelClassName="text-base font-semibold"
                                                description={
                                                    <>
                                                        Pick up to{" "}
                                                        <strong>{PRIMARY_GENRE_MAX_SELECTIONS} genres</strong> that best
                                                        identify this act. Used to match and filter this artist in
                                                        search.
                                                    </>
                                                }
                                                options={PRIMARY_GENRE_OPTIONS}
                                                values={field.value || []}
                                                onChange={field.onChange}
                                                maxSelections={PRIMARY_GENRE_MAX_SELECTIONS}
                                            />
                                        )}
                                    />

                                    {(primaryGenres || []).includes("Other") ? (
                                        <Controller
                                            name="primaryGenreOther"
                                            control={form.control}
                                            render={({ field }) => (
                                                <ArtistTextField
                                                    label="Primary genre (other)"
                                                    placeholder="e.g. fluffmetal"
                                                    value={field.value}
                                                    onChange={field.onChange}
                                                />
                                            )}
                                        />
                                    ) : null}

                                    <Controller
                                        name="peerifyArtistProfile.genresText"
                                        control={form.control}
                                        render={({ field }) => (
                                            <ArtistTextField
                                                label="Genres / sound tags"
                                                placeholder="Indie folk, dream pop, ambient"
                                                description="Comma-separated tags."
                                                value={field.value}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />
                                </>
                            ) : null}
                        </CardContent>
                    </Card>
                ) : null}

                {/* Same renderSaveButton() as every other call site in this form (see the Venue
                    equivalent above) — placed right after Primary Genre so it's reachable without
                    scrolling back to the top of a long Artist Identity section. */}
                {isPeerifyManagedArtistCircle ? renderSaveButton() : null}

                {/* Hidden while PEERIFY_BOOKING_ENQUIRIES_ENABLED is off; the stored values stay in
                    the form's defaults, so saving other sections leaves them unchanged. */}
                {isPeerifyManagedArtistCircle && PEERIFY_BOOKING_ENQUIRIES_ENABLED ? (
                    <Card>
                        <CardHeader>
                            <CardTitle>Booking enquiries</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <Controller
                                name="peerifyArtistProfile.bookingEnabled"
                                control={form.control}
                                render={({ field }) => (
                                    <div className="space-y-2 rounded-lg border p-4">
                                        <Label>Booking enquiries</Label>
                                        <div className="flex items-center gap-3">
                                            <Checkbox
                                                checked={field.value}
                                                onCheckedChange={(checked) => field.onChange(checked === true)}
                                            />
                                            <p className="text-sm text-muted-foreground">
                                                Show a public booking enquiry flow on this artist profile.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            />

                            <Collapsible open={bookingEnabled}>
                                <CollapsibleContent className="space-y-6">
                                    <div className="space-y-6 rounded-lg border bg-slate-50 p-4">
                                        <div className="grid gap-4 md:grid-cols-2">
                                            <Controller
                                                name="peerifyArtistProfile.bookingSettings.localBookingsOnly"
                                                control={form.control}
                                                render={({ field }) => (
                                                    <div className="space-y-2 rounded-lg border bg-white p-4">
                                                        <Label>Local bookings only</Label>
                                                        <div className="flex items-center gap-3">
                                                            <Checkbox
                                                                checked={field.value}
                                                                onCheckedChange={(checked) =>
                                                                    field.onChange(checked === true)
                                                                }
                                                            />
                                                            <p className="text-sm text-muted-foreground">
                                                                Limit public bookings to local events.
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}
                                            />
                                            <Controller
                                                name="peerifyArtistProfile.bookingSettings.travelRadiusKm"
                                                control={form.control}
                                                render={({ field }) => (
                                                    <ArtistTextField
                                                        label="Travel radius (km)"
                                                        type="number"
                                                        value={field.value}
                                                        onChange={field.onChange}
                                                    />
                                                )}
                                            />
                                        </div>

                                        <Controller
                                            name="peerifyArtistProfile.bookingSettings.preferredEventTypes"
                                            control={form.control}
                                            render={({ field }) => (
                                                <CheckboxGroup
                                                    label="Preferred event types"
                                                    options={PEERIFY_EVENT_TYPE_OPTIONS}
                                                    values={field.value || []}
                                                    onChange={field.onChange}
                                                />
                                            )}
                                        />

                                        <div className="grid gap-4 md:grid-cols-2">
                                            <Controller
                                                name="peerifyArtistProfile.bookingSettings.baseFee"
                                                control={form.control}
                                                render={({ field }) => (
                                                    <ArtistTextField
                                                        label="Base fee"
                                                        type="number"
                                                        value={field.value}
                                                        onChange={field.onChange}
                                                    />
                                                )}
                                            />
                                            <Controller
                                                name="peerifyArtistProfile.bookingSettings.currency"
                                                control={form.control}
                                                render={({ field }) => {
                                                    const currencyOptions = field.value
                                                        ? CURRENCY_OPTIONS.some(
                                                              (option) => option.value === field.value,
                                                          )
                                                            ? CURRENCY_OPTIONS
                                                            : [
                                                                  ...CURRENCY_OPTIONS,
                                                                  {
                                                                      value: field.value,
                                                                      label: `${field.value} (currently saved)`,
                                                                  },
                                                              ]
                                                        : CURRENCY_OPTIONS;
                                                    return (
                                                        <PeerifySelectField
                                                            label="Currency"
                                                            options={currencyOptions}
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    );
                                                }}
                                            />
                                        </div>

                                        <div className="grid gap-4 md:grid-cols-2">
                                            <Controller
                                                name="peerifyArtistProfile.bookingSettings.technicalNeeds"
                                                control={form.control}
                                                render={({ field }) => (
                                                    <ArtistTextareaField
                                                        label="Technical needs"
                                                        placeholder="PA, microphones, backline, monitors..."
                                                        value={field.value}
                                                        onChange={field.onChange}
                                                        rows={4}
                                                    />
                                                )}
                                            />
                                            <Controller
                                                name="peerifyArtistProfile.bookingSettings.notes"
                                                control={form.control}
                                                render={({ field }) => (
                                                    <ArtistTextareaField
                                                        label="Booking notes"
                                                        placeholder="Anything hosts should know before reaching out."
                                                        value={field.value}
                                                        onChange={field.onChange}
                                                        rows={4}
                                                    />
                                                )}
                                            />
                                        </div>
                                    </div>
                                </CollapsibleContent>
                            </Collapsible>

                            <Controller
                                name="peerifyArtistProfile.availability"
                                control={form.control}
                                render={({ field }) => (
                                    <ArtistTextareaField
                                        label="Availability / general booking note"
                                        placeholder="Touring in Scandinavia this autumn, open to house concerts and community spaces."
                                        value={field.value}
                                        onChange={field.onChange}
                                    />
                                )}
                            />
                        </CardContent>
                    </Card>
                ) : null}

                {/* Same renderSaveButton() as every other call site in this form (see the Venue
                    equivalent above) — the Booking enquiries card gets long once expanded, so this
                    saves a trip back to the top. Skipped with the card, or it would sit right after
                    the checkpoint above it. */}
                {isPeerifyManagedArtistCircle && PEERIFY_BOOKING_ENQUIRIES_ENABLED ? renderSaveButton() : null}

                {isPeerifyManagedArtistCircle ? (
                    <Card>
                        <CardHeader>
                            <CardTitle>Music and social links</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm text-muted-foreground">
                                Add the places where people can hear, buy or follow this project. Links must
                                start with https://.
                            </p>
                            <div className="grid gap-4 md:grid-cols-2">
                                {(Object.keys(ARTIST_LINK_RULES) as PeerifyMusicLinkKey[]).map((key) => (
                                    <Controller
                                        key={key}
                                        name={`peerifyArtistProfile.musicLinks.${key}` as const}
                                        control={form.control}
                                        render={({ field }) => (
                                            <ArtistTextField
                                                label={PEERIFY_MUSIC_LINK_LABELS[key]}
                                                placeholder={ARTIST_LINK_RULES[key].placeholder}
                                                value={field.value}
                                                onChange={field.onChange}
                                                error={invalidArtistLinks[key]}
                                            />
                                        )}
                                    />
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ) : null}

                {isPeerifyManagedArtistCircle ? (
                    <Card>
                        <CardHeader>
                            <CardTitle>Public contact email</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Controller
                                name="peerifyArtistProfile.publicContactEmail"
                                control={form.control}
                                render={({ field }) => (
                                    <ArtistTextField
                                        label="Public contact email"
                                        placeholder="booking@yourband.com"
                                        type="email"
                                        value={field.value}
                                        onChange={field.onChange}
                                        description={PUBLIC_CONTACT_EMAIL_NOTE}
                                        error={contactEmailCheck.ok ? undefined : contactEmailCheck.error}
                                    />
                                )}
                            />
                        </CardContent>
                    </Card>
                ) : null}

                {canEditPeerifyVenueProfile ? (
                    <Card>
                        <CardHeader>
                            <CardTitle>Venue Identity</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-8">
                            <div className="rounded-lg border bg-slate-50 p-4 text-sm text-muted-foreground">
                                This managed identity is published as a public Peerify venue.
                            </div>

                            <section className="space-y-4">
                                <h3 className="font-medium">Venue basics</h3>
                                <div className="grid gap-4 md:grid-cols-2">
                                    <Controller
                                        name="peerifyVenueProfile.venueTags"
                                        control={form.control}
                                        render={({ field }) => (
                                            <CheckboxGroup
                                                label="Venue tags"
                                                description="Pick everything that applies to this venue."
                                                options={VENUE_TAG_OPTIONS}
                                                values={field.value || []}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />

                                    {(venueTags || []).includes("Other") ? (
                                        <Controller
                                            name="peerifyVenueProfile.venueTagsOther"
                                            control={form.control}
                                            render={({ field }) => (
                                                <ArtistTextField
                                                    label="Venue tag (other)"
                                                    placeholder="e.g. Rooftop"
                                                    value={field.value}
                                                    onChange={field.onChange}
                                                />
                                            )}
                                        />
                                    ) : null}

                                    <Controller
                                        name="peerifyVenueProfile.publicCity"
                                        control={form.control}
                                        render={({ field }) => (
                                            <ArtistTextField
                                                label="Public city / area"
                                                placeholder="Stockholm, Sodermalm"
                                                description="Shown publicly when the full address is private or approximate. This text does not move the map marker."
                                                value={field.value}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />
                                    <Controller
                                        name="peerifyVenueProfile.address"
                                        control={form.control}
                                        render={({ field }) => (
                                            <ArtistTextField
                                                label="Full address"
                                                placeholder="Street address"
                                                description="Saved as venue information. It is only shown publicly when Public location display is Public and the exact location is confirmed, and typing here does not move the map marker."
                                                value={field.value}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />
                                    <Controller
                                        name="peerifyVenueProfile.addressVisibility"
                                        control={form.control}
                                        render={({ field }) => (
                                            <PeerifySelectField
                                                label="Public location display"
                                                description="Controls how precisely this venue is shown publicly. The map location can still be saved privately for discovery."
                                                options={ADDRESS_VISIBILITY_OPTIONS}
                                                value={field.value}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />
                                    <div className="md:col-span-2">
                                        <div className="mb-3 rounded-lg border bg-slate-50 p-3 text-sm text-muted-foreground">
                                            {
                                                VENUE_ADDRESS_VISIBILITY_HELP[
                                                    venueAddressVisibility === "public" ||
                                                    venueAddressVisibility === "city_area"
                                                        ? venueAddressVisibility
                                                        : "private"
                                                ]
                                            }
                                        </div>
                                        <p
                                            className="mb-3 text-sm text-muted-foreground"
                                            data-testid="neutral-spot-hint"
                                        >
                                            {NEUTRAL_SPOT_HINT}
                                        </p>
                                        <Controller
                                            name="location"
                                            control={form.control as unknown as Control}
                                            render={({ field }) => (
                                                <DynamicLocationField
                                                    field={{
                                                        name: "location",
                                                        type: "location",
                                                        label: "Map location",
                                                        description:
                                                            "Use the map to place the venue. If the venue is private or approximate, Peerify should not show the exact address publicly.",
                                                    }}
                                                    formField={field}
                                                    control={form.control as unknown as Control}
                                                    warnNearPersonal
                                                />
                                            )}
                                        />
                                    </div>
                                    <Controller
                                        name="peerifyVenueProfile.website"
                                        control={form.control}
                                        render={({ field }) => (
                                            <ArtistTextField
                                                label="Website"
                                                placeholder="https://venue.example"
                                                value={field.value}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />
                                    <Controller
                                        name="peerifyVenueProfile.contactEmail"
                                        control={form.control}
                                        render={({ field }) => (
                                            <ArtistTextField
                                                label="Contact email"
                                                placeholder="booking@venue.example"
                                                type="email"
                                                value={field.value}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />
                                    <Controller
                                        name="peerifyVenueProfile.phone"
                                        control={form.control}
                                        render={({ field }) => (
                                            <ArtistTextField
                                                label="Phone"
                                                placeholder="+1 555 123 4567"
                                                type="tel"
                                                value={field.value}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />
                                    <Controller
                                        name="peerifyVenueProfile.otherInfo"
                                        control={form.control}
                                        render={({ field }) => (
                                            <ArtistTextareaField
                                                label="Other info"
                                                description="Anything else artists or bookers should know about this venue."
                                                value={field.value}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />
                                </div>
                            </section>

                            <div className="space-y-2">
                                {/* Always visible regardless of collapsed state — same
                                    text-sm/text-muted-foreground treatment as the Default event
                                    tags card's description above, the closest existing convention
                                    on this page. Names the section count so the toggle doesn't
                                    read as a single throwaway option even while collapsed. */}
                                <p className="text-sm text-muted-foreground">
                                    The five sections below — room capacity, technical setup, booking terms,
                                    hospitality, and house rules — are shown to artists and bookers on a dedicated venue
                                    details page.
                                </p>
                                <Collapsible open={isVenueDetailsOpen} onOpenChange={setIsVenueDetailsOpen}>
                                    <CollapsibleTrigger asChild>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-left text-sm font-medium text-stone-700 hover:bg-stone-100"
                                        >
                                            <span>Venue details</span>
                                            <ChevronDown
                                                className={cn(
                                                    "h-4 w-4 transition-transform",
                                                    isVenueDetailsOpen && "rotate-180",
                                                )}
                                            />
                                        </Button>
                                    </CollapsibleTrigger>
                                    <CollapsibleContent className="space-y-8 pt-4">
                                        <section className="space-y-4">
                                            <h3 className="font-medium">Room & capacity</h3>
                                            <div className="grid gap-4 md:grid-cols-3">
                                                <Controller
                                                    name="peerifyVenueProfile.capacityStanding"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextField
                                                            label="Standing capacity"
                                                            description="Maximum comfortable standing audience."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.capacitySeated"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextField
                                                            label="Seated capacity"
                                                            description="Maximum comfortable seated audience."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.typicalShowCapacity"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextField
                                                            label="Typical show capacity"
                                                            description="The audience size that usually works best here."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                            </div>
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <Controller
                                                    name="peerifyVenueProfile.accessibilityNotes"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Accessibility notes"
                                                            description="Step-free access, toilets, seating, sensory considerations, or other access notes."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.agePolicy"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Age policy"
                                                            description="Any age restrictions, ID requirements, or family-friendly notes."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                            </div>
                                        </section>

                                        <section className="space-y-4">
                                            <h3 className="font-medium">Technical setup</h3>
                                            <div className="grid gap-3 md:grid-cols-2">
                                                <Controller
                                                    name="peerifyVenueProfile.paAvailable"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <PeerifyCheckboxField
                                                            label="PA available"
                                                            description="Check if the venue has a usable sound system."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.inHouseEngineer"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <PeerifyCheckboxField
                                                            label="In-house engineer"
                                                            description="Check if someone can run sound during the event."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                            </div>
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <Controller
                                                    name="peerifyVenueProfile.backline"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Backline / instruments"
                                                            description="List amps, drums, keys, stands, mics, DI boxes, or other gear artists can use."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.lighting"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Lighting"
                                                            description="Describe basic stage or room lighting."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.loadInNotes"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Load-in notes"
                                                            description="Entrance, stairs, lift access, loading times, or soundcheck notes."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.parkingNotes"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Parking notes"
                                                            description="Parking, unloading, or public transport notes."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                            </div>
                                        </section>

                                        <section className="space-y-4">
                                            <h3 className="font-medium">Booking terms</h3>
                                            {PEERIFY_BOOKING_ENQUIRIES_ENABLED ? (
                                                <Controller
                                                    name="peerifyVenueProfile.bookingEnquiriesEnabled"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <PeerifyCheckboxField
                                                            label="Booking enquiries enabled"
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                            ) : null}
                                            {/* With the enquiry toggle hidden, the fee/terms fields stay
                                                editable for every venue. */}
                                            {venueBookingEnabled || !PEERIFY_BOOKING_ENQUIRIES_ENABLED ? (
                                                <div className="space-y-4 rounded-lg border bg-slate-50 p-4">
                                                    <div className="grid gap-4 md:grid-cols-2">
                                                        <Controller
                                                            name="peerifyVenueProfile.minimumFee"
                                                            control={form.control}
                                                            render={({ field }) => (
                                                                <ArtistTextField
                                                                    label="Minimum fee"
                                                                    description="The minimum amount the venue expects to guarantee or help raise for the artist."
                                                                    value={field.value}
                                                                    onChange={field.onChange}
                                                                />
                                                            )}
                                                        />
                                                        <Controller
                                                            name="peerifyVenueProfile.doorSplit"
                                                            control={form.control}
                                                            render={({ field }) => (
                                                                <ArtistTextField
                                                                    label="Door split"
                                                                    description="How ticket income is split after agreed costs, e.g. 70/30 artist/venue."
                                                                    value={field.value}
                                                                    onChange={field.onChange}
                                                                />
                                                            )}
                                                        />
                                                        <Controller
                                                            name="peerifyVenueProfile.houseCut"
                                                            control={form.control}
                                                            render={({ field }) => (
                                                                <ArtistTextField
                                                                    label="House cut / production fee"
                                                                    description="Any fixed venue fee, production cost, or percentage taken before the door split."
                                                                    value={field.value}
                                                                    onChange={field.onChange}
                                                                />
                                                            )}
                                                        />
                                                        <Controller
                                                            name="peerifyVenueProfile.peerifyFeeCoveredBy"
                                                            control={form.control}
                                                            render={({ field }) => (
                                                                <PeerifySelectField
                                                                    label="Peerify ticket fee covered by"
                                                                    description="Who absorbs the Peerify/platform ticket fee if tickets are sold through Peerify."
                                                                    options={PEERIFY_FEE_COVERED_BY_OPTIONS}
                                                                    value={field.value}
                                                                    onChange={field.onChange}
                                                                />
                                                            )}
                                                        />
                                                        <Controller
                                                            name="peerifyVenueProfile.availableDays"
                                                            control={form.control}
                                                            render={({ field }) => (
                                                                <ArtistTextField
                                                                    label="Available days"
                                                                    description="Typical days or times you host shows, e.g. Thursdays, weekends, monthly Sundays."
                                                                    value={field.value}
                                                                    onChange={field.onChange}
                                                                />
                                                            )}
                                                        />
                                                        <Controller
                                                            name="peerifyVenueProfile.typicalResponseTime"
                                                            control={form.control}
                                                            render={({ field }) => (
                                                                <ArtistTextField
                                                                    label="Typical response time"
                                                                    description="How quickly artists can expect a reply."
                                                                    value={field.value}
                                                                    onChange={field.onChange}
                                                                />
                                                            )}
                                                        />
                                                    </div>
                                                    <Controller
                                                        name="peerifyVenueProfile.bookingNote"
                                                        control={form.control}
                                                        render={({ field }) => (
                                                            <ArtistTextareaField
                                                                label="Booking note"
                                                                description="Anything artists should know before sending an enquiry."
                                                                value={field.value}
                                                                onChange={field.onChange}
                                                            />
                                                        )}
                                                    />
                                                </div>
                                            ) : null}
                                        </section>

                                        <section className="space-y-4">
                                            <h3 className="font-medium">Hospitality & support</h3>
                                            <div className="grid gap-3 md:grid-cols-2">
                                                <Controller
                                                    name="peerifyVenueProfile.greenRoom"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <PeerifyCheckboxField
                                                            label="Green room"
                                                            description="Private artist room or quiet backstage space."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.merchTable"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <PeerifyCheckboxField
                                                            label="Merch table"
                                                            description="Whether artists can sell merch."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                            </div>
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <Controller
                                                    name="peerifyVenueProfile.foodDrink"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Food/drink"
                                                            description="What the venue can offer artists and crew."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.accommodationHelp"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Accommodation help"
                                                            description="Whether the venue can help arrange a bed, host, hotel discount, or local contact."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.localTransportHelp"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Local transport help"
                                                            description="Whether the venue can help with pickup, local rides, or transport advice."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.guestListPolicy"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Guest list policy"
                                                            description="How many guest spots are usually available, if any."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                            </div>
                                        </section>

                                        <section className="space-y-4">
                                            <h3 className="font-medium">House rules & policies</h3>
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <Controller
                                                    name="peerifyVenueProfile.houseRules"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="House rules"
                                                            description="Important rules artists should know before confirming a show."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.soundCurfew"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextField
                                                            label="Sound curfew"
                                                            description="When amplified music must stop."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.cancellationPolicy"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Cancellation policy"
                                                            description="How cancellations, postponements, or bad weather are handled."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="peerifyVenueProfile.safetyPolicy"
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <ArtistTextareaField
                                                            label="Safety / conduct policy"
                                                            description="Audience, artist, harassment, security, or safer-space expectations."
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    )}
                                                />
                                            </div>
                                        </section>
                                    </CollapsibleContent>
                                </Collapsible>
                            </div>
                        </CardContent>
                    </Card>
                ) : null}

                {/* Kept personal-profile-scoped: everything between the Basic Information checkpoint
                    above and here is artist/venue-only content that's hidden for personal profiles,
                    so an unconditional button here would land immediately adjacent to that one with
                    nothing in between — recreating the duplicate-button bug this form had before. */}
                {!isUserProfile && renderSaveButton()}

                {/* Hidden for personal profiles per request: re-enable by removing this condition */}
                {!isUserProfile && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Access & permissions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Controller
                                name="isPublic"
                                control={form.control as unknown as Control}
                                render={({ field }) => (
                                    <DynamicSwitchField
                                        field={{
                                            name: "isPublic",
                                            type: "switch",
                                            label: "Public",
                                            description: {
                                                circle: "When set to public, users can follow the circle without requiring approval from admins.",
                                                user: "When set to public people can follow you without requiring your approval.",
                                            },
                                        }}
                                        formField={field}
                                        control={form.control as unknown as Control}
                                    />
                                )}
                            />
                            {/* "Show admins publicly" is retired (2026-11-07, P1): the old Admins card is gone and
                                admins and moderators opt in to the Team card themselves. The stored field is kept
                                and saved back unchanged. */}
                        </CardContent>
                    </Card>
                )}

                {/* Personal-profile-only: the search visibility toggle (the map one is hidden). Opposite gate
                    from Access & permissions above. mapVisible/searchable default OFF (see
                    defaultValues) — do not copy the isPublic/showAdminsPublicly !== false pattern
                    here, it would default these ON instead.
                    No checkpoint of its own: for personal profiles this card sits in the same
                    unbroken stretch as the Images card below, already bracketed by the checkpoint
                    after Basic Information (above) and the checkpoint after Images (below). Adding
                    one here would land adjacent to the Basic Information checkpoint with nothing
                    in between for personal profiles — the exact duplicate-button bug this file's
                    checkpoints are designed to avoid. */}
                {isUserProfile && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Discoverability</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* "Show me on the map" is hidden (Tim, 2026-11-23): personal profiles never get a
                                pin since 2026-11-02 (getSwipeCircles), so the switch promised something that
                                didn't happen. The stored mapVisible value is kept and saved back unchanged. */}
                            <Controller
                                name="searchable"
                                control={form.control as unknown as Control}
                                render={({ field }) => (
                                    <DynamicSwitchField
                                        field={{
                                            name: "searchable",
                                            type: "switch",
                                            label: "Show me in search",
                                            description:
                                                "Let people find your profile by name, handle, or email in search.",
                                        }}
                                        formField={field}
                                        control={form.control as unknown as Control}
                                    />
                                )}
                            />
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Images</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <Controller
                            name="picture"
                            control={form.control as unknown as Control}
                            render={({ field }) => (
                                <DynamicImageField
                                    field={{
                                        name: "picture",
                                        type: "image",
                                        label: "Picture",
                                        description: {
                                            circle: "Add a picture to represent the circle.",
                                            user: "Add a picture to represent yourself.",
                                        },
                                        imagePreviewWidth: 120,
                                        imagePreviewHeight: 120,
                                        imageMaxSize: ABOUT_IMAGE_UPLOAD_MAX_BYTES,
                                    }}
                                    formField={field}
                                    control={form.control as unknown as Control}
                                    isUser={isUserProfile}
                                />
                            )}
                        />

                        {/* Replace Cover Image Field with MultiImageUploader */}
                        <Controller
                            name="images"
                            control={form.control as unknown as Control<FieldValues>}
                            render={({ field }) => (
                                <div>
                                    <Label>Images</Label>
                                    <p className="pb-2 text-[0.8rem] text-muted-foreground">
                                        {isUserProfile
                                            ? "Add a banner image here. You can add up to ten images. Drag to reorder."
                                            : "Add images to showcase and represent your circle. Drag to reorder."}
                                    </p>
                                    <MultiImageUploader
                                        initialImages={getCustomCoverImages(circle.images)} // Real uploads only
                                        onChange={(items) => {
                                            form.clearErrors("images");
                                            field.onChange(items);
                                        }} // Let the uploader manage state and report changes
                                        maxFileSize={ABOUT_IMAGE_UPLOAD_MAX_BYTES}
                                        maxFileSizeLabel={`${ABOUT_IMAGE_UPLOAD_MAX_MB} MB`}
                                        onValidationError={(message) => {
                                            form.setError("images", { type: "manual", message });
                                            toast({
                                                title: "Image too large",
                                                description: message,
                                                variant: "destructive",
                                            });
                                        }}
                                        enableReordering={true}
                                        maxImages={10} // Example limit
                                        previewMode="compact"
                                    />
                                    {form.formState.errors.images?.message ? (
                                        <p className="text-sm font-medium text-destructive">
                                            {String(form.formState.errors.images.message)}
                                        </p>
                                    ) : null}
                                </div>
                            )}
                        />
                        {/* End of MultiImageUploader */}
                    </CardContent>
                </Card>

                {isUserProfile && <CommunityGuidelinesSettingsCard ownProfileHandle={circle.handle} circle={circle} />}

                {/* Section-level checkpoint after Images. Renders for every circle type. */}
                {renderSaveButton()}

                {!canEditPeerifyVenueProfile ? (
                    <Card>
                        <CardHeader>
                            <CardTitle>Location</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {artistSpotNotice ? <ArtistSpotNoticeBox notice={artistSpotNotice} /> : null}
                            <Controller
                                name="location"
                                control={form.control as unknown as Control}
                                render={({ field }) => (
                                    <DynamicLocationField
                                        field={{
                                            name: "location",
                                            type: "location",
                                            label: usesArtistMapSpot(circle) ? "Map spot" : "Location",
                                            description: {
                                                circle: usesArtistMapSpot(circle)
                                                    ? ARTIST_SPOT_HINT
                                                    : "Specify the location of the circle.",
                                                user: "If you choose a location, this will help with location-based information. Your location is not publicly visible unless you choose. However, for your private profile, a general location is recommended.",
                                            },
                                        }}
                                        formField={field}
                                        control={form.control as unknown as Control}
                                        isUser={isUserProfile}
                                        locationAudience={usesArtistMapSpot(circle) ? "artist-spot" : undefined}
                                        // A published artist keeps a map spot (F14): it can be moved, not cleared.
                                        allowLocationClear={canClearProfileLocation(circle)}
                                    />
                                )}
                            />
                        </CardContent>
                    </Card>
                ) : null}

                {/* Section-level checkpoint after Location, personal profiles only — for other circle
                    types the existing checkpoints above/below this point are already sufficient and
                    unchanged. */}
                {isUserProfile && renderSaveButton()}

                {/* Hidden for Artist profiles per request: re-enable by removing this condition */}
                {!isPeerifyManagedArtistCircle && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Social Links</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Controller
                                name="socialLinks"
                                control={form.control as unknown as Control}
                                render={({ field }) => (
                                    <DynamicArrayField
                                        field={{
                                            name: "socialLinks",
                                            type: "array",
                                            label: "Social Links",
                                            itemSchema: {
                                                id: "socialLink",
                                                title: "Social Link",
                                                description: "Add a new social media link.",
                                                button: { text: "Add" },
                                                fields: [
                                                    {
                                                        name: "platform",
                                                        label: "Platform",
                                                        type: "select",
                                                        options: socialPlatforms.map((p) => ({
                                                            value: p.handle,
                                                            label: p.name,
                                                        })),
                                                        required: true,
                                                    },
                                                    { name: "url", label: "URL", type: "text", required: true },
                                                ],
                                            },
                                        }}
                                        formField={field}
                                        control={form.control as unknown as Control}
                                    />
                                )}
                            />
                        </CardContent>
                    </Card>
                )}

                {renderSaveButton()}

                <Controller
                    name="_id"
                    control={form.control as unknown as Control}
                    render={({ field }) => (
                        <DynamicField
                            field={{ name: "_id", type: "hidden", label: "ID" }}
                            formField={field}
                            control={form.control as unknown as Control}
                        />
                    )}
                />
            </form>
        </Form>
    );
}

import type { Circle, Location } from "@/models/models";
import { toPublicOffers } from "@/lib/legacy-offers-needs";
import { checkPublicContactEmail } from "@/lib/peerify/artist-contact-email";
import { capPersonalLocationForOthers, redactCircleLocationForViewer } from "@/lib/utils";
import { isListedOffering } from "@/lib/data/tour-team-offerings";
import { showsParentCircleBadge } from "@/lib/peerify/parent-circle-badge";

// Shapes a circle document for viewers who don't manage it, before it's serialised to the
// circle layout's client components (HomeCover, HomeContent, CircleTabs) and the home page's
// AboutPage. Those components receive the whole document, so without this every field
// SAFE_CIRCLE_PROJECTION returns — exact street/lngLat, private booking notes, signup/auth
// metadata — reaches anonymous visitors in the page payload.
//
// Shaping happens here, AFTER the fetch, rather than by narrowing SAFE_CIRCLE_PROJECTION:
// settings/about/actions.ts and onboarding/pilot/actions.ts read `metadata` through that
// projection and write the whole object back, so narrowing it there would silently delete
// data on the next save.

export type PublicCircleViewer = {
    viewerDid?: string;
    viewerIsPlatformAdmin: boolean;
    // Circle owner/admin — the same isAuthorized(edit_about) check the layout's authorizedToEdit
    // already uses. Kept separate from viewerIsPlatformAdmin on purpose.
    viewerCanManage: boolean;
};

export type PublicCircleOptions = {
    // AboutPage renders offers publicly by design (see home/page.tsx's offersPanelVisibility);
    // the layout's components never read them, so only the home page opts in.
    includeTourTeamOfferings?: boolean;
};

// Every top-level field the layout components, AboutPage and their children read for a
// non-managing viewer. location/metadata/tourTeamOfferings are handled separately below.
const PUBLIC_CIRCLE_FIELDS = [
    "_id",
    "did",
    "name",
    "handle",
    "picture",
    "images",
    "description",
    "content",
    "mission",
    "circleType",
    "circleLevel",
    "parentCircleId",
    "publishStatus",
    "members",
    "enabledModules",
    "accessRules",
    "crewEnabled",
    "pledgesEnabled",
    "crewWelcomeMessage",
    "questionnaire",
    "isFoundingMember",
    "interests",
    "causes",
    "skills",
    // offers: the skills only (toPublicOffers). needs is never sent: legacy "Offers and needs",
    // hidden since 2026-12-06 (Tim, lib/legacy-offers-needs.ts). Owners, managers and platform
    // admins still get both.
    "offers",
    "engagements",
    "socialLinks",
    "websiteUrl",
    // Group definitions (name/handle/title/description/accessLevel), not memberships — post,
    // discussion and event audience labels and the members table's role names read them.
    "userGroups",
    // featuredTrackId / featuredTrackIds (item 72's Main and Featured songs) are not sent: the
    // server resolves them (lib/peerify/song-sections.ts) and the pages get plain per-song flags.
    // A venue's default event feature tags (not personal data): the event form pre-fills a new
    // event's tags from the host circle picked in global create (Tim, 2026-10-19).
    "defaultEventTags",
] as const satisfies readonly (keyof Circle)[];

const PUBLIC_LOCATION_FIELDS = ["city", "region", "country", "countryCode", "precision"] as const;
const PUBLIC_PEERIFY_FIELDS = ["intent", "managedIdentity", "identityType"] as const;
const PUBLIC_ARTIST_PROFILE_FIELDS = [
    // Discover/Explore filter on these client-side too, so they must reach every viewer.
    "actFormat",
    "actOffers",
    "baseCity",
    "primaryGenres",
    "primaryGenreOther",
    "genres",
    "artistTypes",
    "artistTypeOtherLabels",
    "musicLinks",
    "bookingEnabled",
] as const;
const PUBLIC_BOOKING_SETTINGS_FIELDS = [
    "baseFee",
    "currency",
    "travelRadiusKm",
    "localBookingsOnly",
    "preferredEventTypes",
] as const;
// Logged-in viewers also get technicalNeeds (Tim, 2026-10-08).
const LOGGED_IN_BOOKING_SETTINGS_FIELDS = [...PUBLIC_BOOKING_SETTINGS_FIELDS, "technicalNeeds"] as const;
const PRIVATE_VENUE_PROFILE_FIELDS = new Set(["address", "publicCity"]);
// Contact details and the booking note are for logged-in viewers only (Tim, 2026-10-08). phone is
// treated like contactEmail.
const LOGGED_IN_VENUE_PROFILE_FIELDS = new Set(["contactEmail", "phone", "bookingNote"]);

type AnyRecord = Record<string, unknown>;

const asString = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

const asRecord = (value: unknown): AnyRecord | undefined =>
    value && typeof value === "object" && !Array.isArray(value) ? (value as AnyRecord) : undefined;

// Copies only the listed keys that are actually present, so absent fields stay absent.
const pickPresent = (source: AnyRecord, keys: readonly string[]): AnyRecord => {
    const result: AnyRecord = {};
    for (const key of keys) {
        if (source[key] !== undefined) {
            result[key] = source[key];
        }
    }
    return result;
};

// A location reduced to the fields public pages show (city/region/country) — street and lngLat are
// dropped whatever the owner's stored precision. Callers redact first (redactCircleLocationForViewer)
// and skip this for the owner / platform admins.
export const toPublicLocation = (location: Location | undefined): Location | undefined =>
    location ? (pickPresent(location as AnyRecord, PUBLIC_LOCATION_FIELDS) as Location) : location;

// Only metadata.peerify's listed public fields survive: onboardingFlow, signupIntent,
// autoProvisionedFromSignup, authProviders and anything else stored there never go out.
export const toPublicMetadata = (metadata: Circle["metadata"], viewerLoggedIn: boolean): Circle["metadata"] => {
    const peerify = asRecord(metadata?.peerify);
    if (!peerify) {
        return undefined;
    }

    const publicPeerify = pickPresent(peerify, PUBLIC_PEERIFY_FIELDS);

    const artistProfile = asRecord(peerify.artistProfile);
    if (artistProfile) {
        const publicArtistProfile = pickPresent(artistProfile, PUBLIC_ARTIST_PROFILE_FIELDS);
        // The public contact email never goes out (it isn't on the list above): only that there is
        // one, so the profile can show its "Email" button (lib/peerify/artist-contact-email.ts).
        if (checkPublicContactEmail(artistProfile.publicContactEmail).ok && asString(artistProfile.publicContactEmail)) {
            publicArtistProfile.hasPublicContactEmail = true;
        }
        const bookingSettings = asRecord(artistProfile.bookingSettings);
        if (artistProfile.bookingEnabled === true && bookingSettings) {
            publicArtistProfile.bookingSettings = pickPresent(
                bookingSettings,
                viewerLoggedIn ? LOGGED_IN_BOOKING_SETTINGS_FIELDS : PUBLIC_BOOKING_SETTINGS_FIELDS,
            );
        }
        publicPeerify.artistProfile = publicArtistProfile;
    }

    const venueProfile = asRecord(peerify.venueProfile);
    if (venueProfile) {
        publicPeerify.venueProfile = Object.fromEntries(
            Object.entries(venueProfile).filter(
                ([key]) =>
                    !PRIVATE_VENUE_PROFILE_FIELDS.has(key) && (viewerLoggedIn || !LOGGED_IN_VENUE_PROFILE_FIELDS.has(key)),
            ),
        );
    }

    return { peerify: publicPeerify };
};

// The parent (parentCircleId) only reaches visitors when the page shows the "Child of" badge: a
// venue's parent is the personal account that runs it (showsParentCircleBadge, Tim, 2026-11-15).
const dropHiddenParent = (circle: Circle, shaped: Circle): void => {
    if (!showsParentCircleBadge(circle)) delete shaped.parentCircleId;
};

// The shaped copy's offers keep the skills only (never the legacy offers.text), or go entirely.
const dropLegacyOffersText = (shaped: Circle): void => {
    if (!("offers" in shaped)) return;
    const offers = toPublicOffers(shaped.offers);
    if (offers) shaped.offers = offers;
    else delete shaped.offers;
};

// Pure: never mutates `circle`. Managers, platform admins and the circle's own owner get it back
// unchanged (same reference); everyone else gets a new, allow-listed object.
export function toPublicCircle(
    circle: Circle,
    viewer: PublicCircleViewer,
    options: PublicCircleOptions = {},
): Circle {
    const { viewerDid, viewerIsPlatformAdmin, viewerCanManage } = viewer;
    // A personal profile's stored location goes to its owner only: anyone else who gets the whole
    // circle here (a platform admin) gets its location at the city at most (Tim, 18 December 2026).
    if (
        circle.circleType === "user" &&
        !(!!viewerDid && circle.did === viewerDid) &&
        (viewerIsPlatformAdmin || viewerCanManage)
    ) {
        return withPersonalLocationCapped(circle);
    }
    if (
        viewerIsPlatformAdmin ||
        viewerCanManage ||
        (!!viewerDid && (circle.did === viewerDid || circle.createdBy === viewerDid))
    ) {
        return circle;
    }

    const publicCircle = pickPresent(circle as AnyRecord, PUBLIC_CIRCLE_FIELDS) as Circle;
    dropHiddenParent(circle, publicCircle);
    dropLegacyOffersText(publicCircle);

    // Redact first, from the untouched circle — redaction reads metadata.peerify's identityType
    // and venueProfile.addressVisibility, which must still be present when it runs. Street and
    // lngLat are then dropped regardless of the owner's chosen precision: nothing on these public
    // pages reads them.
    const redactedLocation = redactCircleLocationForViewer(circle, {
        viewerDid,
        viewerIsAdmin: viewerIsPlatformAdmin,
    });
    if (redactedLocation) {
        publicCircle.location = pickPresent(redactedLocation, PUBLIC_LOCATION_FIELDS) as Circle["location"];
    }

    const publicMetadata = toPublicMetadata(circle.metadata, !!viewerDid);
    if (publicMetadata) {
        publicCircle.metadata = publicMetadata;
    }

    if (options.includeTourTeamOfferings && circle.tourTeamOfferings !== undefined) {
        // Retired types (Show space) stay on the circle for its owner only.
        publicCircle.tourTeamOfferings = circle.tourTeamOfferings.filter(isListedOffering);
    }

    return publicCircle;
}

// Extra top-level fields the list surfaces (Explore map and swipe cards, search, Discover, the
// circles directory) read on top of PUBLIC_CIRCLE_FIELDS. tourTeamOfferings is only present
// when the caller already decided this viewer may see it (searchDiscoverableCircles).
const PUBLIC_LIST_EXTRA_FIELDS = [
    "metrics",
    "cover",
    "isPublic",
    "mapVisible",
    "searchable",
    "isVerified",
    "verificationStatus",
    "isMember",
    "foundingMemberNumber",
    "createdAt",
    "primaryGenres",
    "primaryGenreOther",
    "representsOrganization",
    "organizationName",
    "offersVisible",
    "tourTeamOfferings",
] as const;
// exactPin: an artist spot's pin is exact though labelled at city level, so the Explore map's "Zoom in"
// can go close (F20, toPublicArtistSpotLocation). Output only; it tells nothing the pin doesn't.
const PUBLIC_LIST_LOCATION_FIELDS = [...PUBLIC_LOCATION_FIELDS, "street", "lngLat", "exactPin"] as const;

// A copy of a personal circle with its location capped at the city (capPersonalLocationForOthers).
const withPersonalLocationCapped = <T extends Circle>(circle: T): T =>
    circle.location ? { ...circle, location: capPersonalLocationForOthers(circle.location) } : circle;

// A personal profile's location in a list, for anyone but its owner (F28; platform admins too since
// 18 December 2026): the
// town, region and country fields only, labelled city level at most.
const PERSONAL_LIST_PRECISION_CEILING = 2;
const toPersonalListLocation = (location: Location): Location => {
    const kept = pickPresent(location as AnyRecord, PUBLIC_LOCATION_FIELDS) as Location;
    if (typeof kept.precision === "number" && kept.precision > PERSONAL_LIST_PRECISION_CEILING) {
        kept.precision = PERSONAL_LIST_PRECISION_CEILING;
    }
    return kept;
};

// Identity only: name, handle and picture, plus the ids and circleType the UI links and labels
// with. For circles shown as a person or place behind something else (chat room, message sender),
// where nothing else is rendered (Tim, 2026-10-20).
const IDENTITY_CIRCLE_FIELDS = ["_id", "did", "handle", "name", "picture", "circleType"] as const;
export function toIdentityCircle<T extends Circle>(circle: T): T {
    const identity = pickPresent(circle as AnyRecord, IDENTITY_CIRCLE_FIELDS) as T;
    if (identity._id !== undefined) identity._id = String(identity._id);
    return identity;
}

// For circles in lists that reach anonymous visitors. Unlike toPublicCircle (profile pages, no
// pin), these keep a map pin, so the location is redacted here (city or coarser unless the owner
// confirmed "exact", venue addressVisibility ceiling) rather than dropped. Callers pass the
// stored location — or undefined to hide it — and must not redact it themselves first.
// Owners and platform admins get the circle back unchanged.
// A personal profile (F28, Tim 2026-12-05) is never on a map, so everyone else gets its town, region
// and country only, whatever was saved: no street, no pin of any kind, precision at most city. Only
// the owner (its own did, not createdBy) and platform admins get more. These items reach chat,
// event invite lists, shifts, bookmarks and the pickers.
export function toPublicCircleListItem<T extends Circle>(circle: T, viewer: Omit<PublicCircleViewer, "viewerCanManage">): T {
    const { viewerDid, viewerIsPlatformAdmin } = viewer;
    const isPersonal = circle.circleType === "user";
    const isOwner = !!viewerDid && (circle.did === viewerDid || (!isPersonal && circle.createdBy === viewerDid));
    if (isOwner) {
        return circle;
    }
    if (viewerIsPlatformAdmin) {
        // Admins get the whole entry, but a personal profile's location only at the city (owner only).
        return isPersonal ? withPersonalLocationCapped(circle) : circle;
    }
    const item = pickPresent(circle as AnyRecord, [...PUBLIC_CIRCLE_FIELDS, ...PUBLIC_LIST_EXTRA_FIELDS]) as T;
    dropHiddenParent(circle, item);
    dropLegacyOffersText(item);
    const location = redactCircleLocationForViewer(circle, { viewerDid, viewerIsAdmin: viewerIsPlatformAdmin });
    if (location && isPersonal) {
        item.location = toPersonalListLocation(location);
    } else if (location) {
        item.location = pickPresent(location as AnyRecord, PUBLIC_LIST_LOCATION_FIELDS) as Location;
    }
    const metadata = toPublicMetadata(circle.metadata, !!viewerDid);
    if (metadata) {
        item.metadata = metadata;
    }
    return item;
}

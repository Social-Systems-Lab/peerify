// crew-offer-map-preview.tsx
"use client";

import React from "react";
import { MapPin, MessageCircleOff } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Media, OfferMapPin } from "@/models/models";
import { cn, getFullLocationName } from "@/lib/utils";
import {
    getOfferDefaultImageUrl,
    getOfferDetailFields,
    getTourTeamOfferingIcon,
    getTourTeamOfferingLabel,
} from "@/lib/data/tour-team-offerings";
import { useOfferMemberDetails } from "./use-offer-member-details";
import ImageCarousel from "@/components/ui/image-carousel";
import { Skeleton } from "@/components/ui/skeleton";

type CrewOfferMapPreviewProps = {
    pin: OfferMapPin;
};

// Deliberately separate from CirclePreview (content-preview.tsx) rather than a new branch on it —
// CirclePreview's Offers section is gated behind viewerIsOwnProfile/isViewerCircleAdmin (see the
// privacy-fix commits from a prior session), since a *generic* profile preview must never leak
// Crew Offers to the public. OfferMapPin (models.ts) carries zero identity of the offering circle
// for an individual host — no did/name/handle/picture — consistent with offers being browsable
// before any Crew/artist relationship exists, and with the (not-yet-built) anonymized-
// contact-thread design where the host stays hidden until they choose to reply. That pin still
// renders exactly as before: no name, no avatar/initials, no "View profile" link — just the offer
// type/label and its (already viewer-precision-redacted) location.
//
// Venue-sourced pins (circleHandle present — see getOfferMapPins, lib/data/circle.ts) are the
// deliberate exception: they carry circleName/circlePicture and render an avatar + name +
// "View profile" link here. Anonymity exists to protect individuals; a venue is already a public
// business listing, and an anonymous "hosting a show somewhere nearby" pin isn't actionable for
// booking purposes.
//
// groupedOfferings (map-explorer.tsx's groupIdentityOfferPins) is only ever present on venue
// pins — co-located same-venue offerings are merged into one marker rather than jittered apart
// (see that function's own comment), so this is the one surface that lists what got merged.
// length > 1 replaces the single label line with a short list (icon + label per offering);
// length <= 1 (including anonymous pins, which never carry this field) renders exactly as before.
export default function CrewOfferMapPreview({ pin }: CrewOfferMapPreviewProps) {
    const Icon = getTourTeamOfferingIcon({ type: pin.offerType });
    const label = getTourTeamOfferingLabel({ type: pin.offerType, label: pin.offerLabel });
    // A chosen offer spot shows its own label (lib/offer-spot.ts); other pins show the area.
    const locationLabel = pin.spotLabel || getFullLocationName(pin.location);
    const isVenue = Boolean(pin.circleHandle);
    const isGrouped = Boolean(pin.groupedOfferings && pin.groupedOfferings.length > 1);

    // Full detail (photos/description/type-specific fields) is fetched for this pin's own single
    // offer only — never for a grouped marker's other merged offerings (see the module comment on
    // groupedOfferings above), so it's skipped entirely while grouped rather than showing detail
    // for just one of several distinct offers a viewer might assume applies to all of them.
    // undefined = still loading, null = fetched but nothing accessible (offer no longer
    // pin-eligible, or the request raced a page navigation) — both render nothing extra rather
    // than an error, same as the pre-existing bare-bones fallback for legacy offerings.
    const details = useOfferMemberDetails(isGrouped ? undefined : pin._id);
    const detailFields = details
        ? getOfferDetailFields({ type: details.offerType, accommodationType: details.accommodationType, details: details.details })
        : [];
    const defaultImageUrl = getOfferDefaultImageUrl({ id: pin._id, type: pin.offerType });
    const photoMedia: Media[] = (details?.photos ?? []).map((photo, index) => ({
        name: photo.originalName || `Offer photo ${index + 1}`,
        type: "image",
        fileInfo: photo,
    }));

    return (
        <div className="custom-scrollbar h-full overflow-y-auto">
            {/* Full-width hero, matching CirclePreview/EventDetail's compact preview (both use this
                same ImageCarousel at this same height) — not shown for a grouped venue marker,
                which represents several distinct offers and keeps its existing icon-list layout
                below, untouched. `details === undefined` (still loading) shows a same-sized
                skeleton rather than flashing the default illustration and then swapping to a photo. */}
            {!isGrouped && (
                <div className="relative h-[270px] w-full shrink-0">
                    {details === undefined ? (
                        <Skeleton className="h-full w-full rounded-none" />
                    ) : photoMedia.length > 0 ? (
                        <ImageCarousel
                            images={photoMedia}
                            options={{ loop: photoMedia.length > 1 }}
                            containerClassName="h-full"
                            imageClassName="object-cover"
                            showArrows={false}
                            showDots={photoMedia.length > 1}
                            dotsPosition="bottom-right"
                            fallbackUrl={defaultImageUrl}
                        />
                    ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={defaultImageUrl} alt="" className="h-full w-full object-cover" />
                    )}
                </div>
            )}
            <div className="p-4">
                <div className="flex items-center gap-3">
                    {isVenue && pin.circlePicture?.url ? (
                        <Image
                            src={pin.circlePicture.url}
                            alt=""
                            width={56}
                            height={56}
                            className="h-14 w-14 shrink-0 rounded-full object-cover"
                        />
                    ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-900">
                            <Icon className="h-6 w-6" />
                        </div>
                    )}
                    <div className="min-w-0">
                        <div className="truncate text-lg font-semibold">{isVenue ? pin.circleName : label}</div>
                        {isVenue && !isGrouped && (
                            <div className="truncate text-sm text-muted-foreground">{label}</div>
                        )}
                        {locationLabel && (
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{locationLabel}</span>
                            </div>
                        )}
                    </div>
                </div>
                {isGrouped && (
                    <ul className="mt-4 space-y-2">
                        {pin.groupedOfferings!.map((offering, index) => {
                            const OfferIcon = getTourTeamOfferingIcon({ type: offering.offerType });
                            const offerLabel = getTourTeamOfferingLabel({
                                type: offering.offerType,
                                label: offering.offerLabel,
                            });
                            return (
                                <li key={`${offering.offerType}:${index}`} className="flex items-center gap-2 text-sm">
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-900">
                                        <OfferIcon className="h-3.5 w-3.5" />
                                    </span>
                                    <span className="truncate">{offerLabel}</span>
                                </li>
                            );
                        })}
                    </ul>
                )}
                {!isGrouped && details === undefined && (
                    <div className="mt-4 space-y-2">
                        <Skeleton className="h-4 w-3/4 rounded" />
                        <Skeleton className="h-4 w-1/2 rounded" />
                    </div>
                )}
                {!isGrouped && details && (
                    <div className="mt-4 space-y-4">
                        {/* Type-specific fields (label, value) — same labels CreateOfferModal's own
                            Step 2 form uses for these (e.g. "Usage details"), so a viewer sees the same
                            question the host answered, kept visually separate from the freeform
                            `detail` note below (their own general blurb, not an answer to any one
                            type's question). */}
                        {detailFields.length > 0 && (
                            <dl className="space-y-2 text-sm">
                                {detailFields.map((field) => (
                                    <div key={field.label}>
                                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                            {field.label}
                                        </dt>
                                        <dd className="whitespace-pre-wrap text-foreground">{field.value}</dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                        {details.detail && (
                            <div
                                className={cn(
                                    "space-y-1 text-sm",
                                    detailFields.length > 0 && "border-t pt-3",
                                )}
                            >
                                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                    Tell people more about this offer
                                </p>
                                <p className="whitespace-pre-wrap text-foreground">{details.detail}</p>
                            </div>
                        )}
                        {/* Static placeholder only — no working contact form, no role/tier gating logic
                            yet. The host stays unreachable from this panel until that's actually built. */}
                        <div className="flex items-center gap-2 rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
                            <MessageCircleOff className="h-4 w-4 shrink-0" />
                            <span>Contact currently disabled</span>
                        </div>
                    </div>
                )}
                {isVenue && pin.circleHandle && (
                    <Link
                        href={`/circles/${pin.circleHandle}`}
                        className="mt-4 inline-flex items-center text-sm font-medium text-primary hover:underline"
                    >
                        View profile
                    </Link>
                )}
            </div>
        </div>
    );
}

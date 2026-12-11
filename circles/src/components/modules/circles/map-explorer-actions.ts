"use server";

import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { getOpenEventsForMap, getOpenEventsForList } from "@/lib/data/event";
import { getCircleById, getOfferDetailsForMember, getOfferMapPins } from "@/lib/data/circle";
import { canViewerOpenCircle } from "@/lib/data/event";
import { getSpaceDetailsForMember, getSpaceMapPins } from "@/lib/data/space";
import { getTracksByCircleId } from "@/lib/data/track";
import { getTrackFavoriteState } from "@/lib/data/track-favorites";
import { signAudioToken } from "@/lib/audio/audio-token";
import { isPeerifyArtistIdentity, isPeerifyManagedIdentity } from "@/lib/peerify/artist-profile";
import { features } from "@/lib/data/constants";
import { EventDisplay, OfferMapPin, OfferMemberDetails, SpaceMapPin, SpaceMemberDetails } from "@/models/models";

type RangeInput = { from?: string; to?: string };

/**
 * Fetch open events for map display.
 * - Only includes events with a geocoded location (lngLat) and stage === "open"
 * - If no range provided, defaults to upcoming events (endAt >= now)
 * - If range provided, returns events overlapping the window
 */
export async function getOpenEventsForMapAction(
    range?: RangeInput,
    primaryGenres?: string[],
): Promise<EventDisplay[]> {
    try {
        const userDid = (await getAuthenticatedUserDid()) || "";
        const parsedRange =
            range && (range.from || range.to)
                ? {
                      from: range.from ? new Date(range.from) : undefined,
                      to: range.to ? new Date(range.to) : undefined,
                  }
                : undefined;

        const events = await getOpenEventsForMap(userDid, parsedRange as any, primaryGenres);
        return events || [];
    } catch (err) {
        console.error("getOpenEventsForMapAction error:", err);
        return [];
    }
}

/**
 * Fetch open events for list display (includes virtual and non-geocoded events).
 * - Includes stage === "open"
 * - If no range provided, defaults to upcoming events (endAt >= now)
 * - If range provided, returns events overlapping the window
 * - Applies visibility gating and returns enriched EventDisplay
 */
export async function getOpenEventsForListAction(range?: RangeInput): Promise<EventDisplay[]> {
    try {
        const userDid = (await getAuthenticatedUserDid()) || "";
        const parsedRange =
            range && (range.from || range.to)
                ? {
                      from: range.from ? new Date(range.from) : undefined,
                      to: range.to ? new Date(range.to) : undefined,
                  }
                : undefined;

        const events = await getOpenEventsForList(userDid, parsedRange as any);

        return events || [];
    } catch (err) {
        console.error("getOpenEventsForListAction error:", err);
        return [];
    }
}

/**
 * Fetch Offer map pins — one per individual offer (not one per circle), from circles with
 * offersVisible consent (independent of mapVisible/searchable — a circle can show offer pins
 * while otherwise fully private) or the viewer being a platform admin. Location is already
 * resolved server-side (exact if the circle's own precision is Exact, a fixed coarse fallback
 * otherwise — not viewer-aware, see getOfferPinLocation) and offer type/label already trimmed
 * (see getOfferMapPins) before this ever returns — no identity of the offering circle is
 * included at all. Same swallow-to-[] convention as the other actions in this file — a failure
 * here should never break the rest of the map.
 */
export async function getOfferMapPinsAction(): Promise<OfferMapPin[]> {
    try {
        const userDid = (await getAuthenticatedUserDid()) || "";
        const pins = await getOfferMapPins(userDid || undefined);
        return pins || [];
    } catch (err) {
        console.error("getOfferMapPinsAction error:", err);
        return [];
    }
}

/**
 * Fetch full details (photos, description, type-specific fields) for a single offer a member
 * has already discovered via its map pin — offerId is that pin's own `_id` (opaque since F28,
 * lib/offer-pin-id.ts; see getOfferMapPins). Unlike getOfferMapPinsAction, this
 * explicitly requires an authenticated session and returns null rather than silently treating
 * the caller as anonymous — pin-level type/location is meant to be public, but photos and
 * description are not, so obscurity is never the only gate here. getOfferDetailsForMember
 * (lib/data/circle.ts) then re-derives the same offersVisible/published/circleType eligibility
 * getOfferMapPins uses, so an offer that was never actually pin-eligible can't be read this way
 * either, even by a logged-in member. Deliberately single-offer-by-id, no bulk/list variant, to
 * keep scraping surface limited to whatever a client can click one pin at a time.
 */
export async function getOfferDetailsForMemberAction(offerId: string): Promise<OfferMemberDetails | null> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return null;

        return await getOfferDetailsForMember(offerId, userDid);
    } catch (err) {
        console.error("getOfferDetailsForMemberAction error:", err);
        return null;
    }
}

/**
 * Space pins (getSpaceMapPins): pop-ups and private spaces whose owner put them on the map, with
 * only the area names, the pin point and a pop-up's name when its owner shows it. The same for every viewer, signed in or not. Errors are logged by
 * name only and give an empty list, like the offer pins.
 */
export async function getSpaceMapPinsAction(): Promise<SpaceMapPin[]> {
    try {
        return await getSpaceMapPins();
    } catch (err) {
        console.error("getSpaceMapPinsAction error:", err instanceof Error ? err.name : "unknown error");
        return [];
    }
}

/**
 * One space's details (capacity, setting, sound, access, what the host would like in return) for a
 * signed-in viewer only; null when signed out or the space isn't on the map. One space by id, no
 * bulk variant, like getOfferDetailsForMemberAction.
 */
export async function getSpaceDetailsForMemberAction(spaceId: string): Promise<SpaceMemberDetails | null> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return null;
        return await getSpaceDetailsForMember(String(spaceId));
    } catch (err) {
        console.error("getSpaceDetailsForMemberAction error:", err instanceof Error ? err.name : "unknown error");
        return null;
    }
}

export type TrackPreview = {
    id: string;
    title: string;
    durationSec?: number;
    streamUrl: string;
    commentCount: number;
    // The song star (Playlist, item 73): whether this viewer gets it, and whether they starred this
    // song. Their own favourites only; never anyone else's, and no count.
    canFavorite: boolean;
    isFavorite: boolean;
};

const MAX_PREVIEW_TRACKS = 3;

/**
 * Fetch a small set of signed, streamable tracks for an artist circle, for use
 * in the map pin preview panel. Returns [] for non-artist circles or when the
 * viewer isn't allowed to view the circle's music.
 */
export async function getTracksForCirclePreviewAction(circleId: string): Promise<TrackPreview[]> {
    try {
        const circle = await getCircleById(circleId);
        if (!circle || !isPeerifyArtistIdentity(circle)) return [];

        const userDid = (await getAuthenticatedUserDid()) || "";
        // A draft's tracks streamed by circleId, logged out (managed identity) or signed in
        // (music.view includes "everyone") (L4, draft artist profiles, 2026-11-21). Only map pins,
        // which are all published, call this; anyone who may open the draft still gets them.
        if (!(await canViewerOpenCircle(circle, userDid || undefined))) return [];
        const isPublicPeerifyManagedMusic = !userDid && isPeerifyManagedIdentity(circle);
        const canViewMusic = isPublicPeerifyManagedMusic
            ? true
            : userDid
              ? await isAuthorized(userDid, circleId, features.music.view)
              : false;
        if (!canViewMusic) return [];

        const tracks = (await getTracksByCircleId(circleId, circle.featuredTrackId)).slice(0, MAX_PREVIEW_TRACKS);
        const favoriteState = await getTrackFavoriteState(
            userDid || undefined,
            circleId,
            tracks.map((track) => track._id!.toString()),
        );
        return await Promise.all(
            tracks.map(async (track) => ({
                id: track._id!.toString(),
                title: track.title,
                durationSec: track.durationSec,
                commentCount: track.commentCount ?? 0,
                canFavorite: favoriteState.canFavorite,
                isFavorite: favoriteState.favoriteIds.includes(track._id!.toString()),
                streamUrl: `/api/peerify/audio?t=${encodeURIComponent(
                    await signAudioToken({ trackId: track._id!.toString(), previewKey: track.previewKey }),
                )}`,
            })),
        );
    } catch (err) {
        console.error("getTracksForCirclePreviewAction error:", err);
        return [];
    }
}

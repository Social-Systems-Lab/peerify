// An artist profile's link preview (Tim, 19 December 2026; the same way as Share a song): a link to
// /circles/<handle> (or any of its tabs, such as /home) shared in WhatsApp, iMessage, Slack and the
// like shows the artist's name, profile picture and "Listen on Peerify". Only for a published artist
// profile (a managed artist, band, DJ or producer identity). Drafts get the site name only and
// personal profiles the name only (the circle layout's own rules); venues and other circles keep their
// usual tags. Link previews are fetched signed out. Nothing here touches the database.

import { appConfig } from "@/config/app";
import { Circle } from "@/models/models";
import { getPeerifyIdentityAvatarUrl, isPeerifyArtistIdentity, isPeerifyManagedIdentity } from "./artist-profile";
import { SONG_PREVIEW_DESCRIPTION } from "./song-share";

export const ARTIST_PREVIEW_DESCRIPTION = SONG_PREVIEW_DESCRIPTION; // "Listen on Peerify"

export type ArtistProfilePreview = {
    title: string;
    description: string;
    url: string;
    images?: { url: string }[];
};

const siteBase = (siteUrl: string) => siteUrl.replace(/\/+$/, "");

export const toAbsoluteUrl = (url: string, siteUrl: string = appConfig.publicUrl): string =>
    /^https?:\/\//i.test(url) ? url : `${siteBase(siteUrl)}/${url.replace(/^\/+/, "")}`;

/** Whether this circle gets the artist link preview. */
export const hasArtistProfilePreview = (circle?: Partial<Circle> | null): boolean =>
    !!circle?.handle &&
    circle.circleType !== "user" &&
    (circle.publishStatus ?? "published") === "published" &&
    isPeerifyManagedIdentity(circle) &&
    isPeerifyArtistIdentity(circle);

/**
 * The preview for a published artist profile, or null for anything else. The picture is the one the
 * profile shows (its own, or the default for its type); an SVG is left out, since link previews
 * don't show SVGs.
 */
export const getArtistProfilePreview = (
    circle?: Partial<Circle> | null,
    siteUrl: string = appConfig.publicUrl,
): ArtistProfilePreview | null => {
    if (!circle || !hasArtistProfilePreview(circle)) return null;
    const handle = circle.handle!;
    const picture = getPeerifyIdentityAvatarUrl(circle);
    const images = picture && !/\.svg(\?|#|$)/i.test(picture) ? [{ url: toAbsoluteUrl(picture, siteUrl) }] : undefined;
    return {
        title: circle.name || handle,
        description: ARTIST_PREVIEW_DESCRIPTION,
        url: `${siteBase(siteUrl)}/circles/${encodeURIComponent(handle)}`,
        images,
    };
};

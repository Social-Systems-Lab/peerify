import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getPublicCircleForViewer } from "@/lib/data/public-circle-for-viewer";
import { getCircleByHandle } from "@/lib/data/circle";
import { getTrackById } from "@/lib/data/track";
import MusicModule from "@/components/modules/music/Music";
import { readSongCommentTarget } from "@/lib/utils/song-comment-link";
import {
    getSongShareTitle,
    getSongShareUrl,
    isSongShareable,
    SONG_PREVIEW_DESCRIPTION,
} from "@/lib/peerify/song-share";
import { appConfig } from "@/config/app";

type MusicPageProps = {
    params: Promise<{ handle: string }>;
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const absoluteUrl = (url: string) =>
    /^https?:\/\//i.test(url) ? url : `${appConfig.publicUrl.replace(/\/+$/, "")}/${url.replace(/^\/+/, "")}`;

// A shared song's link preview (Share song, 2026-12-15): ?track=<id> for a song of a published, public
// artist profile (isSongShareable) gives "<song> · <artist>", "Listen on Peerify" and the artist's
// profile picture. Nothing else: no counts, no other fields. Anything else (no track, a made-up id,
// another artist's song, a draft or a closed Music tab) returns nothing here, so the circle layout's
// usual tags apply (for a draft: the site name only). Link previews are fetched signed out.
export async function generateMetadata(props: MusicPageProps): Promise<Metadata> {
    if (process.env.IS_BUILD === "true") return {};
    const { trackId } = readSongCommentTarget(await props.searchParams);
    if (!trackId) return {};

    const { handle } = await props.params;
    const circle = await getCircleByHandle(handle);
    if (!circle || !isSongShareable(circle)) return {};
    const track = await getTrackById(trackId);
    if (!track || track.artistProfileId !== String(circle._id)) return {};

    const title = getSongShareTitle(track.title, circle.name ?? circle.handle!);
    const description = SONG_PREVIEW_DESCRIPTION;
    const url = getSongShareUrl(circle.handle!, trackId);
    const images = circle.picture?.url ? [{ url: absoluteUrl(circle.picture.url) }] : undefined;
    return {
        title,
        description,
        openGraph: { title, description, url, siteName: appConfig.name, type: "music.song", images },
        twitter: { card: "summary", title, description, images },
    };
}

export default async function MusicPage(props: MusicPageProps) {
    if (process.env.IS_BUILD === "true") {
        return null;
    }

    const { handle } = await props.params;
    const circle = await getCircleByHandle(handle);
    if (!circle) {
        redirect("/not-found");
    }

    const viewerDid = await getAuthenticatedUserDid();
    // Only what's serialised to client components is shaped; everything above reads the full circle.
    const publicCircle = await getPublicCircleForViewer(circle, viewerDid);
    // ?track=&comment= (from the bell): open that song's comments with the comment in view.
    // ?track= alone (a shared song): bring that song into view and highlight it.
    const target = readSongCommentTarget(await props.searchParams);
    return <MusicModule circle={publicCircle} openTrackId={target.trackId} openCommentId={target.commentId} />;
}

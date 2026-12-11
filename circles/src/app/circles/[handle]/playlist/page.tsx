import { notFound } from "next/navigation";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getCircleByHandle } from "@/lib/data/circle";
import { getPlaylistForOwner } from "@/lib/data/track-favorites";
import { isPlaylistOwner } from "@/lib/peerify/playlist-access";
import Playlist from "@/components/modules/music/playlist";

type PlaylistPageProps = {
    params: Promise<{ handle: string }>;
};

// The Playlist (item 73, Tim 2026-12-11): the songs the profile's owner favourited. Only the owner,
// checked here as well as by the route guard (/api/access), so it never depends on the middleware
// alone. Not found for everyone else, platform admins included.
export default async function PlaylistPage(props: PlaylistPageProps) {
    if (process.env.IS_BUILD === "true") {
        return null;
    }

    const { handle } = await props.params;
    const circle = await getCircleByHandle(handle);
    if (!circle) {
        notFound();
    }

    const viewerDid = await getAuthenticatedUserDid();
    if (!isPlaylistOwner(circle, viewerDid)) {
        notFound();
    }

    const items = await getPlaylistForOwner(viewerDid!);
    return <Playlist items={items} />;
}

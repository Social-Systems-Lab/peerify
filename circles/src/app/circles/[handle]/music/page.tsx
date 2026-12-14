import { redirect } from "next/navigation";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getPublicCircleForViewer } from "@/lib/data/public-circle-for-viewer";
import { getCircleByHandle } from "@/lib/data/circle";
import MusicModule from "@/components/modules/music/Music";
import { readSongCommentTarget } from "@/lib/utils/song-comment-link";

type MusicPageProps = {
    params: Promise<{ handle: string }>;
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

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

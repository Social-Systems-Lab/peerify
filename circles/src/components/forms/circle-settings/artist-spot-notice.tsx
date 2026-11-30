import type { ArtistSpotNotice } from "@/lib/artist-map-spot";

// Settings, artist profiles (2026-11-30): asks the owner to pick a public map spot when the location
// was saved under the old wording or is missing (getArtistSpotNotice). Same look as the other amber
// notices on this page.
export const ArtistSpotNoticeBox = ({ notice }: { notice: ArtistSpotNotice }) => (
    <div
        role="status"
        data-artist-spot-notice={notice.kind}
        className="mb-4 rounded-lg border border-l-4 border-amber-200 border-l-amber-500 bg-amber-50 p-4 text-sm text-amber-950"
    >
        {notice.text}
    </div>
);

// Run: IS_BUILD=true bun test src/components/forms/circle-settings/artist-spot-notice.test.tsx
// Settings notice for artist profiles (2026-11-30): when the location isn't a picked public spot yet,
// Settings asks the owner to pick one. Grid pin (precision 4, no marker): "approximate". No pin
// (no coordinates or precision below 4): "off-map". No notice for a picked spot or an exact location
// ticked under the old checkbox. A profile that isn't published gets "draft" wording instead, which
// never says it is off the map. Pure, plus a static render of the box.

import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
    ARTIST_SPOT_NOTICE_APPROXIMATE,
    ARTIST_SPOT_NOTICE_DRAFT,
    ARTIST_SPOT_NOTICE_OFF_MAP,
    getArtistSpotNotice,
} from "@/lib/artist-map-spot";
import { ArtistSpotNoticeBox } from "./artist-spot-notice";

const SPOT = { lng: 18.07123, lat: 59.33456 };
const base = { country: "Sweden", city: "Stockholm", street: "Hornsgatan 12", lngLat: SPOT };

describe("getArtistSpotNotice", () => {
    test("a picked spot: no notice", () => {
        expect(getArtistSpotNotice({ ...base, precision: 4, publicSpotAt: new Date() }, true)).toBeNull();
    });

    test("ticked exact under the old checkbox: no notice (already an exact pin)", () => {
        expect(getArtistSpotNotice({ ...base, precision: 4, exactConfirmedAt: new Date() }, true)).toBeNull();
    });

    test("precision 4 without a marker: approximate", () => {
        expect(getArtistSpotNotice({ ...base, precision: 4 }, true)?.kind).toBe("approximate");
    });

    test("city level, a coordinate-less location, the form's empty default or nothing: off the map", () => {
        for (const location of [{ ...base, precision: 2 }, { city: "Stockholm", precision: 4 }, {}, undefined, null]) {
            expect(getArtistSpotNotice(location, true)?.kind).toBe("off-map");
        }
    });

    // Drafts aren't on the public map whatever is stored, so the wording never says they're off it.
    test("a draft without a picked spot: the draft wording, whatever is stored", () => {
        for (const location of [{ ...base, precision: 4 }, { ...base, precision: 2 }, {}, undefined]) {
            const notice = getArtistSpotNotice(location, false);
            expect(notice?.kind).toBe("draft");
            expect(notice?.text).toBe(ARTIST_SPOT_NOTICE_DRAFT);
            expect(notice?.text).not.toContain("isn't on the public map");
        }
    });

    test("a draft with a picked spot: no notice", () => {
        expect(getArtistSpotNotice({ ...base, precision: 4, publicSpotAt: new Date() }, false)).toBeNull();
    });

    test("a marker on a lower precision doesn't count as a spot", () => {
        expect(getArtistSpotNotice({ ...base, precision: 2, publicSpotAt: new Date() }, true)?.kind).toBe("off-map");
    });
});

describe("ArtistSpotNoticeBox", () => {
    test("shows the text for each kind", () => {
        const approximate = renderToStaticMarkup(
            <ArtistSpotNoticeBox notice={{ kind: "approximate", text: ARTIST_SPOT_NOTICE_APPROXIMATE }} />,
        );
        expect(approximate).toContain("within about 5 km");
        expect(approximate).toContain('data-artist-spot-notice="approximate"');
        const offMap = renderToStaticMarkup(
            <ArtistSpotNoticeBox notice={{ kind: "off-map", text: ARTIST_SPOT_NOTICE_OFF_MAP }} />,
        );
        expect(offMap).toContain("isn&#x27;t on the public map");
        expect(offMap).toContain("anyone can zoom in to it");
        expect(offMap).not.toContain("never the street");
    });
});

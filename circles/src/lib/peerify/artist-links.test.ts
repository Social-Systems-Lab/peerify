// Run: IS_BUILD=true bun test src/lib/peerify/artist-links.test.ts
// Artist links (Tim, 2026-12-06): every link https, each key only its own service's hosts (the
// website any host), no short links, no username, password or port. Facebook and Instagram are new.
// Pure.

import { describe, expect, test } from "bun:test";
import {
    ARTIST_LINK_RULES,
    artistWebsiteLabel,
    checkArtistLink,
    describeInvalidArtistLinks,
    findInvalidArtistLinks,
    getDisplayableArtistLinks,
    toCheckedArtistLinks,
} from "./artist-links";
import { PEERIFY_MUSIC_LINK_LABELS, type PeerifyMusicLinkKey } from "./artist-profile";

const accepted: [PeerifyMusicLinkKey, string][] = [
    ["spotify", "https://open.spotify.com/artist/abc"],
    ["bandcamp", "https://yourband.bandcamp.com"],
    ["bandcamp", "https://bandcamp.com/yourband"],
    ["soundcloud", "https://soundcloud.com/yourname"],
    ["appleMusic", "https://music.apple.com/za/artist/x/1"],
    ["youtube", "https://www.youtube.com/@yourname"],
    ["youtube", "https://m.youtube.com/channel/x"],
    // Each service's own short domains (Tim, 2026-12-06)
    ["youtube", "https://youtu.be/abc"],
    ["soundcloud", "https://on.soundcloud.com/abc"],
    ["appleMusic", "https://itunes.apple.com/za/artist/x/1"],
    ["linktree", "https://linktr.ee/yourname"],
    ["facebook", "https://facebook.com/yourpage"],
    ["facebook", "https://www.facebook.com/yourpage"],
    ["facebook", "https://m.facebook.com/yourpage"],
    ["instagram", "https://instagram.com/yourname"],
    ["instagram", "https://www.instagram.com/yourname/"],
    ["website", "https://yourband.example"],
];

const refused: [PeerifyMusicLinkKey, string][] = [
    // http
    ["facebook", "http://facebook.com/yourpage"],
    ["instagram", "http://instagram.com/yourname"],
    ["website", "http://yourband.example"],
    // another service's host, or none
    ["facebook", "https://instagram.com/yourname"],
    ["spotify", "https://example.com/spotify"],
    ["bandcamp", "https://yourband.example"],
    // look-alikes
    ["facebook", "https://facebook.com.evil.example/x"],
    ["facebook", "https://evilfacebook.com/x"],
    ["instagram", "https://instagram.com@evil.example/x"],
    ["appleMusic", "https://apple.com/music"],
    // other short links (Tim, 2d)
    ["facebook", "https://fb.com/yourpage"],
    ["instagram", "https://instagr.am/yourname"],
    ["spotify", "https://spotify.link/abc"],
    ["youtube", "https://youtu.be.evil.example/abc"],
    ["appleMusic", "https://apple.com/itunes"],
    // other schemes, credentials, ports, nonsense
    ["website", "javascript:alert(1)"],
    ["website", "ftp://yourband.example"],
    ["facebook", "https://user:pass@facebook.com/x"],
    ["website", "https://yourband.example:8443/"],
    ["website", "https://localhost/"],
    ["website", "not a link"],
];

describe("checkArtistLink", () => {
    for (const [key, url] of accepted) {
        test(`accepts ${key}: ${url}`, () => {
            const check = checkArtistLink(key, url);
            expect(check.ok).toBe(true);
        });
    }

    for (const [key, url] of refused) {
        test(`refuses ${key}: ${url}`, () => {
            const check = checkArtistLink(key, url);
            expect(check).toEqual({ ok: false, error: ARTIST_LINK_RULES[key].error });
        });
    }

    test("a link typed without https:// gets it", () => {
        expect(checkArtistLink("facebook", "facebook.com/yourpage")).toEqual({
            ok: true,
            url: "https://facebook.com/yourpage",
        });
        expect(checkArtistLink("instagram", "  instagram.com/yourname  ")).toEqual({
            ok: true,
            url: "https://instagram.com/yourname",
        });
    });

    test("an empty value is fine and saves nothing", () => {
        for (const value of ["", "   ", undefined, null]) {
            expect(checkArtistLink("website", value)).toEqual({ ok: true, url: "" });
        }
    });

    test("every key has a label, a placeholder that passes, and an error", () => {
        for (const key of Object.keys(ARTIST_LINK_RULES) as PeerifyMusicLinkKey[]) {
            expect(PEERIFY_MUSIC_LINK_LABELS[key].length > 0).toBe(true);
            expect(ARTIST_LINK_RULES[key].error.length > 0).toBe(true);
            const placeholder = ARTIST_LINK_RULES[key].placeholder.replace("...", "x");
            expect(checkArtistLink(key, placeholder).ok).toBe(true);
        }
        expect(Object.keys(ARTIST_LINK_RULES)).toEqual(Object.keys(PEERIFY_MUSIC_LINK_LABELS));
    });
});

describe("whole sets of links", () => {
    const links = {
        facebook: "facebook.com/yourpage",
        instagram: "http://instagram.com/yourname",
        youtube: "https://fb.com/abc",
        website: "",
        notAKey: "https://example.com",
    };

    test("findInvalidArtistLinks names the failing ones only", () => {
        expect(findInvalidArtistLinks(links)).toEqual({
            instagram: ARTIST_LINK_RULES.instagram.error,
            youtube: ARTIST_LINK_RULES.youtube.error,
        });
        expect(findInvalidArtistLinks(undefined)).toEqual({});
    });

    test("toCheckedArtistLinks keeps passing ones in checked form", () => {
        expect(toCheckedArtistLinks(links)).toEqual({ facebook: "https://facebook.com/yourpage" });
    });

    test("getDisplayableArtistLinks: passing ones, in the Settings order", () => {
        expect(
            getDisplayableArtistLinks({
                website: "https://yourband.example",
                instagram: "https://instagram.com/yourname",
                facebook: "http://facebook.com/old",
                spotify: "https://open.spotify.com/artist/abc",
            }),
        ).toEqual([
            ["spotify", "https://open.spotify.com/artist/abc"],
            ["instagram", "https://instagram.com/yourname"],
            ["website", "https://yourband.example/"],
        ]);
    });

    test("the refusal message names each link", () => {
        expect(describeInvalidArtistLinks(findInvalidArtistLinks(links), PEERIFY_MUSIC_LINK_LABELS)).toBe(
            `Check your links: Instagram: ${ARTIST_LINK_RULES.instagram.error} YouTube: ${ARTIST_LINK_RULES.youtube.error}`,
        );
    });
});

describe("artistWebsiteLabel (the website button, Tim 2026-12-07)", () => {
    test("the host name without www., no path, query or trailing slash", () => {
        expect(artistWebsiteLabel("https://www.afriendlyfew.com/")).toBe("afriendlyfew.com");
        expect(artistWebsiteLabel("https://afriendlyfew.com/about?x=1#top")).toBe("afriendlyfew.com");
        expect(artistWebsiteLabel("https://WWW.AFriendlyFew.com")).toBe("afriendlyfew.com");
        expect(artistWebsiteLabel("https://shop.afriendlyfew.com")).toBe("shop.afriendlyfew.com");
        expect(artistWebsiteLabel("https://wwwband.example")).toBe("wwwband.example");
    });

    test("not a URL: empty", () => {
        expect(artistWebsiteLabel("afriendlyfew.com")).toBe("");
        expect(artistWebsiteLabel("")).toBe("");
    });
});

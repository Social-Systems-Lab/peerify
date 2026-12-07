import type { PeerifyMusicLinkKey } from "@/lib/peerify/artist-profile";

// Artist profile links (Tim, 2026-12-06): "Music and social links" in Settings, the Band Info card on
// the profile. Every link must be https, and each key only accepts its own service's hosts; the
// website accepts any host. Each service's own domains count, short ones included (youtu.be,
// on.soundcloud.com, itunes.apple.com; Tim 2026-12-06). Other short links (fb.com, instagr.am,
// spotify.link) are refused. No username or password in the address, no port.
// - Settings shows the error under a typed or stored value that fails, and won't save until it is
//   fixed or cleared; the save action refuses it too (findInvalidArtistLinks).
// - The profile shows only links that pass (getDisplayableArtistLinks), so an old stored value that
//   fails is never a public link.
// The stored value is read as before (normalizePeerifyArtistProfile), so the owner sees it in Settings.

type ArtistLinkRule = {
    // Hosts accepted as is, or with any subdomain ("bandcamp.com" accepts "yourband.bandcamp.com").
    // Empty: any host (the website).
    hosts: readonly string[];
    placeholder: string;
    error: string;
};

export const ARTIST_LINK_RULES: Record<PeerifyMusicLinkKey, ArtistLinkRule> = {
    spotify: {
        hosts: ["spotify.com"],
        placeholder: "https://open.spotify.com/artist/...",
        error: "Enter an https link to spotify.com.",
    },
    bandcamp: {
        hosts: ["bandcamp.com"],
        placeholder: "https://yourname.bandcamp.com",
        error: "Enter an https link to bandcamp.com.",
    },
    soundcloud: {
        hosts: ["soundcloud.com"],
        placeholder: "https://soundcloud.com/yourname",
        error: "Enter an https link to soundcloud.com.",
    },
    appleMusic: {
        hosts: ["music.apple.com", "itunes.apple.com"],
        placeholder: "https://music.apple.com/...",
        error: "Enter an https link to music.apple.com.",
    },
    youtube: {
        hosts: ["youtube.com", "youtu.be"],
        placeholder: "https://www.youtube.com/@yourname",
        error: "Enter an https link to youtube.com or youtu.be.",
    },
    linktree: {
        hosts: ["linktr.ee"],
        placeholder: "https://linktr.ee/yourname",
        error: "Enter an https link to linktr.ee.",
    },
    facebook: {
        hosts: ["facebook.com"],
        placeholder: "https://facebook.com/yourpage",
        error: "Enter an https link to facebook.com.",
    },
    instagram: {
        hosts: ["instagram.com"],
        placeholder: "https://instagram.com/yourname",
        error: "Enter an https link to instagram.com.",
    },
    website: {
        hosts: [],
        placeholder: "https://yourwebsite.com",
        error: "Enter a web address that starts with https://.",
    },
};

const hostMatches = (hostname: string, host: string) => hostname === host || hostname.endsWith(`.${host}`);

export type ArtistLinkCheck = { ok: true; url: string } | { ok: false; error: string };

// One link. A value without a scheme ("facebook.com/x") gets https:// and is then checked; an
// empty value is fine (nothing is saved).
export const checkArtistLink = (key: PeerifyMusicLinkKey, value: unknown): ArtistLinkCheck => {
    const rule = ARTIST_LINK_RULES[key];
    const trimmed = typeof value === "string" ? value.trim() : "";
    if (!trimmed) return { ok: true, url: "" };
    const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
    let parsed: URL;
    try {
        parsed = new URL(withScheme);
    } catch {
        return { ok: false, error: rule.error };
    }
    const hostname = parsed.hostname.toLowerCase();
    const valid =
        parsed.protocol === "https:" &&
        !parsed.username &&
        !parsed.password &&
        !parsed.port &&
        hostname.includes(".") &&
        !hostname.startsWith(".") &&
        !hostname.endsWith(".") &&
        (rule.hosts.length === 0 || rule.hosts.some((host) => hostMatches(hostname, host)));
    return valid ? { ok: true, url: parsed.toString() } : { ok: false, error: rule.error };
};

const isLinkKey = (key: string): key is PeerifyMusicLinkKey =>
    Object.prototype.hasOwnProperty.call(ARTIST_LINK_RULES, key);

// The links that fail, by key, with their error. Unknown keys are ignored (the reader drops them).
export const findInvalidArtistLinks = (links: unknown): Partial<Record<PeerifyMusicLinkKey, string>> => {
    const invalid: Partial<Record<PeerifyMusicLinkKey, string>> = {};
    if (!links || typeof links !== "object" || Array.isArray(links)) return invalid;
    for (const [key, value] of Object.entries(links as Record<string, unknown>)) {
        if (!isLinkKey(key)) continue;
        const check = checkArtistLink(key, value);
        if (!check.ok) invalid[key] = check.error;
    }
    return invalid;
};

// What gets saved: each passing link in its checked form; empty and failing ones are left out.
// Callers refuse a save with failing links first (findInvalidArtistLinks).
export const toCheckedArtistLinks = (links: unknown): Partial<Record<PeerifyMusicLinkKey, string>> => {
    const checked: Partial<Record<PeerifyMusicLinkKey, string>> = {};
    if (!links || typeof links !== "object" || Array.isArray(links)) return checked;
    for (const [key, value] of Object.entries(links as Record<string, unknown>)) {
        if (!isLinkKey(key)) continue;
        const check = checkArtistLink(key, value);
        if (check.ok && check.url) checked[key] = check.url;
    }
    return checked;
};

// The profile's links, in the Settings order, passing ones only.
export const getDisplayableArtistLinks = (links: unknown): [PeerifyMusicLinkKey, string][] => {
    const checked = toCheckedArtistLinks(links);
    return (Object.keys(ARTIST_LINK_RULES) as PeerifyMusicLinkKey[])
        .filter((key) => checked[key])
        .map((key) => [key, checked[key]!]);
};

// The website button's label: the host name without "www." (https://www.afriendlyfew.com/about →
// afriendlyfew.com). For a link that already passed checkArtistLink; anything else gives "".
export const artistWebsiteLabel = (url: string): string => {
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return "";
    }
};

// The refusal message for a save: names each failing link.
export const describeInvalidArtistLinks = (
    invalid: Partial<Record<PeerifyMusicLinkKey, string>>,
    labels: Record<PeerifyMusicLinkKey, string>,
): string =>
    `Check your links: ${(Object.keys(invalid) as PeerifyMusicLinkKey[])
        .map((key) => `${labels[key]}: ${invalid[key]}`)
        .join(" ")}`;

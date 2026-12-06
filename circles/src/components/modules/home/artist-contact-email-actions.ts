"use server";

import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { Circles } from "@/lib/data/db";
import { checkFailureDelay, rateLimitKey, recordFailure } from "@/lib/data/rate-limit";
import { getClientIp } from "@/lib/utils/client-ip";
import {
    canShowPublicContactEmail,
    getStoredPublicContactEmail,
    REVEAL_CONTACT_EMAIL_FREE,
    REVEAL_CONTACT_EMAIL_NONE,
    REVEAL_CONTACT_EMAIL_TOO_MANY,
    REVEAL_CONTACT_EMAIL_UNAVAILABLE,
} from "@/lib/peerify/artist-contact-email";

// The "Email" button on a published artist profile (Tim, 2026-12-06). The address is never in the
// page: this action returns it on click, so scrapers reading the HTML, the page data, lists or search
// get nothing. Anyone may call it, logged out included.
// Rate limited per IP (X-Real-IP, which our nginx sets to $remote_addr on staging and prod; hashed,
// never stored as is) with the same growing delay as failed logins: each reveal counts, the first
// REVEAL_CONTACT_EMAIL_FREE (20) are free, then 30 s doubling up to 15 min, forgotten after a day
// (lib/data/rate-limit.ts). A fan clicks once or twice; bulk harvesting slows to a crawl. Every call
// counts, including ones for a profile without an address, so probing costs the same.
// Without X-Real-IP (not through our nginx, e.g. local dev) there's no client to count, so it refuses
// instead of putting everyone in one shared bucket or letting the call through uncounted.

export type RevealContactEmailResult = { email: string } | { error: string };

export async function revealArtistContactEmailAction(circleId: string): Promise<RevealContactEmailResult> {
    const ip = getClientIp(await headers());
    if (!ip) {
        console.warn("[artist contact email] refused: no X-Real-IP");
        return { error: REVEAL_CONTACT_EMAIL_UNAVAILABLE };
    }
    const key = rateLimitKey("artist-contact-email:ip", ip);
    const wait = await checkFailureDelay(key);
    if (!wait.allowed) {
        return { error: REVEAL_CONTACT_EMAIL_TOO_MANY };
    }
    await recordFailure(key, undefined, { freeAttempts: REVEAL_CONTACT_EMAIL_FREE });

    if (typeof circleId !== "string" || !ObjectId.isValid(circleId) || circleId.length !== 24) {
        return { error: REVEAL_CONTACT_EMAIL_NONE };
    }
    const circle = await Circles.findOne(
        { _id: new ObjectId(circleId) },
        { projection: { circleType: 1, publishStatus: 1, metadata: 1 } },
    );
    if (!canShowPublicContactEmail(circle)) {
        return { error: REVEAL_CONTACT_EMAIL_NONE };
    }
    const email = getStoredPublicContactEmail(circle);
    return email ? { email } : { error: REVEAL_CONTACT_EMAIL_NONE };
}

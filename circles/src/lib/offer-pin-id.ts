import { createHmac } from "crypto";
import { JWT_SECRET } from "@/lib/auth/jwt";

// Offers map pin IDs (F28, Tim 2026-12-05). A pin used to be `${circleId}:${offeringId}`, which told
// anyone (logged out too) which profile an anonymous pin belonged to. Now it's an HMAC of the pair, so
// it reveals neither half and can't be built for an offer that was never pinned. The server finds the
// offer again by recomputing it (getOfferDetailsForMember).
//
// Keyed with a key derived from JWT_SECRET, like the private media links (lib/media/private-media-token):
// a pin ID is never a valid signature for anything else. Rotating JWT_SECRET only renames every pin,
// and the map fetches them fresh on each load.

const KEY_LABEL = "peerify-offer-pin-id-v1";
// 22 base64url characters: 132 bits.
const PIN_ID_LENGTH = 22;
export const OFFER_PIN_ID_PATTERN = /^[A-Za-z0-9_-]{22}$/;

let keyBytes: Buffer | undefined;
const getKey = (): Buffer => {
    if (!JWT_SECRET) {
        throw new Error("Missing JWT secret: set CIRCLES_JWT_SECRET (or JWT_SECRET).");
    }
    keyBytes ??= createHmac("sha256", JWT_SECRET).update(KEY_LABEL).digest();
    return keyBytes;
};

export const getOfferPinId = (circleId: string, offeringId: string): string =>
    createHmac("sha256", getKey()).update(`${circleId}\u0000${offeringId}`).digest("base64url").slice(0, PIN_ID_LENGTH);

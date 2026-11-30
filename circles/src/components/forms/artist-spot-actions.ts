"use server";

import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { Circles } from "@/lib/data/db";
import { isSpotNearPersonalLocation } from "@/lib/artist-map-spot";

// The artist spot picker (LocationPicker, audience "artist-spot") asks this after each pick: is the
// spot within 250 m of the signed-in person's own personal-profile location? Only their own location
// is compared, and only a yes/no comes back (no distance), so nothing about anyone else's location
// can be learned from it. The coordinates are stored at every precision, so a city-level personal
// location still counts. A soft warning only: saving never depends on it.
export async function checkArtistSpotNearPersonalLocationAction(spot: unknown): Promise<{ near: boolean }> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { near: false };
        const person = await Circles.findOne(
            { did: userDid, circleType: "user" },
            { projection: { location: 1 } },
        );
        return { near: isSpotNearPersonalLocation(spot, person?.location?.lngLat) };
    } catch (error) {
        console.error("checkArtistSpotNearPersonalLocationAction failed", error);
        return { near: false };
    }
}

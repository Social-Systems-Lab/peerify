"use server";

import { revalidatePath } from "next/cache";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { features } from "@/lib/data/constants";
import { setOfferSpot } from "@/lib/data/offer-spot";
import { parseOfferSpotInput, type OfferSpotInput } from "@/lib/offer-spot";
import type { FormSubmitResponse } from "@/models/models";

// Saves or removes a personal profile's offer spot (lib/offer-spot.ts) from the Offers settings.
// Its own action, saved by its own button, like setOffersVisibleAction: the page's Save Changes never
// touches it. Only the point and a short label are stored. Returns the stored label and point so the
// form shows exactly what was saved.
export async function setOfferSpotAction(
    circleId: string,
    input: OfferSpotInput | null,
    handle?: string,
): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) return { success: false, message: "You need to be logged in to edit your offers" };
    if (typeof circleId !== "string" || !circleId) return { success: false, message: "Circle ID is required" };

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) return { success: false, message: "You are not authorized to edit these offers" };

    let spot = null;
    if (input !== null) {
        const parsed = parseOfferSpotInput(input);
        if (!parsed.ok) return { success: false, message: parsed.message };
        spot = parsed.spot;
    }

    try {
        const matched = await setOfferSpot(circleId, spot);
        if (!matched) return { success: false, message: "Offer spots are for personal profiles only." };
    } catch (error) {
        console.error("setOfferSpotAction failed:", error);
        return { success: false, message: "Couldn't save the spot. Try again." };
    }

    if (typeof handle === "string" && /^[a-z0-9_-]+$/i.test(handle)) {
        revalidatePath(`/circles/${handle}/settings/presence`);
    }
    return {
        success: true,
        message: spot ? "Spot saved" : "Spot removed",
        data: spot ? { lngLat: spot.lngLat, label: spot.label } : null,
    };
}

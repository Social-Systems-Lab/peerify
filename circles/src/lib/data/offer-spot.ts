import { ObjectId } from "mongodb";
import { Circles } from "./db";
import { getValidOfferSpot, type OfferSpot } from "../offer-spot";

// The only reads and writes of Circle.offerSpot (lib/offer-spot.ts) besides the Offers map query.
// Kept out of circle.ts so the general circle reads never pick the field up by accident.

// For the owner's Offers settings only (the caller checks edit_about first).
export const getOfferSpot = async (circleId: string): Promise<OfferSpot | undefined> => {
    if (!ObjectId.isValid(circleId)) return undefined;
    const row = (await Circles.findOne(
        { _id: new ObjectId(circleId), circleType: "user" },
        { projection: { _id: 0, offerSpot: 1 } },
    )) as { offerSpot?: unknown } | null;
    return getValidOfferSpot(row?.offerSpot);
};

// Stores a parsed spot (parseOfferSpotInput) or removes it. Personal profiles only. Returns whether
// a personal profile was matched.
export const setOfferSpot = async (circleId: string, spot: OfferSpot | null): Promise<boolean> => {
    if (!ObjectId.isValid(circleId)) return false;
    const filter = { _id: new ObjectId(circleId), circleType: "user" as const };
    const update = spot ? { $set: { offerSpot: spot } } : { $unset: { offerSpot: "" } };
    const result = await Circles.updateOne(filter, update);
    return result.matchedCount > 0;
};

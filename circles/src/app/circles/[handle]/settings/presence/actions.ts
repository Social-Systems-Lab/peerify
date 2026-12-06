"use server";

import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { usesPresenceSettings } from "@/lib/legacy-offers-needs";
import { ensureOfferPinOffset, getCircleById, getCirclePath, updateCircle } from "@/lib/data/circle";
import { features } from "@/lib/data/constants";
import { getTourTeamOfferingLabel, isRetiredOfferType } from "@/lib/data/tour-team-offerings";
import { isFile, removePrivateObject, savePrivateFile } from "@/lib/data/storage";
import {
    PHOTO_CONTENT_TYPES,
    offerPhotoFolder,
    offerPhotoRefFromKey,
    offerPhotoUrl,
    parseOfferPhotoUrl,
} from "@/lib/media/offer-photo";
import { Circle, FileInfo, FormSubmitResponse, TourTeamOffering, tourTeamOfferingSchema } from "@/models/models";
import { revalidatePath } from "next/cache";
import { z } from "zod";

// An offering's `photos` arrives from CreateOfferModal as MultiImageUploader's draft ImageItem
// shape ({id, file?, preview, existingMediaUrl?}), not the persisted fileInfoSchema[] — mirrors
// how saveAbout() (settings/about/actions.ts) resolves Circle.images at submit time, rather than
// uploading on every photo pick inside the modal. Any item missing both a new file and a resolvable
// existing url is dropped rather than persisting a broken photo entry.
//
// New photos go to the private bucket (lib/media/offer-photo.ts) and are stored as their
// /api/offer-photo/<circle id>/<file> address. One of those coming back is kept only if it belongs
// to this circle, so an offering can't borrow another circle's photo.
//
// A real persisted photo URL is always a server path (/storage/..., /uploads/... or
// /api/offer-photo/...), never a
// blob: URL — those are ephemeral, page-session-scoped object URLs from URL.createObjectURL(),
// meaningless once the page unloads. One can end up here if an offering's still-unresolved draft
// photo (added via the modal but never yet through a real page save) gets re-flattened into an
// "existing" entry by further picker interaction before its first real save — see
// create-offer-modal.tsx's isResolvedOfferPhoto for the client-side half of this. Reject rather
// than silently writing a dead URL into Mongo.
function isPersistableUrl(url: string, circleId: string): boolean {
    if (url.startsWith("blob:")) return false;
    if (url.startsWith("/api/offer-photo/")) return parseOfferPhotoUrl(url)?.circleId === circleId;
    return true;
}

// saveFile's metadata stripping (GPS included) happens in savePrivateFile too; see
// sanitize-image.ts. Anything that isn't a plain image is removed again and dropped.
async function saveOfferPhoto(file: File, circleId: string): Promise<FileInfo | null> {
    const saved = await savePrivateFile(file, offerPhotoFolder(circleId));
    const ref = PHOTO_CONTENT_TYPES.has(saved.contentType) ? offerPhotoRefFromKey(circleId, saved.key) : null;
    if (!ref) {
        await removePrivateObject(saved.key);
        return null;
    }
    return { url: offerPhotoUrl(ref), fileName: ref.file, originalName: saved.originalName };
}

// Gives the circle its stored offer pin offset the first time it might show offer pins. A failure
// only means the pin falls back to the coarse grid for now, so it never fails the save.
async function ensureOfferPinOffsetQuietly(circleId: string): Promise<void> {
    try {
        await ensureOfferPinOffset(circleId);
    } catch (error) {
        console.error("ensureOfferPinOffset failed:", error);
    }
}

// Turns a tourTeamOfferingSchema validation failure into a message naming the actual offering and
// field that failed and why (e.g. "Show space" - photos.0.fileName: Expected string, received
// null), instead of a guessed-at generic explanation — a prior version of this hardcoded a
// length-specific message that was wrong for this exact case (legacy photo records with a literal
// `null` fileName/originalName instead of the field being omitted, which fileInfoSchema's
// z.string().optional() rejects — optional() allows undefined, not null).
function formatOfferingValidationError(error: z.ZodError, offerings: TourTeamOffering[]): string {
    const MAX_ISSUES_SHOWN = 3;
    const parts = error.issues.slice(0, MAX_ISSUES_SHOWN).map((issue) => {
        const [offeringIndex, ...fieldPath] = issue.path;
        const offering = typeof offeringIndex === "number" ? offerings[offeringIndex] : undefined;
        const offeringName = offering ? getTourTeamOfferingLabel(offering) : `offer ${offeringIndex}`;
        const field = fieldPath.length > 0 ? fieldPath.join(".") : "(top level)";
        return `"${offeringName}" - ${field}: ${issue.message}`;
    });
    const remaining = error.issues.length - parts.length;
    return parts.join("; ") + (remaining > 0 ? ` (+${remaining} more issue${remaining === 1 ? "" : "s"})` : "");
}

async function resolveOfferingPhotos(offering: TourTeamOffering, circleId: string): Promise<TourTeamOffering> {
    const draftPhotos = offering.photos as unknown as
        | Array<{ file?: File; url?: string; fileName?: string; originalName?: string; existingMediaUrl?: string }>
        | undefined;
    if (!draftPhotos || draftPhotos.length === 0) {
        return offering;
    }

    const resolvedPhotos: FileInfo[] = [];
    for (const photo of draftPhotos) {
        if (isFile(photo.file)) {
            const saved = await saveOfferPhoto(photo.file as File, circleId);
            if (saved) resolvedPhotos.push(saved);
        } else if (typeof photo.existingMediaUrl === "string" && isPersistableUrl(photo.existingMediaUrl, circleId)) {
            resolvedPhotos.push({ url: photo.existingMediaUrl });
        } else if (typeof photo.url === "string" && isPersistableUrl(photo.url, circleId)) {
            // Already a resolved FileInfo — e.g. every offering in the array other than the one
            // just added/edited, which arrives here as-saved, not as an ImageItem draft. Pass it
            // through unchanged rather than reconstructing {url} and dropping fileName/originalName.
            resolvedPhotos.push({ url: photo.url, fileName: photo.fileName, originalName: photo.originalName });
        }
        // Anything else — including a real File that failed isFile(), or a blob: URL rejected by
        // isPersistableUrl() below — is dropped rather than persisting a broken photo entry.
    }
    return { ...offering, photos: resolvedPhotos };
}

export async function savePresence(data: Circle): Promise<FormSubmitResponse> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) {
            throw new Error("User not authenticated");
        }

        // Checked before the offer photo uploads below. updateCircle() only guards user circles.
        const circleId = typeof data._id === "string" ? data._id : String(data._id ?? "");
        if (!circleId) {
            return { success: false, message: "Circle ID is required" };
        }
        const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
        if (!authorized) {
            return { success: false, message: "You are not authorized to edit circle settings" };
        }

        // Artists and plain circles no longer have this page (legacy "Offers and needs", Tim
        // 2026-12-06, decision 1a): nothing is written for them, so a direct call can't add
        // opportunities or needs that nobody sees. What they have stored stays as it is.
        if (!usesPresenceSettings(await getCircleById(circleId))) {
            return { success: false, message: "Offers and needs are no longer used for this profile." };
        }

        const engagementInterests = data.engagements?.interests;
        const engagementSettings: Circle["engagements"] = data.engagements
            ? { ...data.engagements }
            : undefined;

        if (engagementSettings) {
            delete engagementSettings.interests;
        }

        // Retired types (Show space, see RETIRED_OFFER_TYPES) can't be created any more, from the
        // modal, the pilot onboarding or a direct call. One the circle already has is kept exactly
        // as stored (whatever the client sent for it), so the owner can keep or delete it but not
        // change it. Checked before any photo upload.
        let submittedOfferings = data.tourTeamOfferings;
        if (submittedOfferings?.some((offering) => isRetiredOfferType(offering.type))) {
            const stored = (await getCircleById(circleId))?.tourTeamOfferings ?? [];
            const storedById = new Map(stored.map((offering) => [offering.id, offering]));
            const kept: TourTeamOffering[] = [];
            for (const offering of submittedOfferings) {
                if (!isRetiredOfferType(offering.type)) {
                    kept.push(offering);
                    continue;
                }
                const storedOffering = storedById.get(offering.id);
                if (!storedOffering || storedOffering.type !== offering.type) {
                    return {
                        success: false,
                        message: `"${getTourTeamOfferingLabel(offering)}" is no longer an offer. Add your space with Create → Add a space.`,
                    };
                }
                kept.push(storedOffering);
            }
            submittedOfferings = kept;
        }

        const resolvedOfferings = submittedOfferings
            ? await Promise.all(submittedOfferings.map((offering) => resolveOfferingPhotos(offering, data._id as string)))
            : submittedOfferings;

        // Nothing upstream of this point (the modal's own maxLength attributes, react-hook-form)
        // actually enforces tourTeamOfferingSchema server-side — those are client-only UX, easily
        // bypassed by a direct server-action call. Validate the real shape that's about to be
        // written to Mongo before it gets there, so an oversized or malformed offering is rejected
        // here rather than silently persisted.
        if (resolvedOfferings) {
            const offeringsCheck = z.array(tourTeamOfferingSchema).safeParse(resolvedOfferings);
            if (!offeringsCheck.success) {
                console.error(
                    "Invalid tourTeamOfferings in savePresence:",
                    JSON.stringify(offeringsCheck.error.issues, null, 2),
                );
                return {
                    success: false,
                    message: `Couldn't save your offers - ${formatOfferingValidationError(offeringsCheck.error, resolvedOfferings)}`,
                };
            }
        }

        // offersVisible is deliberately NOT included here — it auto-saves on click via its own
        // dedicated action (setOffersVisibleAction below), the same reasoning as crewEnabled
        // being kept out of saveAbout()'s whitelist: submitting this form must never silently
        // reset it back to a stale form-default value.
        await updateCircle(
            {
                _id: data._id,
                interests: engagementInterests,
                offers: data.offers,
                engagements: engagementSettings,
                needs: data.needs,
                tourTeamOfferings: resolvedOfferings,
            },
            userDid,
        );

        if (resolvedOfferings && resolvedOfferings.length > 0) {
            await ensureOfferPinOffsetQuietly(circleId);
        }

        revalidatePath(`/circles/${data.handle}/settings/presence`);
        revalidatePath(`/circles/${data.handle}/home`);
        revalidatePath(`/circles/${data.handle}`);

        // Returned so the client can push the server-resolved shape (real FileInfo photos, not
        // the pre-save ImageItem drafts) back into the form via form.setValue — this form never
        // calls form.reset() after a save (only router.refresh(), which doesn't touch an
        // already-mounted react-hook-form instance's field values), so without this, editing the
        // same offering again later in the same page session would seed the offer photo picker
        // from stale draft objects instead of real, resolvable URLs.
        return {
            success: true,
            message: "Presence settings updated successfully",
            data: { tourTeamOfferings: resolvedOfferings },
        };
    } catch (error) {
        console.error("Error saving presence settings:", error);
        return {
            success: false,
            message: "Failed to update presence settings",
        };
    }
}

// Deliberately its own action rather than a field on savePresence() — the offers-map-visibility
// toggle auto-saves on click (see the OffersVisibleToggle component in presence-settings-form.tsx),
// so it must not be bundled into the same form state as the offerings editor/needs/engagements,
// which only save when the shared Save Changes button is clicked. Mirrors setCrewEnabledAction
// (settings/about/actions.ts) exactly.
export async function setOffersVisibleAction(circleId: string, offersVisible: boolean): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit circle settings" };
    }

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) {
        return { success: false, message: "You are not authorized to edit circle settings" };
    }

    try {
        await updateCircle({ _id: circleId, offersVisible }, userDid);
    } catch (error) {
        return { success: false, message: "Failed to update offers visibility. " + error?.toString() };
    }

    if (offersVisible) {
        await ensureOfferPinOffsetQuietly(circleId);
    }

    const circle = await getCircleById(circleId);
    const circlePath = circle ? await getCirclePath(circle) : null;
    if (circlePath) {
        revalidatePath(circlePath);
        revalidatePath(`${circlePath}settings/presence`);
    }

    return { success: true };
}

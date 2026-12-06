"use server";

import { checkCreatorEmailBeforePublishing } from "@/lib/data/publish-email-gate";
import { checkPublishedArtistLocation } from "@/lib/published-artist-location";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import {
    canRepublishWithoutVerification,
    getCircleById,
    getCircleOfficialEmail,
    getCirclePath,
    getCirclePublishStatus,
    getCircleUnpublishedIdentity,
    isPilotArtistCircleReadyToPublish,
    updateCircle,
} from "@/lib/data/circle";
import {
    approveAttachCircleRequest,
    createAttachCircleRequest,
    declineAttachCircleRequest,
} from "@/lib/data/circle-attach";
import {
    approveDetachCircleRequest,
    createDetachCircleRequest,
    declineDetachCircleRequest,
} from "@/lib/data/circle-detach";
import { getUserPrivate } from "@/lib/data/user";
import {
    addApplicantVerificationMessage,
    createVerificationRequest,
    getActiveVerificationRequestForIndependentCircle,
    getIndependentCircleVerificationThread,
    getVerificationAdmins,
    notifyAdminsOfApplicantVerificationReply,
} from "@/lib/data/verification-workflow";
import {
    sendAttachCircleRequestNotification,
    sendDetachCircleRequestNotification,
    sendVerificationRequestNotification,
} from "@/lib/data/notifications";
import { getMembers } from "@/lib/data/member";
import { Circle, FileInfo, FormSubmitResponse, Location, Media, UserPrivate } from "@/models/models"; // Added Media, FileInfo
import { ImageItem } from "@/components/forms/controls/multi-image-uploader"; // Import ImageItem
import { revalidatePath } from "next/cache";
import { features } from "@/lib/data/constants";
import { isFile, saveFile, deleteFile, deleteUploadedFiles, getCircleFileUrls } from "@/lib/data/storage"; // Added deleteFile
import { getImageUploadErrorMessage } from "@/lib/media/sanitize-image";
import { isStockCoverUrl } from "@/lib/default-heroes";
import { sanitizeSocialLinks } from "@/lib/utils/social-links";
import { getVerificationReadiness } from "@/lib/verification-readiness";
import {
    getIdentityTypeForActFormat,
    getPeerifyIdentityType,
    getPeerifyMetadata,
    isPeerifyManagedIdentity,
    isPeerifyVenueIdentity,
    normalizePeerifyArtistProfile,
    normalizePeerifyVenueProfile,
    type PeerifyArtistProfile,
    type PeerifyVenueProfile,
    requiresArtistPublishBar,
} from "@/lib/peerify/artist-profile";
import { getImageUploadRejection } from "@/lib/image-upload-limits";
import { PROFILE_TEXT_FIELDS, validateProfileText } from "@/lib/profile-text-limits";
import { normalizeEventTags, type EventTagsValue } from "@/lib/peerify/event-tags";
import { classifyLocationInput, toUsableLocation } from "@/lib/utils/event-location";
import { describeInvalidArtistLinks, findInvalidArtistLinks, toCheckedArtistLinks } from "@/lib/peerify/artist-links";
import { PEERIFY_MUSIC_LINK_LABELS } from "@/lib/peerify/artist-profile";
import { checkPublicContactEmail } from "@/lib/peerify/artist-contact-email";

// Artist links (Tim, 2026-12-06): a save with a link that fails the https host check is refused,
// naming each one, whatever the client checked (lib/peerify/artist-links.ts).
const refuseInvalidArtistLinks = (artistProfile: unknown): { success: false; message: string } | null => {
    const links = (artistProfile as { musicLinks?: unknown } | undefined)?.musicLinks;
    const invalid = findInvalidArtistLinks(links);
    return Object.keys(invalid).length > 0
        ? { success: false, message: describeInvalidArtistLinks(invalid, PEERIFY_MUSIC_LINK_LABELS) }
        : null;
};

// Stores each link in its checked form (https:// added, parsed and re-serialised).
const withCheckedArtistLinks = (profile: PeerifyArtistProfile): PeerifyArtistProfile => ({
    ...profile,
    musicLinks: toCheckedArtistLinks(profile.musicLinks),
});

const normalizeWebsiteUrl = (url?: string) => {
    if (!url) return undefined;
    const trimmed = url.trim();
    if (!trimmed) return undefined;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
};

const normalizeOfficialEmail = (email?: string) => {
    const normalized = email?.trim().toLowerCase();
    return normalized ? normalized : undefined;
};

const isValidCoordinate = (value: unknown, min: number, max: number): value is number =>
    typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

// precision/lngLat are saved exactly as the venue picked them in LocationPicker, independent of
// addressVisibility — this used to clamp precision to city-level (2) unless addressVisibility
// was "public", silently overriding whatever the venue selected with no explanation. That
// conflated two separate concerns: the venue's own discovery-quality signal (now what
// getOfferPinLocation, lib/data/circle.ts, uses to decide whether an Offer pin gets the real
// coordinate or a coarse fallback — a venue wanting good Offer placement needs Exact precision
// stored regardless of its public-display choice) versus what a random viewer of the general
// map/search sees. That second concern is still real and still enforced — just moved to read
// time, in redactCircleLocationForViewer (lib/utils.ts), which applies the same addressVisibility
// ceiling only to non-owner/non-admin viewers of the general Explore map and search, never here
// and never to the Offer-pin path. street stays gated by addressVisibility exactly as before —
// that was already independent of precision.
const normalizePeerifyVenueLocation = (
    value: unknown,
    addressVisibility: PeerifyVenueProfile["addressVisibility"],
): Location | undefined => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return undefined;
    }

    const input = value as Partial<Location>;
    const precision =
        typeof input.precision === "number" && Number.isFinite(input.precision)
            ? Math.min(Math.max(Math.trunc(input.precision), 0), 4)
            : 2; // LocationPicker always sends a precision; city level only covers a malformed/absent value.
    const confirmedAt = input.exactConfirmedAt ? new Date(input.exactConfirmedAt) : undefined;
    const lngLat =
        isValidCoordinate(input.lngLat?.lng, -180, 180) && isValidCoordinate(input.lngLat?.lat, -90, 90)
            ? { lng: input.lngLat.lng, lat: input.lngLat.lat }
            : undefined;
    const location: Location = {
        precision,
        country: typeof input.country === "string" ? input.country.trim() || undefined : undefined,
        region: typeof input.region === "string" ? input.region.trim() || undefined : undefined,
        city: typeof input.city === "string" ? input.city.trim() || undefined : undefined,
        street:
            addressVisibility === "public" && typeof input.street === "string"
                ? input.street.trim() || undefined
                : undefined,
        lngLat,
        // The owner's explicit "Show my exact location publicly" opt-in (LocationPicker).
        exactConfirmedAt:
            precision === 4 && confirmedAt && !Number.isNaN(confirmedAt.getTime()) ? confirmedAt : undefined,
    };

    if (!location.country && !location.region && !location.city && !location.street && !location.lngLat) {
        return undefined;
    }

    return location;
};

const validateAboutImageUpload = (file: any): string | null => {
    if (!isFile(file)) {
        return null;
    }

    return getImageUploadRejection(file);
};

async function revalidateCircleDetachPaths(circleId: string, parentCircleId?: string | null) {
    await revalidateCircleStructurePaths(circleId, parentCircleId ? [parentCircleId] : []);
}

async function revalidateCircleStructurePaths(circleId: string, relatedCircleIds: Array<string | null | undefined>) {
    const circle = await getCircleById(circleId);
    if (!circle) {
        revalidatePath("/circles");
        return;
    }

    const circlePath = await getCirclePath(circle);
    revalidatePath(circlePath);
    revalidatePath(`${circlePath}settings/about`);

    for (const relatedCircleId of Array.from(new Set(relatedCircleIds.filter(Boolean)))) {
        const relatedCircle = await getCircleById(relatedCircleId || null);
        if (!relatedCircle) {
            continue;
        }

        const relatedCirclePath = await getCirclePath(relatedCircle);
        revalidatePath(relatedCirclePath);
        revalidatePath(`${relatedCirclePath}communities`);
        revalidatePath(`${relatedCirclePath}settings/about`);
    }

    revalidatePath("/circles");
}

async function updateCirclePublishStatus(circleId: string, publishStatus: "published" | "pending_verification") {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit circle settings" };
    }

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) {
        return { success: false, message: "You are not authorized to edit circle settings" };
    }

    const circle = await getCircleById(circleId);
    if (!circle) {
        return { success: false, message: "Circle not found" };
    }

    if (circle.circleType === "user") {
        return { success: false, message: "User profiles do not support this workflow" };
    }

    // Publish, republish and submit for verification all end here: the creator's email must be
    // confirmed first (publish-email-gate.ts, 2026-11-29).
    const emailError = await checkCreatorEmailBeforePublishing(circle, userDid);
    if (emailError) {
        return { success: false, message: emailError };
    }

    await updateCircle({ _id: circleId, publishStatus }, userDid);

    const circlePath = await getCirclePath(circle);
    revalidatePath(circlePath);
    revalidatePath(`${circlePath}settings/about`);
    revalidatePath("/circles");
    revalidatePath("/explore");

    return { success: true, message: "Circle workflow updated successfully" };
}

// Deliberately its own action rather than a field on saveAbout() — the Crew card's on/off
// toggle auto-saves on click (see the CrewEnabledToggle component in about-settings-form.tsx),
// so it must not be bundled into the same form state as Description/Content/Welcome Message,
// which only save when the shared Save Changes button is clicked. Kept crewEnabled entirely out
// of saveAbout()'s whitelist for the same reason in reverse: submitting the main form must never
// silently reset this toggle back to a stale form-default value.
export async function setCrewEnabledAction(circleId: string, crewEnabled: boolean): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit circle settings" };
    }

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) {
        return { success: false, message: "You are not authorized to edit circle settings" };
    }

    try {
        await updateCircle({ _id: circleId, crewEnabled }, userDid);
    } catch (error) {
        return { success: false, message: "Failed to update Crew setting. " + error?.toString() };
    }

    const circle = await getCircleById(circleId);
    const circlePath = circle ? await getCirclePath(circle) : null;
    if (circlePath) {
        revalidatePath(circlePath);
        revalidatePath(`${circlePath}settings/about`);
    }

    return { success: true };
}

// The Pledges card's on/off toggle (PledgesEnabledToggle, about-settings-form.tsx): its own
// auto-saving action for the same reasons as setCrewEnabledAction above.
export async function setPledgesEnabledAction(circleId: string, pledgesEnabled: boolean): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit circle settings" };
    }

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) {
        return { success: false, message: "You are not authorized to edit circle settings" };
    }

    try {
        await updateCircle({ _id: circleId, pledgesEnabled }, userDid);
    } catch (error) {
        return { success: false, message: "Failed to update Pledges setting. " + error?.toString() };
    }

    const circle = await getCircleById(circleId);
    const circlePath = circle ? await getCirclePath(circle) : null;
    if (circlePath) {
        revalidatePath(circlePath);
        revalidatePath(`${circlePath}settings/about`);
    }

    return { success: true };
}

export async function publishCircleAction(formData: FormData) {
    const circleId = String(formData.get("circleId") || "");
    if (!circleId) {
        return { success: false, message: "Circle not found" };
    }

    const circle = await getCircleById(circleId);
    if (!circle) {
        return { success: false, message: "Circle not found" };
    }

    // createPilotArtistCircle (src/components/forms/signup/actions.ts) deliberately creates
    // pilot-signup artist circles with circleLevel "top_level", not "profile_child" — so this
    // guard must also admit auto-provisioned circles regardless of circleLevel, or they fall
    // through to submitCircleForVerificationAction's manual-verification flow instead.
    const isAutoProvisionedArtistCircle = getPeerifyMetadata(circle).autoProvisionedFromSignup === true;
    if (circle.circleLevel !== "profile_child" && !isAutoProvisionedArtistCircle) {
        return { success: false, message: "Only profile circles can be published directly" };
    }

    // Same completion bar as isPilotArtistCircleReadyToPublish (src/lib/data/circle.ts) and
    // publishManagedPeerifyIdentityAction (src/app/profiles/actions.ts) — a pilot-signup-
    // provisioned artist circle must not be publishable before its picture, About text, map
    // location, and creator's Community Guidelines signature are all in place. Re-validated
    // here server-side regardless of the button's client-side disabled state. Since 2026-11-29 also
    // artist profiles made through Create → Artist (requiresArtistPublishBar); venues are not gated.
    if (requiresArtistPublishBar(circle)) {
        const ready = await isPilotArtistCircleReadyToPublish(circle);
        if (!ready) {
            return {
                success: false,
                message:
                    "Complete this profile's picture, About text, and map location, and sign the Community Guidelines on your personal profile, before publishing.",
            };
        }
    }

    return updateCirclePublishStatus(circleId, "published");
}

// Takes a published circle back to draft: the same state a new circle starts in, so it drops out
// of search, Discover and the map, and its pages (events included) show "not found" to everyone
// except its creator, admins and moderators. Records the current name and handle so an
// independent circle can come back without re-verification if neither changes while in draft.
export async function unpublishCircleAction(circleId: string): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit circle settings" };
    }

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) {
        return { success: false, message: "You are not authorized to edit circle settings" };
    }

    const circle = await getCircleById(circleId);
    if (!circle?._id) {
        return { success: false, message: "Circle not found" };
    }

    if (circle.circleType === "user") {
        return { success: false, message: "User profiles do not support this workflow" };
    }

    if (getCirclePublishStatus(circle) !== "published") {
        return { success: false, message: "Only a published circle can be moved back to draft" };
    }

    await updateCircle(
        {
            _id: circleId,
            publishStatus: "draft",
            unpublishedIdentity: { name: circle.name, handle: circle.handle, unpublishedAt: new Date() },
        },
        userDid,
    );

    const circlePath = await getCirclePath(circle);
    revalidatePath(circlePath);
    revalidatePath(`${circlePath}settings/about`);
    revalidatePath("/circles");
    revalidatePath("/explore");
    revalidatePath("/profiles");

    return { success: true, message: "Moved back to draft" };
}

// The verification-flow counterpart of publishCircleAction for a circle that was published before
// and taken back to draft: publishes directly while its name and handle are unchanged since then.
// Otherwise it has to go through submitCircleForVerificationAction again.
export async function republishCircleAction(formData: FormData) {
    const circleId = String(formData.get("circleId") || "");
    if (!circleId) {
        return { success: false, message: "Circle not found" };
    }

    // Auth first, before anything below reads the circle or describes its state.
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit circle settings" };
    }

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) {
        return { success: false, message: "You are not authorized to edit circle settings" };
    }

    const circle = await getCircleById(circleId);
    if (!circle) {
        return { success: false, message: "Circle not found" };
    }

    // Profile circles and pilot-signup artist circles never needed verification; they publish again
    // through publishCircleAction, which keeps the pilot readiness check.
    if (circle.circleLevel === "profile_child" || getPeerifyMetadata(circle).autoProvisionedFromSignup === true) {
        return { success: false, message: "Use the Publish button to publish this profile again." };
    }

    if (getCirclePublishStatus(circle) !== "draft") {
        return { success: false, message: "Only a draft circle can be published again" };
    }

    if (!canRepublishWithoutVerification(circle, await getCircleUnpublishedIdentity(circleId))) {
        return {
            success: false,
            message: "This circle's name or handle changed since it was unpublished, so it needs verification again.",
        };
    }

    // updateCirclePublishStatus repeats the same login + edit_about check before writing.
    return updateCirclePublishStatus(circleId, "published");
}

export async function submitCircleForVerificationAction(formData: FormData) {
    const circleId = String(formData.get("circleId") || "");
    if (!circleId) {
        return { success: false, message: "Circle not found" };
    }

    const circle = await getCircleById(circleId);
    if (!circle) {
        return { success: false, message: "Circle not found" };
    }

    // Auth runs before any field checks: the officialEmail read below is owner/admin-only
    // (excluded from SAFE_CIRCLE_PROJECTION), and the checks' messages describe the circle's state.
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit circle settings" };
    }

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) {
        return { success: false, message: "You are not authorized to edit circle settings" };
    }

    // Pilot-signup-provisioned artist circles are created with circleLevel "top_level" (see
    // createPilotArtistCircle, src/components/forms/signup/actions.ts), so they'd otherwise
    // reach this manual-verification path instead of publishCircleAction's "Publish circle"
    // flow. They must always go through publishCircleAction, whose isPilotArtistCircleReadyToPublish
    // check includes the creator's Community Guidelines signature — the readiness check just
    // below this (getVerificationReadiness) does NOT check guidelines, so letting these circles
    // through here would let a user bypass the guidelines gate by completing only picture/About/cover.
    if ((circle.metadata as any)?.peerify?.autoProvisionedFromSignup === true) {
        return {
            success: false,
            message: "This profile publishes automatically once it's complete — use the Publish profile button instead.",
        };
    }

    if (circle.circleLevel === "profile_child") {
        return { success: false, message: "Profile circles should be published directly" };
    }

    // Before anything is written: a verification request and the admins' notification come next,
    // ahead of updateCirclePublishStatus's own email check.
    const emailError = await checkCreatorEmailBeforePublishing(circle, userDid);
    if (emailError) {
        return { success: false, message: emailError };
    }

    const readiness = getVerificationReadiness(circle);
    if (!readiness.isReady) {
        return { success: false, message: readiness.title, data: { readiness } };
    }

    if (circle.representsOrganization) {
        if (!circle.organizationName?.trim()) {
            return {
                success: false,
                message: "Add the official organization name before submitting this circle for verification.",
            };
        }

        if (!normalizeWebsiteUrl(circle.websiteUrl)) {
            return {
                success: false,
                message: "Add an organization website before submitting this circle for verification.",
            };
        }

        if (!normalizeOfficialEmail(await getCircleOfficialEmail(circleId))) {
            return {
                success: false,
                message: "Add an official organization email before submitting this circle for verification.",
            };
        }
    }

    const existingRequest = await getActiveVerificationRequestForIndependentCircle(circleId);
    if (existingRequest) {
        if (circle.publishStatus !== "pending_verification") {
            await updateCirclePublishStatus(circleId, "pending_verification");
        }
        return { success: true, message: "A verification request for this circle is already pending review." };
    }

    await createVerificationRequest({
        userDid,
        requestType: "independent_circle",
        targetCircleId: circleId,
    });

    const submitter = await getUserPrivate(userDid);
    const admins = await getVerificationAdmins();
    if (admins.length > 0) {
        await sendVerificationRequestNotification(submitter, admins, {
            messageBody: `${submitter.name || "A user"} submitted ${circle.name || "an independent circle"} for verification.`,
            url: "/admin?tab=verification-requests",
        });
    }

    return updateCirclePublishStatus(circleId, "pending_verification");
}

export async function createDetachCircleRequestAction(circleId: string): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit circle settings" };
    }

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) {
        return { success: false, message: "You are not authorized to detach this circle" };
    }

    try {
        const result = await createDetachCircleRequest({ circleId, requestedByDid: userDid });
        await revalidateCircleDetachPaths(
            result.circle._id?.toString() ?? circleId,
            result.parentCircle?._id?.toString?.(),
        );

        if (result.status === "pending" && result.request) {
            const requester = await getUserPrivate(userDid);
            const remainingAdminDids = result.request.requiredAdminDids.filter(
                (did) => !result.request!.approvedByDids.includes(did),
            );
            const remainingAdmins = (await Promise.all(remainingAdminDids.map((did) => getUserPrivate(did)))).filter(
                (admin): admin is UserPrivate => Boolean(admin?.did),
            );

            if (requester && remainingAdmins.length > 0) {
                const circlePath = await getCirclePath(result.circle);
                await sendDetachCircleRequestNotification(requester, result.circle, remainingAdmins, {
                    messageBody: `${requester.name || "An admin"} requested to make ${result.circle.name || "this circle"} an independent circle.`,
                    url: `${circlePath}settings/about`,
                });
            }
        }

        return {
            success: true,
            message:
                result.status === "detached"
                    ? "Circle detached and is now independent"
                    : "Detach request created. The remaining circle admins must approve it.",
        };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Could not start the detach request.",
        };
    }
}

export async function approveDetachCircleRequestAction(requestId: string): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to review this detach request" };
    }

    try {
        const result = await approveDetachCircleRequest({ requestId, adminDid: userDid });
        await revalidateCircleDetachPaths(
            result.circle._id?.toString() ?? result.request.circleId,
            result.parentCircle?._id?.toString?.() ?? result.request.parentCircleId,
        );

        return {
            success: true,
            message:
                result.status === "approved"
                    ? "Detach approved. The circle is now independent."
                    : "Your approval was recorded.",
        };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Could not approve the detach request.",
        };
    }
}

export async function createAttachCircleRequestAction(
    circleId: string,
    targetParentCircleHandle: string,
): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit circle settings" };
    }

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) {
        return { success: false, message: "You are not authorized to move this circle" };
    }

    try {
        const result = await createAttachCircleRequest({
            circleId,
            targetParentCircleHandle,
            requestedByDid: userDid,
        });
        await revalidateCircleStructurePaths(result.circle._id?.toString() ?? circleId, [
            result.fromParentCircle?._id?.toString?.(),
            result.toParentCircle._id?.toString?.(),
        ]);

        const requester = await getUserPrivate(userDid);
        const targetAdminDids = await getMembers(result.toParentCircle._id?.toString?.() ?? "")
            .then((members) => members.filter((member) => member.userGroups?.includes("admins")))
            .then((members) => members.map((member) => member.userDid));
        const targetAdmins = (await Promise.all(targetAdminDids.map((did) => getUserPrivate(did)))).filter(
            (admin): admin is UserPrivate => Boolean(admin?.did),
        );

        if (requester && targetAdmins.length > 0) {
            const targetCirclePath = await getCirclePath(result.toParentCircle);
            await sendAttachCircleRequestNotification(requester, result.circle, result.toParentCircle, targetAdmins, {
                messageBody: `${requester.name || "An admin"} requested to move ${result.circle.name || "this circle"} under ${result.toParentCircle.name || "this parent circle"}.`,
                url: `${targetCirclePath}settings/about`,
            });
        }

        return {
            success: true,
            message: "Move request created and sent to the target parent circle admins.",
        };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Could not start the move request.",
        };
    }
}

export async function approveAttachCircleRequestAction(requestId: string): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to review this move request" };
    }

    try {
        const result = await approveAttachCircleRequest({ requestId, adminDid: userDid });
        await revalidateCircleStructurePaths(result.circle._id?.toString() ?? result.request.circleId, [
            result.fromParentCircle?._id?.toString?.(),
            result.toParentCircle._id?.toString?.(),
        ]);

        return {
            success: true,
            message: "Move request approved. The circle has been attached to the new parent.",
        };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Could not approve the move request.",
        };
    }
}

export async function declineAttachCircleRequestAction(requestId: string): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to review this move request" };
    }

    try {
        const result = await declineAttachCircleRequest({ requestId, adminDid: userDid });
        await revalidateCircleStructurePaths(result.circle._id?.toString() ?? result.request.circleId, [
            result.fromParentCircle?._id?.toString?.(),
            result.toParentCircle._id?.toString?.(),
        ]);

        return {
            success: true,
            message: "Move request declined.",
        };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Could not decline the move request.",
        };
    }
}

export async function declineDetachCircleRequestAction(requestId: string): Promise<FormSubmitResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to review this detach request" };
    }

    try {
        const result = await declineDetachCircleRequest({ requestId, adminDid: userDid });
        await revalidateCircleDetachPaths(
            result.circle._id?.toString() ?? result.request.circleId,
            result.parentCircle?._id?.toString?.() ?? result.request.parentCircleId,
        );

        return {
            success: true,
            message: "Detach request declined.",
        };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Could not decline the detach request.",
        };
    }
}

export async function getIndependentCircleVerificationThreadAction(circleId: string) {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        throw new Error("Unauthorized");
    }

    const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
    if (!authorized) {
        throw new Error("Unauthorized");
    }

    return await getIndependentCircleVerificationThread(circleId, userDid);
}

export async function replyToIndependentCircleVerificationThreadAction(formData: FormData) {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "Unauthorized" };
    }

    const circleIdValue = formData.get("circleId");
    const requestIdValue = formData.get("requestId");
    const bodyValue = formData.get("body");
    const files = formData
        .getAll("attachments")
        .filter((value): value is File => value instanceof File && value.size > 0);

    if (typeof circleIdValue !== "string" || !circleIdValue) {
        return { success: false, message: "Circle not found" };
    }

    const authorized = await isAuthorized(userDid, circleIdValue, features.settings.edit_about);
    if (!authorized) {
        return { success: false, message: "You are not authorized to edit circle settings" };
    }

    if (typeof requestIdValue !== "string" || !requestIdValue) {
        return { success: false, message: "Verification request not found." };
    }

    const body = typeof bodyValue === "string" ? bodyValue : "";

    try {
        const result = await addApplicantVerificationMessage({
            requestId: requestIdValue,
            applicantDid: userDid,
            body,
            files,
        });

        const admins = await getVerificationAdmins(userDid);
        await notifyAdminsOfApplicantVerificationReply(result.applicant, admins);

        const circle = await getCircleById(circleIdValue);
        const circlePath = circle ? await getCirclePath(circle) : null;
        if (circlePath) {
            revalidatePath(circlePath);
            revalidatePath(`${circlePath}settings/about`);
        }
        revalidatePath("/circles");
        revalidatePath("/admin");

        return { success: true, message: "Reply sent." };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "Could not send reply.",
        };
    }
}

export async function saveAbout(values: {
    _id: any;
    name?: string;
    handle?: string;
    description?: string;
    content?: string;
    mission?: string;
    crewWelcomeMessage?: string;
    picture?: any;
    // cover?: any; // Removed cover
    images?: ImageItem[]; // Added images
    isPublic?: boolean;
    showAdminsPublicly?: boolean;
    mapVisible?: boolean;
    searchable?: boolean;
    location?: any;
    socialLinks?: any;
    websiteUrl?: string;
    representsOrganization?: boolean;
    organizationName?: string;
    officialEmail?: string;
    peerifyArtistIntent?: boolean;
    peerifyArtistProfile?: PeerifyArtistProfile;
    peerifyVenueProfile?: PeerifyVenueProfile;
    defaultEventTags?: EventTagsValue;
}): Promise<FormSubmitResponse> {
    console.log("Saving circle about with values (images length):", values.images?.length);

    const usableLocation = toUsableLocation(values.location);
    const locationInput = classifyLocationInput(values.location);
    let circleUpdateData: Partial<Circle> = {
        _id: values._id,
        name: values.name,
        handle: values.handle,
        description: values.description,
        content: values.content,
        mission: values.mission,
        crewWelcomeMessage: values.crewWelcomeMessage?.trim() || undefined,
        isPublic: values.isPublic,
        showAdminsPublicly: values.showAdminsPublicly,
        mapVisible: values.mapVisible === true,
        searchable: values.searchable === true,
        // The form starts from circle.location || {}, so a profile saved without a map location
        // sent back {} and stored it. Only a location that says where is written here; a cleared
        // one is handled below once the stored circle is loaded, and {} leaves it as it is.
        ...(usableLocation ? { location: usableLocation } : {}),
        socialLinks: sanitizeSocialLinks(values.socialLinks),
        defaultEventTags: normalizeEventTags(values.defaultEventTags),
    };

    // Normalize website URL and include if present
    const normalizedWebsite = normalizeWebsiteUrl(values.websiteUrl);
    circleUpdateData.websiteUrl = normalizedWebsite;
    const representsOrganization = values.representsOrganization === true;
    circleUpdateData.representsOrganization = representsOrganization;
    circleUpdateData.organizationName = representsOrganization
        ? values.organizationName?.trim() || undefined
        : undefined;
    circleUpdateData.officialEmail = representsOrganization ? normalizeOfficialEmail(values.officialEmail) : undefined;

    // check if user is authorized to edit circle settings
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to edit circle settings" };
    }

    let authorized = await isAuthorized(userDid, circleUpdateData._id ?? "", features.settings.edit_about);
    try {
        if (!authorized) {
            return { success: false, message: "You are not authorized to edit circle settings" };
        }

        // make sure the circle exists
        let existingCircle = await getCircleById(values._id);
        if (!existingCircle) {
            throw new Error("Circle not found");
        }

        // Name, description and mission are trimmed and length-checked when they change. A value
        // that is unchanged is left alone even if it is over today's limit (e.g. a long mission
        // that Settings no longer shows), so old data never blocks saving the rest of the form.
        for (const field of PROFILE_TEXT_FIELDS) {
            const value = circleUpdateData[field];
            if (typeof value !== "string" || value === (existingCircle[field] ?? "")) {
                continue;
            }
            const trimmed = value.trim();
            const textError = validateProfileText(field, trimmed);
            if (textError) {
                return { success: false, message: textError };
            }
            circleUpdateData[field] = trimmed;
        }

        // LocationPicker's Clear removes a stored location. Written as null, the same as the
        // venue branch below stores an empty venue location. Nothing is written when there was
        // no location to remove.
        if (locationInput === "cleared" && existingCircle.location) {
            circleUpdateData.location = null as unknown as Circle["location"];
        }

        // A published artist profile can move its map location but not remove it (2026-11-29).
        const publishedArtistLocationError = checkPublishedArtistLocation(
            existingCircle,
            "location" in circleUpdateData ? (circleUpdateData.location ?? null) : undefined,
        );
        if (publishedArtistLocationError) {
            return { success: false, message: publishedArtistLocationError };
        }

        if (existingCircle.circleType !== "user" && existingCircle.circleLevel === "profile_child") {
            circleUpdateData.representsOrganization = undefined;
            circleUpdateData.organizationName = undefined;
            circleUpdateData.officialEmail = undefined;
        }

        if (existingCircle.circleType === "user") {
            const existingMetadata =
                existingCircle.metadata &&
                typeof existingCircle.metadata === "object" &&
                !Array.isArray(existingCircle.metadata)
                    ? { ...(existingCircle.metadata as Record<string, unknown>) }
                    : {};
            const existingPeerify =
                existingMetadata.peerify &&
                typeof existingMetadata.peerify === "object" &&
                !Array.isArray(existingMetadata.peerify)
                    ? { ...(existingMetadata.peerify as Record<string, unknown>) }
                    : {};

            if (values.peerifyArtistIntent) {
                existingPeerify.intent = "artist";
                // The old personal-profile artist path has no links card, so its stored links are
                // passed through as before; the profile shows only the ones that pass anyway.
                const normalizedArtistProfile = normalizePeerifyArtistProfile(values.peerifyArtistProfile);
                existingPeerify.artistProfile = normalizedArtistProfile;
                circleUpdateData.primaryGenres =
                    normalizedArtistProfile.primaryGenres.length > 0 ? normalizedArtistProfile.primaryGenres : undefined;
                circleUpdateData.primaryGenreOther = normalizedArtistProfile.primaryGenreOther || undefined;
            } else if ("peerify" in existingMetadata) {
                delete existingPeerify.intent;
                delete existingPeerify.artistProfile;
                circleUpdateData.primaryGenres = undefined;
                circleUpdateData.primaryGenreOther = undefined;
            }

            if (Object.keys(existingPeerify).length > 0) {
                existingMetadata.peerify = existingPeerify;
            } else {
                delete existingMetadata.peerify;
            }

            circleUpdateData.metadata = existingMetadata;
        } else if (isPeerifyManagedIdentity(existingCircle)) {
            const existingMetadata =
                existingCircle.metadata &&
                typeof existingCircle.metadata === "object" &&
                !Array.isArray(existingCircle.metadata)
                    ? { ...(existingCircle.metadata as Record<string, unknown>) }
                    : {};
            const existingPeerify =
                existingMetadata.peerify &&
                typeof existingMetadata.peerify === "object" &&
                !Array.isArray(existingMetadata.peerify)
                    ? { ...(existingMetadata.peerify as Record<string, unknown>) }
                    : {};

            existingPeerify.managedIdentity = true;
            existingPeerify.identityType = getPeerifyIdentityType(existingCircle);
            if (isPeerifyVenueIdentity(existingCircle)) {
                const venueProfile = normalizePeerifyVenueProfile(values.peerifyVenueProfile);
                existingPeerify.venueProfile = venueProfile;
                circleUpdateData.location = normalizePeerifyVenueLocation(
                    values.location,
                    venueProfile.addressVisibility,
                );
            } else {
                const linksRefusal = refuseInvalidArtistLinks(values.peerifyArtistProfile);
                if (linksRefusal) return linksRefusal;
                const contactEmail = checkPublicContactEmail(
                    (values.peerifyArtistProfile as { publicContactEmail?: unknown } | undefined)?.publicContactEmail,
                );
                if (!contactEmail.ok) return { success: false, message: `Public contact email: ${contactEmail.error}` };
                const normalizedArtistProfile = withCheckedArtistLinks(
                    normalizePeerifyArtistProfile(values.peerifyArtistProfile),
                );
                existingPeerify.artistProfile = normalizedArtistProfile;
                // The default hero, avatar and label key off identityType: keep it in step with
                // the chosen act format (Settings is the only place it can change after signup).
                if (normalizedArtistProfile.actFormat) {
                    existingPeerify.identityType = getIdentityTypeForActFormat(
                        normalizedArtistProfile.actFormat,
                        getPeerifyIdentityType(existingCircle),
                    );
                }
                circleUpdateData.primaryGenres =
                    normalizedArtistProfile.primaryGenres.length > 0 ? normalizedArtistProfile.primaryGenres : undefined;
                circleUpdateData.primaryGenreOther = normalizedArtistProfile.primaryGenreOther || undefined;
            }
            existingMetadata.peerify = existingPeerify;
            circleUpdateData.metadata = existingMetadata;
        }

        const pictureUploadError = validateAboutImageUpload(values.picture);
        if (pictureUploadError) {
            return { success: false, message: pictureUploadError };
        }

        if (values.images) {
            for (const imageItem of values.images) {
                const imageUploadError = validateAboutImageUpload(imageItem.file);
                if (imageUploadError) {
                    return { success: false, message: imageUploadError };
                }
            }
        }

        // Files uploaded by this save, removed again if a later upload is rejected
        const uploadedUrls: string[] = [];

        // Handle picture upload (keeping existing logic for profile picture)
        if (isFile(values.picture)) {
            // save the picture and get the file info
            try {
                circleUpdateData.picture = await saveFile(values.picture, "picture", values._id, true);
            } catch (uploadError) {
                console.error("Failed to upload new picture:", uploadError);
                return { success: false, message: getImageUploadErrorMessage(uploadError) };
            }
            uploadedUrls.push(circleUpdateData.picture.url);
            revalidatePath(circleUpdateData.picture.url);
        }

        // --- Handle 'images' array ---
        const finalMediaArray: Media[] = [];
        const finalImageUrls = new Set<string>(); // Keep track of URLs that should remain

        if (values.images) {
            for (const imageItem of values.images) {
                // Check if it's a new file upload using isFile
                if (imageItem.file) {
                    // New file upload
                    try {
                        console.log(`Uploading new image: ${imageItem.file.name}`);
                        const savedFileInfo: FileInfo = await saveFile(imageItem.file, "image", values._id, true);
                        finalMediaArray.push({
                            name: imageItem.file.name,
                            type: imageItem.file.type,
                            fileInfo: savedFileInfo,
                        });
                        finalImageUrls.add(savedFileInfo.url);
                        uploadedUrls.push(savedFileInfo.url);
                        revalidatePath(savedFileInfo.url);
                        console.log(`Uploaded successfully: ${savedFileInfo.url}`);
                    } catch (uploadError) {
                        // Nothing is saved: a rejected image fails the whole save rather than
                        // silently dropping it (and with it the person's existing cover)
                        console.error("Failed to upload new image:", uploadError);
                        await deleteUploadedFiles(uploadedUrls, getCircleFileUrls(existingCircle));
                        return { success: false, message: getImageUploadErrorMessage(uploadError) };
                    }
                } else if (imageItem.existingMediaUrl) {
                    // Stock/default covers are never kept as uploads (see getCustomCoverImages)
                    if (isStockCoverUrl(imageItem.existingMediaUrl)) {
                        continue;
                    }
                    // Existing image - find it in the original circle data to preserve metadata
                    const existingMedia = existingCircle.images?.find(
                        (m) => m.fileInfo.url === imageItem.existingMediaUrl,
                    );
                    if (existingMedia) {
                        finalMediaArray.push(existingMedia);
                        finalImageUrls.add(existingMedia.fileInfo.url);
                    } else {
                        // Fallback if not found (should ideally not happen if frontend state is correct)
                        console.warn(`Existing image URL not found in original data: ${imageItem.existingMediaUrl}`);
                        finalMediaArray.push({
                            name: "Existing Image",
                            type: "image/jpeg",
                            fileInfo: { url: imageItem.existingMediaUrl },
                        });
                        finalImageUrls.add(imageItem.existingMediaUrl);
                    }
                }
            }
        }

        // Images removed from the array; deleted only after the circle is saved, so a failed save
        // never leaves the circle pointing at files that are gone
        const existingUrls = new Set(existingCircle.images?.map((m) => m.fileInfo.url) || []);
        const removedImageUrls = [...existingUrls].filter((url) => !finalImageUrls.has(url));

        circleUpdateData.images = finalMediaArray;
        // --- End Handle 'images' array ---

        const previousCirclePath = await getCirclePath(existingCircle);

        // update the circle
        await updateCircle(circleUpdateData, userDid);

        // Handle deletion of images removed from the array
        for (const urlToDelete of removedImageUrls) {
            try {
                console.log(`Deleting removed image: ${urlToDelete}`);
                await deleteFile(urlToDelete); // Assuming deleteFile takes the URL
                console.log(`Deleted successfully: ${urlToDelete}`);
                // No need to revalidate path for deleted files usually
            } catch (deleteError) {
                console.error(`Failed to delete image ${urlToDelete}:`, deleteError);
                // Decide if this should be a critical error or just logged
            }
        }

        // clear page cache
        const updatedCircle = await getCircleById(String(values._id));
        const circlePath = updatedCircle ? await getCirclePath(updatedCircle) : previousCirclePath;
        revalidatePath(previousCirclePath);
        revalidatePath(`${previousCirclePath}settings/about`);
        revalidatePath(circlePath);
        revalidatePath(`${circlePath}settings/about`);
        revalidatePath("/explore");

        // Check if handle was updated and return it for potential redirect
        const handleChanged = values.handle && values.handle !== existingCircle.handle;
        const newHandle = handleChanged ? values.handle : undefined;

        return { success: true, message: "Circle about saved successfully", newHandle: newHandle };
    } catch (error) {
        // This catch block previously swallowed errors silently (no console.error), so a
        // real server-side crash here would never show up in `pm2 logs` — only as a vague
        // toast on the client. Log the full stack so future failures are diagnosable.
        console.error("saveAbout() threw:", error instanceof Error ? error.stack : error);
        if (error instanceof Error) {
            return { success: false, message: error.message };
        } else {
            return { success: false, message: "Failed to save circle about. " + JSON.stringify(error) };
        }
    }
}

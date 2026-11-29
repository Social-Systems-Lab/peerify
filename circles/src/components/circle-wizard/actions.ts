"use server";

import { checkPublishedArtistLocation } from "@/lib/published-artist-location";
import {
    createCircle,
    updateCircle,
    getCircleById,
    ensureModuleIsEnabledOnCircle,
    getCircleByHandle,
    getCirclePath,
} from "@/lib/data/circle";
import { Circle, CircleLevel, CircleType, Location, Media, FileInfo, UserPrivate } from "@/models/models";
import { ImageItem } from "@/components/forms/controls/multi-image-uploader";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { generateLocalDidAndPublicKey } from "@/lib/auth/local-identity";
import { getUser, getUserPrivate } from "@/lib/data/user"; // Corrected import for getUserPrivate
import { features, getDefaultModules } from "@/lib/data/constants";
import { isFile, saveFile, deleteFile, deleteUploadedFiles, getCircleFileUrls } from "@/lib/data/storage";
import { getImageUploadErrorMessage } from "@/lib/media/sanitize-image";
import { isStockCoverUrl } from "@/lib/default-heroes";
import { addMember } from "@/lib/data/member";
import { revalidatePath } from "next/cache";
import {
    canCreateGenericCircle,
    canPerformRestrictedAction,
    getRestrictedActionMessage,
} from "@/lib/auth/verification";
import { hasContributorPerks } from "@/lib/auth/perks";
import {
    getPeerifyDefaultAvatarUrl,
    normalizePeerifyArtistProfile,
    PEERIFY_ARTIST_IDENTITY_TYPES,
    isPeerifyIdentityTypeSelectable,
    PEERIFY_MANAGED_IDENTITY_TYPE_LABELS,
    PRIMARY_GENRE_MAX_SELECTIONS,
    type PeerifyArtistIdentityType,
} from "@/lib/peerify/artist-profile";
import { generateSlug } from "@/lib/utils";

const deriveCityFromLocation = (location?: Location): string =>
    [location?.city, location?.country].filter(Boolean).join(", ");

// Platform admins pass regardless of member perks, matching the wizard's own UI check
// (basic-info-step.tsx), which already let them pick top-level.
const canCreateIndependentCircle = (user: UserPrivate | undefined) =>
    user?.isAdmin === true || hasContributorPerks(user);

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

const getCircleLevelForCreate = (circleLevel?: CircleLevel, parentCircleId?: string) => {
    if (circleLevel) {
        return circleLevel;
    }
    return parentCircleId ? "profile_child" : "top_level";
};

async function authorizeCircleCreation(
    currentUser: UserPrivate,
    userDid: string,
    circleType: CircleType,
    circleLevel: CircleLevel,
    parentCircleId?: string,
) {
    if (circleLevel === "top_level") {
        return canCreateIndependentCircle(currentUser);
    }

    if (!parentCircleId) {
        return false;
    }

    const createFeature = circleType === "project" ? features.projects.create : features.communities.create;
    return isAuthorized(userDid, parentCircleId, createFeature);
}

// This action handles both creating a new circle (when circleId is null)
// and updating the basic info of an existing one.
export async function saveBasicInfoAction(
    name: string,
    handle: string,
    isPublic: boolean,
    circleId?: string,
    parentCircleId?: string,
    circleType?: CircleType,
    circleLevel?: CircleLevel,
    websiteUrl?: string,
    representsOrganization?: boolean,
    organizationName?: string,
    officialEmail?: string,
) {
    try {
        console.log("saveBasicInfoAction called with parentCircleId:", parentCircleId);
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) {
            return { success: false, message: "You need to be logged in" };
        }

        const normalizedWebsiteUrl = normalizeWebsiteUrl(websiteUrl);
        const normalizedOfficialEmail = normalizeOfficialEmail(officialEmail);
        const shouldStoreOrganizationClaim =
            circleType !== "user" && circleLevel === "top_level" && representsOrganization === true;
        const organizationClaimData = {
            websiteUrl: normalizedWebsiteUrl,
            representsOrganization: shouldStoreOrganizationClaim,
            organizationName: shouldStoreOrganizationClaim ? organizationName?.trim() || undefined : undefined,
            officialEmail: shouldStoreOrganizationClaim ? normalizedOfficialEmail : undefined,
        };

        if (circleId) {
            // --- UPDATE EXISTING CIRCLE ---
            const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
            if (!authorized) {
                return { success: false, message: "You are not authorized to update the circle" };
            }

            await updateCircle({ _id: circleId, name, handle, isPublic, ...organizationClaimData }, userDid);
            const updatedCircle = await getCircleById(circleId); // Re-fetch to get latest data
            return { success: true, message: "Basic info updated successfully", data: { circle: updatedCircle } };
        } else {
            // --- CREATE NEW CIRCLE ---
            const currentUser = await getUserPrivate(userDid);
            if (!canPerformRestrictedAction(currentUser)) {
                return { success: false, message: getRestrictedActionMessage("create circles") };
            }
            // Covers circles, sub-circles and projects. Only the create branch: the wizard calls
            // this again with circleId to edit basic info, which stays governed by edit_about.
            if (!canCreateGenericCircle(currentUser)) {
                return { success: false, message: "Only Peerify admins can create circles" };
            }
            const resolvedCircleType = circleType || "circle";
            const resolvedCircleLevel = getCircleLevelForCreate(circleLevel, parentCircleId);
            const authorized = await authorizeCircleCreation(
                currentUser,
                userDid,
                resolvedCircleType,
                resolvedCircleLevel,
                resolvedCircleLevel === "profile_child" ? parentCircleId : undefined,
            );
            if (!authorized) {
                return { success: false, message: "You are not authorized to create new circles" };
            }

            // Check if handle is already in use
            const existingCircle = await getCircleByHandle(handle);
            if (existingCircle) {
                return { success: false, message: "handle" };
            }

            // 1. Create initial circle record
            const initialCircleData: Circle = {
                name,
                handle,
                isPublic,
                description: "",
                content: "",
                mission: "",
                circleType: resolvedCircleType,
                circleLevel: resolvedCircleLevel,
                createdBy: userDid,
                publishStatus: "draft",
                parentCircleId: resolvedCircleLevel === "profile_child" ? parentCircleId : undefined,
                picture: { url: "/images/default-circle-picture.svg" }, // Default picture
                causes: [],
                skills: [],
                ...organizationClaimData,
            };
            const newCircle = await createCircle(initialCircleData, userDid); // Pass userDid here

            // 2. Add user as admin member
            await addMember(userDid, newCircle._id!, ["admins", "moderators", "members"]);

            // 3. Ensure the relevant module is enabled on the parent circle (so the tab appears)
            if (resolvedCircleLevel === "profile_child" && parentCircleId) {
                const moduleToEnable = resolvedCircleType === "project" ? "projects" : "communities";
                await ensureModuleIsEnabledOnCircle(parentCircleId, moduleToEnable, userDid);
            }

            return { success: true, message: "Circle created successfully", data: { circle: newCircle } };
        }
    } catch (error) {
        if (error instanceof Error) {
            return { success: false, message: error.message };
        } else {
            return { success: false, message: "Failed to save basic info. " + JSON.stringify(error) };
        }
    }
}

export async function createPeerifyManagedArtistIdentityAction(input: {
    name: string;
    handle: string;
    description: string;
    baseCity: string;
    identityType: PeerifyArtistIdentityType;
    location?: Location;
}) {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) {
            return { success: false, message: "You need to be logged in" };
        }

        const currentUser = await getUserPrivate(userDid);
        if (!currentUser) {
            return { success: false, message: "Could not resolve your profile" };
        }

        if (!canPerformRestrictedAction(currentUser)) {
            return { success: false, message: getRestrictedActionMessage("create circles") };
        }

        const name = input.name.trim();
        if (!name) {
            return { success: false, message: "Artist or project name is required" };
        }

        const description = input.description.trim();
        if (!description) {
            return { success: false, message: "Short bio is required" };
        }

        const baseCity = input.baseCity.trim() || deriveCityFromLocation(input.location);

        if (
            !PEERIFY_ARTIST_IDENTITY_TYPES.includes(input.identityType) ||
            !isPeerifyIdentityTypeSelectable(input.identityType)
        ) {
            return { success: false, message: "Unsupported Peerify identity type" };
        }

        const parentCircleId = currentUser._id?.toString();
        if (!parentCircleId) {
            return { success: false, message: "Could not resolve your profile circle" };
        }

        const authorized = await authorizeCircleCreation(
            currentUser,
            userDid,
            "circle",
            "profile_child",
            parentCircleId,
        );
        if (!authorized) {
            return { success: false, message: "You are not authorized to create new circles" };
        }

        const handle = generateSlug(input.handle)
            .replace(/_/g, "-")
            .replace(/^-+|-+$/g, "");
        if (!handle || handle.length < 3 || handle.length > 20 || !/^[a-z0-9-]+$/.test(handle)) {
            return { success: false, message: "handle-invalid" };
        }

        const existingCircle = await getCircleByHandle(handle);
        if (existingCircle) {
            return { success: false, message: "handle" };
        }

        const identityType = input.identityType;
        // Managed identities are attributed as post/comment authors via their own did
        // (see resolveActingAuthor) — needs the same did format "user" circles get,
        // since createdBy is always looked up by did (see feed.ts's author $lookup).
        const { did } = generateLocalDidAndPublicKey();
        const newCircle = await createCircle(
            {
                name,
                handle,
                did,
                isPublic: true,
                description,
                content: "",
                mission: "",
                circleType: "circle",
                circleLevel: "profile_child",
                createdBy: userDid,
                publishStatus: "draft",
                parentCircleId,
                enabledModules: Array.from(
                    new Set([...getDefaultModules("circle").filter((module) => module !== "discussions"), "music"]),
                ),
                picture: { url: getPeerifyDefaultAvatarUrl(identityType) },
                causes: [],
                skills: [],
                location: input.location,
                metadata: {
                    peerify: {
                        managedIdentity: true,
                        identityType,
                        artistProfile: normalizePeerifyArtistProfile({
                            artistTypes: [],
                            baseCity,
                            genres: [],
                            musicLinks: {},
                            lookingFor: [],
                            bookingEnabled: false,
                            bookingSettings: {},
                            availability: "",
                        }),
                    },
                },
            },
            userDid,
        );

        await addMember(userDid, newCircle._id!, ["admins", "moderators", "members"]);
        await ensureModuleIsEnabledOnCircle(parentCircleId, "communities", userDid);

        return {
            success: true,
            message: "Artist identity created successfully",
            data: {
                circleId: newCircle._id,
                handle: newCircle.handle,
                identityLabel: PEERIFY_MANAGED_IDENTITY_TYPE_LABELS[identityType],
            },
        };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create artist identity.";
        return { success: false, message: message + " " + JSON.stringify(error) };
    }
}

export async function createPeerifyManagedVenueIdentityAction(input: {
    name: string;
    handle: string;
    description: string;
    baseCity: string;
    location?: Location;
}) {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) {
            return { success: false, message: "You need to be logged in" };
        }

        const currentUser = await getUserPrivate(userDid);
        if (!currentUser) {
            return { success: false, message: "Could not resolve your profile" };
        }

        if (!canPerformRestrictedAction(currentUser)) {
            return { success: false, message: getRestrictedActionMessage("create circles") };
        }

        const name = input.name.trim();
        if (!name) {
            return { success: false, message: "Venue name is required" };
        }

        const description = input.description.trim();
        if (!description) {
            return { success: false, message: "Short description is required" };
        }

        const baseCity = input.baseCity.trim() || deriveCityFromLocation(input.location);

        const parentCircleId = currentUser._id?.toString();
        if (!parentCircleId) {
            return { success: false, message: "Could not resolve your profile circle" };
        }

        const authorized = await authorizeCircleCreation(
            currentUser,
            userDid,
            "circle",
            "profile_child",
            parentCircleId,
        );
        if (!authorized) {
            return { success: false, message: "You are not authorized to create new circles" };
        }

        const handle = generateSlug(input.handle)
            .replace(/_/g, "-")
            .replace(/^-+|-+$/g, "");
        if (!handle || handle.length < 3 || handle.length > 20 || !/^[a-z0-9-]+$/.test(handle)) {
            return { success: false, message: "handle-invalid" };
        }

        const existingCircle = await getCircleByHandle(handle);
        if (existingCircle) {
            return { success: false, message: "handle" };
        }

        // Managed identities are attributed as post/comment authors via their own did
        // (see resolveActingAuthor) — needs the same did format "user" circles get,
        // since createdBy is always looked up by did (see feed.ts's author $lookup).
        const { did } = generateLocalDidAndPublicKey();
        const newCircle = await createCircle(
            {
                name,
                handle,
                did,
                isPublic: true,
                description,
                content: "",
                mission: "",
                circleType: "circle",
                circleLevel: "profile_child",
                createdBy: userDid,
                publishStatus: "draft",
                parentCircleId,
                enabledModules: Array.from(new Set([...getDefaultModules("circle"), "events"])),
                picture: { url: getPeerifyDefaultAvatarUrl("venue") },
                causes: [],
                skills: [],
                location: input.location,
                metadata: {
                    peerify: {
                        managedIdentity: true,
                        identityType: "venue",
                        venueProfile: {
                            baseCity,
                        },
                    },
                },
            },
            userDid,
        );

        await addMember(userDid, newCircle._id!, ["admins", "moderators", "members"]);
        await ensureModuleIsEnabledOnCircle(parentCircleId, "communities", userDid);

        return {
            success: true,
            message: "Venue identity created successfully",
            data: {
                circleId: newCircle._id,
                handle: newCircle.handle,
                identityLabel: PEERIFY_MANAGED_IDENTITY_TYPE_LABELS.venue,
            },
        };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create venue identity.";
        return { success: false, message: message + " " + JSON.stringify(error) };
    }
}

export async function saveMissionAction(mission: string, circleId?: string) {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) {
            return { success: false, message: "You need to be logged in to update a circle" };
        }

        const authorized = await isAuthorized(userDid, circleId ?? "", features.settings.edit_about);
        if (!authorized) {
            return { success: false, message: "You are not authorized to update the circles" };
        }

        if (circleId) {
            await updateCircle({ _id: circleId, mission }, userDid);
            const updatedCircle = await getCircleById(circleId);
            return { success: true, message: "Mission updated successfully", data: { circle: updatedCircle } };
        }
        return { success: true, message: "Mission saved (no ID provided)" }; // No-op if no ID
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to save mission.";
        return { success: false, message: message + " " + JSON.stringify(error) };
    }
}

export async function saveProfileAction(
    description: string,
    content: string,
    circleId?: string,
    picture?: any,
    images?: ImageItem[],
) {
    try {
        if (!circleId) {
            console.warn("saveProfileAction called without circleId");
            return { success: true, message: "Profile saved (no ID provided)" }; // No-op if no ID
        }

        const userDid = await getAuthenticatedUserDid();
        if (!userDid) {
            return { success: false, message: "You need to be logged in to update a circle" };
        }

        const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
        if (!authorized) {
            return { success: false, message: "You are not authorized to update the circles" };
        }

        const updateData: Partial<Circle> = { _id: circleId, description, content };
        let needUpdate = false;
        const existingCircle = await getCircleById(circleId); // Fetch existing circle data once

        if (!existingCircle) {
            throw new Error("Circle not found for profile update.");
        }

        // Files uploaded by this save, removed again if a later upload is rejected
        const uploadedUrls: string[] = [];

        // Handle profile picture upload
        if (isFile(picture)) {
            try {
                updateData.picture = await saveFile(picture, "picture", circleId, true);
                uploadedUrls.push(updateData.picture.url);
                needUpdate = true;
                revalidatePath(updateData.picture.url); // Revalidate picture path
            } catch (error) {
                console.error("Failed to save profile picture:", error);
                return { success: false, message: getImageUploadErrorMessage(error) };
            }
        }

        // Images the person removed; deleted only after the circle is saved
        let removedImageUrls: string[] = [];

        // --- Handle 'images' array ---
        if (images) {
            // Only process if images array is provided
            const finalMediaArray: Media[] = [];
            const finalImageUrls = new Set<string>();
            let imagesChanged = false;

            for (const imageItem of images) {
                if (imageItem.file && isFile(imageItem.file)) {
                    try {
                        const savedFileInfo: FileInfo = await saveFile(imageItem.file, "image", circleId, true);
                        finalMediaArray.push({
                            name: imageItem.file.name,
                            type: imageItem.file.type,
                            fileInfo: savedFileInfo,
                        });
                        finalImageUrls.add(savedFileInfo.url);
                        uploadedUrls.push(savedFileInfo.url);
                        imagesChanged = true;
                        revalidatePath(savedFileInfo.url); // Revalidate new image path
                    } catch (uploadError) {
                        // Nothing is saved: a rejected image fails the whole save rather than
                        // silently dropping it (and with it the existing cover)
                        console.error("Failed to upload new image:", uploadError);
                        await deleteUploadedFiles(uploadedUrls, getCircleFileUrls(existingCircle));
                        return { success: false, message: getImageUploadErrorMessage(uploadError) };
                    }
                } else if (imageItem.existingMediaUrl) {
                    // Stock/default covers are never kept as uploads (see getCustomCoverImages)
                    if (isStockCoverUrl(imageItem.existingMediaUrl)) {
                        continue;
                    }
                    const existingMedia = existingCircle.images?.find(
                        (m) => m.fileInfo.url === imageItem.existingMediaUrl,
                    );
                    if (existingMedia) {
                        finalMediaArray.push(existingMedia);
                        finalImageUrls.add(existingMedia.fileInfo.url);
                    } else {
                        console.warn(`Existing image URL not found: ${imageItem.existingMediaUrl}`);
                        finalMediaArray.push({
                            name: "Existing Image",
                            type: "image/jpeg",
                            fileInfo: { url: imageItem.existingMediaUrl },
                        });
                        finalImageUrls.add(imageItem.existingMediaUrl);
                    }
                }
            }

            const existingUrls = new Set(existingCircle.images?.map((m) => m.fileInfo.url) || []);
            removedImageUrls = [...existingUrls].filter((url) => !finalImageUrls.has(url));
            if (removedImageUrls.length > 0) {
                imagesChanged = true;
            }

            if (imagesChanged || finalMediaArray.length !== (existingCircle.images?.length || 0)) {
                updateData.images = finalMediaArray;
                needUpdate = true;
            }
        }
        // --- End Handle 'images' array ---

        if (needUpdate) {
            await updateCircle(updateData, userDid);
        }

        // Handle deletion, now that the circle no longer references the removed images
        for (const urlToDelete of removedImageUrls) {
            try {
                await deleteFile(urlToDelete);
            } catch (deleteError) {
                console.error(`Failed to delete image ${urlToDelete}:`, deleteError);
            }
        }

        const updatedCircle = await getCircleById(circleId); // Fetch potentially updated circle
        if (updatedCircle?.handle) {
            const circlePath = await getCirclePath(updatedCircle);
            revalidatePath(circlePath);
            revalidatePath("/circles");
        }
        return { success: true, message: "Profile updated successfully", data: { circle: updatedCircle } };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to save profile.";
        return { success: false, message: message + " " + JSON.stringify(error) };
    }
}

export async function saveLocationAction(location: any, circleId?: string, searchable?: boolean) {
    try {
        if (!circleId) return { success: true, message: "Location saved (no ID provided)" };

        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { success: false, message: "You need to be logged in to update a circle" };

        const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
        if (!authorized) return { success: false, message: "You are not authorized to update the circles" };

        // A published artist profile can move its map location but not remove it (2026-11-29).
        const existing = await getCircleById(circleId);
        const publishedArtistLocationError = existing
            ? checkPublishedArtistLocation(existing, location ?? null)
            : null;
        if (publishedArtistLocationError) {
            return { success: false, message: publishedArtistLocationError };
        }

        const update: Partial<Circle> & { _id: string } = { _id: circleId, location };
        if (searchable !== undefined) {
            update.searchable = searchable;
        }
        await updateCircle(update, userDid);
        const updatedCircle = await getCircleById(circleId);
        return { success: true, message: "Location updated successfully", data: { circle: updatedCircle } };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to save location.";
        return { success: false, message: message + " " + JSON.stringify(error) };
    }
}

export async function saveGenresAction(genres: string[], other: string | undefined, circleId?: string) {
    try {
        if (!circleId) return { success: true, message: "Genres saved (no ID provided)" };

        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { success: false, message: "You need to be logged in to update a circle" };

        const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
        if (!authorized) return { success: false, message: "You are not authorized to update the circles" };

        const primaryGenres = genres.slice(0, PRIMARY_GENRE_MAX_SELECTIONS);
        const primaryGenreOther = primaryGenres.includes("Other") ? other?.trim() || undefined : undefined;

        await updateCircle({ _id: circleId, primaryGenres, primaryGenreOther }, userDid);
        const updatedCircle = await getCircleById(circleId);
        return { success: true, message: "Genres updated successfully", data: { circle: updatedCircle } };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to save genres.";
        return { success: false, message: message + " " + JSON.stringify(error) };
    }
}

export async function saveCausesAction(causes: string[], circleId?: string) {
    try {
        if (!circleId) return { success: true, message: "Causes saved (no ID provided)" };

        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { success: false, message: "You need to be logged in to update a circle" };

        const authorized = await isAuthorized(userDid, circleId, features.settings.edit_causes_and_skills);
        if (!authorized) return { success: false, message: "You are not authorized to update the circles" };

        await updateCircle({ _id: circleId, causes }, userDid);
        const updatedCircle = await getCircleById(circleId);
        return { success: true, message: "Causes updated successfully", data: { circle: updatedCircle } };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to save causes.";
        return { success: false, message: message + " " + JSON.stringify(error) };
    }
}

export async function saveSkillsAction(skills: string[], circleId?: string) {
    try {
        if (!circleId) return { success: true, message: "Skills saved (no ID provided)" };

        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { success: false, message: "You need to be logged in to update a circle" };

        const authorized = await isAuthorized(userDid, circleId, features.settings.edit_causes_and_skills);
        if (!authorized) return { success: false, message: "You are not authorized to update the circles" };

        await updateCircle({ _id: circleId, skills }, userDid);
        const updatedCircle = await getCircleById(circleId);
        return { success: true, message: "Skills updated successfully", data: { circle: updatedCircle } };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to save skills.";
        return { success: false, message: message + " " + JSON.stringify(error) };
    }
}

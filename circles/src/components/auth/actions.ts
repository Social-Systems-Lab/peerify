// actions.ts
"use server";

import { LoggedOutSessionError, verifySessionToken } from "@/lib/auth/session-version";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { updateCircle } from "@/lib/data/circle";
import { getUserPrivate } from "@/lib/data/user";
import { hasAnyTrackFavorite } from "@/lib/data/track-favorites";
import {
    COMMUNITY_GUIDELINE_RULE_IDS,
    CommunityGuidelineRuleId,
    createEmptyCommunityGuidelineAgreementState,
    hasAcceptedAllCommunityGuidelines,
    isAcceptedCommunityGuidelineRule,
    isAwaitingOwnerGuidelinesAgreement,
    normalizeCommunityGuidelineAgreementState,
    type AdminCreatedAccountMarkers,
} from "@/lib/community-guidelines";
import { Challenge, UserPrivate } from "@/models/models";
import { getAuthCookieNamesForClearing, readAuthToken } from "@/lib/auth/cookie";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

type CheckAuthResponse = {
    user?: UserPrivate;
    // The signed-in person's own flag for their Playlist tab (item 73); never anyone else's.
    hasFavoriteTracks?: boolean;
    authenticated: boolean;
    challenge?: Challenge;
};

export async function checkAuth(): Promise<CheckAuthResponse> {
    const token = readAuthToken(await cookies());

    try {
        if (token) {
            let payload = await verifySessionToken(token);
            // Only a session token with a userDid; getUserPrivate(undefined) would query { did: null }.
            if (payload && typeof payload.userDid === "string" && payload.userDid) {
                // user is authenticated
                let user = await getUserPrivate(payload.userDid);
                const hasFavoriteTracks = await hasAnyTrackFavorite(payload.userDid);

                return { user, hasFavoriteTracks, authenticated: true };
            }
        }
    } catch (error) {
        if (error instanceof LoggedOutSessionError) {
            // Logged out everywhere since this cookie was issued (F13): expected, not an error. Clear the
            // cookie so this browser is plainly signed out and the next page load doesn't check it again.
            await clearAuthCookies();
        } else {
            console.error("Error verifying token", error);
        }
    }

    return { user: undefined, authenticated: false };
}

const clearAuthCookies = async (): Promise<void> => {
    const cookieStore = await cookies();
    for (const cookieName of getAuthCookieNamesForClearing()) {
        cookieStore.set(cookieName, "", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 0,
        });
    }
};

export async function logOut(): Promise<void> {
    // clear session
    await clearAuthCookies();

    // clear cache
    revalidatePath(`/`);
}

// Refused for an account a superadmin made until its owner claims it: the team building the profile
// can't agree on the owner's behalf. Checked here, server-side, so every path (onboarding, Settings,
// the guidelines gate) is covered.
const OWNER_AGREES_MESSAGE =
    "The account owner agrees to the Community Guidelines themselves, the first time they log in.";

type AcceptCommunityGuidelineResponse = {
    success: boolean;
    message: string;
    user?: UserPrivate;
};

export async function acceptCommunityGuidelineAction(
    ruleId: CommunityGuidelineRuleId,
): Promise<AcceptCommunityGuidelineResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to continue." };
    }

    if (!COMMUNITY_GUIDELINE_RULE_IDS.includes(ruleId)) {
        return { success: false, message: "That community rule is not recognized." };
    }

    try {
        const user = await getUserPrivate(userDid);
        if (!user?._id) {
            return { success: false, message: "User not found." };
        }
        if (isAwaitingOwnerGuidelinesAgreement(user as AdminCreatedAccountMarkers)) {
            return { success: false, message: OWNER_AGREES_MESSAGE };
        }

        const now = new Date();
        const nextAcceptanceState = normalizeCommunityGuidelineAgreementState(user.communityGuidelinesAcceptance);

        if (!isAcceptedCommunityGuidelineRule(nextAcceptanceState[ruleId])) {
            nextAcceptanceState[ruleId] = {
                accepted: true,
                acceptedAt: now,
            };
        }

        const updatePayload: Partial<UserPrivate> = {
            _id: user._id,
            communityGuidelinesAcceptance: nextAcceptanceState,
        };

        if (hasAcceptedAllCommunityGuidelines(nextAcceptanceState)) {
            updatePayload.communityGuidelinesAcceptedAt = user.communityGuidelinesAcceptedAt ?? now;
        }

        await updateCircle(updatePayload, userDid);

        const updatedUser = await getUserPrivate(userDid);

        return {
            success: true,
            message: "Community rule accepted.",
            user: updatedUser,
        };
    } catch (error) {
        console.error("Error in acceptCommunityGuidelineAction:", error);
        return {
            success: false,
            message: error instanceof Error ? error.message : "Could not save your agreement.",
        };
    }
}

export async function acceptCodeOfConductAction(): Promise<AcceptCommunityGuidelineResponse> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in to continue." };
    }

    try {
        const user = await getUserPrivate(userDid);
        if (!user?._id) {
            return { success: false, message: "User not found." };
        }
        if (isAwaitingOwnerGuidelinesAgreement(user as AdminCreatedAccountMarkers)) {
            return { success: false, message: OWNER_AGREES_MESSAGE };
        }

        const now = new Date();
        const nextAcceptanceState = createEmptyCommunityGuidelineAgreementState();

        for (const ruleId of COMMUNITY_GUIDELINE_RULE_IDS) {
            nextAcceptanceState[ruleId] = {
                accepted: true,
                acceptedAt: now,
            };
        }

        await updateCircle(
            {
                _id: user._id,
                communityGuidelinesAcceptance: nextAcceptanceState,
                communityGuidelinesAcceptedAt: now,
            },
            userDid,
        );

        const updatedUser = await getUserPrivate(userDid);

        return {
            success: true,
            message: "Code of Conduct accepted.",
            user: updatedUser,
        };
    } catch (error) {
        console.error("Error in acceptCodeOfConductAction:", error);
        return {
            success: false,
            message: error instanceof Error ? error.message : "Could not save your agreement.",
        };
    }
}

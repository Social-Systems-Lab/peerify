"use server";

// Member reviews (reviews, step 7, 2026-12-07): the "Write a review" state for an artist's About page
// and Reviews tab, and saving the viewer's review. Rules in lib/data/member-reviews.ts.

import { revalidatePath } from "next/cache";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getCircleByHandle } from "@/lib/data/circle";
import {
    getMemberReviewEligibility,
    getMyMemberReview,
    saveMemberReview,
    type MyMemberReview,
    type SaveMemberReviewInput,
} from "@/lib/data/member-reviews";

export type MemberReviewState =
    | { canWrite: true; mine: MyMemberReview | null }
    // hint: why the viewer can't write one yet, when it's something they can fix (verification, a vouch).
    | { canWrite: false; hint?: string };

export async function getMemberReviewStateAction(circleHandle: string): Promise<MemberReviewState> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { canWrite: false };
        const circle = await getCircleByHandle(circleHandle);
        if (!circle?._id) return { canWrite: false };
        const eligibility = await getMemberReviewEligibility(String(circle._id), userDid);
        if (!eligibility.eligible) {
            return eligibility.fixable ? { canWrite: false, hint: eligibility.reason } : { canWrite: false };
        }
        return { canWrite: true, mine: await getMyMemberReview(eligibility.subjectCircleId, userDid) };
    } catch (error) {
        console.error("Error in getMemberReviewStateAction:", error);
        return { canWrite: false };
    }
}

export async function saveMemberReviewAction(
    circleHandle: string,
    input: SaveMemberReviewInput,
): Promise<{ success: boolean; message?: string }> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { success: false, message: "Sign in to write a review." };
        const circle = await getCircleByHandle(circleHandle);
        if (!circle?._id) return { success: false, message: "Artist not found" };
        const result = await saveMemberReview(String(circle._id), userDid, input);
        if (!result.ok) return { success: false, message: result.message };
        revalidatePath(`/circles/${circle.handle || circleHandle}`, "layout");
        return {
            success: true,
            message: result.removed ? "Your review was removed." : "Your review was saved.",
        };
    } catch (error) {
        console.error("Error in saveMemberReviewAction:", error);
        return { success: false, message: "Could not save your review" };
    }
}

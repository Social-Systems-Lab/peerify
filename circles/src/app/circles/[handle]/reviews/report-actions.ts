"use server";

// Reporting a review on the Reviews tab (reviews, step 12, 2026-12-08). Rules in lib/data/report.ts.
// The circle comes from the URL; the review must belong to it.

import { revalidatePath } from "next/cache";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getCircleByHandle } from "@/lib/data/circle";
import { REPORT_NOT_FOUND, REPORT_SIGN_IN, reportReview } from "@/lib/data/report";

export async function reportReviewAction(
    circleHandle: string,
    reviewId: string,
    reason: string,
    note?: string,
): Promise<{ success: boolean; hidden?: boolean; message?: string }> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return { success: false, message: REPORT_SIGN_IN };
        const circle = await getCircleByHandle(circleHandle);
        if (!circle?._id) return { success: false, message: REPORT_NOT_FOUND };
        const result = await reportReview(String(circle._id), reviewId, userDid, { reason, note });
        if (!result.ok) return { success: false, message: result.message };
        if (result.hidden) revalidatePath(`/circles/${circle.handle || circleHandle}`, "layout");
        return {
            success: true,
            hidden: result.hidden,
            message: result.hidden
                ? "Thanks. The review is hidden until Peerify has looked at it."
                : "Thanks. Peerify will look at it.",
        };
    } catch (error) {
        console.error("Error in reportReviewAction:", error);
        return { success: false, message: "Could not send your report" };
    }
}

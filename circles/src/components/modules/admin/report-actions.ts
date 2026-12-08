"use server";

// The superadmin "Reports" tab (reviews, step 13, 2026-12-08): open reports and the decision on each
// reported review. Superadmins only (isAdmin). Rules in lib/data/report.ts.

import { revalidatePath } from "next/cache";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getUserPrivate } from "@/lib/data/user";
import { getCircleById } from "@/lib/data/circle";
import { decideReviewReports, listOpenReports, type ReportDecision, type ReportQueueItem } from "@/lib/data/report";

const getAdminDid = async (): Promise<string | null> => {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) return null;
    const user = await getUserPrivate(userDid).catch(() => null);
    return user?.isAdmin === true ? userDid : null;
};

export async function getOpenReportsAction(): Promise<ReportQueueItem[]> {
    if (!(await getAdminDid())) return [];
    return await listOpenReports();
}

export async function decideReviewReportsAction(
    reviewId: string,
    decision: ReportDecision,
): Promise<{ success: boolean; message?: string }> {
    try {
        const adminDid = await getAdminDid();
        if (!adminDid) return { success: false, message: "Unauthorized" };
        const result = await decideReviewReports(reviewId, decision, adminDid);
        if (!result.ok) return { success: false, message: result.message };
        if (result.subjectCircleId) {
            const circle = await getCircleById(result.subjectCircleId).catch(() => null);
            if (circle?.handle) revalidatePath(`/circles/${circle.handle}`, "layout");
        }
        return {
            success: true,
            message:
                decision === "remove"
                    ? "Review removed. The reviewer has been told."
                    : decision === "restore"
                      ? "Review restored. The reviewer has been told."
                      : "Reports dismissed.",
        };
    } catch (error) {
        console.error("Error in decideReviewReportsAction:", error);
        return { success: false, message: "Could not save the decision" };
    }
}

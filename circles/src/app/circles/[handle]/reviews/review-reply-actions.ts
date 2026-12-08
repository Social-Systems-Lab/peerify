"use server";

// Artist reply and "feature" on the Reviews tab (reviews, step 8, 2026-12-08). Rules in
// lib/data/review-replies.ts. The circle comes from the URL; each action checks the viewer's
// permission on it and that the review belongs to it.

import { revalidatePath } from "next/cache";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getCircleByHandle } from "@/lib/data/circle";
import { deleteReviewReply, saveReviewReply, setReviewFeatured } from "@/lib/data/review-replies";
import { notifyReviewReply } from "@/lib/data/notifications";

type Result = { success: boolean; message?: string };

const loadArtist = async (circleHandle: string) => {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) return null;
    const circle = await getCircleByHandle(circleHandle);
    if (!circle?._id) return null;
    return { userDid, circleId: String(circle._id), handle: circle.handle || circleHandle };
};

const revalidateArtist = (handle: string) => revalidatePath(`/circles/${handle}`, "layout");

export async function saveReviewReplyAction(circleHandle: string, reviewId: string, text: string): Promise<Result> {
    try {
        const loaded = await loadArtist(circleHandle);
        if (!loaded) return { success: false, message: "Review not found" };
        const result = await saveReviewReply(loaded.circleId, reviewId, loaded.userDid, text);
        if (!result.ok) return { success: false, message: result.message };
        if (result.isNew && result.reviewerDid !== loaded.userDid) {
            await notifyReviewReply(loaded.circleId, reviewId, { did: result.reviewerDid });
        }
        revalidateArtist(loaded.handle);
        return { success: true, message: "Your reply was saved." };
    } catch (error) {
        console.error("Error in saveReviewReplyAction:", error);
        return { success: false, message: "Could not save your reply" };
    }
}

export async function deleteReviewReplyAction(circleHandle: string, reviewId: string): Promise<Result> {
    try {
        const loaded = await loadArtist(circleHandle);
        if (!loaded) return { success: false, message: "Review not found" };
        const result = await deleteReviewReply(loaded.circleId, reviewId, loaded.userDid);
        if (!result.ok) return { success: false, message: result.message };
        revalidateArtist(loaded.handle);
        return { success: true, message: "Your reply was deleted." };
    } catch (error) {
        console.error("Error in deleteReviewReplyAction:", error);
        return { success: false, message: "Could not delete your reply" };
    }
}

export async function setReviewFeaturedAction(
    circleHandle: string,
    reviewId: string,
    featured: boolean,
): Promise<Result> {
    try {
        const loaded = await loadArtist(circleHandle);
        if (!loaded) return { success: false, message: "Review not found" };
        const result = await setReviewFeatured(loaded.circleId, reviewId, loaded.userDid, !!featured);
        if (!result.ok) return { success: false, message: result.message };
        revalidateArtist(loaded.handle);
        return {
            success: true,
            message: featured ? "This review now shows in Reviews highlights." : "This review is no longer featured.",
        };
    } catch (error) {
        console.error("Error in setReviewFeaturedAction:", error);
        return { success: false, message: "Could not change this review" };
    }
}

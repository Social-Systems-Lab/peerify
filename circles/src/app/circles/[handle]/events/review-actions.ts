"use server";

// "Review this show" (reviews, step 4, 2026-12-07): the review state for the RSVP box of an ended
// event, and saving the viewer's reviews. Rules in lib/data/event-reviews.ts.

import { revalidatePath } from "next/cache";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { getCircleByHandle } from "@/lib/data/circle";
import { getEventById, shapeEventForViewer } from "@/lib/data/event";
import {
    getEventReviewEligibility,
    getMyEventReviews,
    saveEventReviews,
    type MyEventReview,
    type ReviewableArtist,
    type SaveEventReviewsInput,
} from "@/lib/data/event-reviews";
import {
    getHostFeedbackEligibility,
    getHostFeedbackForEvent,
    getMyHostFeedback,
    saveHostFeedback,
    type HostFeedbackForEvent,
    type MyHostFeedback,
    type SaveHostFeedbackInput,
} from "@/lib/data/host-feedback";
import type { ReviewAuthorRole } from "@/models/models";

export type EventReviewState =
    | {
          canReview: true;
          role: Extract<ReviewAuthorRole, "guest" | "crew">;
          artists: ReviewableArtist[];
          closesAt: string;
          myReviews: MyEventReview[];
      }
    | { canReview: false };

const NOTHING: EventReviewState = { canReview: false };

// The event, if the signed-in viewer may see it and it belongs to the circle in the URL.
const loadEventForViewer = async (circleHandle: string, eventId: string) => {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) return null;
    const circle = await getCircleByHandle(circleHandle);
    if (!circle) return null;
    const event = await getEventById(eventId, userDid);
    if (!event || String(event.circleId) !== String(circle._id)) return null;
    if (!(await shapeEventForViewer(event, userDid))) return null;
    return { userDid, circle, event };
};

export async function getEventReviewStateAction(circleHandle: string, eventId: string): Promise<EventReviewState> {
    try {
        const loaded = await loadEventForViewer(circleHandle, eventId);
        if (!loaded) return NOTHING;
        const eligibility = await getEventReviewEligibility(eventId, loaded.userDid);
        if (!eligibility.eligible) return NOTHING;
        return {
            canReview: true,
            role: eligibility.role,
            artists: eligibility.artists,
            closesAt: eligibility.closesAt.toISOString(),
            myReviews: await getMyEventReviews(eventId, loaded.userDid),
        };
    } catch (error) {
        console.error("Error in getEventReviewStateAction:", error);
        return NOTHING;
    }
}

export async function saveEventReviewsAction(
    circleHandle: string,
    eventId: string,
    input: SaveEventReviewsInput,
): Promise<{ success: boolean; message?: string }> {
    try {
        const loaded = await loadEventForViewer(circleHandle, eventId);
        if (!loaded) return { success: false, message: "Event not found" };
        const result = await saveEventReviews(eventId, loaded.userDid, input);
        if (!result.ok) return { success: false, message: result.message };

        revalidatePath(`/circles/${circleHandle}/events/${eventId}`);
        for (const handle of result.touchedHandles) {
            revalidatePath(`/circles/${handle}`, "layout");
        }
        return { success: true, message: "Your review was saved." };
    } catch (error) {
        console.error("Error in saveEventReviewsAction:", error);
        return { success: false, message: "Could not save your review" };
    }
}

// --- Host feedback (reviews, step 6) -----------------------------------------------------------------

export type HostFeedbackState = { canGive: true; closesAt: string; mine: MyHostFeedback | null } | { canGive: false };

export async function getHostFeedbackStateAction(circleHandle: string, eventId: string): Promise<HostFeedbackState> {
    try {
        const loaded = await loadEventForViewer(circleHandle, eventId);
        if (!loaded) return { canGive: false };
        const eligibility = await getHostFeedbackEligibility(eventId, loaded.userDid);
        if (!eligibility.eligible) return { canGive: false };
        return {
            canGive: true,
            closesAt: eligibility.closesAt.toISOString(),
            mine: await getMyHostFeedback(eventId, loaded.userDid),
        };
    } catch (error) {
        console.error("Error in getHostFeedbackStateAction:", error);
        return { canGive: false };
    }
}

export async function saveHostFeedbackAction(
    circleHandle: string,
    eventId: string,
    input: SaveHostFeedbackInput,
): Promise<{ success: boolean; message?: string }> {
    try {
        const loaded = await loadEventForViewer(circleHandle, eventId);
        if (!loaded) return { success: false, message: "Event not found" };
        const result = await saveHostFeedback(eventId, loaded.userDid, input);
        if (!result.ok) return { success: false, message: result.message };
        return { success: true, message: "Thanks. Only the event's organisers can read this." };
    } catch (error) {
        console.error("Error in saveHostFeedbackAction:", error);
        return { success: false, message: "Could not save your feedback" };
    }
}

// The "Guest feedback" panel: the event's guest-list managers only (canReadHostFeedback); null for
// everyone else, platform admins included.
export async function getHostFeedbackForEventAction(
    circleHandle: string,
    eventId: string,
): Promise<HostFeedbackForEvent | null> {
    try {
        const userDid = await getAuthenticatedUserDid();
        if (!userDid) return null;
        const circle = await getCircleByHandle(circleHandle);
        if (!circle) return null;
        const event = await getEventById(eventId, userDid);
        if (!event || String(event.circleId) !== String(circle._id)) return null;
        return await getHostFeedbackForEvent(event, userDid);
    } catch (error) {
        console.error("Error in getHostFeedbackForEventAction:", error);
        return null;
    }
}

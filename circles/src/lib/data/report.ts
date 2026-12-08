// Reports (reviews, steps 12 and 13, 2026-12-08). The collection is generic (targetType, targetId) so
// posts, comments and users can be added later; only reviews can be reported for now.
//
// Reporting a review (step 12):
// - any signed-in person who can see a review and didn't write it can report it, once, with a reason
//   from a fixed list and an optional note;
// - a report from an admin of the reviewed artist (G6: admins only, not moderators) hides the review at
//   once (hiddenAt, hiddenReason "artist_flag") until a superadmin decides, and the reviewer is told it
//   is hidden; a report from anyone else only queues it;
// - once a superadmin has restored a review after an artist flag, further artist flags on it only queue
//   it: the decision stands.
// Deciding (step 13, superadmins only): Remove (removedAt; the review never shows again), Restore (a
// hidden review shows again), Dismiss (a review that isn't hidden stays up). The reviewer is told when
// their review is removed or restored. Who reported is never shown, to superadmins neither.

import { ObjectId } from "mongodb";
import { Members, Reports, Reviews } from "./db";
import { getCircleById } from "./circle";
import { sendNotifications } from "./notifications";
import { sanitizeObjectForJSON } from "@/lib/utils/sanitize";
import { REPORT_REASON_LABELS } from "@/lib/reviews/report-reasons";
import { REPORT_NOTE_MAX_LENGTH, reportReasonSchema, type Report, type Review } from "@/models/models";

Reports?.createIndex({ targetType: 1, targetId: 1, reporterDid: 1 }, { unique: true });
Reports?.createIndex({ status: 1, createdAt: 1 });

export { REPORT_REASON_LABELS };

export const REPORT_NOT_FOUND = "This review can't be reported.";
export const REPORT_OWN_REVIEW = "You can't report your own review.";
export const REPORT_ALREADY = "You've already reported this review.";
export const REPORT_NEEDS_REASON = "Choose a reason.";
export const REPORT_NOTE_TOO_LONG = `The note can be up to ${REPORT_NOTE_MAX_LENGTH} characters.`;
export const REPORT_SIGN_IN = "Sign in to report a review.";

const reviewObjectId = (reviewId: string): ObjectId | null =>
    ObjectId.isValid(String(reviewId)) ? new ObjectId(String(reviewId)) : null;

// Admins of the reviewed artist: their report hides the review (G6). Moderators don't count.
export const isSubjectAdmin = async (did: string | null | undefined, subjectCircleId: string): Promise<boolean> => {
    if (!did) return false;
    const membership = await Members.findOne({ userDid: did, circleId: String(subjectCircleId) } as any, {
        projection: { userGroups: 1 },
    });
    return !!membership?.userGroups?.includes("admins");
};

export type ReportReviewInput = { reason: string; note?: string };
export type ReportReviewResult = { ok: true; hidden: boolean } | { ok: false; message: string };

/** Report a review of this artist (the circle in the URL). Returns whether this report hid it. */
export const reportReview = async (
    subjectCircleId: string,
    reviewId: string,
    reporterDid: string | null | undefined,
    input: ReportReviewInput,
    now: Date = new Date(),
): Promise<ReportReviewResult> => {
    if (!reporterDid) return { ok: false, message: REPORT_SIGN_IN };
    const reason = reportReasonSchema.safeParse(input?.reason);
    if (!reason.success) return { ok: false, message: REPORT_NEEDS_REASON };
    const note = typeof input?.note === "string" ? input.note.trim() : "";
    if (note.length > REPORT_NOTE_MAX_LENGTH) return { ok: false, message: REPORT_NOTE_TOO_LONG };

    const _id = reviewObjectId(reviewId);
    if (!_id) return { ok: false, message: REPORT_NOT_FOUND };
    const review = (await Reviews.findOne(
        { _id, subjectCircleId: String(subjectCircleId), removedAt: { $exists: false } } as any,
        {
            projection: { subjectCircleId: 1, authorDid: 1, visibility: 1, hiddenAt: 1 },
        },
    )) as Review | null;
    if (!review) return { ok: false, message: REPORT_NOT_FOUND };
    if (review.authorDid === reporterDid) return { ok: false, message: REPORT_OWN_REVIEW };

    const subjectAdmin = await isSubjectAdmin(reporterDid, review.subjectCircleId);
    // Only what the reporter can see: a private or hidden review only the artist's admins can.
    if ((review.visibility === "private" || review.hiddenAt) && !subjectAdmin) {
        return { ok: false, message: REPORT_NOT_FOUND };
    }
    const key = { targetType: "review" as const, targetId: String(_id), reporterDid };
    if (await Reports.findOne(key as any, { projection: { _id: 1 } })) return { ok: false, message: REPORT_ALREADY };

    const report: Report = {
        ...key,
        subjectCircleId: String(review.subjectCircleId),
        reporterRole: subjectAdmin ? "subject_admin" : "user",
        reason: reason.data,
        ...(note ? { note } : {}),
        status: "open",
        createdAt: now,
    };
    try {
        await Reports.insertOne(report as any);
    } catch (error: any) {
        if (error?.code === 11000) return { ok: false, message: REPORT_ALREADY };
        throw error;
    }

    if (!subjectAdmin) return { ok: true, hidden: false };
    // A superadmin already restored this review after an artist flag: the decision stands.
    const restoredBefore = await Reports.findOne(
        { targetType: "review", targetId: String(_id), reporterRole: "subject_admin", status: "restored" } as any,
        { projection: { _id: 1 } },
    );
    if (restoredBefore) return { ok: true, hidden: false };

    const hidden = await Reviews.updateOne(
        { _id, hiddenAt: { $exists: false }, removedAt: { $exists: false } } as any,
        { $set: { hiddenAt: now, hiddenReason: "artist_flag" } } as any,
    );
    if (!hidden.modifiedCount) return { ok: true, hidden: false };
    await notifyReviewer("review_hidden_pending", review);
    return { ok: true, hidden: true };
};

// The reviewer's notice: the artist circle and the review id only; never who reported or decided.
const notifyReviewer = async (
    type: "review_hidden_pending" | "review_removed" | "review_restored",
    review: Pick<Review, "_id" | "subjectCircleId" | "authorDid">,
) => {
    try {
        const circle = await getCircleById(String(review.subjectCircleId));
        if (!circle) return;
        await sendNotifications(
            type,
            [{ did: review.authorDid }],
            sanitizeObjectForJSON({ circle, reviewId: String(review._id) }),
        );
    } catch (error) {
        console.error(`Error sending ${type}:`, error);
    }
};

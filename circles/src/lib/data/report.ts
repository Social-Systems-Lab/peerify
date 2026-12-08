// Reports (reviews, steps 12 and 13, 2026-12-08). The collection is generic (targetType, targetId) so
// posts, comments and users can be added later; only reviews can be reported for now.
//
// Reporting a review (step 12):
// - any signed-in person with a complete profile who can see a review and didn't write it can report
//   it, once, with a reason from a fixed list and an optional note;
// - a report from an admin of the reviewed artist (G6: admins only, not moderators) hides the review at
//   once (hiddenAt, hiddenReason "artist_flag") until a superadmin decides, and the reviewer is told it
//   is hidden; a report from anyone else only queues it;
// - once a superadmin has restored a review after an artist flag, further artist flags on it only queue
//   it: the decision stands.
// Deciding (step 13, superadmins only): Remove (removedAt; the review never shows again), Restore (a
// hidden review shows again), Dismiss (a review that isn't hidden stays up). The reviewer is told when
// their review is removed or restored. Who reported is never shown, to superadmins neither; superadmins
// do see who wrote the review (Tim, 2026-12-08).

import { ObjectId } from "mongodb";
import { Circles, Members, Reports, Reviews } from "./db";
import { getCircleById } from "./circle";
import { sendNotifications } from "./notifications";
import { sanitizeObjectForJSON } from "@/lib/utils/sanitize";
import { canPerformRestrictedAction, getRestrictedActionMessage } from "@/lib/auth/verification";
import { REPORT_REASON_LABELS } from "@/lib/reviews/report-reasons";
import {
    REPORT_NOTE_MAX_LENGTH,
    reportReasonSchema,
    type Report,
    type ReportReason,
    type Review,
} from "@/models/models";

Reports?.createIndex({ targetType: 1, targetId: 1, reporterDid: 1 }, { unique: true });
Reports?.createIndex({ status: 1, createdAt: 1 });

export { REPORT_REASON_LABELS };

export const REPORT_NOT_FOUND = "This review can't be reported.";
export const REPORT_OWN_REVIEW = "You can't report your own review.";
export const REPORT_ALREADY = "You've already reported this review.";
export const REPORT_NEEDS_REASON = "Choose a reason.";
export const REPORT_NOTE_TOO_LONG = `The note can be up to ${REPORT_NOTE_MAX_LENGTH} characters.`;
export const REPORT_SIGN_IN = "Sign in to report a review.";
// Reporting needs a complete profile, like posting and messaging (Tim, 2026-12-08).
export const REPORT_NEEDS_COMPLETE_PROFILE = getRestrictedActionMessage("report reviews");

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
    const reporter = await Circles.findOne({ did: reporterDid, circleType: "user" } as any, {
        projection: { isVerified: 1, verificationStatus: 1, isAdmin: 1 },
    });
    if (!canPerformRestrictedAction(reporter as any)) return { ok: false, message: REPORT_NEEDS_COMPLETE_PROFILE };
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

// --- Superadmin queue (step 13) -------------------------------------------------------------------------

export type ReportQueueItem = {
    targetType: "review";
    targetId: string;
    // Null when the review no longer exists (deleted by its author or with an account).
    review: {
        kind: Review["kind"];
        text: string;
        visibility: Review["visibility"];
        hidden: boolean;
        createdAt: string;
    } | null;
    subject: { circleId: string; name?: string; handle?: string } | null;
    // Who wrote the review (Tim, 2026-12-08: superadmins see the author, also of an anonymous or private
    // review). Name and handle only. Null when the review or the account is gone.
    author: { name?: string; handle?: string } | null;
    // Restored artist flags on this artist's reviews, counted per review (G6).
    restoredFlags: number;
    reports: { reporterRole: Report["reporterRole"]; reason: ReportReason; note?: string; createdAt: string }[];
};

// Restored artist flags per artist: reviews that the artist's admins flagged and a superadmin restored.
export const countRestoredFlags = async (subjectCircleIds: string[]): Promise<Map<string, number>> => {
    const unique = Array.from(new Set(subjectCircleIds.filter(Boolean)));
    if (!unique.length) return new Map();
    const restored = await Reports.find(
        {
            targetType: "review",
            subjectCircleId: { $in: unique },
            reporterRole: "subject_admin",
            status: "restored",
        } as any,
        { projection: { subjectCircleId: 1, targetId: 1 } },
    ).toArray();
    const reviewsPerCircle = new Map<string, Set<string>>();
    for (const report of restored) {
        const circleId = String(report.subjectCircleId);
        reviewsPerCircle.set(circleId, (reviewsPerCircle.get(circleId) ?? new Set()).add(String(report.targetId)));
    }
    return new Map(unique.map((id) => [id, reviewsPerCircle.get(id)?.size ?? 0]));
};

/** The open reports, one item per reported review, oldest first. Superadmins only (the caller checks). */
export const listOpenReports = async (): Promise<ReportQueueItem[]> => {
    const open = (await Reports.find({ status: "open" } as any)
        .sort({ createdAt: 1 })
        .toArray()) as Report[];
    const byTarget = new Map<string, Report[]>();
    for (const report of open) {
        const key = `${report.targetType}:${report.targetId}`;
        byTarget.set(key, [...(byTarget.get(key) ?? []), report]);
    }

    const reviewIds = Array.from(new Set(open.map((r) => r.targetId))).filter((id) => ObjectId.isValid(id));
    const reviews = reviewIds.length
        ? ((await Reviews.find({ _id: { $in: reviewIds.map((id) => new ObjectId(id)) } } as any, {
              projection: {
                  kind: 1,
                  text: 1,
                  visibility: 1,
                  hiddenAt: 1,
                  removedAt: 1,
                  subjectCircleId: 1,
                  authorDid: 1,
                  createdAt: 1,
              },
          }).toArray()) as Review[])
        : [];
    const reviewById = new Map(reviews.map((r) => [String(r._id), r]));
    const circleIds = Array.from(new Set(open.map((r) => r.subjectCircleId).filter((id): id is string => !!id)));
    const circles = circleIds.length
        ? await Circles.find(
              { _id: { $in: circleIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id)) } } as any,
              { projection: { name: 1, handle: 1 } },
          ).toArray()
        : [];
    const circleById = new Map(circles.map((c) => [String(c._id), c]));
    const restoredFlags = await countRestoredFlags(circleIds);
    const authorDids = Array.from(new Set(reviews.map((r) => r.authorDid).filter(Boolean)));
    const authors = authorDids.length
        ? await Circles.find({ did: { $in: authorDids }, circleType: "user" } as any, {
              projection: { did: 1, name: 1, handle: 1 },
          }).toArray()
        : [];
    const authorByDid = new Map(authors.map((a) => [a.did as string, a]));

    return Array.from(byTarget.values()).map((reports) => {
        const first = reports[0];
        const review = reviewById.get(first.targetId);
        const circle = first.subjectCircleId ? circleById.get(first.subjectCircleId) : undefined;
        return {
            targetType: "review" as const,
            targetId: first.targetId,
            review:
                review && !review.removedAt
                    ? {
                          kind: review.kind,
                          text: review.text,
                          visibility: review.visibility,
                          hidden: !!review.hiddenAt,
                          createdAt: new Date(review.createdAt).toISOString(),
                      }
                    : null,
            subject: first.subjectCircleId
                ? {
                      circleId: first.subjectCircleId,
                      ...(circle?.name ? { name: circle.name as string } : {}),
                      ...(circle?.handle ? { handle: circle.handle as string } : {}),
                  }
                : null,
            author: (() => {
                const author = review && !review.removedAt ? authorByDid.get(review.authorDid) : undefined;
                return author
                    ? {
                          ...(author.name ? { name: author.name as string } : {}),
                          ...(author.handle ? { handle: author.handle as string } : {}),
                      }
                    : null;
            })(),
            restoredFlags: first.subjectCircleId ? (restoredFlags.get(first.subjectCircleId) ?? 0) : 0,
            reports: reports.map((r) => ({
                reporterRole: r.reporterRole,
                reason: r.reason,
                ...(r.note ? { note: r.note } : {}),
                createdAt: new Date(r.createdAt).toISOString(),
            })),
        };
    });
};

export type ReportDecision = "remove" | "restore" | "dismiss";
export const REPORT_NOTHING_OPEN = "There are no open reports on this review.";
export const REPORT_RESTORE_NOT_HIDDEN = "This review isn't hidden; dismiss the reports instead.";
export const REPORT_DISMISS_HIDDEN = "This review is hidden; restore or remove it.";

/**
 * A superadmin decides on the open reports of one review. Remove: the review never shows again and
 * the reviewer is told. Restore: a hidden review shows again and the reviewer is told. Dismiss: a
 * review that isn't hidden stays up, nobody is told. All open reports on the review get the outcome.
 * Superadmins only (the caller checks).
 */
export const decideReviewReports = async (
    reviewId: string,
    decision: ReportDecision,
    adminDid: string,
    now: Date = new Date(),
): Promise<{ ok: true; subjectCircleId?: string } | { ok: false; message: string }> => {
    if (decision !== "remove" && decision !== "restore" && decision !== "dismiss") {
        return { ok: false, message: "Unknown decision" };
    }
    const targetId = String(reviewId);
    const openFilter = { targetType: "review", targetId, status: "open" };
    if (!(await Reports.findOne(openFilter as any, { projection: { _id: 1 } }))) {
        return { ok: false, message: REPORT_NOTHING_OPEN };
    }
    const _id = reviewObjectId(targetId);
    const review = _id
        ? ((await Reviews.findOne({ _id } as any, {
              projection: { subjectCircleId: 1, authorDid: 1, hiddenAt: 1, removedAt: 1 },
          })) as Review | null)
        : null;
    const live = review && !review.removedAt ? review : null;

    const status = decision === "remove" ? "removed" : decision === "restore" ? "restored" : "dismissed";
    if (decision === "restore" && !live?.hiddenAt) return { ok: false, message: REPORT_RESTORE_NOT_HIDDEN };
    if (decision === "dismiss" && live?.hiddenAt) return { ok: false, message: REPORT_DISMISS_HIDDEN };

    if (decision === "remove" && live) {
        const removed = await Reviews.updateOne(
            { _id, removedAt: { $exists: false } } as any,
            { $set: { removedAt: now } } as any,
        );
        if (removed.modifiedCount) await notifyReviewer("review_removed", live);
    }
    if (decision === "restore" && live) {
        const restored = await Reviews.updateOne(
            { _id, hiddenAt: { $exists: true }, removedAt: { $exists: false } } as any,
            { $unset: { hiddenAt: "", hiddenReason: "" } } as any,
        );
        if (restored.modifiedCount) await notifyReviewer("review_restored", live);
    }

    // Every open report on the review gets the outcome.
    const reports = await Reports.find(openFilter as any, { projection: { _id: 1 } }).toArray();
    for (const report of reports) {
        await Reports.updateOne(
            { _id: report._id, status: "open" } as any,
            { $set: { status, resolvedBy: adminDid, resolvedAt: now } } as any,
        );
    }
    return { ok: true, ...(review?.subjectCircleId ? { subjectCircleId: String(review.subjectCircleId) } : {}) };
};

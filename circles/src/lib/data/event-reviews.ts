// Writing an event review (reviews, step 4, 2026-12-07). Who may review a show, which artists on its
// bill they may review, and saving or editing their reviews. Who may read reviews is lib/data/review.ts.
//
// Rules (build plan step 4, G2, G8):
// - the event is open, not repeating, has ended, and ended less than REVIEW_WINDOW_DAYS ago;
// - the viewer is a confirmed guest who isn't marked a no-show, or a confirmed crew member on a shift
//   linked to the event who wasn't marked absent (label "Crew");
// - the viewer's profile is verified;
// - only artist circles on the bill (the host circle and the additional artists) can be reviewed, and
//   not one the viewer is an admin or moderator of. Crew may review the artist they crew for (Tim,
//   2026-12-07); such a review is labelled "Crew", as is every review by someone who worked a shift.

import { ObjectId } from "mongodb";
import { Circles, Events, Members, Reviews, Tasks } from "./db";
import { IDENTITY_CIRCLE_PROJECTION } from "./circle";
import { isVerifiedUser } from "@/lib/auth/verification";
import { isPeerifyArtistIdentity } from "@/lib/peerify/artist-profile";
import { eventHasEnded } from "@/lib/events/guest-attendance";
import { REVIEW_MAX_LENGTH, REVIEW_WINDOW_DAYS, lockedReviewMessage } from "@/lib/reviews/review-display";
import { enableReviewsModuleIfFirstTime } from "./review";
import { reviewVisibilitySchema, type ReviewAuthorRole, type ReviewVisibility } from "@/models/models";

export { REVIEW_MAX_LENGTH, REVIEW_WINDOW_DAYS };
const DAY = 24 * 60 * 60 * 1000;

export const REVIEW_NOT_ATTENDED = "Only guests who came to this show, and its crew, can review it.";
export const REVIEW_NOT_ENDED = "You can review this show once it has ended.";
export const REVIEW_WINDOW_CLOSED = `Reviews can be written up to ${REVIEW_WINDOW_DAYS} days after the show.`;
export const REVIEW_NEEDS_VERIFIED =
    "Only complete profiles can write reviews. Add a profile picture and a short bio to complete your profile.";
export const REVIEW_NOT_AVAILABLE = "This show can't be reviewed.";
export const REVIEW_NO_ARTISTS = "There's no artist on this show you can review.";
export const REVIEW_NEEDS_TEXT = "Write a review for at least one artist.";
export const REVIEW_TOO_LONG = `Each review can be up to ${REVIEW_MAX_LENGTH} characters.`;

export type ReviewableArtist = {
    circleId: string;
    // The reviewer is in this artist's crew: their review of it is labelled "Crew".
    asCrew?: true;
    handle?: string;
    name?: string;
    picture?: { url?: string };
};

export type EventReviewEligibility =
    | { eligible: true; role: Extract<ReviewAuthorRole, "guest" | "crew">; artists: ReviewableArtist[]; closesAt: Date }
    | { eligible: false; reason: string };

export type StoredEvent = {
    _id: ObjectId;
    circleId: string;
    createdBy?: string;
    additionalArtistCircleIds?: string[];
    stage?: string;
    recurrence?: unknown;
    endAt?: Date;
    guestConfirmations?: { userDid: string; attendance?: string }[];
};

const eventObjectId = (eventId: string): ObjectId | null =>
    ObjectId.isValid(String(eventId)) && !String(eventId).includes("_") ? new ObjectId(String(eventId)) : null;

// A guest who came: confirmed and not marked a no-show (step 1).
const isAttendedGuest = (event: StoredEvent, did: string) =>
    (event.guestConfirmations ?? []).some((c) => c.userDid === did && c.attendance !== "no_show");

// Crew who worked the show: confirmed on a shift linked to the event and not marked absent.
const isEventCrew = async (eventId: string, did: string) =>
    !!(await Tasks.findOne(
        {
            eventId: String(eventId),
            taskType: "shift",
            participants: {
                $elemMatch: {
                    userDid: did,
                    verifiedAt: { $exists: true },
                    attendanceStatus: { $ne: "did_not_attend" },
                },
            },
        } as any,
        { projection: { _id: 1 } },
    ));

export type EventAttendance =
    | {
          ok: true;
          role: Extract<ReviewAuthorRole, "guest" | "crew">;
          event: StoredEvent;
          closesAt: Date;
      }
    | { ok: false; reason: string };

/**
 * Whether this person came to this event and is within the window to write about it: the shared rule
 * for reviews (step 4) and host feedback (step 6). Reads only; the caller checks that the viewer may
 * see the event at all.
 */
export const getEventAttendance = async (
    eventId: string,
    viewerDid: string | undefined,
    now: Date = new Date(),
): Promise<EventAttendance> => {
    if (!viewerDid) return { ok: false, reason: REVIEW_NOT_ATTENDED };
    const _id = eventObjectId(eventId);
    if (!_id) return { ok: false, reason: REVIEW_NOT_AVAILABLE };
    const event = (await Events.findOne(
        { _id },
        {
            projection: {
                circleId: 1,
                createdBy: 1,
                additionalArtistCircleIds: 1,
                stage: 1,
                recurrence: 1,
                endAt: 1,
                guestConfirmations: 1,
            },
        },
    )) as StoredEvent | null;
    if (!event || event.stage !== "open" || event.recurrence) return { ok: false, reason: REVIEW_NOT_AVAILABLE };
    if (!eventHasEnded(event, now)) return { ok: false, reason: REVIEW_NOT_ENDED };
    const closesAt = new Date(new Date(event.endAt!).getTime() + REVIEW_WINDOW_DAYS * DAY);
    if (now.getTime() >= closesAt.getTime()) return { ok: false, reason: REVIEW_WINDOW_CLOSED };

    const role: "guest" | "crew" | null = isAttendedGuest(event, viewerDid)
        ? "guest"
        : (await isEventCrew(eventId, viewerDid))
          ? "crew"
          : null;
    if (!role) return { ok: false, reason: REVIEW_NOT_ATTENDED };

    const viewer = await Circles.findOne(
        { did: viewerDid, circleType: "user" },
        { projection: { isVerified: 1, verificationStatus: 1 } },
    );
    if (!isVerifiedUser(viewer as any)) return { ok: false, reason: REVIEW_NEEDS_VERIFIED };
    return { ok: true, role, event, closesAt };
};

/**
 * Whether this person may review this event now, as what, and which artists. Reads only; the caller
 * checks that the viewer may see the event at all.
 */
export const getEventReviewEligibility = async (
    eventId: string,
    viewerDid: string | undefined,
    now: Date = new Date(),
): Promise<EventReviewEligibility> => {
    const attendance = await getEventAttendance(eventId, viewerDid, now);
    if (!attendance.ok) return { eligible: false, reason: attendance.reason };
    const artists = await getReviewableArtists(attendance.event, viewerDid!);
    if (!artists.length) return { eligible: false, reason: REVIEW_NO_ARTISTS };
    return { eligible: true, role: attendance.role, artists, closesAt: attendance.closesAt };
};

const billCircleIds = (event: Pick<StoredEvent, "circleId" | "additionalArtistCircleIds">): string[] =>
    Array.from(new Set([event.circleId, ...(event.additionalArtistCircleIds ?? [])].map(String))).filter((id) =>
        ObjectId.isValid(id),
    );

const findBillCircles = (ids: string[]) =>
    Circles.find({ _id: { $in: ids.map((id) => new ObjectId(id)) } } as any, {
        projection: IDENTITY_CIRCLE_PROJECTION,
    }).toArray();

/** Whether any circle on the bill is an artist profile, i.e. whether anyone could review this show. */
export const eventBillHasArtist = async (
    event: Pick<StoredEvent, "circleId" | "additionalArtistCircleIds">,
): Promise<boolean> => {
    const ids = billCircleIds(event);
    if (!ids.length) return false;
    return (await findBillCircles(ids)).some((c) => isPeerifyArtistIdentity(c as any));
};

// The artist circles on the bill this person may review: not ones they admin or moderate.
const getReviewableArtists = async (event: StoredEvent, viewerDid: string): Promise<ReviewableArtist[]> => {
    const ids = billCircleIds(event);
    if (!ids.length) return [];
    const circles = await findBillCircles(ids);
    const memberships = await Members.find({ userDid: viewerDid, circleId: { $in: ids } } as any).toArray();
    const groupsOf = (circleId: string) =>
        memberships.filter((m) => String(m.circleId) === circleId).flatMap((m) => m.userGroups ?? []);
    const conflicted = new Set(ids.filter((id) => groupsOf(id).some((g) => g === "admins" || g === "moderators")));
    const crewOf = new Set(ids.filter((id) => groupsOf(id).includes("crew")));
    const byId = new Map(circles.map((c) => [String(c._id), c]));
    return ids
        .map((id) => byId.get(id))
        .filter((c): c is NonNullable<typeof c> => !!c && isPeerifyArtistIdentity(c as any))
        .filter((c) => !conflicted.has(String(c._id)) && c.did !== viewerDid)
        .map((c) => ({
            circleId: String(c._id),
            ...(crewOf.has(String(c._id)) ? { asCrew: true as const } : {}),
            ...(c.handle ? { handle: c.handle } : {}),
            ...(c.name ? { name: c.name } : {}),
            ...(c.picture?.url ? { picture: { url: c.picture.url } } : {}),
        }));
};

export type MyEventReview = { subjectCircleId: string; text: string; visibility: ReviewVisibility };

// The viewer's own reviews of this event (owner-only read).
export const getMyEventReviews = async (eventId: string, authorDid: string): Promise<MyEventReview[]> => {
    const reviews = await Reviews.find(
        { kind: "event", eventId: String(eventId), authorDid, removedAt: { $exists: false } } as any,
        { projection: { subjectCircleId: 1, text: 1, visibility: 1 } },
    ).toArray();
    return reviews.map((r) => ({ subjectCircleId: String(r.subjectCircleId), text: r.text, visibility: r.visibility }));
};

export type SaveEventReviewsInput = {
    visibility: ReviewVisibility;
    // Text per artist circle id. An empty text removes that artist's review.
    texts: Record<string, string>;
};

export type SaveEventReviewsResult =
    | {
          ok: true;
          saved: string[];
          removed: string[];
          visibility: ReviewVisibility;
          // Handles of the artists whose reviews changed, for revalidating their Reviews tabs.
          touchedHandles: string[];
      }
    | { ok: false; message: string };

/**
 * Save or edit this person's reviews of a show: one per artist with text, all with the one visibility.
 * Eligibility is checked again here. A cleared box removes that artist's review.
 */
export const saveEventReviews = async (
    eventId: string,
    authorDid: string,
    input: SaveEventReviewsInput,
    now: Date = new Date(),
): Promise<SaveEventReviewsResult> => {
    const visibility = reviewVisibilitySchema.safeParse(input?.visibility);
    if (!visibility.success) return { ok: false, message: "Choose who can see your review." };
    const eligibility = await getEventReviewEligibility(eventId, authorDid, now);
    if (!eligibility.eligible) return { ok: false, message: eligibility.reason };

    const allowed = new Set(eligibility.artists.map((a) => a.circleId));
    const crewFor = new Set(eligibility.artists.filter((a) => a.asCrew).map((a) => a.circleId));
    const texts = new Map<string, string>();
    for (const [circleId, raw] of Object.entries(input?.texts ?? {})) {
        if (!allowed.has(circleId)) continue;
        const text = typeof raw === "string" ? raw.trim() : "";
        if (text.length > REVIEW_MAX_LENGTH) return { ok: false, message: REVIEW_TOO_LONG };
        texts.set(circleId, text);
    }
    if (![...texts.values()].some(Boolean)) return { ok: false, message: REVIEW_NEEDS_TEXT };

    // Hidden or removed reviews (steps 12-13) are left as they are: an empty or unchanged box is
    // skipped, a changed one refuses the whole save before anything is written.
    const existing = await Reviews.find({ kind: "event", eventId: String(eventId), authorDid } as any, {
        projection: { subjectCircleId: 1, text: 1, hiddenAt: 1, removedAt: 1 },
    }).toArray();
    for (const review of existing) {
        const locked = lockedReviewMessage(review);
        const text = texts.get(String(review.subjectCircleId));
        if (!locked || text === undefined) continue;
        if (text && (review.removedAt || text !== review.text)) return { ok: false, message: locked };
        texts.delete(String(review.subjectCircleId));
    }

    const saved: string[] = [];
    const removed: string[] = [];
    for (const [subjectCircleId, text] of texts) {
        const key = { kind: "event" as const, eventId: String(eventId), authorDid, subjectCircleId };
        if (!text) {
            const result = await Reviews.deleteOne(key as any);
            if (result.deletedCount) removed.push(subjectCircleId);
            continue;
        }
        await Reviews.updateOne(
            key as any,
            {
                $set: {
                    text,
                    visibility: visibility.data,
                    authorRole: crewFor.has(subjectCircleId) ? "crew" : eligibility.role,
                    updatedAt: now,
                },
                $setOnInsert: { createdAt: now },
            } as any,
            { upsert: true },
        );
        saved.push(subjectCircleId);
    }
    // Step 5 (B4): a public review switches the artist's Reviews module on, the first time only.
    if (visibility.data !== "private") {
        for (const subjectCircleId of saved) await enableReviewsModuleIfFirstTime(subjectCircleId, now);
    }
    const changed = new Set([...saved, ...removed]);
    const touchedHandles = eligibility.artists
        .filter((artist) => changed.has(artist.circleId) && artist.handle)
        .map((artist) => artist.handle!);
    return { ok: true, saved, removed, visibility: visibility.data, touchedHandles };
};

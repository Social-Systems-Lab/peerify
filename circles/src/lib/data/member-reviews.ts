// Member reviews (reviews, step 7, 2026-12-07): a review of an artist without an event. Who may write
// one, and saving or editing it. Who may read reviews is lib/data/review.ts, which applies the same
// author rules each time reviews are read (memberReviewAuthorsInGoodStanding), so a review hides
// while its author falls short and comes back when they meet the rules again (G5). Nothing is deleted.
//
// Rules (build plan D4, step 7):
// - the author has a verified profile and at least one active vouch from a verified account;
// - the subject is an artist circle the author doesn't admin or moderate;
// - one member review per author per artist; writing again edits it, clearing the text removes it;
// - not on an artist that has switched its Reviews module off.

import { ObjectId } from "mongodb";
import { Circles, Members, Reviews } from "./db";
import { isVerifiedUser } from "@/lib/auth/verification";
import { isPeerifyArtistIdentity } from "@/lib/peerify/artist-profile";
import { REVIEW_MAX_LENGTH, REVIEW_REMOVED_LOCKED, lockedReviewMessage } from "@/lib/reviews/review-display";
import { countVerifiedVouches, getDidsWithVerifiedVouch, getVerifiedUserDids } from "./proof-of-humanity";
import { REVIEWS_MODULE, enableReviewsModuleIfFirstTime } from "./review";
import { REVIEW_NEEDS_VERIFIED, REVIEW_TOO_LONG } from "./event-reviews";
import { reviewVisibilitySchema, type ReviewVisibility } from "@/models/models";

export const MEMBER_REVIEW_NEEDS_VOUCH =
    'Member reviews need at least one "Verified as a human" confirmation from someone with a complete profile. Ask someone who knows you to confirm you on your profile.';
export const MEMBER_REVIEW_NOT_AVAILABLE = "This profile can't be reviewed.";
export const MEMBER_REVIEW_OWN_ARTIST = "You can't review an artist you admin or moderate.";
export const MEMBER_REVIEW_REVIEWS_OFF = "This artist has switched reviews off.";
export const MEMBER_REVIEW_SIGN_IN = "Sign in to write a review.";

const CONFLICT_GROUPS = ["admins", "moderators"];

export type MyMemberReview = { text: string; visibility: ReviewVisibility };

export type MemberReviewEligibility =
    | { eligible: true; subjectCircleId: string; handle?: string }
    | {
          eligible: false;
          reason: string;
          // Whether the author could fix it themselves (get verified, get a vouch): the page shows them why.
          fixable: boolean;
      };

// An artist circle, and whether it has switched Reviews off (it was switched on once and isn't now).
const loadSubject = async (subjectCircleId: string) => {
    if (!ObjectId.isValid(String(subjectCircleId))) return null;
    const circle = await Circles.findOne({ _id: new ObjectId(String(subjectCircleId)) } as any, {
        projection: {
            handle: 1,
            did: 1,
            circleType: 1,
            metadata: 1,
            enabledModules: 1,
            reviewsAutoEnabledAt: 1,
        },
    });
    if (!circle || !isPeerifyArtistIdentity(circle as any)) return null;
    const reviewsOff = !!circle.reviewsAutoEnabledAt && !(circle.enabledModules ?? []).includes(REVIEWS_MODULE);
    return { circle, reviewsOff };
};

export const getMemberReviewEligibility = async (
    subjectCircleId: string,
    viewerDid: string | null | undefined,
): Promise<MemberReviewEligibility> => {
    const subject = await loadSubject(subjectCircleId);
    if (!subject) return { eligible: false, reason: MEMBER_REVIEW_NOT_AVAILABLE, fixable: false };
    if (subject.reviewsOff) return { eligible: false, reason: MEMBER_REVIEW_REVIEWS_OFF, fixable: false };
    if (!viewerDid) return { eligible: false, reason: MEMBER_REVIEW_SIGN_IN, fixable: false };
    if (subject.circle.did === viewerDid) return { eligible: false, reason: MEMBER_REVIEW_OWN_ARTIST, fixable: false };
    // A removed review (step 13) can't be written again.
    if (
        await Reviews.findOne(
            {
                kind: "member",
                subjectCircleId: String(subjectCircleId),
                authorDid: viewerDid,
                removedAt: { $exists: true },
            } as any,
            { projection: { _id: 1 } },
        )
    ) {
        return { eligible: false, reason: REVIEW_REMOVED_LOCKED, fixable: false };
    }

    const membership = await Members.findOne({ userDid: viewerDid, circleId: String(subjectCircleId) });
    if ((membership?.userGroups ?? []).some((group) => CONFLICT_GROUPS.includes(group))) {
        return { eligible: false, reason: MEMBER_REVIEW_OWN_ARTIST, fixable: false };
    }

    const viewer = await Circles.findOne(
        { did: viewerDid, circleType: "user" },
        { projection: { isVerified: 1, verificationStatus: 1 } },
    );
    if (!viewer) return { eligible: false, reason: MEMBER_REVIEW_NOT_AVAILABLE, fixable: false };
    if (!isVerifiedUser(viewer as any)) return { eligible: false, reason: REVIEW_NEEDS_VERIFIED, fixable: true };
    if ((await countVerifiedVouches(viewerDid)) < 1) {
        return { eligible: false, reason: MEMBER_REVIEW_NEEDS_VOUCH, fixable: true };
    }
    return {
        eligible: true,
        subjectCircleId: String(subject.circle._id),
        ...(subject.circle.handle ? { handle: subject.circle.handle } : {}),
    };
};

// The viewer's own member review of this artist (owner-only read).
export const getMyMemberReview = async (subjectCircleId: string, authorDid: string): Promise<MyMemberReview | null> => {
    const review = await Reviews.findOne(
        { kind: "member", subjectCircleId: String(subjectCircleId), authorDid, removedAt: { $exists: false } } as any,
        { projection: { text: 1, visibility: 1 } },
    );
    return review ? { text: review.text, visibility: review.visibility } : null;
};

export type SaveMemberReviewInput = { text: string; visibility: ReviewVisibility };

export type SaveMemberReviewResult =
    | { ok: true; saved: boolean; removed: boolean; handle?: string }
    | { ok: false; message: string };

/** Save, edit or (with an empty text) remove this person's member review of an artist. */
export const saveMemberReview = async (
    subjectCircleId: string,
    authorDid: string,
    input: SaveMemberReviewInput,
    now: Date = new Date(),
): Promise<SaveMemberReviewResult> => {
    const visibility = reviewVisibilitySchema.safeParse(input?.visibility);
    if (!visibility.success) return { ok: false, message: "Choose who can see your review." };
    const text = typeof input?.text === "string" ? input.text.trim() : "";
    if (text.length > REVIEW_MAX_LENGTH) return { ok: false, message: REVIEW_TOO_LONG };

    const eligibility = await getMemberReviewEligibility(subjectCircleId, authorDid);
    if (!eligibility.eligible) return { ok: false, message: eligibility.reason };

    const key = { kind: "member" as const, authorDid, subjectCircleId: eligibility.subjectCircleId };
    // Hidden or removed (steps 12-13): neither changed nor deleted by its author.
    const locked = lockedReviewMessage(
        await Reviews.findOne(key as any, { projection: { hiddenAt: 1, removedAt: 1 } }),
    );
    if (locked) return { ok: false, message: locked };
    if (!text) {
        const result = await Reviews.deleteOne(key as any);
        return { ok: true, saved: false, removed: result.deletedCount > 0, handle: eligibility.handle };
    }
    await Reviews.updateOne(
        key as any,
        {
            $set: { text, visibility: visibility.data, authorRole: "member", updatedAt: now },
            $setOnInsert: { createdAt: now },
        } as any,
        { upsert: true },
    );
    if (visibility.data !== "private") await enableReviewsModuleIfFirstTime(eligibility.subjectCircleId, now);
    return { ok: true, saved: true, removed: false, handle: eligibility.handle };
};

/**
 * Read-time check for member reviews of one artist (G5): of these authors, those who still meet the
 * rules (verified, with a vouch from a verified account, and not an admin or moderator of the artist).
 * Three batched queries, whatever the number of reviews.
 */
export const memberReviewAuthorsInGoodStanding = async (
    subjectCircleId: string,
    authorDids: string[],
): Promise<Set<string>> => {
    const unique = Array.from(new Set(authorDids.filter(Boolean)));
    if (!unique.length) return new Set();
    const [verified, vouched, conflicted] = await Promise.all([
        getVerifiedUserDids(unique),
        getDidsWithVerifiedVouch(unique),
        Members.find(
            {
                circleId: String(subjectCircleId),
                userDid: { $in: unique },
                userGroups: { $in: CONFLICT_GROUPS },
            } as any,
            { projection: { userDid: 1 } },
        ).toArray(),
    ]);
    const conflictedDids = new Set(conflicted.map((member) => member.userDid as string));
    return new Set(unique.filter((did) => verified.has(did) && vouched.has(did) && !conflictedDids.has(did)));
};

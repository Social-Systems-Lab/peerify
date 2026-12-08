import { getCirclesByDids } from "@/lib/data/circle";
import { HumanityVerification, HumanityVerificationDisplay, HumanityVerificationLevel } from "@/models/models";
import { isVerifiedUser } from "@/lib/auth/verification";
import { Circles, HumanityVerifications } from "./db";

HumanityVerifications?.createIndex({ subjectDid: 1, revokedAt: 1, level: 1, createdAt: -1 });
HumanityVerifications?.createIndex({ verifierDid: 1, subjectDid: 1, revokedAt: 1 });

const ACTIVE_VERIFICATION_QUERY = {
    $or: [{ revokedAt: null }, { revokedAt: { $exists: false } }],
};

// Only verified accounts can vouch (reviews, step 2, 2026-12-07). Existing vouches from accounts
// that aren't verified are kept but don't count: the counts, the public list and anything that
// relies on "vouched for" (review eligibility, later) only use vouchers who are verified *now*, so a
// voucher who loses verification stops counting without any record changing.
export const VOUCHER_MUST_BE_VERIFIED =
    "Only complete profiles can verify someone as a human. Add a profile picture and a short bio to complete your profile.";

const VERIFIED_USER_QUERY = { $or: [{ verificationStatus: "verified" }, { isVerified: true }] };

// The subset of these DIDs that belong to a verified personal account right now.
export async function getVerifiedUserDids(dids: string[]): Promise<Set<string>> {
    const unique = Array.from(new Set(dids.filter(Boolean)));
    if (!unique.length) return new Set();
    const verified = await Circles.find({ did: { $in: unique }, circleType: "user", ...VERIFIED_USER_QUERY } as any, {
        projection: { did: 1 },
    }).toArray();
    return new Set(verified.map((circle) => circle.did as string));
}

// Whether this account may vouch for others: a verified personal account.
export async function canVouch(did?: string | null): Promise<boolean> {
    if (!did) return false;
    const user = await Circles.findOne(
        { did, circleType: "user" },
        { projection: { isVerified: 1, verificationStatus: 1 } },
    );
    return isVerifiedUser(user as any);
}

// Active vouches for this person whose voucher is verified now.
export async function countVerifiedVouches(subjectDid: string): Promise<number> {
    const active = (await HumanityVerifications.find(
        { subjectDid, ...ACTIVE_VERIFICATION_QUERY },
        { projection: { verifierDid: 1 } },
    ).toArray()) as HumanityVerification[];
    const verified = await getVerifiedUserDids(active.map((verification) => verification.verifierDid));
    return active.filter((verification) => verified.has(verification.verifierDid)).length;
}

// Of these people, those with at least one active vouch from a verified voucher (member reviews, G5).
// Batched for review lists: one query for the vouches, one for their vouchers.
export async function getDidsWithVerifiedVouch(subjectDids: string[]): Promise<Set<string>> {
    const unique = Array.from(new Set(subjectDids.filter(Boolean)));
    if (!unique.length) return new Set();
    const active = (await HumanityVerifications.find(
        { subjectDid: { $in: unique }, ...ACTIVE_VERIFICATION_QUERY } as any,
        { projection: { subjectDid: 1, verifierDid: 1 } },
    ).toArray()) as HumanityVerification[];
    const verified = await getVerifiedUserDids(active.map((verification) => verification.verifierDid));
    return new Set(
        active
            .filter((verification) => verified.has(verification.verifierDid))
            .map((verification) => verification.subjectDid),
    );
}

export type HumanityVerificationSummary = {
    realPersonCount: number;
    metInRealLifeCount: number;
    totalActiveCount: number;
    verifications: HumanityVerificationDisplay[];
    viewerVerification: HumanityVerificationDisplay | null;
    canCurrentViewerVerify: boolean;
    // Logged in, not their own profile, but not verified: the card explains how to get verified.
    viewerNeedsVerificationToVouch: boolean;
    isOwnProfile: boolean;
};

const withStringIds = (verification: HumanityVerification): HumanityVerification => ({
    ...verification,
    _id: verification._id?.toString?.() || verification._id,
});

export async function getHumanityVerificationSummary(
    subjectDid: string,
    viewerDid?: string | null,
): Promise<HumanityVerificationSummary> {
    const allActive = (await HumanityVerifications.find({
        subjectDid,
        ...ACTIVE_VERIFICATION_QUERY,
    })
        .sort({ level: -1, createdAt: -1, _id: -1 })
        .toArray()) as HumanityVerification[];

    const isOwnProfile = Boolean(viewerDid && viewerDid === subjectDid);
    const [verifiedVoucherDids, viewerCanVouch] = await Promise.all([
        getVerifiedUserDids(allActive.map((verification) => verification.verifierDid)),
        viewerDid && !isOwnProfile ? canVouch(viewerDid) : Promise.resolve(false),
    ]);
    // The viewer's own vouch is kept even if they aren't verified, so they can still see and remove it.
    const activeVerifications = allActive.filter(
        (verification) =>
            verifiedVoucherDids.has(verification.verifierDid) ||
            (!!viewerDid && verification.verifierDid === viewerDid),
    );
    const counted = activeVerifications.filter((verification) => verifiedVoucherDids.has(verification.verifierDid));

    const verifierDidSet = Array.from(new Set(activeVerifications.map((verification) => verification.verifierDid)));
    // Identity only: this summary is rendered on the subject's public profile (layout + home page,
    // anonymous visitors included), and the card only reads the verifier's name/handle.
    const verifiers = verifierDidSet.length ? await getCirclesByDids(verifierDidSet, { identityOnly: true }) : [];
    const verifierMap = new Map(verifiers.map((verifier) => [verifier.did, verifier]));

    const verifications = activeVerifications
        .map((verification) => ({
            ...withStringIds(verification),
            verifier: verifierMap.get(verification.verifierDid) ?? null,
        }))
        .sort((a, b) => {
            const levelOrder = (level: HumanityVerificationLevel) => (level === "met_in_real_life" ? 0 : 1);
            return levelOrder(a.level) - levelOrder(b.level);
        });

    return {
        realPersonCount: counted.filter((verification) => verification.level === "real_person").length,
        metInRealLifeCount: counted.filter((verification) => verification.level === "met_in_real_life").length,
        totalActiveCount: counted.length,
        // Public list: verified vouchers only (plus the viewer's own, shown separately by the card).
        verifications: verifications.filter((verification) => verifiedVoucherDids.has(verification.verifierDid)),
        viewerVerification: viewerDid
            ? (verifications.find((verification) => verification.verifierDid === viewerDid) ?? null)
            : null,
        canCurrentViewerVerify: viewerCanVouch,
        viewerNeedsVerificationToVouch: Boolean(viewerDid && !isOwnProfile && !viewerCanVouch),
        isOwnProfile,
    };
}

export async function getActiveHumanityVerification(
    verifierDid: string,
    subjectDid: string,
): Promise<HumanityVerification | null> {
    const verification = (await HumanityVerifications.findOne({
        verifierDid,
        subjectDid,
        ...ACTIVE_VERIFICATION_QUERY,
    })) as HumanityVerification | null;

    return verification ?? null;
}

export async function createOrUpdateHumanityVerification({
    verifierDid,
    subjectDid,
    level,
    note,
}: {
    verifierDid: string;
    subjectDid: string;
    level: HumanityVerificationLevel;
    note?: string;
}) {
    const now = new Date();
    const trimmedNote = note?.trim();
    const normalizedNote = trimmedNote ? trimmedNote.slice(0, 280) : undefined;
    const existing = await getActiveHumanityVerification(verifierDid, subjectDid);

    if (existing) {
        const previousLevel = existing.level;
        const update: Record<string, any> = {
            $set: {
                level,
                updatedAt: now,
            },
        };

        if (normalizedNote) {
            update.$set.note = normalizedNote;
        } else {
            update.$unset = { note: "" };
        }

        await HumanityVerifications.updateOne({ _id: existing._id as any }, update);

        const current = await getActiveHumanityVerification(verifierDid, subjectDid);
        const changeType =
            previousLevel === level
                ? ("updated" as const)
                : previousLevel === "real_person" && level === "met_in_real_life"
                  ? ("upgraded" as const)
                  : ("updated" as const);

        return {
            verification: current ? withStringIds(current) : null,
            changeType,
        };
    }

    const doc: HumanityVerification = {
        verifierDid,
        subjectDid,
        level,
        // Left out when empty: an explicit undefined would be stored as null.
        ...(normalizedNote ? { note: normalizedNote } : {}),
        createdAt: now,
        updatedAt: now,
    };

    const result = await HumanityVerifications.insertOne(doc);
    const created = await HumanityVerifications.findOne({ _id: result.insertedId });

    return {
        verification: created ? withStringIds(created as HumanityVerification) : null,
        changeType: "created" as const,
    };
}

export async function revokeHumanityVerification(verifierDid: string, subjectDid: string) {
    const existing = await getActiveHumanityVerification(verifierDid, subjectDid);
    if (!existing?._id) {
        return false;
    }

    await HumanityVerifications.updateOne(
        { _id: existing._id as any },
        {
            $set: {
                revokedAt: new Date(),
                updatedAt: new Date(),
            },
        },
    );

    return true;
}

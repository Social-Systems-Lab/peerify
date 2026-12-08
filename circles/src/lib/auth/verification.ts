type VerificationSubject =
    | {
          isAdmin?: boolean;
          isVerified?: boolean;
          verificationStatus?: "unverified" | "pending" | "verified";
      }
    | null
    | undefined;

export function isVerifiedUser(user: VerificationSubject): boolean {
    return user?.verificationStatus === "verified" || user?.isVerified === true;
}

export function canBypassVerificationRestrictions(user: VerificationSubject): boolean {
    return user?.isAdmin === true;
}

// Generic circles and projects (CircleWizard / saveBasicInfoAction) are platform-admin only.
// Artist and venue identities and signup-as-artist have their own actions and are not gated by
// this; ordinary users create those as before.
export function canCreateGenericCircle(user: VerificationSubject): boolean {
    return user?.isAdmin === true;
}

export function canPerformRestrictedAction(user: VerificationSubject): boolean {
    return canBypassVerificationRestrictions(user) || isVerifiedUser(user);
}

// Sending a connection request: verified profiles only, superadmins included (no exemption, Tim
// 2026-11-24). The buttons use this so they match the server (sendConnectRequestAction).
export function canSendConnectionRequest(user: VerificationSubject): boolean {
    return isVerifiedUser(user);
}

export function getRestrictedActionMessage(action: string): string {
    return `You need a complete profile before you can ${action}. Add a profile picture and a short bio to complete your profile.`;
}

// Personal profiles verify automatically (see updateCircle in src/lib/data/circle.ts) once
// both a profile picture and About text are set — this is the actionable copy shown wherever
// posting/commenting/messaging is blocked or hidden for a not-yet-verified user.
export const UNVERIFIED_PROFILE_EXPLAINER =
    "Add a profile picture and a short bio to start posting, commenting, and messaging on Peerify.";

export function buildVerifiedUserSet(
    verifierDid: string,
    now: Date = new Date(),
): {
    isVerified: true;
    verificationStatus: "verified";
    verifiedAt: Date;
    verifiedBy: string;
} {
    return {
        isVerified: true,
        verificationStatus: "verified",
        verifiedAt: now,
        verifiedBy: verifierDid,
    };
}

export function buildUnverifiedUserUpdate(): {
    $set: {
        isVerified: false;
        verificationStatus: "unverified";
    };
    $unset: {
        verifiedAt: "";
        verifiedBy: "";
    };
} {
    return {
        $set: {
            isVerified: false,
            verificationStatus: "unverified",
        },
        $unset: {
            verifiedAt: "",
            verifiedBy: "",
        },
    };
}

import { ObjectId } from "mongodb";
import { z } from "zod";
import { createUserAccount } from "@/lib/auth/auth";
import { Circles } from "@/lib/data/db";
import { createPilotArtistCircle, normalizeSignupHandle } from "@/lib/data/pilot-artist-circle";
import { passwordSchema } from "@/models/models";

// Superadmin "Create account" (Admin → Users, 2026-11-29). The team builds a profile for an artist, band
// or fan, then hands it over: Reset password to a random value, and the owner requests an email link,
// which gets them a verification email (the account is unverified), which verifies and logs them in.
// So this sends no email, logs nobody in, and never marks the email verified. The caller has already
// passed requireSuperAdmin() and passes the superadmin's DID.

export const ADMIN_CREATE_ROLES = ["artist", "band", "fan"] as const;
export type AdminCreateRole = (typeof ADMIN_CREATE_ROLES)[number];

// Where the team logs in so they land on the guided profile setup. redirectTo only accepts a path on
// this site (sanitized in the login form).
export const ADMIN_CREATED_LOGIN_PATH = "/login?redirectTo=%2Fonboarding%2Fpilot";

const BAND_OR_ARTIST_NAME_MAX_LENGTH = 80;

const inputSchema = z.object({
    name: z.string().trim().min(1, "Name is required.").max(100, "Name can't be more than 100 characters."),
    handle: z.string(),
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    role: z.enum(ADMIN_CREATE_ROLES),
    bandOrArtistName: z.string().trim().max(BAND_OR_ARTIST_NAME_MAX_LENGTH).optional(),
    temporaryPassword: passwordSchema,
    // The admin saw the Gmail look-alike warning and chose to go ahead.
    confirmGmailLookalike: z.boolean().optional(),
});

export type AdminCreateAccountInput = z.input<typeof inputSchema>;

export type AdminCreateAccountResult =
    | { success: true; handle: string; artistHandle?: string; loginPath: string }
    | { success: false; message: string; field?: string }
    // Nothing was created: the address looks like an existing Gmail account's. Resubmit with
    // confirmGmailLookalike to create it anyway.
    | { success: false; gmailLookalike: { handle: string }[]; message: string };

const GMAIL_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

// Gmail ignores dots and anything after "+" in the local part, and googlemail.com is the same mailbox.
// Returns null for other domains: their rules differ, so nothing is assumed there.
export const gmailMailboxKey = (email: string): string | null => {
    const at = email.lastIndexOf("@");
    if (at < 1) return null;
    const domain = email.slice(at + 1).toLowerCase();
    if (!GMAIL_DOMAINS.has(domain)) return null;
    const local = email.slice(0, at).toLowerCase().split("+")[0].replace(/\./g, "");
    return local ? `${local}@gmail.com` : null;
};

const findGmailLookalikes = async (email: string): Promise<{ handle: string }[]> => {
    const key = gmailMailboxKey(email);
    if (!key) return [];
    const candidates = await Circles.find(
        { circleType: "user", email: /@(gmail|googlemail)\.com$/i },
        { projection: { email: 1, handle: 1 } },
    ).toArray();
    return candidates
        .filter(
            (c) => typeof c.email === "string" && c.email.toLowerCase() !== email && gmailMailboxKey(c.email) === key,
        )
        .map((c) => ({ handle: String(c.handle ?? "") }));
};

export const createAccountAsSuperadmin = async (
    adminDid: string,
    rawInput: AdminCreateAccountInput,
): Promise<AdminCreateAccountResult> => {
    const parsed = inputSchema.safeParse(rawInput);
    if (!parsed.success) {
        const issue = parsed.error.issues[0];
        return { success: false, message: issue?.message ?? "Check the form.", field: String(issue?.path?.[0] ?? "") };
    }
    const input = parsed.data;

    const handle = normalizeSignupHandle(input.handle);
    if (handle !== input.handle.trim().toLowerCase() || handle.length < 3 || handle.length > 20) {
        return {
            success: false,
            field: "handle",
            message: "Handle: 3 to 20 characters, lowercase letters, numbers and hyphens only.",
        };
    }

    const isArtist = input.role !== "fan";
    const bandOrArtistName = input.bandOrArtistName?.trim() ?? "";
    if (isArtist && !bandOrArtistName) {
        return { success: false, field: "bandOrArtistName", message: "Enter the artist or band name." };
    }

    // Exact matches, as signup checks them (signup stores addresses lowercased).
    if (await Circles.findOne({ email: input.email })) {
        return { success: false, field: "email", message: "An account already uses this email address." };
    }
    if (await Circles.findOne({ handle })) {
        return { success: false, field: "handle", message: "This handle is already taken." };
    }

    if (!input.confirmGmailLookalike) {
        const lookalikes = await findGmailLookalikes(input.email);
        if (lookalikes.length > 0) {
            return {
                success: false,
                gmailLookalike: lookalikes,
                message:
                    "Gmail ignores dots and +tags, so this address reaches the same inbox as an existing account. Create it anyway?",
            };
        }
    }

    const user = await createUserAccount(input.name, handle, "user", input.email, input.temporaryPassword, {
        verificationEmail: "none",
    });
    const userDid = user.did!;

    // The pilot signup's metadata: the guided onboarding (/onboarding/pilot) and the welcome pop-up
    // suppression key on it. createdByAdmin* stay server-side (not in SAFE_CIRCLE_PROJECTION); claimedAt is
    // set at the first email verification (first-email-verification.ts).
    await Circles.updateOne(
        { _id: new ObjectId(user._id!) },
        {
            $set: {
                metadata: {
                    ...(user.metadata ?? {}),
                    onboardingFlow: "pilot-quick-signup",
                    signupIntent: isArtist ? "artist" : "fan",
                    ...(isArtist ? { bandOrVenueName: bandOrArtistName } : {}),
                },
                createdByAdminDid: adminDid,
                createdByAdminAt: new Date(),
            },
        },
    );

    let artistHandle: string | undefined;
    if (isArtist) {
        try {
            await createPilotArtistCircle(userDid, bandOrArtistName, input.role === "band" ? "band" : "artist");
            const artist = await Circles.findOne(
                { createdBy: userDid, "metadata.peerify.autoProvisionedFromSignup": true },
                { projection: { handle: 1 } },
            );
            artistHandle = artist?.handle ?? undefined;
        } catch (error) {
            console.error(`[admin-create] artist circle for ${userDid} failed:`, error);
            return {
                success: false,
                message: `The account @${handle} was created, but its artist profile wasn't. Check the server log.`,
            };
        }
    }

    console.log(`[admin-create] ${adminDid} created ${userDid} (@${handle}, ${input.role})`);
    return { success: true, handle, artistHandle, loginPath: ADMIN_CREATED_LOGIN_PATH };
};

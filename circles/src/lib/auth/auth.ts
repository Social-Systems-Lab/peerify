// digital identity, security, authentication and encryption

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { Challenges, Circles, Members } from "../data/db";
import { Account, AccountType, Challenge, Circle, Feature, Member, UserPrivate } from "@/models/models";
import { ObjectId } from "mongodb";
import { features, maxAccessLevel } from "../data/constants";
import { cookies } from "next/headers";
import { createSession, generateUserToken } from "./jwt";
import { getAccountSessionVersion, LoggedOutSessionError, verifySessionToken } from "./session-version";
import { readAuthToken } from "./cookie";
import { createNewUser, getUserById, getUserPrivate } from "../data/user";
import { addMember, getMembers } from "../data/member";
import { getCircleById, getCirclesByDids, getDefaultCircle } from "../data/circle";
import { generateSecureToken, hashToken, trySendEmail } from "../data/email";
import { isVerifiedUser } from "./verification";
import { buildEmailVerificationLink, EMAIL_VERIFICATION_TOKEN_TTL_MS } from "./verification-email";
import { maskEmail } from "@/lib/utils/mask-email";
import {
    burnKeyFileDerivation,
    deriveKeyFileKey,
    KEY_FILE_ALGORITHM,
    KEY_FILE_ENCRYPTED_PRIVATE_KEY,
    KEY_FILE_IV,
    KEY_FILE_SALT,
    readPrivateKeyWithPassword,
} from "./key-file";

export const SALT_FILENAME = KEY_FILE_SALT;
export const IV_FILENAME = KEY_FILE_IV;
export const PUBLIC_KEY_FILENAME = "publicKey.pem";
export const PRIVATE_KEY_FILENAME = "privateKey.pem";
export const ENCRYPTED_PRIVATE_KEY_FILENAME = KEY_FILE_ENCRYPTED_PRIVATE_KEY;
export const ENCRYPTION_ALGORITHM = KEY_FILE_ALGORITHM;
export const APP_DIR =
    process.env.APP_DIR ||
    (() => {
        const circlesUrl = process.env.CIRCLES_URL || "";
        const isLocalLikeRuntime =
            process.env.CIRCLES_LOCAL_AUTH_DIR === "true" ||
            process.env.CIRCLES_HOST === "db" ||
            circlesUrl.includes("://db") ||
            circlesUrl.includes("://localhost") ||
            circlesUrl.includes("://127.0.0.1");
        if (isLocalLikeRuntime) {
            return path.join(process.cwd(), "circles_data");
        }
        return process.env.NODE_ENV === "production" ? "/circles" : path.join(process.cwd(), "circles_data");
    })();

export const USERS_DIR = path.join(APP_DIR, "users");
export const SERVER_DIR = path.join(APP_DIR, "server"); // Also export SERVER_DIR if needed elsewhere, otherwise keep as const

// verificationEmail "none" (the superadmin "Create account" action): no verification token is stored and no
// email is sent, and the resend cooldown isn't started, so the owner's first login-link request at handover
// gets a verification email straight away (requestLoginLinkAction sends one to unverified addresses).
export type CreateUserAccountOptions = { verificationEmail?: "send" | "none" };

export const createUserAccount = async (
    name: string,
    handle: string,
    type: AccountType,
    email: string,
    password: string,
    options: CreateUserAccountOptions = {},
): Promise<Circle & { devVerificationToken?: string; devVerificationUrl?: string }> => {
    const sendVerificationEmail = options.verificationEmail !== "none";
    if (!name || !email || !password || !handle) {
        throw new Error("Missing required fields");
    }

    // check if email is already in use
    let existingUser = await Circles.findOne({ email: email });
    if (existingUser) {
        throw new Error("Email already in use");
    }

    // check if handle is already in use
    existingUser = await Circles.findOne({ handle: handle });
    if (existingUser) {
        throw new Error("Handle already in use");
    }

    // make sure account directory exists
    if (!fs.existsSync(USERS_DIR)) {
        fs.mkdirSync(USERS_DIR, { recursive: true });
    }

    // generate cryptographic keypair
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });

    // did is public key in shorter string format suitable for URLS and directory naming
    const did = crypto
        .createHash("sha256")
        .update(publicKey.export({ type: "pkcs1", format: "pem" }) as string)
        .digest("hex");

    // create a directory for the user using the did as the name
    const accountPath = path.join(USERS_DIR, did);
    if (fs.existsSync(accountPath)) {
        throw new Error("Account already exists");
    }
    fs.mkdirSync(accountPath, { recursive: true });

    // generate salt, iv, encryption key and encrypt private key
    const salt = crypto.randomBytes(16);
    const iv = crypto.randomBytes(16);
    const encryptionKey = deriveKeyFileKey(password, salt);
    const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, encryptionKey, iv);
    let encryptedPrivateKey = cipher.update(
        privateKey.export({ type: "pkcs1", format: "pem" }) as string,
        "utf8",
        "hex",
    );
    encryptedPrivateKey += cipher.final("hex");

    let publicKeyPem = publicKey.export({ type: "pkcs1", format: "pem" });

    // save salt, iv and keypair in the user directory
    fs.writeFileSync(path.join(accountPath, SALT_FILENAME), salt);
    fs.writeFileSync(path.join(accountPath, IV_FILENAME), iv);
    fs.writeFileSync(path.join(accountPath, PUBLIC_KEY_FILENAME), publicKey.export({ type: "pkcs1", format: "pem" }));
    fs.writeFileSync(path.join(accountPath, ENCRYPTED_PRIVATE_KEY_FILENAME), encryptedPrivateKey);

    // add user to the database
    const unhashedVerificationToken = sendVerificationEmail ? generateSecureToken() : undefined;
    const hashedVerificationToken = unhashedVerificationToken ? hashToken(unhashedVerificationToken) : undefined;
    const verificationTokenExpiry = unhashedVerificationToken
        ? new Date(Date.now() + EMAIL_VERIFICATION_TOKEN_TTL_MS)
        : undefined;

    let user: Circle = createNewUser(
        did,
        publicKeyPem as string,
        name,
        handle,
        type,
        email,
        false, // isEmailVerified
        hashedVerificationToken, // emailVerificationToken
        verificationTokenExpiry, // emailVerificationTokenExpiry
    );
    user.verificationStatus = "unverified";
    user.accountStatus = "pending_verification";
    if (sendVerificationEmail) {
        // Starts the resend cooldown, so a resend right after signup waits like any other.
        user.emailVerificationLastSentAt = new Date();
    } else {
        user.emailVerificationToken = null;
        user.emailVerificationTokenExpiry = null;
    }
    let res = await Circles.insertOne(user);
    user._id = res.insertedId.toString();

    try {
        const { getNextSignupOrder } = await import("@/lib/data/platform-settings");
        const order = await getNextSignupOrder();
        await Circles.updateOne({ _id: res.insertedId }, { $set: { signupOrder: order } });
        user.signupOrder = order;
    } catch (error) {
        console.error("Failed to set signupOrder:", error);
    }

    if (unhashedVerificationToken) {
        await sendSignupVerificationEmail(user, did, name, email, unhashedVerificationToken);
    }

    // add user as member of their own circle
    await addMember(did, user._id!, ["admins", "moderators", "members"], undefined);

    // add user to default circle by default
    // let defaultCircle = await getDefaultCircle();
    // if (defaultCircle._id) {
    //     await addMember(user.did!, defaultCircle._id, ["members"]);
    // }

    return user;
};

const sendSignupVerificationEmail = async (
    user: Circle,
    did: string,
    name: string,
    email: string,
    unhashedVerificationToken: string,
): Promise<void> => {
    const verificationLink = buildEmailVerificationLink(unhashedVerificationToken);
    if (process.env.NODE_ENV !== "production") {
        console.log(`[DEV_EMAIL_VERIFICATION_TOKEN] ${maskEmail(email)}: ${unhashedVerificationToken}`);
        console.log(`[DEV_EMAIL_VERIFICATION_URL] ${maskEmail(email)}: ${verificationLink}`);
        const devUser = user as Circle & { devVerificationToken?: string; devVerificationUrl?: string };
        devUser.devVerificationToken = unhashedVerificationToken;
        devUser.devVerificationUrl = verificationLink;
    }
    // A failed send never fails account creation; the result is only logged.
    const sendResult = await trySendEmail({
        to: email,
        templateAlias: "email-verification",
        templateModel: {
            name: name,
            actionUrl: verificationLink,
        },
    });
    if (sendResult.ok) {
        console.log(`Verification email sent for user ${did} (MessageID ${sendResult.messageId})`);
    } else {
        console.error(`Verification email NOT sent for user ${did}: ${sendResult.reason}`);
    }
};

export type ServerDid = { did: string; publicKey: string };
export const createServerDid = async (): Promise<ServerDid> => {
    // make sure account directory exists
    if (!fs.existsSync(SERVER_DIR)) {
        fs.mkdirSync(SERVER_DIR, { recursive: true });
    }

    const publicKeyPath = path.join(SERVER_DIR, PUBLIC_KEY_FILENAME);
    const privateKeyPath = path.join(SERVER_DIR, PRIVATE_KEY_FILENAME);

    if (fs.existsSync(publicKeyPath)) {
        // return existing public key
        let publicKey = fs.readFileSync(publicKeyPath, "utf8");
        return { did: crypto.createHash("sha256").update(publicKey).digest("hex"), publicKey };
    }

    if (fs.existsSync(privateKeyPath)) {
        throw new Error("Server private key exists but public key is missing");
    }

    // generate cryptographic keypair
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });

    // did is public key in shorter string format suitable for URLS and directory naming
    const did = crypto
        .createHash("sha256")
        .update(publicKey.export({ type: "pkcs1", format: "pem" }))
        .digest("hex");

    // save keypair in the server directory
    fs.writeFileSync(publicKeyPath, publicKey.export({ type: "pkcs1", format: "pem" }));
    fs.writeFileSync(privateKeyPath, privateKey.export({ type: "pkcs1", format: "pem" }));
    let publicKeyString = fs.readFileSync(publicKeyPath, "utf8");
    return { did, publicKey: publicKeyString };
};

export const getServerPublicKey = (): string => {
    const publicKeyPath = path.join(SERVER_DIR, PUBLIC_KEY_FILENAME);
    if (!fs.existsSync(publicKeyPath)) {
        throw new Error("Server public key not found");
    }
    return fs.readFileSync(publicKeyPath, "utf8");
};

export const signRegisterServerChallenge = (challenge: string): string => {
    const privateKeyPath = path.join(SERVER_DIR, PRIVATE_KEY_FILENAME);
    const privateKey = fs.readFileSync(privateKeyPath, "utf8");
    const sign = crypto.createSign("SHA256");
    sign.update(challenge);
    return sign.sign(privateKey, "base64");
};

export const getUserPublicKey = (did: string): string => {
    const publicKeyPath = path.join(USERS_DIR, did, PUBLIC_KEY_FILENAME);
    if (!fs.existsSync(publicKeyPath)) {
        throw new Error("User public key not found");
    }
    return fs.readFileSync(publicKeyPath, "utf8");
};

export const signRegisterUserChallenge = (did: string, password: string, challenge: string): string => {
    const privateKey = getUserPrivateKey(did, password);
    const sign = crypto.createSign("SHA256");
    sign.update(challenge);
    return sign.sign(privateKey, "base64");
};

export class AuthenticationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "AuthenticationError";
    }
}

// Throws AuthenticationError for a wrong password and for missing key files; the login form shows one
// generic message for both (and for unknown accounts), and both cost the same key derivation.
export const getUserPrivateKey = (did: string, password: string): string => {
    const accountPath = path.join(USERS_DIR, did);
    const check = readPrivateKeyWithPassword(accountPath, password);
    if (check.ok) {
        return check.pem;
    }
    if (check.reason === "missing") {
        console.error("Login failed: auth credential files missing", { did });
        throw new AuthenticationError("Account credentials missing");
    }
    if (process.env.NODE_ENV !== "production") {
        console.log(`[LOGIN_DIAG] did=${did} credentialSource=file exists=true verificationBranch=password_mismatch`);
    }
    throw new AuthenticationError("Incorrect password");
};

// The same key-derivation work as a real password check, for a login with nothing to check.
export const burnPasswordCheck = (password: string): void => {
    burnKeyFileDerivation(password);
};

export const authenticateUser = (did: string, password: string): boolean => {
    // get private key to authenticate user, throws error if password is incorrect
    getUserPrivateKey(did, password);
    return true;
};

export const getMemberAccessLevel = async (userDid: string, circleId: string): Promise<number> => {
    let user = await Circles.findOne({ did: userDid });
    if (!user) return maxAccessLevel;

    let membership = await Members.findOne({ userDid: userDid, circleId: circleId });
    if (!membership) return maxAccessLevel;

    let userGroups = membership.userGroups;
    if (!userGroups || userGroups.length <= 0) return maxAccessLevel;

    let circle = await Circles.findOne({ _id: new ObjectId(circleId) });
    if (!circle) return maxAccessLevel;

    return Math.min(
        ...userGroups?.map((x) => circle?.userGroups?.find((grp) => grp.handle === x)?.accessLevel ?? maxAccessLevel),
    );
};

// returns true if user has higher access than the member (lower access level number = higher access)
export const hasHigherAccess = async (
    userDid: string,
    memberDid: string,
    circleId: string,
    acceptSameLevel: boolean,
): Promise<boolean> => {
    const userAccessLevel = await getMemberAccessLevel(userDid, circleId);
    const memberAccessLevel = await getMemberAccessLevel(memberDid, circleId);

    if (acceptSameLevel) {
        return userAccessLevel <= memberAccessLevel;
    } else {
        return userAccessLevel < memberAccessLevel;
    }
};

// gets authenticated user DID or throws an error if user is not authenticated
export const getAuthenticatedUserDid = async (): Promise<string | undefined> => {
    const token = readAuthToken(await cookies());
    if (!token) {
        return undefined;
    }

    let payload;
    try {
        payload = await verifySessionToken(token);
    } catch (error) {
        // Logged out everywhere since this cookie was issued: signed out, as without a cookie.
        if (error instanceof LoggedOutSessionError) return undefined;
        throw error;
    }
    let userDid = payload.userDid as string;
    if (!userDid) {
        return undefined;
    }

    return userDid;
};

// checks if user is authorized to use a given feature
export const isAuthorized = async (
    userDid: string | undefined,
    circleId: string,
    featureInput: Feature,
): Promise<boolean> => {
    if (featureInput.needsSignIn && !userDid) return false;

    let circle = await Circles.findOne({ _id: new ObjectId(circleId) });
    if (!circle) return false;

    if (userDid) {
        const user = await Circles.findOne({ did: userDid });
        if (featureInput.needsToBeVerified && !passesVerificationGate(user, circleId, circle)) {
            return false;
        }
    }

    return await rulesAllow(userDid, circleId, circle, featureInput);
};

// needsToBeVerified: a verified profile, or the circle itself, or the circle's creator.
const passesVerificationGate = (
    user: (Parameters<typeof isVerifiedUser>[0] & { _id?: ObjectId; did?: string }) | null,
    circleId: string,
    circle: { createdBy?: string },
) => isVerifiedUser(user) || user?._id?.toString() === circleId || user?.did === circle.createdBy;

// The circle's access rules (or the feature's defaults) and the user's groups in that circle.
const rulesAllow = async (
    userDid: string | undefined,
    circleId: string,
    circle: { accessRules?: Record<string, Record<string, string[]>> },
    feature: Feature,
): Promise<boolean> => {
    // Lookup access rules using moduleHandle and featureHandle from the potentially nested structure
    let allowedUserGroups: string[] | undefined = circle?.accessRules?.[feature.module]?.[feature.handle];

    // If feature not found in access rules (is undefined), get default user groups from the feature object
    if (allowedUserGroups === undefined) {
        allowedUserGroups = feature.defaultUserGroups ?? [];
    }

    // Now allowedUserGroups is guaranteed to be string[]
    if (allowedUserGroups.includes("everyone")) return true;

    // If user is not logged in and "everyone" is not allowed, deny access
    if (!userDid) return false;

    // lookup user membership in circle
    let membership = await Members.findOne({ userDid: userDid, circleId: circleId });
    if (!membership) return false;

    // Ensure membership.userGroups is also an array before calling includes
    const memberGroups = membership.userGroups ?? [];
    return allowedUserGroups.some((group) => memberGroups.includes(group));
};

// True when the circle's access rules give this user the feature but isAuthorized refuses it only
// because their profile isn't verified (needsToBeVerified). Used to say "Complete your profile"
// where the organiser tools would be (2026-11-19: a Moderator with Assign Tasks saw no Review
// sign-ups on the Crew page). Grants nothing.
export const isBlockedOnlyByVerification = async (
    userDid: string | undefined,
    circleId: string,
    feature: Feature,
): Promise<boolean> => {
    if (!userDid || !feature.needsToBeVerified) return false;
    const circle = await Circles.findOne({ _id: new ObjectId(circleId) });
    if (!circle) return false;
    const user = await Circles.findOne({ did: userDid });
    if (passesVerificationGate(user, circleId, circle)) return false;
    return await rulesAllow(userDid, circleId, circle, feature);
};

export const getAuthorizedMembers = async (circle: string | Circle, feature: Feature): Promise<Circle[]> => {
    if (typeof circle === "string") {
        circle = await getCircleById(circle);
    }
    let featureHandle = feature.handle;
    let moduleHandle = feature.module;
    let allowedUserGroups = circle?.accessRules?.[moduleHandle]?.[featureHandle];

    // If feature not found in access rules (is undefined), get default user groups from the feature object
    if (allowedUserGroups === undefined) {
        allowedUserGroups = feature.defaultUserGroups ?? [];
    }

    // get authenticated user IDs
    let members: Member[] = [];
    if (allowedUserGroups.includes("everyone")) {
        members = await getMembers(circle._id!);
    } else {
        members = await getMembers(circle._id!);
        members = members.filter((member) => allowedUserGroups.some((group) => member.userGroups?.includes(group)));
    }

    const memberDids = members.map((member) => member.userDid);
    return await getCirclesByDids(memberDids, { identityOnly: true });
};

export async function createUserSession(
    _user: UserPrivate,
    userDid: string,
    loginMethod?: "email-link",
): Promise<string> {
    // Issued at the account's current session version, so a new login after "log out everywhere" works.
    let token = await generateUserToken(userDid, await getAccountSessionVersion(userDid), loginMethod);
    await createSession(token);

    return token;
}

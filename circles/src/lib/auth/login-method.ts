// How this browser logged in (F17, Tim 2026-12-01), so "You logged in with an email link" is only said
// when it's true. A login made by clicking an emailed link (the signup confirmation link or a login
// link, verify-email/actions.ts) carries the "lm": "email-link" claim; password logins, signups, and
// every login cookie issued before this change carry none, so they count as not known to be an email
// link.

import type { JWTPayload } from "jose";
import { cookies } from "next/headers";
import { readAuthToken } from "./cookie";
import { verifySessionToken } from "./session-version";

export type LoginMethod = "email-link";

export const getTokenLoginMethod = (payload: JWTPayload): LoginMethod | undefined =>
    payload.lm === "email-link" ? "email-link" : undefined;

// The signed-in browser's login method, or undefined when it isn't known (or nobody is signed in).
export const getCurrentLoginMethod = async (): Promise<LoginMethod | undefined> => {
    const token = readAuthToken(await cookies());
    if (!token) return undefined;
    try {
        return getTokenLoginMethod(await verifySessionToken(token));
    } catch {
        // Logged out everywhere, or not a valid session: not known.
        return undefined;
    }
};

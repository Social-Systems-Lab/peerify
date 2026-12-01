// Logging an account out everywhere (F13, Tim 2026-12-01). A login is a signed 90-day cookie and the
// server keeps no list of logins, so each account has a session version (sessionVersion on its user
// document, 0 when absent) and each login cookie carries the version it was issued at (the "sv" claim,
// absent = 0). A cookie whose version isn't the account's current one is logged out: raising the
// version logs out every login issued before it.
//
// At deploy nothing changes for existing logins: no account has sessionVersion and no cookie has "sv",
// so both are 0 and every existing login keeps working. Cookies for accounts never logged out
// everywhere stay exactly as before (no "sv" claim).
//
// Middleware can't read the database, so a logged-out cookie gets past it; every server-side read of
// the session (getAuthenticatedUserDid, checkAuth, the home actions) checks the version through
// verifySessionToken and treats a logged-out cookie as signed out.

import type { JWTPayload } from "jose";
import { Circles } from "@/lib/data/db";
import { verifyUserToken } from "./jwt";

export class LoggedOutSessionError extends Error {
    constructor() {
        super("This login was logged out");
        this.name = "LoggedOutSessionError";
    }
}

const asVersion = (value: unknown): number =>
    typeof value === "number" && Number.isInteger(value) && value > 0 ? value : 0;

export const getTokenSessionVersion = (payload: JWTPayload): number => asVersion(payload.sv);

export const getAccountSessionVersion = async (did: string): Promise<number> => {
    const account = await Circles.findOne({ did }, { projection: { sessionVersion: 1 } });
    return asVersion((account as { sessionVersion?: unknown } | null)?.sessionVersion);
};

// verifyUserToken, plus: throws LoggedOutSessionError when the account has been logged out everywhere
// since this cookie was issued.
export const verifySessionToken = async (token: string): Promise<JWTPayload> => {
    const payload = await verifyUserToken(token);
    const accountVersion = await getAccountSessionVersion(payload.userDid as string);
    if (getTokenSessionVersion(payload) !== accountVersion) {
        throw new LoggedOutSessionError();
    }
    return payload;
};

// Logs out every login of this account. Returns the new version, for a fresh cookie on this device.
export const logOutAllSessions = async (did: string): Promise<number> => {
    await Circles.updateOne({ did }, { $inc: { sessionVersion: 1 } });
    return getAccountSessionVersion(did);
};

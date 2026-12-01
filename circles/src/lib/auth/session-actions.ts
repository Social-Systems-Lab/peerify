"use server";

// "Log out everywhere else" (F13, Tim 2026-12-01), on Settings → Account Settings. See session-version.ts.

import { getAuthenticatedUserDid } from "./auth";
import { createSession, generateUserToken } from "./jwt";
import { getCurrentLoginMethod } from "./login-method";
import { logOutAllSessions } from "./session-version";

export type LogOutEverywhereResult = { success: true } | { success: false; message: string };

// Logs out every login of the signed-in account, then logs this browser back in with a fresh cookie, so
// only the other devices and browsers are logged out.
export async function logOutEverywhereElseAction(): Promise<LogOutEverywhereResult> {
    const did = await getAuthenticatedUserDid();
    if (!did) return { success: false, message: "You need to be logged in." };

    // This browser keeps its login, including how it logged in (login-method.ts).
    const loginMethod = await getCurrentLoginMethod();
    const version = await logOutAllSessions(did);
    await createSession(await generateUserToken(did, version, loginMethod));
    return { success: true };
}

"use server";

// For the optional "Set a password" card on the home page (F17): did this browser log in with an email link?

import { getCurrentLoginMethod } from "./login-method";

export async function getLoggedInWithEmailLinkAction(): Promise<boolean> {
    return (await getCurrentLoginMethod()) === "email-link";
}

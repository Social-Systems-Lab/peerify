// Run: IS_BUILD=true bun test src/components/auth/use-refresh-user.test.tsx
// F1 (2026-11-29): after a verify-email link logs someone in, the header kept showing Log in / Sign up
// until a reload. The header reads authInfoAtom, which Authenticator set to "unauthenticated" on that
// page's first load. useRefreshUser (called by the verify-email page on success) now sets it to
// "authenticated" along with the user. checkAuth is mocked; the hook and the atoms are the real ones.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createStore, Provider } from "jotai";

let authResponse: { authenticated: boolean; user?: Record<string, unknown> } = { authenticated: false };
mock.module("@/components/auth/actions", () => ({
    checkAuth: async () => authResponse,
}));

const { useRefreshUser } = await import("./use-refresh-user");
const { authInfoAtom, userAtom } = await import("@/lib/data/atoms");

// Renders the hook once inside a jotai store and hands back its refresh function.
const setup = () => {
    const store = createStore();
    store.set(authInfoAtom, { authStatus: "unauthenticated" });
    let refresh: (() => Promise<void>) | undefined;
    const Probe = () => {
        refresh = useRefreshUser();
        return null;
    };
    renderToStaticMarkup(
        <Provider store={store}>
            <Probe />
        </Provider>,
    );
    return { store, refresh: refresh! };
};

describe("useRefreshUser", () => {
    beforeEach(() => {
        authResponse = { authenticated: false };
    });

    test("a session that is now logged in: user and header state both updated", async () => {
        const { store, refresh } = setup();
        authResponse = { authenticated: true, user: { did: "did-owner", handle: "owls-owner" } };
        await refresh();
        expect(store.get(authInfoAtom)).toEqual({ authStatus: "authenticated" });
        expect((store.get(userAtom) as { handle?: string } | undefined)?.handle).toBe("owls-owner");
    });

    test("still logged out: nothing changes", async () => {
        const { store, refresh } = setup();
        await refresh();
        expect(store.get(authInfoAtom)).toEqual({ authStatus: "unauthenticated" });
        expect(store.get(userAtom)).toBeUndefined();
    });
});

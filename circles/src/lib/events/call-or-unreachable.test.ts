// Run: IS_BUILD=true bun test src/lib/events/call-or-unreachable.test.ts
// Event host controls (2026-12-26): a host action that can't reach the server shows a message instead
// of crashing the page (event-host-section.tsx uses callOrFallback for every host action).

import { describe, expect, test } from "bun:test";
import { callOrFallback, UNREACHABLE_MESSAGE } from "./call-or-unreachable";

const fallback = { success: false, message: UNREACHABLE_MESSAGE };

describe("callOrFallback", () => {
    test("the action's own result when it reaches the server", async () => {
        expect(await callOrFallback(async () => ({ success: true, message: "Host removed" }), fallback)).toEqual({
            success: true,
            message: "Host removed",
        });
    });

    test("a failed fetch (offline) gives the message, not a thrown error", async () => {
        const offline = async () => {
            throw new TypeError("Failed to fetch");
        };
        expect(await callOrFallback(offline, fallback)).toEqual(fallback);
    });

    test("the message is plain words", () => {
        expect(UNREACHABLE_MESSAGE).toBe("Couldn't reach Peerify. Check your connection and try again.");
    });
});

// Run: IS_BUILD=true bun test src/lib/events/event-page-open.test.ts
// Event page links that open the review form or the guest list on arrival (2026-12-09).

import { describe, expect, test } from "bun:test";
import { eventPageHref, readEventPageOpen } from "./event-page-open";

describe("event page links", () => {
    test("with and without something to open", () => {
        expect(eventPageHref("band", "e1")).toBe("/circles/band/events/e1");
        expect(eventPageHref("band", "e1", "review")).toBe("/circles/band/events/e1?open=review");
        expect(eventPageHref("band", "e1", "guests")).toBe("/circles/band/events/e1?open=guests");
    });

    test("only review and guests are read; anything else opens nothing", () => {
        expect(readEventPageOpen("review")).toBe("review");
        expect(readEventPageOpen("guests")).toBe("guests");
        for (const value of [null, undefined, "", "settings", "REVIEW"]) expect(readEventPageOpen(value)).toBeNull();
    });
});

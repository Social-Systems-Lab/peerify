// Run: IS_BUILD=true bun test src/components/modules/events/event-guest-list.test.tsx
// Event guests, part 1 (2026-11-20): the event page's guest list for organisers. Attending and
// Interested, each person with their picture, name, the date of their reply, their message and a
// Message button (not on one's own row). Nothing for anyone else; a moderator or admin whose
// profile isn't verified sees why. The data comes from getEventGuestsAction (attendees.test.ts,
// event-guests-organisers.test.ts).

import { describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("@/app/circles/[handle]/events/actions", () => ({
    getEventGuestsAction: async () => null,
    confirmEventGuestAction: async () => ({ success: true }),
    unconfirmEventGuestAction: async () => ({ success: true }),
    markEventGuestAttendanceAction: async () => ({ success: true }),
    sendEventReviewPromptAction: async () => ({ success: true }),
}));
mock.module("@/components/modules/chat/actions", () => ({
    findOrCreateDMConversationAction: async () => ({ success: false }),
    sendMongoMessageAction: async () => ({ success: false }),
}));

const { EventGuestListView, GUESTS_NEED_PROFILE_TEXT } = await import("./attendees-list");
const { fromYouText, GUEST_CANT_REPLY_NOTE } = await import("./message-guest-dialog");
type Result = Parameters<typeof EventGuestListView>[0]["result"];

const ORGANISER = "did:test:organiser";
const guest = (did: string, name: string, status: "going" | "interested", extra: Record<string, unknown> = {}) => ({
    user: { did, name, handle: name.toLowerCase(), picture: { url: `https://img.test/${name}.png` } },
    status,
    confirmed: false,
    since: new Date(Date.UTC(2026, 10, 20, 12)),
    ...extra,
});
const organiserResult: Result = {
    canSeeGuests: true,
    needsProfileToSeeGuests: false,
    guests: [
        guest("did:test:ann", "Ann", "going", { message: "Bringing a friend" }),
        guest("did:test:bo", "Bo", "interested"),
        guest(ORGANISER, "Org", "going"),
    ],
};
const render = (result: Result, withConfirm = false) =>
    renderToStaticMarkup(
        <EventGuestListView
            result={result}
            viewerDid={ORGANISER}
            onMessage={() => undefined}
            onOpenProfile={() => undefined}
            {...(withConfirm ? { onConfirm: () => undefined, onUnconfirm: () => undefined } : {})}
        />,
    );
const count = (html: string, text: string) => html.split(text).length - 1;

describe("event guest list", () => {
    test("organisers see Attending and Interested, with names, handles, dates and messages", () => {
        const html = render(organiserResult);
        expect(html).toContain("Guests");
        expect(html).toContain("Only the organisers see this list.");
        expect(html).toContain("Attending (2)");
        expect(html).toContain("Interested (1)");
        expect(html).toContain("Ann");
        expect(html).toContain("Bo");
        expect(html).toContain("since 20 Nov 2026");
        expect(html).toContain("Bringing a friend");
        expect(html).toContain("@ann");
    });

    test("a Message button on every row but the organiser's own", () => {
        expect(count(render(organiserResult), ">Message</button>")).toBe(2);
    });

    test("an empty group says so", () => {
        const html = render({ ...organiserResult, guests: [guest("did:test:ann", "Ann", "going")] });
        expect(html).toContain("Interested (0)");
        expect(html).toContain("Nobody yet.");
    });

    test("anyone else sees nothing, not even their own row", () => {
        const html = render({
            canSeeGuests: false,
            needsProfileToSeeGuests: false,
            guests: [guest(ORGANISER, "Org", "going")],
        });
        expect(html).toBe("");
    });

    test("a moderator whose profile isn't verified sees why, with a link to complete it", () => {
        const html = render({ canSeeGuests: false, needsProfileToSeeGuests: true, guests: [] });
        expect(html).toContain(GUESTS_NEED_PROFILE_TEXT.replace("'", "&#x27;"));
        expect(html).toContain('href="/onboarding/pilot?step=personal"');
        expect(html).not.toContain("Attending");
    });

    test("the Message dialog says it comes from the organiser's own profile (D2)", () => {
        expect(fromYouText("Tim")).toBe(
            "They'll see this comes from you, Tim. Only the two of you see the conversation.",
        );
        expect(GUEST_CANT_REPLY_NOTE).toContain("can't reply until they do");
    });
});

describe("confirming guests on the list (part 2)", () => {
    const withConfirmations: Result = {
        canSeeGuests: true,
        needsProfileToSeeGuests: false,
        capacity: 2,
        confirmedCount: 1,
        guests: [
            { ...guest("did:test:ann", "Ann", "going"), confirmed: true },
            guest("did:test:cy", "Cy", "going"),
            guest("did:test:bo", "Bo", "interested"),
        ],
    };

    test("Attending rows have Confirm, or a Confirmed badge with Undo; Interested rows have neither", () => {
        const html = render(withConfirmations, true);
        expect(count(html, ">Confirmed</span>")).toBe(1);
        expect(count(html, ">Undo</button>")).toBe(1);
        expect(count(html, ">Confirm</button>")).toBe(1);
        expect(html).toContain("1 confirmed here · 0 outside Peerify · 1 place left");
    });

    const confirmDisabled = (html: string) =>
        /<button[^>]*disabled=""[^>]*title="No places left"[^>]*>Confirm<\/button>/.test(html);

    test("when all places are confirmed, Confirm is disabled", () => {
        const html = render({ ...withConfirmations, confirmedCount: 2 }, true);
        expect(html).toContain("2 confirmed here · 0 outside Peerify · Full");
        expect(confirmDisabled(html)).toBe(true);
    });

    // Places taken outside Peerify (2026-11-22): organisers see both counts and what's left.
    test("both counts and the places left, e.g. 8 confirmed here · 5 outside Peerify · 7 places left", () => {
        const html = render({ ...withConfirmations, capacity: 20, confirmedCount: 8, placesTakenOutside: 5 }, true);
        expect(html).toContain("8 confirmed here · 5 outside Peerify · 7 places left");
        expect(confirmDisabled(html)).toBe(false);
    });

    test("ticketed: tickets left, then Sold out once outside places fill the rest; Confirm is then off", () => {
        const ticketed = { ...withConfirmations, ticketed: true, capacity: 10, confirmedCount: 1 };
        expect(render({ ...ticketed, placesTakenOutside: 6 }, true)).toContain(
            "1 confirmed here · 6 outside Peerify · 3 tickets left",
        );
        const soldOut = render({ ...ticketed, placesTakenOutside: 9 }, true);
        expect(soldOut).toContain("1 confirmed here · 9 outside Peerify · Sold out");
        expect(confirmDisabled(soldOut)).toBe(true);
    });

    test("no capacity: just the count", () => {
        const html = render({ ...withConfirmations, capacity: undefined }, true);
        expect(html).toContain("1 confirmed");
        expect(html).not.toContain('disabled=""');
    });
});

describe("row layout for the narrow column and phones (2026-11-21)", () => {
    // One row's markup: the <li> holding the given name.
    const rowOf = (html: string, name: string) =>
        html.split("<li").find((part) => part.includes(`>${name}</span>`)) ?? "";

    test("name and @handle first, the note below, then the buttons and the date on their own line", () => {
        const row = rowOf(render(organiserResult, true), "Ann");
        const at = (text: string) => row.indexOf(text);
        expect(at(">Ann</span>")).toBeGreaterThan(-1);
        expect(at("@ann")).toBeGreaterThan(at(">Ann</span>"));
        expect(at("Bringing a friend")).toBeGreaterThan(at("@ann"));
        expect(at(">Confirm</button>")).toBeGreaterThan(at("Bringing a friend"));
        expect(at(">Message</button>")).toBeGreaterThan(at(">Confirm</button>"));
        expect(at("since 20 Nov 2026")).toBeGreaterThan(at(">Message</button>"));
        // Stacked: the row is a column, and the buttons aren't a fixed-width side column.
        expect(row.startsWith(' class="flex min-w-0 flex-col')).toBe(true);
        expect(row).not.toContain("shrink-0 flex-wrap justify-end");
    });

    test("the Confirmed badge sits on the name line", () => {
        const html = render(
            { ...organiserResult, guests: [{ ...guest("did:test:ann", "Ann", "going"), confirmed: true }] },
            true,
        );
        const row = rowOf(html, "Ann");
        expect(row.indexOf(">Confirmed</span>")).toBeGreaterThan(row.indexOf("@ann"));
        expect(row.indexOf("</button>")).toBeGreaterThan(row.indexOf(">Confirmed</span>"));
    });
});

describe("attendance ticks once the event has started (reviews, step 1, 2026-12-07)", () => {
    const startedResult: Result = {
        canSeeGuests: true,
        needsProfileToSeeGuests: false,
        eventStarted: true,
        capacity: 1,
        confirmedCount: 1,
        guests: [
            guest("did:test:ann", "Ann", "going", { confirmed: true, attended: true }),
            guest("did:test:cy", "Cy", "going", { confirmed: true, attended: false }),
            guest("did:test:di", "Di", "going", { confirmed: false, attended: false }),
            guest("did:test:bo", "Bo", "interested", { attended: false }),
        ],
    };
    const rowOf = (html: string, name: string) =>
        html.split("<li").find((part) => part.includes(`>${name}</span>`)) ?? "";
    const renderStarted = (result: Result) =>
        renderToStaticMarkup(
            <EventGuestListView
                result={result}
                viewerDid={ORGANISER}
                onMessage={() => undefined}
                onOpenProfile={() => undefined}
                onConfirm={() => undefined}
                onUnconfirm={() => undefined}
                onMarkAttendance={() => undefined}
            />,
        );

    test("Attending rows get an Attended tick instead of Confirm or Undo; Interested rows get none", () => {
        const html = renderStarted(startedResult);
        expect(count(html, ">Attended</label>")).toBe(3);
        expect(html).not.toContain(">Confirm</button>");
        expect(html).not.toContain(">Undo</button>");
        expect(rowOf(html, "Bo")).not.toContain("Attended");
    });

    test("ticked for attended guests, unticked for no-shows and unconfirmed guests", () => {
        const html = renderStarted(startedResult);
        expect(rowOf(html, "Ann")).toContain('data-state="checked"');
        expect(rowOf(html, "Cy")).toContain('data-state="unchecked"');
        expect(rowOf(html, "Di")).toContain('data-state="unchecked"');
    });

    test("a full event doesn't disable the tick (no capacity cap after the start)", () => {
        const html = renderStarted(startedResult);
        expect(rowOf(html, "Di")).not.toContain('disabled=""');
    });

    test("the header counts who attended and explains the ticks", () => {
        const html = renderStarted(startedResult);
        expect(html).toContain("· 1 attended.");
        expect(html).toContain("Tick who came. Confirmed guests are ticked unless you untick them.");
    });

    test("before the start: Confirm and Undo as before, no ticks", () => {
        const html = renderStarted({ ...startedResult, eventStarted: false, capacity: undefined });
        expect(html).not.toContain(">Attended</label>");
        expect(html).toContain(">Undo</button>");
        expect(html).toContain(">Confirm</button>");
    });
});

describe("'Ask guests to review' (2026-12-09, once per person)", () => {
    const NONE = { reviewed: 0, asked: 0, crewAskedOnce: 0, incompleteProfile: 0, ownArtist: 0, noArtist: 0, other: 0 };
    const DEC_9 = new Date(Date.UTC(2026, 11, 9, 12));
    const withPrompt = (reviewPrompt?: Result["reviewPrompt"]) =>
        render({ ...organiserResult, eventStarted: true, ...(reviewPrompt ? { reviewPrompt } : {}) });

    test("people to ask: the button and how many", () => {
        const html = withPrompt({ recipients: 3, leftOut: NONE });
        expect(html).toContain('data-testid="ask-to-review"');
        expect(html).toContain(">Ask guests to review</button>");
        expect(html).toContain("3 people can be asked now.");
        expect(html).not.toContain("review-prompt-left-out");
    });

    test("asked before, and more people may review now: the button again, with the date", () => {
        const html = withPrompt({ lastAskedAt: DEC_9, recipients: 1, leftOut: { ...NONE, asked: 4 } });
        expect(html).toContain('data-testid="ask-to-review"');
        expect(html).toContain("Last asked on 9 Dec 2026. 1 more person can be asked now.");
    });

    test("nobody new: the date, who is left out as counts, no button", () => {
        const html = withPrompt({
            lastAskedAt: DEC_9,
            recipients: 0,
            leftOut: { ...NONE, asked: 1, incompleteProfile: 3, ownArtist: 1 },
        });
        expect(html).toContain("Guests were last asked to review this show on 9 Dec 2026.");
        expect(html).not.toContain("ask-to-review");
        expect(html).toContain("3 can&#x27;t review yet: their profile isn&#x27;t complete");
        expect(html).toContain("1 is an organiser or artist admin: they can&#x27;t review their own artist");
        expect(html).toContain("1 was already asked");
        expect(html).toContain("once they&#x27;ve completed their profile");
    });

    test("nobody to ask: says so, no button", () => {
        const html = withPrompt({ recipients: 0, leftOut: NONE });
        expect(html).toContain('data-testid="review-prompt-nobody"');
        expect(html).not.toContain("ask-to-review");
    });

    test("not offered (during the show, after reviews close, not an organiser): nothing", () => {
        const html = withPrompt();
        expect(html).not.toContain("ask-to-review");
        expect(html).not.toContain("review-prompt-");
    });
});

describe("the left-out lines (counts only)", () => {
    test("each reason, singular and plural; zero counts are left out", async () => {
        const { reviewPromptLeftOutLines } = await import("./attendees-list");
        expect(
            reviewPromptLeftOutLines({
                reviewed: 2,
                asked: 1,
                crewAskedOnce: 1,
                incompleteProfile: 1,
                ownArtist: 2,
                noArtist: 0,
                other: 1,
            }),
        ).toEqual([
            "1 can't review yet: their profile isn't complete",
            "2 are organisers or artist admins: they can't review their own artist",
            "2 already reviewed",
            "1 was already asked",
            "1 crew: crew are asked only with the first prompt",
            "1 can't review for another reason",
        ]);
    });
});

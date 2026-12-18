// Run: IS_BUILD=true bun test src/components/forms/neutral-spot-hint.test.tsx
// Tim, 2026-12-17 (until item 30, an area instead of a pin): the neutral-spot hint ("Place your pin
// at a neutral spot nearby, like a park, a corner or a shop, not your front door. Guests get your
// address only when you confirm them.") above the map picker in Create Venue and venue Settings, and
// in venue offer settings (no picker there: offer pins come from the venue's map location). Personal
// offer settings have the offer spot picker instead (2026-12-18).
// Rendered on the server; nothing is read from or written to a database.

import { describe, expect, mock, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);
const realNavigation = await import("next/navigation");
mock.module("next/navigation", () => ({
    ...realNavigation,
    useRouter: () => ({ push: () => undefined, refresh: () => undefined, replace: () => undefined }),
    usePathname: () => "/circles/the-secret-lounge/settings/about",
    useSearchParams: () => new URLSearchParams(),
}));
// The Create Venue dialog's content, rendered inline (a real dialog only renders in a browser).
const passThrough = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
const realDialog = await import("@/components/ui/dialog");
mock.module("@/components/ui/dialog", () => ({
    ...realDialog,
    Dialog: passThrough,
    DialogContent: passThrough,
    DialogHeader: passThrough,
    DialogTitle: passThrough,
    DialogDescription: passThrough,
    DialogFooter: passThrough,
}));

const { NEUTRAL_SPOT_HINT, OFFER_PIN_SOURCE_NOTE } = await import("@/lib/profile-location-copy");
const { OFFER_SPOT_PICKER_HINT } = await import("@/lib/offer-spot");
const { CreatePeerifyVenueDialog } = await import("@/components/global-create/create-peerify-venue-dialog");
const { AboutSettingsForm } = await import("@/components/forms/circle-settings/about-settings-form");
const { PresenceSettingsForm } = await import("@/components/forms/circle-settings/presence-settings-form");
const { createStore, Provider } = await import("jotai");

const VENUE = {
    _id: "64fd00000000000000000001",
    did: "did:test:venue",
    handle: "the-secret-lounge",
    name: "The Secret Lounge",
    circleType: "circle",
    metadata: { peerify: { managedIdentity: true, identityType: "venue", venueProfile: {} } },
} as any;
const PERSON = {
    _id: "64fd00000000000000000002",
    did: "did:test:tim",
    handle: "tim",
    name: "Tim",
    circleType: "user",
} as any;

// React escapes apostrophes in markup; compare on the text.
const textOf = (html: string) =>
    html
        .replace(/&#x27;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&");
const render = (element: React.ReactElement) =>
    textOf(renderToStaticMarkup(<Provider store={createStore()}>{element}</Provider>));

describe("the neutral-spot hint", () => {
    test("the wording Tim gave", () => {
        expect(NEUTRAL_SPOT_HINT).toBe(
            "Place your pin at a neutral spot nearby, like a park, a corner or a shop, not your front door. Guests get your address only when you confirm them.",
        );
    });

    test("Create Venue: above the map picker", () => {
        const html = render(
            <CreatePeerifyVenueDialog isOpen onOpenChange={() => undefined} onSuccess={() => undefined} />,
        );
        expect(html).toContain(NEUTRAL_SPOT_HINT);
        expect(html.indexOf(NEUTRAL_SPOT_HINT) < html.indexOf("Show my exact location publicly")).toBe(true);
    });

    test("venue Settings: above the Map location", () => {
        const html = render(<AboutSettingsForm circle={VENUE} />);
        expect(html).toContain(NEUTRAL_SPOT_HINT);
        expect(html.indexOf(NEUTRAL_SPOT_HINT) < html.indexOf("Map location")).toBe(true);
    });

    test("venue offer settings: the hint and where the pin comes from", () => {
        const html = render(<PresenceSettingsForm circle={VENUE} />);
        expect(html).toContain(`${NEUTRAL_SPOT_HINT} ${OFFER_PIN_SOURCE_NOTE}`);
    });

    // Offer spots (Tim, 2026-12-18): a person picks their own public spot for offer pins, so their
    // Offers settings show the spot picker's wording instead of "pins come from your map location".
    test("personal offer settings: the offer spot picker instead", () => {
        const html = render(<PresenceSettingsForm circle={PERSON} />);
        expect(html).toContain(OFFER_SPOT_PICKER_HINT);
        expect(html).not.toContain(OFFER_PIN_SOURCE_NOTE);
    });

    test("not on artist Settings (artists have their own spot hint)", () => {
        const band = { ...VENUE, metadata: { peerify: { managedIdentity: true, identityType: "band" } } };
        expect(render(<AboutSettingsForm circle={band} />)).not.toContain(NEUTRAL_SPOT_HINT);
    });
});

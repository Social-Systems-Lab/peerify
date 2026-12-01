// Run: IS_BUILD=true bun test src/components/onboarding/pilot/skip-done-setup.test.tsx
// Setup that's already done (F12, Tim 2026-12-01): onboarding doesn't walk anyone through it again.
// - "artist setup done" means the artist profile has a picture, About text and a location (a city-level
//   location saved before the artist spot change counts);
// - after agreeing to the guidelines, an artist whose setup is done goes to the artist page (with the
//   Publish banner while it's a draft); a claimed owner of a team-built fan profile goes to their profile
//   home; anyone else carries on to the explainer as before;
// - opening /onboarding/pilot with nothing left to set up goes straight to the artist page or the
//   fan's profile home.
// The step logic is the real code; the page runs on the in-memory fake database with the session and
// redirect stubbed; the flow is the real component in jsdom with the guidelines step stubbed to a button.

import { beforeEach, describe, expect, mock, test } from "bun:test";
// @ts-ignore jsdom ships no type declarations (it comes in with isomorphic-dompurify)
import { JSDOM } from "jsdom";
import React from "react";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://staging.test/onboarding/pilot",
    pretendToBeVisual: true,
});
const g = globalThis as any;
for (const key of Object.getOwnPropertyNames(dom.window)) {
    if (!(key in g)) {
        try {
            g[key] = (dom.window as any)[key];
        } catch {
            // some window getters throw outside a document; not needed here
        }
    }
}
g.window = dom.window;
g.document = dom.window.document;
g.navigator = dom.window.navigator;
g.IS_REACT_ACT_ENVIRONMENT = true;

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));

const pushed: string[] = [];
class Redirect extends Error {
    constructor(public path: string) {
        super(`redirect ${path}`);
    }
}
mock.module("next/navigation", () => ({
    redirect: (path: string) => {
        throw new Redirect(path);
    },
    useRouter: () => ({ push: (path: string) => pushed.push(path), refresh: () => undefined }),
}));
mock.module("@/components/modules/home/actions", () => ({ getUserPrivateAction: async () => null }));
mock.module("./frames/guidelines-step", () => ({
    GuidelinesStep: ({ onAccepted }: { onAccepted: () => void }) => (
        <button type="button" data-agree onClick={onAccepted}>
            Agree &amp; continue
        </button>
    ),
}));

const { getPilotOnboardingInitialStep, getPilotStepAfterGuidelines, isPilotArtistSetupDone } = await import(
    "@/lib/verification-readiness"
);
const { default: PilotOnboardingPage } = await import("@/app/onboarding/pilot/page");
const { PilotOnboardingFlow } = await import("./pilot-onboarding-flow");
const { createRoot } = await import("react-dom/client");
const { act } = await import("react");

const OWNER_DID = "did-owner";
const picture = { url: "/storage/someone/picture.png" };
const cityLevel = { precision: 2, city: "Stockholm", lngLat: { lng: 18.07, lat: 59.33 } };
const agreed = {
    communityGuidelinesAcceptance: Object.fromEntries(
        ["truth", "constructive", "respect", "privacy", "responsibility"].map((id) => [
            id,
            { accepted: true, acceptedAt: new Date() },
        ]),
    ),
};
const profileFields = { picture, description: "Hello.", location: cityLevel };

const person = (extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did: OWNER_DID,
    circleType: "user",
    handle: "owls-owner",
    ...extra,
});
const artist = (extra: Record<string, unknown> = {}) => ({
    _id: new ObjectId(),
    did: "did-artist",
    circleType: "circle",
    handle: "rehearsal-owls",
    createdBy: OWNER_DID,
    publishStatus: "draft",
    enabledModules: ["home"],
    metadata: { peerify: { autoProvisionedFromSignup: true } },
    ...extra,
});
const teamBuilt = { createdByAdminDid: "did-superadmin", createdByAdminAt: new Date(), claimedAt: new Date() };

const { isCommunityGuidelinesCompleted, COMMUNITY_GUIDELINE_RULES } = await import("@/lib/community-guidelines");

describe("what counts as artist setup done", () => {
    test("picture, About and location; a city-level location counts", () => {
        expect(isPilotArtistSetupDone(artist(profileFields) as any)).toBe(true);
        expect(isPilotArtistSetupDone(artist({ ...profileFields, picture: undefined }) as any)).toBe(false);
        expect(isPilotArtistSetupDone(artist({ ...profileFields, description: "" }) as any)).toBe(false);
        expect(isPilotArtistSetupDone(artist({ ...profileFields, location: undefined }) as any)).toBe(false);
        expect(isPilotArtistSetupDone(null)).toBe(false);
    });
});

describe("where onboarding starts", () => {
    test("the agreement used here is a full one (all rules)", () => {
        expect(COMMUNITY_GUIDELINE_RULES.length).toBe(5);
        expect(isCommunityGuidelinesCompleted(agreed.communityGuidelinesAcceptance as any)).toBe(true);
    });

    test("everything done: done (artist or fan)", () => {
        const done = person({ ...profileFields, ...agreed });
        expect(getPilotOnboardingInitialStep(done as any, true, true)).toBe("done");
        expect(getPilotOnboardingInitialStep(done as any, false)).toBe("done");
    });

    test("artist setup not done: the artist phase, as before", () => {
        expect(getPilotOnboardingInitialStep(person({ ...profileFields, ...agreed }) as any, true, false)).toBe(
            "artist-solo-band",
        );
    });

    test("personal phase not done: Frame 1a, as before, even with the artist setup done", () => {
        expect(getPilotOnboardingInitialStep(person({ ...agreed }) as any, true, true)).toBe("photo");
        expect(getPilotOnboardingInitialStep(person(profileFields) as any, false)).toBe("photo");
    });

    test("a claimed owner who hasn't agreed: the guidelines first, whatever else is done", () => {
        expect(getPilotOnboardingInitialStep(person({ ...teamBuilt, ...profileFields }) as any, true, true)).toBe(
            "guidelines",
        );
    });
});

describe("after agreeing to the guidelines", () => {
    const after = (extra: Partial<Parameters<typeof getPilotStepAfterGuidelines>[0]>) =>
        getPilotStepAfterGuidelines({
            personalCircle: person(profileFields) as any,
            guidelinesMode: "owner-agrees-first",
            hasArtistCircle: true,
            artistSetupDone: true,
            ...extra,
        });

    test("artist setup done: the artist page, for a claimed owner or anyone", () => {
        expect(after({})).toBe("artist-page");
        expect(after({ guidelinesMode: "agree" })).toBe("artist-page");
    });
    test("artist setup not done: the explainer, as before", () => {
        expect(after({ artistSetupDone: false })).toBe("explainer");
    });
    test("claimed owner of a team-built fan profile: the profile home", () => {
        expect(after({ hasArtistCircle: false, artistSetupDone: false })).toBe("profile-home");
    });
    test("a fan going through setup as usual: the explainer, as before (the fan questions are next)", () => {
        expect(after({ hasArtistCircle: false, artistSetupDone: false, guidelinesMode: "agree" })).toBe("explainer");
        expect(
            after({ hasArtistCircle: false, artistSetupDone: false, personalCircle: person({ picture }) as any }),
        ).toBe("explainer");
    });
});

describe("/onboarding/pilot with nothing left to set up", () => {
    const open = async () => {
        try {
            await PilotOnboardingPage();
            return null;
        } catch (error) {
            if (error instanceof Redirect) return error.path;
            throw error;
        }
    };

    beforeEach(() => {
        sessionDid = OWNER_DID;
    });

    test("an artist: the artist page", async () => {
        fakeDb.reset({ Circles: [person({ ...profileFields, ...agreed }), artist(profileFields)] });
        expect(await open()).toBe("/circles/rehearsal-owls/home");
    });

    test("a fan: their profile home", async () => {
        fakeDb.reset({ Circles: [person({ ...profileFields, ...agreed })] });
        expect(await open()).toBe("/circles/owls-owner/home");
    });

    test("artist setup not done: the setup opens (no redirect)", async () => {
        fakeDb.reset({ Circles: [person({ ...profileFields, ...agreed }), artist({ picture })] });
        expect(await open()).toBeNull();
    });
});

describe("the flow, after the claimed owner agrees", () => {
    const agreeIn = async (props: Partial<React.ComponentProps<typeof PilotOnboardingFlow>>) => {
        pushed.length = 0;
        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () => {
            root.render(
                <PilotOnboardingFlow
                    personalCircle={person({ ...teamBuilt, ...profileFields }) as any}
                    artistCircle={artist(profileFields) as any}
                    initialArtistReadiness={null}
                    initialArtistTracks={[]}
                    initialStep="guidelines"
                    guidelinesMode="owner-agrees-first"
                    {...props}
                />,
            );
        });
        await act(async () => {
            (container.querySelector("[data-agree]") as HTMLButtonElement).click();
            await new Promise((resolve) => setTimeout(resolve, 10));
        });
        const html = container.innerHTML;
        await act(async () => root.unmount());
        container.remove();
        return html;
    };

    test("artist setup done: goes to the artist page", async () => {
        await agreeIn({ artistSetupDone: true });
        expect(pushed).toEqual(["/circles/rehearsal-owls/home"]);
    });

    test("artist setup not done: the explainer, as before", async () => {
        const html = await agreeIn({ artistSetupDone: false });
        expect(pushed).toEqual([]);
        expect(html).toContain("Your personal profile is now active");
    });

    test("team-built fan profile: goes to the profile home", async () => {
        await agreeIn({ artistCircle: null });
        expect(pushed).toEqual(["/circles/owls-owner/home"]);
    });
});

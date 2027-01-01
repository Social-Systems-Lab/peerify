// The sign-up "How offers work" step and the spaces texts (Tim, 1 January 2027, BACKLOG 122): they say
// only what the site does. Offers: anonymous on the map only if the person chooses it; connections and
// people they asked to connect with see offers on the profile; the artist sees them in the Crew. Spaces:
// the space never shows the host's name, an event does.
import { describe, expect, test } from "bun:test";
import fs from "fs";
import path from "path";
import { SPACE_KIND_DESCRIPTIONS } from "./space-labels";

const source = (file: string) => fs.readFileSync(path.join(process.cwd(), "src", file), "utf8");

describe("How offers work (sign-up)", () => {
    const step = source("components/onboarding/pilot/frames/fan/offers-explainer-step.tsx");

    test("points 1 and 2 have the approved text; 3 and 4 are unchanged", () => {
        expect(step).toContain(
            '"If you choose to show your offers on the map, they appear anonymously. People you connect with, or ask to connect with, can see your offers on your profile. Artists can see them when you join their Crew.",',
        );
        expect(step).toContain(
            '"If you join an artist’s Crew, they can see your offers and message you to ask for help.",',
        );
        expect(step).toContain('"You always choose whether to respond. Nothing happens without you saying yes.",');
        expect(step).toContain('"You can add, remove, or edit these at any time.",');
    });

    test("the old promises are gone", () => {
        for (const old of ["automatic invite", "always anonymously", "can't be connected to you"]) {
            expect({ old, inStep: step.includes(old) }).toEqual({ old, inStep: false });
        }
    });
});

describe("Spaces texts", () => {
    test('"Add a space" chooser, Private', () => {
        expect(SPACE_KIND_DESCRIPTIONS.private).toBe(
            "A living room, garden, garage or shared co-op space. The space never shows your name or address. An event you host there shows who is hosting and the location you enter.",
        );
    });

    test("Settings → Spaces intro, with a curly apostrophe", () => {
        const page = source("app/circles/[handle]/settings/spaces/page.tsx").replace(/\s+/g, " ");
        expect(page).toContain(
            "Pop-up and home spaces you could host shows in. Spaces you add to the map show as a pin near your place, or at a pop-up’s address if you choose. A space never shows your name, but an event you host shows who is hosting.",
        );
        expect(page).not.toContain("Your name is never shown");
        expect(page).not.toContain("pop-up&apos;s");
    });
});

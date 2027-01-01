// The landing page's "What makes Peerify different" cards (release/landing-cards, 1 January 2027):
// the approved text, order, labels and drawings, checked in the page's source like faq.test.tsx does.
import { describe, expect, test } from "bun:test";
import fs from "fs";
import path from "path";

const page = fs.readFileSync(path.join(process.cwd(), "src/components/pages/peerify-landing-page.tsx"), "utf8");
const featuresBlock = page.slice(page.indexOf("const FEATURES = ["), page.indexOf("// ─── Steps"));
const stepsBlock = page.slice(page.indexOf("const STEPS = ["), page.indexOf("// ─── Component"));

type Card = { tag: string; title: string; body: string; art: string };

const cards: Card[] = [
    ...featuresBlock.matchAll(/\{\s*tag: "([^"]*)",\s*title: "([^"]*)",\s*body: "([^"]*)",\s*art: "([^"]*)",/g),
].map((m) => ({ tag: m[1], title: m[2], body: m[3], art: m[4] }));

const APPROVED: Card[] = [
    {
        tag: "Fans & artists",
        title: "Map-based discovery",
        body: "Browse artists worldwide, search for your city or filter by genre. Tap a pin and hear a song. No algorithm, just geography and music.",
        art: "feature-map.svg",
    },
    {
        tag: "The core mechanic",
        title: "Pledge to bring them here",
        body: "Found an artist you want to bring to your city? Pledge what you’d pay to see them there. It’s a signal, not a payment. When enough of you pledge, a show can move from possibility to plan.",
        art: "feature-pledge.svg",
    },
    {
        tag: "Tour support",
        title: "Join the Crew",
        body: "Help an artist make their tour happen. Offer a bed, a meal, a lift or a room to play in, and make new friends along the way.",
        art: "feature-crew.svg",
    },
    {
        tag: "Home hosting",
        title: "Host a house concert",
        body: "Open your living room to live music. Set the number of guests and choose who to confirm. Show a public meeting spot nearby, and share your address only with confirmed guests.",
        art: "feature-door.svg",
    },
    {
        tag: "Planned for 2027",
        title: "Support artists directly",
        body: "Soon you’ll be able to buy music and tickets here, and join an artist’s fan club. Artists will keep at least 90%, before payment fees.",
        art: "feature-vinyl.svg",
    },
    {
        tag: "Coming soon",
        title: "The Peerify Player",
        body: "Your personal collection. When you’re near another listener, you’ll be able to share the music you own with them. Plays will help decide how the artists’ share of any surplus is divided.",
        art: "feature-player.svg",
    },
];

describe("What makes Peerify different", () => {
    test("six cards, in the approved order, with the approved text, labels and drawings", () => {
        expect(cards).toEqual(APPROVED);
    });

    test("every drawing exists", () => {
        for (const card of cards) {
            expect(fs.existsSync(path.join(process.cwd(), "public/peerify/illustrations", card.art))).toBe(true);
        }
    });

    test("curly apostrophes only", () => {
        expect(featuresBlock).not.toContain("'");
    });

    test("the old claims are gone: the tour team anywhere on the page, the rest from the cards", () => {
        for (const old of ["tour team", "When it tips"]) {
            expect({ old, onPage: page.includes(old) }).toEqual({ old, onPage: false });
        }
        for (const old of ["Buy music directly", "touring status", "in real time", "10%"]) {
            expect({ old, inCards: featuresBlock.includes(old) }).toEqual({ old, inCards: false });
        }
    });
});

describe("Step by step", () => {
    test("step 2 uses the new pledge sentence; the other steps are unchanged", () => {
        expect(stepsBlock).toContain(
            'body: "Start or join a tour pledge. Watch it grow. When enough of you pledge, a show can start to take shape." }',
        );
        expect(stepsBlock).toContain('title: "Discover on the map"');
        expect(stepsBlock).toContain('title: "Help make it happen"');
        expect(stepsBlock).toContain('title: "Show up & support"');
    });
});

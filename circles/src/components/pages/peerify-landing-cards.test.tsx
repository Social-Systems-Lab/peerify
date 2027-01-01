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
    test("steps 01 and 02 have the approved text; 03 and 04 are unchanged", () => {
        expect(stepsBlock).toContain(
            'body: "Browse artists worldwide, search for your city or filter by genre. Find someone whose music you love and who hasn’t played near you yet." }',
        );
        expect(stepsBlock).toContain(
            'body: "Pledge what you’d pay to see them in your city. When enough of you pledge, a show can start to take shape." }',
        );
        expect(stepsBlock).toContain('title: "Help make it happen"');
        expect(stepsBlock).toContain(
            'body: "Attend the show, buy the record, spread the word. Meet new people, make new friends, and share an intimate, magical evening that couldn’t happen any other way." }',
        );
    });

    test("the old Player block under the steps is gone", () => {
        expect(page).not.toContain("playerBlock");
        expect(page).not.toContain("Coming soon: The Peerify Player");
    });
});

describe("For Artists and Trust (landing-cards round 2)", () => {
    test("For Artists has the three approved bullets", () => {
        const roles = page.slice(page.indexOf("For Artists</p>"), page.indexOf("For Fans</p>"));
        const bullets = [...roles.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]);
        expect(bullets).toEqual([
            "Keep at least 90% when sales open, planned for 2027",
            "See where fans want you to play",
            "Build a Crew and message them directly",
        ]);
    });

    test("Non-profit and Open by design have the approved text", () => {
        expect(page).toContain(
            "<span>Peerify is run by the Social Systems Lab, which is owned by the non-profit Social Systems Foundation. Any surplus goes to artists and the community.</span>",
        );
        expect(page).toContain(
            "<span>Your music and your data stay yours. No extractive terms, and no algorithm between you and your fans.</span>",
        );
        for (const old of [
            "No lock-in",
            "Earn 90%",
            "pledge tours into existence",
            "Fan-club tools",
            "touring status",
            "tour pledge",
        ]) {
            expect({ old, onPage: page.includes(old) }).toEqual({ old, onPage: false });
        }
    });
});

describe("/hosts (landing-cards round 2)", () => {
    const hosts = fs.readFileSync(path.join(process.cwd(), "src/components/pages/peerify-hosts-page.tsx"), "utf8");

    test("home spaces, step 2 and step 5 have the approved text", () => {
        expect(hosts).toContain(
            'text: "are living rooms, gardens, garages and shared co-op spaces. For home hosts: pin a public meeting spot nearby instead of your address, and share the address only with the guests you confirm. The event page shows who is hosting.",',
        );
        expect(hosts).toContain('text: "We introduce you to artists who want to play near you.",');
        expect(hosts).toContain(
            'text: "Afterwards, guests review the artists and can send the host private feedback, which builds trust for the next show.",',
        );
        for (const old of ["never shown publicly", "who are touring", "everyone reviews everyone"]) {
            expect({ old, onPage: hosts.includes(old) }).toEqual({ old, onPage: false });
        }
    });
});

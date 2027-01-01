// Peerify questions and answers: the one copy of the text, used by /faq (all of it) and the landing
// page (six of them). Tim's approved wording, word for word: change it only with a new approved text,
// and update the fixture `__fixtures__/peerify-faq.md` with it (faq.test.ts compares the two).
// Answers are one paragraph, or paragraphs split by a blank line ("\n\n"). The only other markup is a
// link, `[text](href)` (as in `[hello@peerify.net](mailto:hello@peerify.net)`, `[…](/music-rights)` or
// `[get in touch](/#get-in-touch)`, which opens the landing page's Get in touch form), drawn by
// components/pages/faq-answer.tsx.
// The ids are the anchors on /faq (/faq#what-is-peerify). Keep them when a question's wording changes.

export type FaqItem = { id: string; question: string; answer: string };
export type FaqGroup = { id: string; title: string; items: FaqItem[] };

export const FAQ_GROUPS: FaqGroup[] = [
    {
        id: "the-basics",
        title: "The basics",
        items: [
            {
                id: "what-is-peerify",
                question: "What is Peerify?",
                answer: "Peerify is a place to discover independent artists and help bring them to your town. You explore a map, listen to songs, and join other fans in making small, intimate shows happen.",
            },
            {
                id: "is-it-a-streaming-service",
                question: "Is it a streaming service?",
                answer: "No. You can listen to songs on Peerify, but they are there to help you find artists worth seeing live. It works alongside whatever you already use for streaming.",
            },
            {
                id: "what-does-it-cost",
                question: "What does it cost?",
                answer: "Joining is free, for fans and artists, and it always will be. Later, you can choose a paid membership with extra features and no ads.",
            },
            {
                id: "for-humans-only",
                question: "What does “for humans only” mean?",
                answer: "Real people making real music. AI-generated music and synthetic artists are not allowed on Peerify.",
            },
            {
                id: "who-can-join",
                question: "Who can join?",
                answer: "Anyone aged 16 or over. A parent can sign up for a younger musician and manage the account.",
            },
            {
                id: "how-can-i-help",
                question: "How can I help?",
                answer: "Pledge to the artists you want to see, and offer what you can: a bed, a meal, a lift or a room for a show. You can also join an artist’s Crew and help make their tour happen.\n\nPeerify needs help too. We’re small, and we can only grow with people who want this to exist. Tell your friends and your favourite artists, or [get in touch](/#get-in-touch) and tell us what you’d like to do.",
            },
        ],
    },
    {
        id: "for-fans-and-hosts",
        title: "For fans and hosts",
        items: [
            {
                id: "what-happens-when-i-pledge",
                question: "What happens when I pledge?",
                answer: "You tell an artist what you would pay to see them play in your town. A pledge is a signal of interest, not a payment, so we don’t ask for card details. Once the pledges cover the artist’s fee and travel, it’s time to plan the show.",
            },
            {
                id: "not-enough-pledges",
                question: "What if there aren’t enough pledges?",
                answer: "Then the show isn’t planned yet, and you haven’t paid anything. Inviting friends who would come too is the best way to help.",
            },
            {
                id: "what-is-a-crew",
                question: "What is a Crew?",
                answer: "A Crew is a group of fans who help an artist make shows happen. You might offer a bed, a meal or a lift, or help with promotion, sound or the door. You apply to join, and the artist approves new members.",
            },
            {
                id: "do-crew-members-get-paid",
                question: "Do Crew members get paid?",
                answer: "No. Beds, meals, lifts and other help are always given free, so the artist keeps more of what they earn.",
            },
            {
                id: "how-do-i-buy-a-ticket",
                question: "How do I buy a ticket?",
                answer: "For now, tickets are arranged directly with the person hosting the show. The event page or the host will tell you how to pay. Buying tickets on Peerify is planned for 2027.",
            },
            {
                id: "can-i-host-a-show-at-home",
                question: "Can I host a show at home?",
                answer: "Yes. All you need is a room where people can sit and listen. You agree the date, the number of guests and the ticket price with the artist. Cafés, shops and community spaces can host too.",
            },
            {
                id: "privacy-and-safety",
                question: "How do you protect my privacy and safety?",
                answer: "You decide what you share. If you host at home, your address doesn’t need to be on Peerify: pin a public meeting spot nearby instead. You choose which guests to confirm, and only they get your note with the address. Personal profiles are never shown on the map.",
            },
            {
                id: "who-is-responsible-for-a-show",
                question: "Who is responsible for a show?",
                answer: "The host runs the event, together with the artist. Peerify helps people find each other, but doesn’t organise or insure shows, so check what your home or venue insurance covers.",
            },
        ],
    },
    {
        id: "for-artists",
        title: "For artists",
        items: [
            {
                id: "do-i-need-an-album",
                question: "Do I need an album?",
                answer: "No. A few recordings of you playing your own songs are enough, at home or in front of an audience. That’s all people need to decide if they want to see you live.",
            },
            {
                id: "do-i-keep-the-rights",
                question: "Do I keep the rights to my music?",
                answer: "Yes. Peerify [makes no claim on the music you upload](/music-rights). Please upload only songs you have the right to share.",
            },
            {
                id: "do-i-have-to-leave-spotify",
                question: "Do I have to leave Spotify?",
                answer: "No. Peerify works alongside your streaming and social media.",
            },
            {
                id: "do-i-need-thousands-of-fans",
                question: "Do I need thousands of fans?",
                answer: "No. A small show needs one room and enough people who want to be there. A few committed fans in a town can be the start of a tour.",
            },
            {
                id: "how-much-do-i-keep",
                question: "How much do I keep?",
                answer: "Today, Peerify takes no commission at all. Later, you will keep at least 90%, before payment fees. When sales open on Peerify, planned for 2027, we will take 10% on music, tickets and fan clubs. We will take nothing on tips, vinyl or merch.",
            },
            {
                id: "first-100-artists",
                question: "What does the first 100 artists offer include?",
                answer: "The first 100 artists get every membership perk, now and in future, free for life. We can also set up your profile for you: write to [hello@peerify.net](mailto:hello@peerify.net).",
            },
        ],
    },
    {
        id: "who-runs-peerify",
        title: "Who runs Peerify, and where the money goes",
        items: [
            {
                id: "who-is-behind-it",
                question: "Who is behind it?",
                answer: "Peerify is run by the Social Systems Lab, which is owned by the non-profit Social Systems Foundation. As there is no pressure from external investors expecting dividends, any profit Peerify generates can be returned to the artists and the community.",
            },
            {
                id: "how-is-peerify-funded",
                question: "If joining is free, how is Peerify funded?",
                answer: "Through partner businesses that share our values, optional memberships and, once sales open, the 10% commission. People without a paid membership may see a moderate amount of advertising.",
            },
            {
                id: "what-happens-to-any-surplus",
                question: "What happens to any surplus?",
                answer: "Half goes to artists and half to community projects chosen by Peerify members. Peerify is still young, so there is no surplus to share yet.",
            },
            {
                id: "my-question-isnt-here",
                question: "My question isn’t here. Who can I ask?",
                answer: "Write to us at [hello@peerify.net](mailto:hello@peerify.net).",
            },
        ],
    },
];

// The landing page shows these six, in this order, closed by default. question overrides the wording
// there only (/faq keeps the original).
export const LANDING_FAQ: { id: string; question?: string }[] = [
    { id: "what-is-peerify" },
    { id: "how-is-peerify-funded" },
    { id: "what-happens-when-i-pledge" },
    { id: "privacy-and-safety" },
    { id: "how-much-do-i-keep", question: "I’m an artist. How much do I keep?" },
    { id: "how-can-i-help" },
];

export const FAQ_ITEMS: FaqItem[] = FAQ_GROUPS.flatMap((group) => group.items);

export function getLandingFaq(): FaqItem[] {
    return LANDING_FAQ.map(({ id, question }) => {
        const item = FAQ_ITEMS.find((entry) => entry.id === id);
        if (!item) throw new Error(`Landing FAQ: no question with id ${id}`);
        return question ? { ...item, question } : item;
    });
}

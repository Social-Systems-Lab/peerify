export const appConfig = {
    name: "Peerify",
    legalName: "Peerify",
    tagline: "The Next Stage of Music",
    description: "A community-powered platform for discovering, supporting and hosting real musicians.",
    // The site's own address, for share links and link previews. NEXT_PUBLIC_APP_URL is set in each
    // server's env file (staging: https://staging.peerify.one, prod: https://peerify.one) and is built
    // into the pages at build time. Without it, links point to localhost: never to another site, so
    // staging can't link to prod, and never to an address someone else may own.
    publicUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",

    brand: {
        mode: "peerify",
        logoAlt: "Peerify",
        icon: "/peerify/favicon.ico",
    },

    stats: {
        artists: 0,
        fans: 0,
        venues: 0,
    },

    features: {
        genericCircles: false,
        musicProfiles: true,
        artists: true,
        fans: true,
        hosts: true,
        events: true,
        mapDiscovery: true,
        donations: false,
        memberships: false,
    },
} as const;

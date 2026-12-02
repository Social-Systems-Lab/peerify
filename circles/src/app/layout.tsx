// layout.tsx - global app layout with the main navigation bar
import { ReactScan } from "../components/utils/react-scan";
import "@app/fonts.css";
import "@app/globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Provider } from "jotai";
import { Authenticator } from "@/components/auth/authenticator";
import { ConfirmEmailBanner } from "@/components/auth/confirm-email-banner";
import GlobalNav from "@/components/layout/global-nav";
import { ProfileMenu } from "@/components/layout/profile-menu";
import "mapbox-gl/dist/mapbox-gl.css";
import ImageGallery from "@/components/layout/image-gallery";
import Onboarding from "@/components/onboarding/onboarding";
import Script from "next/script";
import { UnreadCountCalculator } from "@/components/modules/chat/unread-count-calculator";
import { BackgroundMessagePoller } from "@/components/modules/chat/background-message-poller";
import { getServerSettings } from "@/lib/data/server-settings";
import { SidePanel } from "@/components/layout/side-panel";
import { Metadata, Viewport } from "next";
import { MapboxInitializer } from "@/components/map/map-initializer";
import { FeedPostDialog } from "@/components/global-create/feed-post-dialog"; // Import FeedPostDialog
import { appConfig } from "@/config/app";

// Disable caching for this layout to prevent the "hard refresh bug"
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;
const enableReactScan = false;

// viewport-fit=cover lets env(safe-area-inset-*) report the real insets on iPhone, which the mobile
// bottom nav (global-nav.tsx) uses for its bottom padding.
export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
};

// Self-hosted (see fonts.css). The Latin subsets are preloaded, as next/font did.
const PRELOADED_FONTS = [
    "/fonts/v1/wix-madefor-display/latin.woff2",
    "/fonts/v1/libre-franklin/latin.woff2",
    "/fonts/v1/yeseva-one/latin.woff2",
];

type RootLayoutProps = {
    children: React.ReactNode;
};

const RootLayout = async ({ children }: RootLayoutProps) => {
    let serverConfig = await getServerSettings();

    return (
        <html lang="en">
            <head>
                <meta name="app-version" content={process.env.version} />
                {PRELOADED_FONTS.map((href) => (
                    <link key={href} rel="preload" href={href} as="font" type="font/woff2" crossOrigin="anonymous" />
                ))}
            </head>
            <body suppressHydrationWarning>
                <Provider>
                    {process.env.NODE_ENV === "development" && enableReactScan && <ReactScan />}
                    <main>
                        <div className="relative flex min-h-app w-full flex-col overflow-hidden md:flex-row">
                            <GlobalNav />
                            <SidePanel />
                            <div className="relative min-h-app w-full overflow-x-hidden">
                                <ConfirmEmailBanner />
                                {children}
                            </div>
                        </div>
                        {/* z-[10000]: must stay above the Peerify landing page's fixed z-9999 overlay
                            (peerify-landing-page.css .peerify-home) so the account menu still floats
                            over the marketing homepage for a logged-in user — the landing page's own
                            overlay is left untouched so it still covers GlobalNav/SidePanel as intended. */}
                        {/* 1rem below the top safe area: with viewport-fit=cover (see viewport above),
                            a home-screen install would otherwise put it under the iPhone status bar. */}
                        <div
                            className="fixed right-6 z-[10000]"
                            style={{ top: "calc(env(safe-area-inset-top, 0px) + 1rem)" }}
                        >
                            <ProfileMenu />
                        </div>
                        <Toaster />
                        <Authenticator />
                        <ImageGallery />
                        <Onboarding />
                        <UnreadCountCalculator />
                        <BackgroundMessagePoller />
                        <MapboxInitializer mapboxKey={serverConfig.mapboxKey} />
                        <FeedPostDialog />
                    </main>
                    <Script id="version-check">
                        {`
                        (function() {
                            try {
                                const currentVersion = "${process.env.version}";
                                const storedVersion = localStorage.getItem('app_version');

                                if (storedVersion && storedVersion !== currentVersion) {
                                    localStorage.setItem('app_version', currentVersion);

                                    if (performance.navigation && performance.navigation.type !== 1) {
                                        window.location.reload(true);
                                    }
                                } else if (!storedVersion) {
                                    localStorage.setItem('app_version', currentVersion);
                                }
                            } catch (e) {
                                console.error('Version check error:', e);
                            }
                        })();
                        `}
                    </Script>
                </Provider>
            </body>
        </html>
    );
};

export async function generateMetadata(): Promise<Metadata> {
    return {
        title: {
            default: `${appConfig.name} — ${appConfig.tagline}`,
            template: `%s | ${appConfig.name}`,
        },
        description: appConfig.description,
        icons: {
            icon: [
                { url: "/peerify/favicon.ico", sizes: "any" },
                { url: "/peerify/favicon.png", type: "image/png" },
            ],
            shortcut: "/peerify/favicon.ico",
            apple: "/peerify/favicon.png",
        },
        openGraph: {
            title: `${appConfig.name} — ${appConfig.tagline}`,
            description: appConfig.description,
            url: appConfig.publicUrl,
            siteName: appConfig.name,
            type: "website",
        },
    };
}

export default RootLayout;

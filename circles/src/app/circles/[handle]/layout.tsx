import type { Metadata } from "next";
import {
    getCircleByHandle,
    getDefaultCircle,
    getCircleIdentityById,
    isCirclePublished,
    hasAutoProvisionedArtistCircle,
    isPilotArtistCircleReadyToPublish,
    resolveViewerIsAdmin,
} from "@/lib/data/circle";
import { getDraftPublishMissing } from "@/lib/data/draft-publish-checklist";
import { redirect } from "next/navigation";
import HomeCover from "@/components/modules/home/home-cover";
import HomeContent from "@/components/modules/home/home-content";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { features } from "@/lib/data/constants";
import { CircleTabs } from "@/components/layout/circle-tabs";
import { getHumanityVerificationSummary } from "@/lib/data/proof-of-humanity";
import { appConfig } from "@/config/app";
import { getPeerifyMetadata, requiresArtistPublishBar } from "@/lib/peerify/artist-profile";
import { showsCrewDashboardButton } from "@/lib/peerify/crew-visibility";
import { getPendingCrewApplicationCountForViewer } from "@/lib/data/crew-review";
import { PilotChromeScope } from "@/components/layout/pilot-chrome-scope";
import { toPublicCircle } from "@/lib/utils/public-circle";
import { canViewUnpublishedCircle } from "@/lib/data/member";
import { showsParentCircleBadge } from "@/lib/peerify/parent-circle-badge";
import { isPersonalProfile, toLimitedPersonalProfile } from "@/lib/peerify/personal-profile-access";
import { canViewFullPersonalProfile } from "@/lib/data/personal-profile-access";
import { PersonalProfilePlaceholder } from "@/components/modules/home/personal-profile-placeholder";
import { getArtistProfilePreview } from "@/lib/peerify/profile-preview";

type Props = { params: Promise<{ handle: string }>; children: React.ReactNode };

export default async function RootLayout(props: Props) {
    const params = await props.params;

    const { children } = props;

    if (process.env.IS_BUILD === "true") {
        return null;
    }

    let circle = await getCircleByHandle(params.handle);
    if (!circle) {
        // redirect to not-found
        redirect("/not-found");
    }

    let authorizedToEdit = false;
    let userDid = await getAuthenticatedUserDid();
    authorizedToEdit = await isAuthorized(userDid, circle._id ?? "", features.settings.edit_about);
    // Same rule as /api/access (creator, admins, moderators). authorizedToEdit is deliberately not part
    // of it: it only decides what the page shows (viewerCanManage below), not whether it loads.
    const canViewCircle = isCirclePublished(circle) || (await canViewUnpublishedCircle(circle, userDid));
    if (!canViewCircle) {
        redirect("/not-found");
    }
    // A personal profile's limited version (name, handle, picture) replaces the whole page, tabs
    // and child route included, for everyone but the owner, superadmins and accepted connections
    // (Tim, 2026-11-22). /api/access keeps the others off every tab but home, and the home page
    // renders nothing for them.
    if (!(await canViewFullPersonalProfile(circle, userDid))) {
        return (
            <PersonalProfilePlaceholder
                profile={toLimitedPersonalProfile(circle)}
                signedIn={!!userDid}
                connectDid={userDid && circle.did ? circle.did : undefined}
            />
        );
    }
    // Identity only: HomeContent just links to the parent (circleType/handle/name), and this is
    // sent to every visitor of a sub-circle page. Only when the page shows the "Child of" badge: a
    // venue run from a personal account must not name it (showsParentCircleBadge).
    const parentCircle =
        circle.parentCircleId && showsParentCircleBadge(circle)
            ? await getCircleIdentityById(circle.parentCircleId)
            : undefined;
    const proofOfHumanitySummary =
        circle.circleType === "user" && circle.did
            ? await getHumanityVerificationSummary(circle.did, userDid)
            : null;
    // Everything below still reads the full `circle`; only what's serialised to the client
    // components is shaped (see toPublicCircle for why this is post-fetch).
    const publicCircle = toPublicCircle(circle, {
        viewerDid: userDid,
        viewerIsPlatformAdmin: await resolveViewerIsAdmin(userDid),
        viewerCanManage: authorizedToEdit,
    });
    const plainCircle = JSON.parse(JSON.stringify(publicCircle));
    const plainParentCircle = parentCircle ? JSON.parse(JSON.stringify(parentCircle)) : undefined;
    const plainProofOfHumanitySummary = proofOfHumanitySummary ? JSON.parse(JSON.stringify(proofOfHumanitySummary)) : null;

    // Artist-path pilot signups now land directly on their new artist circle's home page
    // (see verifyEmailAction in src/app/(auth)/verify-email/actions.ts), so the welcome
    // dialog's own-profile branching needs to recognize that circle too, not just the
    // viewer's personal ("user"-type) circle.
    const isOwnAutoProvisionedArtistCircle =
        circle.circleType !== "user" &&
        Boolean(userDid) &&
        circle.createdBy === userDid &&
        getPeerifyMetadata(circle).autoProvisionedFromSignup === true;
    const viewerHasAutoProvisionedArtistCircle =
        circle.circleType === "user" && userDid && circle.did === userDid
            ? await hasAutoProvisionedArtistCircle(userDid)
            : false;

    // Gates the manual "Publish profile" button in HomeContent's draft banner — a pilot-
    // signup-provisioned artist circle must meet isPilotArtistCircleReadyToPublish's
    // completion bar (picture, About text, map location, creator's Community Guidelines
    // signature) before it can be published. Manually-created (CircleWizard) managed
    // identities were never gated here and stay that way.
    // Since 2026-11-29 Create → Artist profiles too (requiresArtistPublishBar), as the server checks.
    const isDraftAutoProvisionedArtistCircle =
        circle.circleType !== "user" &&
        (circle.publishStatus ?? "published") === "draft" &&
        requiresArtistPublishBar(circle);
    const pilotArtistCirclePublishReady = isDraftAutoProvisionedArtistCircle
        ? await isPilotArtistCircleReadyToPublish(circle)
        : true;
    // The Draft banner's list (F24): only worked out where HomeContent shows that banner to an editor.
    const draftPublishMissing =
        authorizedToEdit && circle.circleType !== "user" && (circle.publishStatus ?? "published") === "draft"
            ? await getDraftPublishMissing(circle, userDid)
            : [];

    // Badge on the Crew Dashboard button: only looked up when that button shows (the same
    // showsCrewDashboardButton as HomeContent), and 0 unless the viewer manages applications.
    const pendingCrewApplicationCount = showsCrewDashboardButton(circle, authorizedToEdit)
        ? await getPendingCrewApplicationCountForViewer(userDid, circle._id)
        : 0;

    const pageContent = (
        <>
            <>
                <HomeCover circle={plainCircle} authorizedToEdit={authorizedToEdit} />
                <HomeContent
                    circle={plainCircle}
                    authorizedToEdit={authorizedToEdit}
                    viewerDid={userDid}
                    parentCircle={plainParentCircle}
                    proofOfHumanitySummary={plainProofOfHumanitySummary}
                    isOwnAutoProvisionedArtistCircle={isOwnAutoProvisionedArtistCircle}
                    hasAutoProvisionedArtistCircle={viewerHasAutoProvisionedArtistCircle}
                    pilotArtistCirclePublishReady={pilotArtistCirclePublishReady}
                    draftPublishMissing={draftPublishMissing}
                    pendingCrewApplicationCount={pendingCrewApplicationCount}
                />
            </>
            <CircleTabs circle={plainCircle} />

            {children}
        </>
    );

    // PilotChromeScope decides internally, per-pathname, which (if any) pilot rules apply
    // — see pilot-chrome-scope.tsx. Wrapping unconditionally here means every circle's
    // page gets exactly what it should: nothing extra for most, the heading-weight scope
    // on any circle's /home tab, and the original narrow badge/tab-accent scope only for
    // tim-admin's own profile.
    return <PilotChromeScope>{pageContent}</PilotChromeScope>;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const params = await props.params;
    let handle = params.handle;

    // get circle from database
    let circle = await getCircleByHandle(handle);
    if (!circle) {
        circle = await getDefaultCircle();
    }

    const icons: Metadata["icons"] = {
        icon: [
            { url: "/peerify/favicon.ico", sizes: "any" },
            { url: "/peerify/favicon.png", type: "image/png" },
        ],
        shortcut: "/peerify/favicon.ico",
        apple: "/peerify/favicon.png",
    };

    // A draft (or pending) circle's page is "not found" for most visitors, so its link preview and
    // tab title must not give away its name or description either.
    if (!isCirclePublished(circle)) {
        return { title: appConfig.name, icons, robots: { index: false, follow: false } };
    }

    const title = circle.name;
    // Personal profiles: the name only, and never indexed (Tim, 2026-11-22). Link previews and
    // search engines fetch signed out, so they must not get more than the limited version.
    if (isPersonalProfile(circle)) {
        return {
            title,
            icons,
            openGraph: { title, siteName: appConfig.name, type: "profile" },
            robots: { index: false, follow: false },
        };
    }
    const description = circle.description ?? circle.mission;

    // A published artist profile (Tim, 2026-12-19, the same way as Share a song): link previews
    // (og:/twitter: tags, read by WhatsApp and the like) get the name, profile picture and "Listen on
    // Peerify" (getArtistProfilePreview). The page's own description (search engines) stays the
    // artist's. Venues and other circles: as before.
    const artistPreview = getArtistProfilePreview(circle);
    if (artistPreview) {
        const { title: previewTitle, description: previewDescription, url, images } = artistPreview;
        return {
            title,
            description,
            icons,
            openGraph: {
                title: previewTitle,
                description: previewDescription,
                url,
                siteName: appConfig.name,
                type: "profile",
                images,
            },
            twitter: { card: "summary", title: previewTitle, description: previewDescription, images },
        };
    }

    return {
        title,
        description,
        icons,
        openGraph: {
            title,
            description: description ?? appConfig.description,
            siteName: appConfig.name,
            type: "profile",
        },
    };
}

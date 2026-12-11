import React from "react";
import { notFound } from "next/navigation";
import { getCircleByHandle, resolveViewerIsAdmin } from "@/lib/data/circle";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import AboutPage from "@/components/modules/home/AboutPage";
import type { VerifiedContributionItem } from "@/components/modules/home/VerifiedContributionsPanel";
import { VERIFIED_CONTRIBUTIONS_PANEL_ENABLED } from "@/components/modules/home/verified-contributions-config";
import { getTasksByCircleId, getVerifiedTasksForUser } from "@/lib/data/task";
import { features } from "@/lib/data/constants";
import { getShiftEndAt, getShiftSignupBlock, getShiftStartAt, isShiftTask } from "@/components/modules/tasks/shift-task-utils";
import type { Circle, EventDisplay, TaskDisplay, TaskPermissions } from "@/models/models";
import type { FundingAskDisplay } from "@/models/models";
import { getFundingCirclePermissions, isFundingEnabledForCircle, listFundingAsksByCircleId } from "@/lib/data/funding";
import { getMember } from "@/lib/data/member";
import { getTeamCard } from "@/lib/data/team-card";
import { getReviewHighlights } from "@/lib/data/review";
import { teamCardRoleOf, type TeamCardData, type TeamCardRole } from "@/lib/peerify/team-card";
import { getHumanityVerificationSummary } from "@/lib/data/proof-of-humanity";
import { isPeerifyArtistIdentity, isPeerifyManagedIdentity, isPeerifyVenueIdentity } from "@/lib/peerify/artist-profile";
import { getEventsByCircleId, getPublicEventsByCircleId, shapeEventsForViewer } from "@/lib/data/event";
import { getTracksByCircleId } from "@/lib/data/track";
import { getTrackFavoriteState } from "@/lib/data/track-favorites";
import { signAudioToken } from "@/lib/audio/audio-token";
import { toPublicCircle } from "@/lib/utils/public-circle";
import { canViewFullPersonalProfile } from "@/lib/data/personal-profile-access";

// TODO: Add error handling and loading states more robustly

type PageProps = {
    params: Promise<{ handle: string }>;
};

export default async function CircleHomePage(props: PageProps) {
    const { handle } = await props.params;
    const viewerDid = await getAuthenticatedUserDid();

    // Fetch circle data
    const circle = await getCircleByHandle(handle);
    if (!circle) {
        notFound();
    }
    // The layout shows the limited version instead; render (and load) nothing, so none of this
    // page's data reaches the payload (Tim, 2026-11-22).
    if (!(await canViewFullPersonalProfile(circle, viewerDid))) {
        return null;
    }
    const isPeerifyArtistProfile = isPeerifyArtistIdentity(circle);

    let verifiedContributions: VerifiedContributionItem[] = [];
    let verifiedContributionPublicCount = 0;
    let fundingPreviewAsks: FundingAskDisplay[] = [];
    let fundingPanelVisibility: "visible" | "sign_in" | "members_only" = viewerDid ? "members_only" : "sign_in";
    let upcomingShiftTasks: TaskDisplay[] = [];
    let venueUpcomingEvents: EventDisplay[] = [];
    let upcomingShiftsVisibility: "visible" | "sign_in" | "members_only" = viewerDid ? "members_only" : "sign_in";
    // Mirrors fundingPanelVisibility/upcomingShiftsVisibility's shape so a future pass can wire
    // this to a real per-circle rule (see the profile-access scoping session) without
    // restructuring this page again. Hardcoded to "visible" for every viewer for now — not
    // derived from viewerDid like the other two — because that's what actually matches today's
    // behavior: TourTeamOfferingsCard already renders offerings unconditionally for any visitor,
    // and SAFE_CIRCLE_PROJECTION already ships tourTeamOfferings[].photos/detail to anyone
    // regardless of session. Adding this flag must not itself narrow any existing circle's offer
    // visibility, so it stays "visible" until real qualification logic exists to set it otherwise.
    let offersPanelVisibility: "visible" | "sign_in" | "members_only" = "visible";
    let canCreateFundingAsk = false;
    let canCreateVenueEvent = false;
    const proofOfHumanitySummary =
        circle.circleType === "user" && circle.did && !isPeerifyArtistProfile
            ? await getHumanityVerificationSummary(circle.did, viewerDid)
            : null;
    const showFundingPanel = isFundingEnabledForCircle(circle);
    const showUpcomingShiftsPanel =
        circle.circleType !== "user" && (circle.enabledModules?.includes("shifts") ?? false);
    const isPeerifyVenueProfile = isPeerifyVenueIdentity(circle);
    // The Team card (2026-11-07): opted-in admins and moderators and the admins' note, for every
    // circle but personal profiles. It replaces the old Admins card, which listed up to 6 admins of
    // "other" circles unless the circle switched "Show admins publicly" off (P1). The viewer's own role decides whether they get its controls.
    let teamCard: TeamCardData | null = null;
    let viewerTeamRole: TeamCardRole | null = null;
    let viewerOnTeamCard = false;
    if (circle.circleType !== "user" && circle._id) {
        teamCard = await getTeamCard(String(circle._id));
        const viewerMember = viewerDid ? await getMember(viewerDid, String(circle._id)) : null;
        viewerTeamRole = teamCardRoleOf(viewerMember?.userGroups);
        viewerOnTeamCard = !!viewerTeamRole && viewerMember?.teamCardVisible === true;
    }

    // Reviews highlights (reviews, step 9): artists only, when the Reviews module is on.
    const reviewHighlights = isPeerifyArtistProfile ? await getReviewHighlights(circle, viewerDid) : [];

    // Same condition as AboutPage's shouldShowVerifiedContributions — while the panel is hidden,
    // don't load (or send to the client) any contribution data at all.
    if (VERIFIED_CONTRIBUTIONS_PANEL_ENABLED && circle.circleType === "user" && circle.did && !isPeerifyArtistProfile) {
        const { totalPublicCount, visibleTasks } = await getVerifiedTasksForUser(circle.did, viewerDid);
        const permissionsByCircleId = new Map<string, TaskPermissions>();
        verifiedContributionPublicCount = totalPublicCount;

        verifiedContributions = (
            await Promise.all(
                visibleTasks.map(async (task) => {
                    if (!task.circle?._id) {
                        return null;
                    }

                    let permissions = permissionsByCircleId.get(task.circle._id);
                    if (!permissions) {
                        permissions = {
                            canModerate: await isAuthorized(viewerDid, task.circle._id, features.tasks.moderate),
                            canReview: await isAuthorized(viewerDid, task.circle._id, features.tasks.review),
                            canAssign: await isAuthorized(viewerDid, task.circle._id, features.tasks.assign),
                            canResolve: await isAuthorized(viewerDid, task.circle._id, features.tasks.resolve),
                            canComment: await isAuthorized(viewerDid, task.circle._id, features.tasks.comment),
                        };
                        permissionsByCircleId.set(task.circle._id, permissions);
                    }

                    return {
                        task,
                        circle: task.circle,
                        permissions,
                    };
                }),
            )
        ).filter((item): item is VerifiedContributionItem => item !== null);
    }

    if (showFundingPanel && viewerDid) {
        const fundingPermissions = await getFundingCirclePermissions(circle, viewerDid);
        canCreateFundingAsk = fundingPermissions.canCreate;
        fundingPanelVisibility = fundingPermissions.canView ? "visible" : "members_only";

        if (fundingPermissions.canView) {
            fundingPreviewAsks = await listFundingAsksByCircleId(circle, {
                viewerDid,
                limit: 3,
            });
        }
    }

    if (showUpcomingShiftsPanel && circle._id && viewerDid) {
        const canViewShifts = await isAuthorized(viewerDid, circle._id as string, features.tasks.view);
        upcomingShiftsVisibility = canViewShifts ? "visible" : viewerDid ? "members_only" : "sign_in";

        if (canViewShifts) {
            const now = new Date();
            const tasks = await getTasksByCircleId(circle._id as string, viewerDid);
            upcomingShiftTasks = tasks
                .filter((task) => {
                    if (!isShiftTask(task)) {
                        return false;
                    }

                    if (task.stage === "review" || task.stage === "resolved") {
                        return false;
                    }

                    if (!task.slots || task.slots < 1) {
                        return false;
                    }

                    // Crew round 2: hidden once all places are confirmed (pending sign-ups may exceed
                    // places), or at the F5 ceiling.
                    if (getShiftSignupBlock(task) !== null) {
                        return false;
                    }

                    const startAt = getShiftStartAt(task);
                    const endAt = getShiftEndAt(task);
                    if (!startAt) {
                        return false;
                    }

                    return endAt ? endAt >= now : startAt >= now;
                })
                .sort((left, right) => {
                    const leftStart = getShiftStartAt(left)?.getTime() ?? Number.MAX_SAFE_INTEGER;
                    const rightStart = getShiftStartAt(right)?.getTime() ?? Number.MAX_SAFE_INTEGER;
                    return leftStart - rightStart;
                })
                .slice(0, 3);
        }
    }

    if (isPeerifyVenueProfile && circle._id) {
        canCreateVenueEvent = viewerDid
            ? await isAuthorized(viewerDid, circle._id as string, features.events.create)
            : false;

        const now = new Date();
        const nextYear = new Date(now);
        nextYear.setFullYear(now.getFullYear() + 1);
        const eventRange = { from: now, to: nextYear };

        if (!viewerDid) {
            venueUpcomingEvents = (await getPublicEventsByCircleId(circle._id as string, eventRange)).slice(0, 3);
        } else {
            const canViewEvents = await isAuthorized(viewerDid, circle._id as string, features.events.view);
            if (canViewEvents) {
                // Shaped for the viewer: getEventsByCircleId returns events unshaped (leak round 3).
                venueUpcomingEvents = (
                    await shapeEventsForViewer(
                        await getEventsByCircleId(circle._id as string, viewerDid, eventRange, true, true),
                        viewerDid,
                    )
                ).slice(0, 3);
            }
        }
    }

    let featuredTracks: {
        id: string;
        title: string;
        durationSec?: number;
        streamUrl: string;
        canFavorite: boolean;
        isFavorite: boolean;
    }[] = [];
    if (isPeerifyArtistProfile && circle._id) {
        const isPublicPeerifyManagedMusic = !viewerDid && isPeerifyManagedIdentity(circle);
        const canViewMusic = isPublicPeerifyManagedMusic
            ? true
            : viewerDid
              ? await isAuthorized(viewerDid, circle._id as string, features.music.view)
              : false;

        if (canViewMusic) {
            // Named featuredTracks below, so make it actually respect Circle.featuredTrackId
            // (previously just the 3 most recent uploads, nothing artist-chosen).
            const tracks = (await getTracksByCircleId(circle._id as string, circle.featuredTrackId)).slice(0, 3);
            // The song star (Playlist, item 73): the viewer's own favourites only, none for the artist's admins.
            const favoriteState = await getTrackFavoriteState(
                viewerDid,
                circle._id as string,
                tracks.map((track) => track._id!.toString()),
            );
            featuredTracks = await Promise.all(
                tracks.map(async (track) => ({
                    id: track._id!.toString(),
                    title: track.title,
                    durationSec: track.durationSec,
                    canFavorite: favoriteState.canFavorite,
                    isFavorite: favoriteState.favoriteIds.includes(track._id!.toString()),
                    streamUrl: `/api/peerify/audio?t=${encodeURIComponent(
                        await signAudioToken({ trackId: track._id!.toString(), previewKey: track.previewKey }),
                    )}`,
                })),
            );
        }
    }

    // tourTeamOfferings' photos/detail only ever reach AboutPage when offersPanelVisibility is
    // "visible" — getCircleByHandle/SAFE_CIRCLE_PROJECTION has no viewer-awareness of its own, so
    // this is the one place that can withhold them from a viewer who doesn't qualify, without
    // touching the page-level access-rules gate that already governs whether this page loads at
    // all (see middleware.ts/api/access — accessRules.home.view defaults to "everyone" and stays
    // that way here). A no-op today since offersPanelVisibility is always "visible" above.
    // Shaped only for AboutPage — everything above still reads the full `circle` server-side
    // (see toPublicCircle for why this is post-fetch). tourTeamOfferings pass through as-is:
    // offers are displayed publicly by design for now.
    const viewerCanManage = await isAuthorized(viewerDid, circle._id ?? "", features.settings.edit_about);
    const publicCircle = toPublicCircle(
        circle,
        {
            viewerDid,
            viewerIsPlatformAdmin: await resolveViewerIsAdmin(viewerDid),
            viewerCanManage,
        },
        { includeTourTeamOfferings: true },
    );
    // The same circle also reaches AboutPage embedded in other props, unshaped: verified
    // contributions' task author/assignee/verifier/participantProfiles (SAFE_CIRCLE_PROJECTION
    // lookups — on a personal profile, often this very circle), and funding asks' `circle`
    // (listFundingAsksByCircleId attaches the circle it was given). Swap in publicCircle there too.
    const shapeIfThisCircle = <T extends { did?: string } | undefined>(embedded: T): T | Circle =>
        embedded && circle.did && embedded.did === circle.did ? publicCircle : embedded;
    const verifiedContributionsForAboutPage = verifiedContributions.map((item) => ({
        ...item,
        task: {
            ...item.task,
            author: shapeIfThisCircle(item.task.author),
            assignee: shapeIfThisCircle(item.task.assignee),
            verifier: shapeIfThisCircle(item.task.verifier),
            participantProfiles: item.task.participantProfiles?.map(shapeIfThisCircle),
        },
    }));
    const fundingPreviewAsksForAboutPage = fundingPreviewAsks.map((ask) =>
        ask.circle ? { ...ask, circle: publicCircle } : ask,
    );
    // Offer photos are for logged-in viewers only (Tim, 2026-10-28): a logged-out visitor gets the
    // offers without photos, old /storage ones included, and sees each type's default picture. New
    // photos are also refused to them by /api/offer-photo itself.
    const circleForAboutPage =
        !viewerDid && publicCircle.tourTeamOfferings?.length
            ? {
                  ...publicCircle,
                  tourTeamOfferings: publicCircle.tourTeamOfferings.map((offering) => ({ ...offering, photos: undefined })),
              }
            : offersPanelVisibility === "visible" || !publicCircle.tourTeamOfferings?.length
            ? publicCircle
            : {
                  ...publicCircle,
                  tourTeamOfferings: publicCircle.tourTeamOfferings.map((offering) => ({
                      ...offering,
                      photos: undefined,
                      detail: undefined,
                  })),
              };

    return (
        <AboutPage
            circle={circleForAboutPage}
            verifiedContributions={verifiedContributionsForAboutPage}
            verifiedContributionPublicCount={verifiedContributionPublicCount}
            fundingPreviewAsks={fundingPreviewAsksForAboutPage}
            fundingPanelVisibility={fundingPanelVisibility}
            upcomingShiftTasks={JSON.parse(JSON.stringify(upcomingShiftTasks))}
            venueUpcomingEvents={JSON.parse(JSON.stringify(venueUpcomingEvents))}
            upcomingShiftsVisibility={upcomingShiftsVisibility}
            canCreateFundingAsk={canCreateFundingAsk}
            canCreateVenueEvent={canCreateVenueEvent}
            showFundingPanel={showFundingPanel}
            showUpcomingShiftsPanel={showUpcomingShiftsPanel}
            teamCard={teamCard}
            viewerTeamRole={viewerTeamRole}
            viewerOnTeamCard={viewerOnTeamCard}
            proofOfHumanitySummary={proofOfHumanitySummary ? JSON.parse(JSON.stringify(proofOfHumanitySummary)) : null}
            featuredTracks={featuredTracks}
            reviewHighlights={reviewHighlights}
        />
    );
}

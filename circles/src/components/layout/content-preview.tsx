"use client";

import React, { useEffect } from "react";
import { LEGACY_OFFERS_NEEDS_SHOWN } from "@/lib/legacy-offers-needs";
import { useAtom } from "jotai";
import { Button } from "@/components/ui/button";
import { contentPreviewAtom, imageGalleryAtom, userAtom } from "@/lib/data/atoms";
import { fadeOutPlayingAudio } from "@/lib/audio/fade";
import { getRegisteredAudioElements } from "@/lib/audio/audio-manager";
import Image from "next/image";
import { FaUsers } from "react-icons/fa6";
import { usePathname, useRouter } from "next/navigation";
import { canSeeFollowersLink } from "@/lib/peerify/follower-list";
import InviteButton from "../modules/home/invite-button";
import FollowButton from "../modules/home/follow-button";
import BookmarkButton from "../modules/home/bookmark-button";
import {
    getPersonalProfilePreviewAction,
    getViewerIsCircleAdminAction,
    type PersonalProfilePreview,
} from "../modules/home/actions";
import { toLimitedPersonalProfile } from "@/lib/peerify/personal-profile-access";
import {
    Circle,
    FileInfo,
    Media,
    MemberDisplay,
    Post,
    PostItemProps,
    WithMetric,
    ProposalDisplay,
    ProposalStage,
    IssueDisplay,
    IssuePermissions,
    TaskDisplay, // Added TaskDisplay
    TaskPermissions, // Added TaskPermissions
    EventDisplay, // Added EventDisplay
    OfferMapPin,
    SpaceMapPin,
} from "@/models/models";
import { PostItem } from "../modules/feeds/post-list";
import Indicators from "../utils/indicators";
import { LOG_LEVEL_TRACE, logLevel } from "@/lib/data/constants";
import { MessageButton } from "../modules/home/message-button";
import { LimitedProfileConnect } from "../modules/home/limited-profile-connect";
import { Badge } from "@/components/ui/badge";
import ImageCarousel from "@/components/ui/image-carousel";
import { DEFAULT_HERO_URLS, getCircleCoverImages, getDefaultHeroUrl } from "@/lib/default-heroes";
import { ProposalItem } from "../modules/proposals/proposal-item";
import IssueDetail from "../modules/issues/issue-detail";
import TaskDetail from "../modules/tasks/task-detail"; // Added TaskDetail import
import EventDetail from "../modules/events/event-detail"; // Added EventDetail import
import CrewOfferMapPreview from "../modules/circles/crew-offer-map-preview";
import SpaceMapPreview from "../modules/circles/space-map-preview";
import { Lock, MapPin, Quote } from "lucide-react";
import { CirclePicture } from "../modules/circles/circle-picture";
import { useIsMobile } from "../utils/use-is-mobile";
import { getInterestLabel } from "@/lib/data/interests";
import { getTourTeamOfferingLabel } from "@/lib/data/tour-team-offerings";
import { sdgs } from "@/lib/data/sdgs";
import { skills } from "@/lib/data/skills";
import SdgList from "../modules/sdgs/SdgList";
import SocialLinks from "../modules/home/social-links";
import { getCircleDefaultPath } from "@/lib/utils/circle-routes";
import { isPeerifyArtistIdentity, PEERIFY_DEFAULT_PROFILE_AVATAR_URL } from "@/lib/peerify/artist-profile";
import { TrackPreviewList } from "../modules/music/track-preview-list";
import PledgeDialog from "../modules/home/pledge-dialog";
import JoinCrewDialog from "../modules/home/join-crew-dialog";
import { isCrewOn } from "@/lib/peerify/crew-visibility";
import { getCrewMembershipStatusAction } from "../modules/crew/actions";

const sdgMap = new Map(sdgs.map((s) => [s.handle, s]));
const skillMap = new Map(skills.map((s) => [s.handle, s]));

export const PostPreview = ({ post, circle, feed, initialComments, initialShowAllComments }: PostItemProps) => {
    return (
        <>
            <PostItem
                post={post}
                circle={circle}
                feed={feed}
                inPreview={true}
                initialComments={initialComments}
                initialShowAllComments={initialShowAllComments}
            />
        </>
    );
};

/** /admin and its pages: where the panel's Open opens a new tab. */
export const isAdminPath = (pathname: string | null | undefined): boolean =>
    !!pathname && (pathname === "/admin" || pathname.startsWith("/admin/"));

type CirclePreviewProps = {
    circle: WithMetric<Circle>;
    circleType: string;
    source?: "map" | "search";
};
export const CirclePreview = ({ circle: openerCircle, circleType }: CirclePreviewProps) => {
    const router = useRouter();
    const pathname = usePathname();
    // Personal profiles (Tim, 2026-11-22): never rendered from the object the opener happened to
    // hold. The server decides (getPersonalProfilePreviewAction, the same rule as the profile
    // page: owner, superadmins, accepted connections) and sends either the full profile or the
    // limited version, name, handle and picture. Until it answers, and for everyone it limits, the
    // panel shows only those three values, rebuilt here so nothing else from the opener renders.
    // The search and map settings play no part, and following doesn't count. Relies on
    // ContentPreview keying CirclePreview by target id to remount when the profile changes.
    const isPersonal = (openerCircle?.circleType ?? circleType) === "user";
    const ownerDid = openerCircle?.did ?? (openerCircle as unknown as { userDid?: string })?.userDid;
    const [personalPreview, setPersonalPreview] = React.useState<PersonalProfilePreview | null>(null);
    useEffect(() => {
        if (!isPersonal || !ownerDid) {
            setPersonalPreview(null);
            return;
        }
        let isCurrent = true;
        getPersonalProfilePreviewAction(ownerDid)
            .then((result) => {
                if (isCurrent) setPersonalPreview(result);
            })
            .catch(() => {
                if (isCurrent) setPersonalPreview({ kind: "not_found" });
            });
        return () => {
            isCurrent = false;
        };
    }, [isPersonal, ownerDid]);
    const suppressed = isPersonal && personalPreview?.kind !== "full" && personalPreview?.kind !== "not_personal";
    const circle = React.useMemo((): WithMetric<Circle> => {
        if (!isPersonal || personalPreview?.kind === "not_personal") return openerCircle;
        if (personalPreview?.kind === "full") {
            return { ...personalPreview.circle, metrics: openerCircle?.metrics } as WithMetric<Circle>;
        }
        const limited =
            personalPreview?.kind === "limited" ? personalPreview.profile : toLimitedPersonalProfile(openerCircle);
        return {
            _id: openerCircle?._id,
            did: ownerDid,
            circleType: "user",
            handle: limited.handle,
            name: limited.name,
            picture: limited.pictureUrl ? { url: limited.pictureUrl } : undefined,
        } as WithMetric<Circle>;
    }, [isPersonal, personalPreview, openerCircle, ownerDid]);
    const memberCount = circle?.members ? (circleType === "user" ? circle.members - 1 : circle.members) : 0;
    const [, setImageGallery] = useAtom(imageGalleryAtom); // Keep for profile picture click
    const [, setContentPreview] = useAtom(contentPreviewAtom);
    const [user] = useAtom(userAtom); // Keep user state here for CirclePreview specific logic if needed
    const isMobile = useIsMobile();
    const [isPledgeDialogOpen, setIsPledgeDialogOpen] = React.useState(false);
    const [isJoinCrewDialogOpen, setIsJoinCrewDialogOpen] = React.useState(false);
    // Deliberately NOT derived from user.memberships — that's the client-side userAtom, populated
    // once per tab/session at login and never refreshed afterward. A Crew approval happens in a
    // different session (the admin's), so an already-open tab has no way to learn about it without
    // either a full page reload or this kind of fresh re-check on mount. See
    // getCrewMembershipStatusAction for the reproduction notes.
    const [crewMembershipStatus, setCrewMembershipStatus] = React.useState<"approved" | "pending" | "none">("none");
    useEffect(() => {
        if (!isPeerifyArtistIdentity(circle) || !user?.did || !circle?._id) {
            return;
        }
        let isCurrent = true;
        getCrewMembershipStatusAction(circle._id ?? "").then((result) => {
            if (isCurrent) setCrewMembershipStatus(result.status);
        });
        return () => {
            isCurrent = false;
        };
    }, [circle, user?.did]);
    // Same admin check the full artist page's Pledge/Join Crew gating uses (see
    // home-content.tsx's authorizedToEdit) — this card is a client component with no such prop,
    // so it fetches it fresh via getViewerIsCircleAdminAction instead.
    const [isViewerCircleAdmin, setIsViewerCircleAdmin] = React.useState(false);
    useEffect(() => {
        if (!isPeerifyArtistIdentity(circle) || !user?.did || !circle?._id) {
            setIsViewerCircleAdmin(false);
            return;
        }
        let isCurrent = true;
        getViewerIsCircleAdminAction(circle._id ?? "").then((result) => {
            if (isCurrent) setIsViewerCircleAdmin(result.isAdmin);
        });
        return () => {
            isCurrent = false;
        };
    }, [circle, user?.did]);
    const closeDelayMs = 400;
    // Shorter than the scroll-away fade (450ms, artist-card.tsx) on purpose — this is a quick
    // "duck out" right before the panel leaves the page, not something the user is meant to sit
    // and listen to. Comfortably under closeDelayMs too, so the audio is already silent well
    // before router.push actually fires — it runs alongside that delay, not in place of it.
    const CLOSE_FADE_DURATION_MS = 250;

    // Shared by the Open/followers-count/View Crew buttons below: fade out whatever's playing,
    // close the panel (its exit animation keeps the DOM — and the fading <audio> — mounted for a
    // bit longer regardless), then navigate once closeDelayMs elapses.
    //
    // Sweeps audio-manager's exclusivity registry rather than this component's own DOM subtree —
    // the currently-playing <audio> isn't guaranteed to live inside this CirclePreview instance.
    // E.g. ArtistCard's compact play button (Discover's collapsed row) is a sibling of the
    // CirclePreview it expands into, not a descendant of it, so a subtree-scoped sweep never
    // finds it. The registry sweep works regardless of which component started playback, since
    // at most one entry is ever playing at a time.
    const closeAndNavigate = (path: string) => {
        fadeOutPlayingAudio(getRegisteredAudioElements(), CLOSE_FADE_DURATION_MS);
        setContentPreview(undefined);
        window.setTimeout(() => {
            router.push(path);
        }, closeDelayMs);
    };

    // Open: from the admin pages (Admin → Circles, Users), the profile opens in a new tab and the
    // admin page and panel stay as they were (Tim, 2026-12-15); everywhere else the panel closes and
    // the page goes to the profile.
    const openProfile = (path: string) => {
        if (isAdminPath(pathname)) {
            window.open(path, "_blank", "noopener,noreferrer");
            return;
        }
        closeAndNavigate(path);
    };

    const viewerIsOwnProfile = !!user?.did && !!circle?.did && user.did === circle.did;

    const openPledgeDialog = () => {
        if (!user?.did) {
            router.push(`/login?redirectTo=${encodeURIComponent(getCircleDefaultPath(circle))}`);
            return;
        }
        setIsPledgeDialogOpen(true);
    };

    const openJoinCrewDialog = () => {
        if (!user?.did) {
            router.push(`/login?redirectTo=${encodeURIComponent(getCircleDefaultPath(circle))}`);
            return;
        }
        setIsJoinCrewDialogOpen(true);
    };

    // Keep handleImageClick for the profile picture
    const handleProfilePicClick = (name: string, image?: FileInfo) => {
        if (!image?.url) return;
        let media: Media = {
            name: name,
            type: "image",
            fileInfo: image,
        };
        setImageGallery({ images: [media], initialIndex: 0 });
    };

    // Private profiles get the personal default hero; otherwise uploaded images, or the default
    // hero for this profile type
    const carouselImages: Media[] = suppressed
        ? [
              {
                  name: "Private Profile Cover",
                  type: "image/png",
                  fileInfo: { url: DEFAULT_HERO_URLS.personal },
              },
          ]
        : getCircleCoverImages(circle);

    // Follow + Bookmark sit beside the 124px avatar, which leaves too little room at phone width
    // (Follow ended up against the avatar on Discover's expanded card), so there they move into the
    // centered column under the name instead.
    const followActionsInFlow = isMobile === true;
    const followActions = (
        <>
            {/* Invite hidden in this quick-preview panel — not relevant to discovery; InviteButton still used elsewhere (e.g. full artist page) */}
            {/* <InviteButton circle={circle as Circle} renderCompact={true} /> */}
            {!suppressed && user && <FollowButton circle={circle as Circle} renderCompact={true} />}
            {!suppressed && user && <BookmarkButton circle={circle as Circle} renderCompact={true} iconOnly={true} />}
        </>
    );

    return (
        <>
            {/* Replace static Image with ImageCarousel */}
            <div className="relative h-[270px] w-full">
                <ImageCarousel
                    images={carouselImages}
                    options={{ loop: carouselImages.length > 1 }}
                    containerClassName="h-full"
                    imageClassName="object-cover"
                    fallbackUrl={getDefaultHeroUrl(circle)}
                />

                {!suppressed && circle?.metrics && (
                    <Indicators metrics={circle.metrics} className="absolute left-2 top-2 z-10" content={circle} /> // Added z-10
                )}
            </div>
            <div className="flex flex-1 flex-col">
                <div className="relative flex justify-center">
                    {!suppressed && (
                        <div className="absolute left-1 top-1 flex w-[100px]">
                            <Button
                                variant="outline"
                                className="m-2 w-full"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    openProfile(getCircleDefaultPath(circle));
                                }}
                            >
                                Open
                            </Button>
                        </div>
                    )}
                    {!followActionsInFlow && (
                        <div className="absolute bottom-[-45px] right-2 flex flex-row gap-1">{followActions}</div>
                    )}

                    <div className="absolute top-[-60px]">
                        <div className="relative h-[124px] w-[124px]">
                            <Image
                                className="rounded-full border-2 border-white bg-white object-cover shadow-lg"
                                src={
                                    suppressed
                                        ? (circle?.picture?.url ?? PEERIFY_DEFAULT_PROFILE_AVATAR_URL)
                                        : (circle?.picture?.url ?? "/images/default-user-picture.png")
                                }
                                alt="Picture"
                                fill
                                onClick={
                                    suppressed
                                        ? undefined
                                        : () => handleProfilePicClick("Profile Picture", circle?.picture) // Use updated handler name
                                }
                            />
                            {suppressed && (
                                <div className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#FE801B] shadow-md">
                                    <Lock className="h-4 w-4 text-white" />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                <div className="mt-[44px] flex flex-col items-center justify-center overflow-y-auto">
                    <div className="header pt-[30px] text-2xl">
                        {suppressed ? (circle.name ?? "This profile is private") : circle.name}
                    </div>
                    {/* Message and Connect (2026-11-24): under the name, not in the cover's corner, where the
                        avatar overlapping the cover covered the button next to Message. */}
                    {!suppressed && user && circleType === "user" && circle._id !== user?._id && (
                        <div data-preview-message-row="" className="mt-2 flex flex-wrap justify-center px-4">
                            <MessageButton circle={circle as Circle} renderCompact={false} />
                        </div>
                    )}
                    {suppressed && (
                        <p className="max-w-[260px] px-4 pt-1 text-center text-sm text-gray-500">
                            {circle.handle ? <span className="block">@{circle.handle}</span> : null}
                            This profile is only visible to their connections.
                        </p>
                    )}
                    {/* Connect on the limited version (2026-11-24): signed in, not your own profile. It
                        loads only the viewer's own request status and renders nothing until then, so
                        a connection waiting for the full preview never sees it. */}
                    {suppressed && user?.did && ownerDid && ownerDid !== user.did && (
                        <LimitedProfileConnect targetDid={ownerDid} />
                    )}
                    {/* The follower list is for the circle's admins and moderators (a personal profile's owner): others get the count. */}
                    {/* The private placeholder shows no count, Followers link or social links (Tim,
                        2026-11-22). */}
                    {!suppressed && memberCount > 0 && !canSeeFollowersLink(circle, user) && (
                        <p className="m-0 flex flex-row items-center justify-center pt-2 text-sm text-black">
                            <FaUsers />
                            <span className="ml-2">
                                {memberCount} {memberCount !== 1 ? "Followers" : "Follower"}
                            </span>
                        </p>
                    )}
                    {!suppressed && memberCount > 0 && canSeeFollowersLink(circle, user) && (
                        <button
                            type="button"
                            className="flex flex-row items-center justify-center pt-2 text-black transition-opacity hover:opacity-70"
                            onClick={(e) => {
                                e.stopPropagation();
                                closeAndNavigate(`/circles/${circle.handle}/followers`);
                            }}
                        >
                            <FaUsers />
                            <p className="m-0 ml-2 text-sm underline-offset-2 hover:underline">
                                {memberCount} {memberCount !== 1 ? "Followers" : "Follower"}
                            </p>
                        </button>
                    )}
                    {!suppressed && (
                        <div className="pt-2">
                            <SocialLinks circle={circle} />
                        </div>
                    )}
                    {followActionsInFlow && !suppressed && user && (
                        <div className="flex flex-row justify-center gap-2 pt-3">{followActions}</div>
                    )}
                </div>
                {/* Content below image - now inside the scrollable container */}
                <div className="relative flex flex-1 flex-col p-4 pt-2">
                    {/* Description and Mission are prioritized */}
                    <div className="space-y-3 px-1 pb-2">
                        {/* Mission Box with Quote Icon */}
                        {!suppressed && circle.mission && (
                            <div className="relative mt-3 rounded-md border bg-gray-50/80 p-3 pl-8 shadow-sm">
                                <Quote className="absolute left-2 top-2 h-4 w-4 text-gray-400" />
                                <p className="text-sm text-gray-700">{circle.mission}</p>
                            </div>
                        )}

                        {!suppressed && circle.description && (
                            <p className="text-sm text-gray-600">{circle.description}</p>
                        )}

                        {/* Song preview (artist/band circles only) */}
                        {isPeerifyArtistIdentity(circle) && circle._id && (
                            <TrackPreviewList circle={circle} user={user ?? null} />
                        )}

                        {/* Pledge + Join Crew (artist/band circles only) — each independently
                            conditional in a shared flex row, same pattern as the Follow/Bookmark
                            row above, so either can be absent without leaving dead space or the
                            other looking like it's missing a sibling. */}
                        {isPeerifyArtistIdentity(circle) && (
                            // gap-3 matches the equivalent Pledge/Crew row on the full artist page
                            // (home-content.tsx) — kept in sync so both surfaces use identical
                            // spacing for this same button pair.
                            <div className="flex flex-row justify-center gap-3">
                                {/* Hidden for this circle's own admins, same as the full artist page —
                                    pledging to (or joining the Crew of) a profile you manage isn't a
                                    real fan action. */}
                                {/* Also hidden when the artist turned Pledges off (pledgesEnabled). */}
                                {!isViewerCircleAdmin && circle.pledgesEnabled !== false ? (
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={openPledgeDialog}
                                        className="bg-[#FE801B] text-white hover:bg-[#e57316]"
                                    >
                                        Pledge
                                    </Button>
                                ) : null}
                                {/* Hidden entirely (not just the "apply" state) when the artist has
                                    turned Crew off — a "View Crew"/"Application Pending" button
                                    would otherwise dangle to a route isModuleEnabled() now 404s. */}
                                {isCrewOn(circle) &&
                                    (crewMembershipStatus === "approved" ? (
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="bg-[#1A1612] text-white hover:bg-[#2b2621]"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                closeAndNavigate(`/circles/${circle.handle}/crew`);
                                            }}
                                        >
                                            View Crew
                                        </Button>
                                    ) : crewMembershipStatus === "pending" ? (
                                        <Button
                                            type="button"
                                            size="sm"
                                            disabled
                                            className="bg-[#1A1612] text-white hover:bg-[#2b2621]"
                                        >
                                            Application Pending
                                        </Button>
                                    ) : !isViewerCircleAdmin ? (
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="bg-[#1A1612] text-white hover:bg-[#2b2621]"
                                            onClick={openJoinCrewDialog}
                                        >
                                            Join Crew
                                        </Button>
                                    ) : null)}
                            </div>
                        )}

                        {/* SDGs */}
                        {!suppressed && circle.causes && circle.causes.length > 0 && (
                            <div className="mt-4">
                                <h3 className="mb-1.5 text-xs font-medium uppercase text-gray-500">SDGs</h3>
                                <SdgList sdgHandles={circle.causes.slice(0, 8)} className="grid-cols-4" />
                            </div>
                        )}

                        {/* Skills/Needs Pills */}
                        {/* {circle.skills && circle.skills.length > 0 && (
                            <div className="mt-4">
                                <h3 className="mb-1.5 text-xs font-medium uppercase text-gray-500">
                                    {circle.circleType === "user" ? "Skills" : "Needs"}
                                </h3>
                                <div className="flex flex-wrap items-center gap-2">
                                    {circle.skills!.slice(0, 8).map((handle) => {
                                        const skill = skillMap.get(handle);
                                        if (!skill) return null;
                                        return (
                                            <Badge
                                                key={handle}
                                                variant="outline"
                                                className="flex items-center gap-1.5 px-2 py-1"
                                            >
                                                <Image
                                                    src={skill.picture.url}
                                                    alt="" // Alt handled by text
                                                    width={16}
                                                    height={16}
                                                    className="h-4 w-4 rounded-full object-cover"
                                                />
                                                <span className="text-xs font-medium">{skill.name}</span>
                                            </Badge>
                                        );
                                    })}
                                </div>
                            </div>
                        )} */}

                        {/* Offers & Skills: legacy "Offers and needs", off since 2026-12-06 (Tim) */}
                        {LEGACY_OFFERS_NEEDS_SHOWN && circle.circleType !== "user" && circle.offers && (
                            <div className="mt-4">
                                <h3 className="mb-1.5 text-xs font-medium uppercase text-gray-500">Offers & Skills</h3>
                                {circle.offers.text && <p className="text-sm text-gray-700">{circle.offers.text}</p>}
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    {circle.offers.skills?.map((skill) => (
                                        <Badge key={skill} variant="outline">
                                            {skill}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Engagement */}
                        {circle.circleType !== "user" && circle.engagements && (
                            <div className="mt-4">
                                <h3 className="mb-1.5 text-xs font-medium uppercase text-gray-500">
                                    What I want to engage in
                                </h3>
                                {circle.engagements.text && (
                                    <p className="text-sm text-gray-700">{circle.engagements.text}</p>
                                )}
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    {(circle.interests?.length
                                        ? circle.interests
                                        : circle.engagements?.interests || []
                                    ).map((interest) => (
                                        <Badge key={interest} variant="outline">
                                            {getInterestLabel(interest)}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Offers — Crew Offers have no visibility field of their own (see
                            tourTeamOfferingSchema) and are gated to a circle's own Crew
                            everywhere else in the app (getCrewOfferings). This quick-preview
                            panel is reached from map pins and search results, neither of which
                            is a Crew context, so it must never show them to anyone but the
                            profile's own owner (or that circle's own admin) regardless of
                            `suppressed` — a profile can be fully public/un-suppressed while its
                            Crew Offers still stay private. The data-source fixes (search.ts,
                            DISCOVERY_CIRCLE_PROJECTION) already strip this field for every other
                            viewer; this is defense-in-depth in case a future caller doesn't. */}
                        {!suppressed &&
                            circle.circleType === "user" &&
                            (viewerIsOwnProfile || isViewerCircleAdmin) &&
                            circle.tourTeamOfferings &&
                            circle.tourTeamOfferings.length > 0 && (
                                <div className="mt-4">
                                    <h3 className="mb-1.5 text-xs font-medium uppercase text-gray-500">Offers</h3>
                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                        {circle.tourTeamOfferings.map((offering) => (
                                            <Badge key={offering.id} variant="outline">
                                                {getTourTeamOfferingLabel(offering)}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                        {/* Needs: legacy "Offers and needs", off since 2026-12-06 (Tim) */}
                        {LEGACY_OFFERS_NEEDS_SHOWN && circle.circleType !== "user" && circle.needs && (
                            <div className="mt-4">
                                <h3 className="mb-1.5 text-xs font-medium uppercase text-gray-500">
                                    What we need help with
                                </h3>
                                {circle.needs.text && <p className="text-sm text-gray-700">{circle.needs.text}</p>}
                            </div>
                        )}

                        {/* Location (moved down, inline icon, no heading) */}
                        {!suppressed &&
                            circle.location &&
                            (circle.location.city || circle.location.region || circle.location.country) && (
                                <div className="flex items-center pt-2 text-sm text-gray-600">
                                    <MapPin className="mr-1.5 h-4 w-4 flex-shrink-0 text-gray-500" />
                                    <span>
                                        {[circle.location.city, circle.location.region, circle.location.country]
                                            .filter(Boolean)
                                            .join(", ")}
                                    </span>
                                </div>
                            )}
                    </div>
                    {/* End of direct content within scroll container */}
                </div>{" "}
            </div>
            {isPeerifyArtistIdentity(circle) && (
                <>
                    <PledgeDialog circle={circle} open={isPledgeDialogOpen} onOpenChange={setIsPledgeDialogOpen} />
                    <JoinCrewDialog
                        circle={circle}
                        open={isJoinCrewDialogOpen}
                        onOpenChange={setIsJoinCrewDialogOpen}
                        onApplied={() => setCrewMembershipStatus("pending")}
                    />
                </>
            )}
        </>
    );
};

// Removed the old ProposalPreview component definition
export const ContentPreview: React.FC = () => {
    const [contentPreview, setContentPreview] = useAtom(contentPreviewAtom);
    const [user] = useAtom(userAtom); // Move user state here for broader access

    useEffect(() => {
        if (logLevel >= LOG_LEVEL_TRACE) {
            console.log("useEffect.ContentPreview.1");
        }
    }, []);

    const getPreviewContent = () => {
        if (!contentPreview) return null;

        // Defensive: if the content looks like an event, render EventDetail even if the type was misclassified
        const possibleEvent: any = contentPreview.content as any;
        if (possibleEvent && possibleEvent.startAt && possibleEvent.title) {
            const evt = possibleEvent as EventDisplay;
            const circleHandle = (evt as any)?.circle?.handle || "";
            return (
                <div className="custom-scrollbar h-full overflow-y-auto">
                    <EventDetail
                        circleHandle={circleHandle}
                        event={evt}
                        isPreview={true}
                        onOpen={() => setContentPreview(undefined)}
                    />
                </div>
            );
        }

        switch (contentPreview.type) {
            default:
            case "member":
                let circle = { ...contentPreview!.content } as Circle;
                circle._id = (contentPreview!.content as MemberDisplay).circleId;
                return (
                    <div className="custom-scrollbar h-full overflow-y-auto">
                        <CirclePreview
                            key={String(circle._id ?? circle.did)}
                            circle={circle}
                            circleType={(contentPreview!.content as MemberDisplay).circleType || "user"}
                        />
                    </div>
                );
            case "user":
            case "circle": {
                const circleData = contentPreview!.content as WithMetric<Circle>;
                if (!circleData || !circleData.handle) {
                    // Basic validation for circle data
                    console.error("User/Circle preview missing valid circle data:", circleData);
                    return <div className="p-4 text-red-500">Error: Invalid data for User/Circle preview.</div>;
                }
                return (
                    <div className="custom-scrollbar h-full overflow-y-auto">
                        <CirclePreview
                            key={String(circleData._id ?? circleData.did)}
                            circle={circleData}
                            circleType={contentPreview.type}
                            source={contentPreview.props?.source}
                        />
                    </div>
                );
            }
            case "crewOffer": {
                const pin = contentPreview!.content as OfferMapPin;
                return <CrewOfferMapPreview key={pin._id} pin={pin} />;
            }
            case "space": {
                const pin = contentPreview!.content as SpaceMapPin;
                return <SpaceMapPreview key={pin._id} pin={pin} />;
            }
            case "proposal": {
                // Render ProposalItem in preview mode
                const proposal = contentPreview!.content as ProposalDisplay;
                const props = contentPreview!.props as { circle: Circle } | undefined;
                if (!props) {
                    console.error("Proposal preview missing props data:", proposal);
                    return <div className="p-4 text-red-500">Error: Missing props data for proposal preview.</div>;
                }
                if (!props.circle) {
                    console.error("Proposal preview missing circle data in props:", proposal, props);
                    return (
                        <div className="p-4 text-red-500">
                            Error: Missing circle data in props for proposal preview.
                        </div>
                    );
                }
                return (
                    <div className="custom-scrollbar h-full overflow-y-auto">
                        {/* Pass circle from props */}
                        <ProposalItem proposal={proposal} circle={props.circle} isPreview={true} />
                    </div>
                );
            }
            case "issue": {
                // Render IssueDetail in preview mode
                const issue = contentPreview!.content as IssueDisplay;
                const props = contentPreview!.props as { circle: Circle; permissions: IssuePermissions } | undefined;
                if (!props) {
                    console.error("Issue preview missing props data:", issue);
                    return <div className="p-4 text-red-500">Error: Missing props data for issue preview.</div>;
                }
                if (!props.circle || !props.permissions) {
                    console.error("Issue preview missing circle or permissions data in props:", issue, props);
                    return (
                        <div className="p-4 text-red-500">
                            Error: Missing circle or permissions data for issue preview.
                        </div>
                    );
                }
                // Need currentUserDid for IssueDetail
                const currentUserDid = user?.did; // Get from userAtom
                if (!currentUserDid) {
                    console.error("Issue preview missing currentUserDid");
                    return <div className="p-4 text-red-500">Error: Missing user data for issue preview.</div>;
                }
                return (
                    <div className="custom-scrollbar h-full overflow-y-auto">
                        <IssueDetail
                            issue={issue}
                            circle={props.circle} // Safe
                            permissions={props.permissions} // Safe
                            currentUserDid={currentUserDid}
                            isPreview={true}
                        />
                    </div>
                );
            }
            case "task": {
                // Render TaskDetail in preview mode
                const task = contentPreview!.content as TaskDisplay;
                const props = contentPreview!.props as { circle: Circle; permissions: TaskPermissions } | undefined;
                if (!props) {
                    console.error("Task preview missing props data:", task);
                    return <div className="p-4 text-red-500">Error: Missing props data for task preview.</div>;
                }
                if (!props.circle || !props.permissions) {
                    console.error("Task preview missing circle or permissions data in props:", task, props);
                    return (
                        <div className="p-4 text-red-500">
                            Error: Missing circle or permissions data for task preview.
                        </div>
                    );
                }
                const currentUserDid = user?.did;
                if (!currentUserDid) {
                    console.error("Task preview missing currentUserDid");
                    return <div className="p-4 text-red-500">Error: Missing user data for task preview.</div>;
                }
                return (
                    <div className="custom-scrollbar h-full overflow-y-auto">
                        <TaskDetail
                            task={task}
                            circle={props.circle} // Safe
                            permissions={props.permissions} // Safe
                            currentUserDid={currentUserDid}
                            isPreview={true}
                        />
                    </div>
                );
            }
            case "event": {
                // Render EventDetail in preview mode
                const evt = contentPreview!.content as EventDisplay;
                const props = contentPreview!.props as
                    | {
                          circleHandle: string;
                          canEdit?: boolean;
                          canReview?: boolean;
                          canModerate?: boolean;
                          isAuthor?: boolean;
                      }
                    | undefined;

                const circleHandle = props?.circleHandle || (evt?.circle as any)?.handle || ""; // Fallback to circle.handle if provided by data layer

                if (!circleHandle) {
                    console.error("Event preview missing circleHandle", { evt, props });
                    return <div className="p-4 text-red-500">Error: Missing circleHandle for event preview.</div>;
                }

                // If not provided, infer author from current user
                const inferredIsAuthor = user?.did ? user.did === (evt as any).createdBy : false;

                return (
                    <div className="custom-scrollbar h-full overflow-y-auto">
                        <EventDetail
                            circle={evt?.circle as Circle} // May be undefined in some cases
                            circleHandle={circleHandle}
                            event={evt}
                            canEdit={props?.canEdit ?? false}
                            canReview={props?.canReview ?? false}
                            canModerate={props?.canModerate ?? false}
                            isAuthor={props?.isAuthor ?? inferredIsAuthor}
                            isPreview={true}
                            onOpen={() => setContentPreview(undefined)}
                        />
                    </div>
                );
            }
            case "post": {
                const props = contentPreview.props as PostItemProps | undefined;
                if (!props) {
                    console.error("Noticeboard preview missing props data:", contentPreview.content, props);
                    return <div className="p-4 text-red-500">Error: Missing props data for noticeboard preview.</div>;
                }
                if (!props.post || !props.circle) {
                    console.error(
                        "Noticeboard preview missing essential post or circle data in props:",
                        contentPreview.content,
                        props,
                    );
                    return <div className="p-4 text-red-500">Error: Missing data for noticeboard preview.</div>;
                }
                return (
                    <PostPreview
                        post={props.post}
                        circle={props.circle}
                        feed={props.feed}
                        initialComments={props.initialComments}
                        initialShowAllComments={props.initialShowAllComments}
                    />
                );
            }
        }
    };

    if (!contentPreview) {
        return null;
    }

    return <>{getPreviewContent()}</>;
};

export default ContentPreview;

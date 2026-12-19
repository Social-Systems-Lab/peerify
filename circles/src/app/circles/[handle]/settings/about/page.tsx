import { redirect } from "next/navigation";
import { AboutSettingsForm } from "@/components/forms/circle-settings/about-settings-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import {
    canRepublishWithoutVerification,
    getAutoProvisionedArtistCircle,
    getCircleByHandle,
    getCircleById,
    getCircleOfficialEmail,
    getCirclePublishStatus,
    getCirclesByDids,
    getCircleUnpublishedIdentity,
    getPilotArtistCircleReadiness,
} from "@/lib/data/circle";
import { countUpcomingEventsHostedByCircle } from "@/lib/data/event";
import { getPendingAdminInvitationsSentByUser } from "@/lib/data/admin-invitations";
import { resolveRoleNames } from "@/lib/data/admin-invitation-notifications";
import { features } from "@/lib/data/constants";
import { getPendingAttachCircleRequest, getPendingIncomingAttachCircleRequests } from "@/lib/data/circle-attach";
import { getPendingDetachCircleRequest } from "@/lib/data/circle-detach";
import { getAdminMembers, getMember, getMembers } from "@/lib/data/member";
import { publishCircleAction, republishCircleAction, submitCircleForVerificationAction } from "./actions";
import { UnpublishCircleCard } from "./unpublish-circle-card";
import { DRAFT_PUBLISH_ANCHOR } from "@/lib/peerify/draft-banner-copy";
import { CircleVerificationThreadCard } from "./circle-verification-thread-card";
import { CircleStructureCard } from "./circle-structure-card";
import { AdminsListCard, type PendingAdminInvitationDisplay } from "./admins-list-card";
import { getVerificationReadiness } from "@/lib/verification-readiness";
import { VerificationReadinessChecklist } from "@/components/modules/verification/verification-readiness-checklist";
import { getPeerifyMetadata, isPeerifyManagedIdentity, requiresArtistPublishBar } from "@/lib/peerify/artist-profile";

type PageProps = {
    params: Promise<{ handle: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function AboutSettingsPage(props: PageProps) {
    const params = await props.params;
    const { handle } = params;
    const safeCircle = await getCircleByHandle(handle);

    if (!safeCircle?._id) {
        return <div>Circle not found</div>;
    }

    const userDid = await getAuthenticatedUserDid();

    // getCircleByHandle above is the same generic, non-owner-scoped lookup used everywhere in
    // the app — this page's safety previously rode entirely on middleware.ts +
    // accessRules.settings.view staying ["admins"], with no independent check here. Explicit
    // re-check, defense-in-depth (matches the pattern settings/crew/page.tsx already used).
    const canManage = await isAuthorized(userDid, safeCircle._id, features.settings.edit_about);
    if (!canManage) {
        redirect(`/circles/${handle}/access-denied?module=settings&redirectTo=/circles/${handle}/settings/about`);
    }

    // officialEmail is excluded from SAFE_CIRCLE_PROJECTION, so read it only now that edit_about
    // is confirmed. AboutSettingsForm seeds its field from circle.officialEmail and saveAbout
    // writes the field back verbatim — without this merge, the next save would clear it.
    const circle = { ...safeCircle, officialEmail: await getCircleOfficialEmail(String(safeCircle._id)) };

    const parentCircle = circle.parentCircleId ? await getCircleById(circle.parentCircleId) : undefined;
    const member = userDid && circle._id ? await getMember(userDid, String(circle._id)) : null;
    const adminMembers =
        circle._id && circle.circleType !== "user"
            ? (await getMembers(String(circle._id))).filter((member) => member.userGroups?.includes("admins"))
            : [];
    // The Admins list card (and its Invite Admin button) is for non-user circles only. Personal
    // profiles used to show it too (de05f7bd), but only the owner may hold admins/moderators there
    // now - granting them is refused server-side (grantsOwnerOnlyGroup in lib/data/member.ts).
    const showAdminsCard = circle.circleType !== "user";
    const circleAdmins = showAdminsCard && circle._id ? await getAdminMembers(String(circle._id), userDid) : [];
    // Sent-invitation list for the Admins card's "Pending invitations" section. Scoped to this
    // viewer's own invitations, matching cancelAdminInvitation's sender-only guard - see the
    // comment on getPendingAdminInvitationsSentByUser.
    const pendingAdminInvitationDocs =
        showAdminsCard && circle._id && userDid
            ? await getPendingAdminInvitationsSentByUser(String(circle._id), userDid)
            : [];
    // An invitation only stores the invitee's did (no Member doc exists until they accept), so
    // their name/handle/picture has to come from their own circle.
    const invitedCircles = pendingAdminInvitationDocs.length
        ? await getCirclesByDids(
              pendingAdminInvitationDocs.map((invitation) => invitation.invitedUserDid),
              { identityOnly: true },
          )
        : [];
    const pendingAdminInvitations: PendingAdminInvitationDisplay[] = pendingAdminInvitationDocs.map((invitation) => {
        const invitedCircle = invitedCircles.find((invitee) => invitee.did === invitation.invitedUserDid);
        return {
            requestId: invitation._id?.toString?.() ?? "",
            inviteeName: invitedCircle?.name || invitation.invitedUserDid,
            inviteeHandle: invitedCircle?.handle,
            inviteePictureUrl: invitedCircle?.picture?.url,
            roleNames: resolveRoleNames(circle, invitation.userGroups),
            createdAt: invitation.createdAt,
        };
    });
    const pendingAttachRequest = circle._id ? await getPendingAttachCircleRequest(String(circle._id)) : null;
    const pendingDetachRequest = circle._id ? await getPendingDetachCircleRequest(String(circle._id)) : null;
    const incomingAttachRequests =
        circle._id && member?.userGroups?.includes("admins")
            ? await getPendingIncomingAttachCircleRequests(String(circle._id))
            : [];
    const incomingAttachRequestCircleIds = Array.from(
        new Set(
            incomingAttachRequests.flatMap((request) => [request.circleId, request.fromParentCircleId || ""]).filter(Boolean),
        ),
    );
    const incomingAttachRequestCircles = await Promise.all(
        incomingAttachRequestCircleIds.map((circleId) => getCircleById(circleId)),
    );
    const pendingAttachTargetParent = pendingAttachRequest
        ? await getCircleById(pendingAttachRequest.toParentCircleId)
        : null;

    const publishStatus = getCirclePublishStatus(circle);
    // The workflow card covers draft and pending_verification. A published circle gets
    // UnpublishCircleCard instead, the only way back to draft (unpublishCircleAction).
    const showWorkflowCard = circle.circleType !== "user" && publishStatus !== "published";
    const showUnpublishCard = circle.circleType !== "user" && publishStatus === "published";
    const upcomingEventCount =
        showUnpublishCard && circle._id ? await countUpcomingEventsHostedByCircle(String(circle._id)) : 0;
    const isUserProfile = circle.circleType === "user";
    const isPeerifyManagedCircle = isPeerifyManagedIdentity(circle);
    const isDraft = publishStatus === "draft";
    const resolvedCircleLevel = circle.circleLevel ?? (circle.parentCircleId ? "profile_child" : "top_level");
    const isProfileCircle = resolvedCircleLevel === "profile_child";
    const verificationReadiness = getVerificationReadiness(circle);
    // Same completion bar as isPilotArtistCircleReadyToPublish/getPilotArtistCircleReadiness
    // (src/lib/data/circle.ts) — a pilot-signup-provisioned artist circle can't be published via
    // this button either until picture, About text, map location, and the creator's Community
    // Guidelines signature are all in place. Manually-created (CircleWizard) managed identities
    // are unaffected.
    const isAutoProvisionedArtistCircle = getPeerifyMetadata(circle).autoProvisionedFromSignup === true;
    // createPilotArtistCircle (src/components/forms/signup/actions.ts) deliberately creates these
    // circles with circleLevel "top_level", not "profile_child" — so isProfileCircle alone is NOT
    // a reliable signal that a circle should skip the manual-verification UI below. Auto-provisioned
    // artist circles need the same "publish directly" treatment regardless of circleLevel.
    const usesPilotPublishFlow = isProfileCircle || isAutoProvisionedArtistCircle;
    // A verification-flow circle that was published before and moved back to draft: it skips
    // verification while its name and handle are unchanged (republishCircleAction).
    const unpublishedIdentity =
        isDraft && !usesPilotPublishFlow && circle._id ? await getCircleUnpublishedIdentity(String(circle._id)) : undefined;
    const canRepublishDirectly = canRepublishWithoutVerification(circle, unpublishedIdentity);
    // The checklist and the button's disabled state follow the server's bar, Create → Artist
    // profiles included (requiresArtistPublishBar, 2026-11-29).
    const pilotArtistCircleReadiness =
        isDraft && requiresArtistPublishBar(circle) ? await getPilotArtistCircleReadiness(circle) : null;
    const pilotArtistCirclePublishReady = pilotArtistCircleReadiness ? pilotArtistCircleReadiness.isReady : true;
    // Step 1/Step 2 onboarding framing (about-settings-form.tsx): only fetched for the viewer's
    // OWN personal profile (circle.did is the personal circle's own did, set at creation — see
    // getCircles in this file's sibling src/lib/data/circle.ts), matching the ownProfileHandle
    // gating CommunityGuidelinesSettingsCard already uses, so a visitor to someone else's
    // personal-profile settings page never learns whether that person has an artist circle
    // mid-onboarding.
    const ownAutoProvisionedArtistCircleAny =
        isUserProfile && userDid && circle.did === userDid ? await getAutoProvisionedArtistCircle(userDid) : null;
    // getAutoProvisionedArtistCircle itself doesn't filter by publishStatus (other callers, e.g.
    // /onboarding/pilot, need the circle regardless of publish state) — this call site's own
    // prop contract (see AboutSettingsForm's ownAutoProvisionedArtistCircle doc comment) promises
    // it's only ever passed while still unpublished, so filter here. Without this, the "Step 1
    // complete — Continue to Step 2" banner never went away once the artist circle was actually
    // published, since it had nothing left to check against.
    const ownAutoProvisionedArtistCircle =
        ownAutoProvisionedArtistCircleAny && ownAutoProvisionedArtistCircleAny.publishStatus !== "published"
            ? ownAutoProvisionedArtistCircleAny
            : null;
    // Peerify-managed identities (Artist/Band/DJ/Producer/Venue) read naturally as a "profile" in
    // this card's copy; a plain community Circle or a Project doesn't, so those keep "circle".
    const workflowEntityLabel = isPeerifyManagedCircle ? "profile" : "circle";
    const statusCopy =
        publishStatus === "draft"
            ? "Draft"
            : publishStatus === "pending_verification"
              ? "Pending verification"
              : "Published";
    const statusClassName =
        publishStatus === "draft"
            ? "border-amber-200 bg-amber-100 text-amber-900"
            : publishStatus === "pending_verification"
              ? "border-sky-200 bg-sky-100 text-sky-900"
              : "border-emerald-200 bg-emerald-100 text-emerald-900";

    return (
        <div className="container py-6">
            <h1 className="mb-6 text-2xl font-bold">About Settings</h1>
            <p className="mb-6 text-muted-foreground">
                {isUserProfile
                    ? "Manage your profile information, including name, description, location, and images."
                    : "Manage your circle's profile information, including name, description, mission, and images."}
            </p>
            {showAdminsCard ? (
                <AdminsListCard circle={circle} admins={circleAdmins} pendingInvitations={pendingAdminInvitations} />
            ) : null}
            {showUnpublishCard && circle._id ? (
                <UnpublishCircleCard
                    circleId={String(circle._id)}
                    entityLabel={workflowEntityLabel}
                    upcomingEventCount={upcomingEventCount}
                    needsVerificationToPublish={!usesPilotPublishFlow}
                />
            ) : null}
            {showWorkflowCard ? (
                // The Draft banners on the circle's pages link here (draftPublishHref, BACKLOG 45).
                <div id={DRAFT_PUBLISH_ANCHOR} className="mb-6 scroll-mt-20 rounded-lg border bg-white p-4 shadow-sm">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="space-y-2">
                            {/* usesPilotPublishFlow is the simple one-way draft->published toggle
                                (no admin verification step) — a bare status badge/description adds
                                nothing once the outer card already only renders for drafts, so skip
                                straight to the minimal copy + whatever the publish action needs. */}
                            {isDraft && usesPilotPublishFlow ? (
                                <p className="text-sm text-muted-foreground">
                                    Draft — not visible to others yet.
                                </p>
                            ) : (
                                <>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-muted-foreground">Status</span>
                                        <Badge className={statusClassName}>{statusCopy}</Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        {publishStatus === "draft"
                                            ? `This ${workflowEntityLabel} is saved as a draft and is not publicly live yet.`
                                            : `This ${workflowEntityLabel} is waiting for verification and is not publicly live yet.`}
                                    </p>
                                    {!isProfileCircle && circle.representsOrganization ? (
                                        <p className="text-sm text-muted-foreground">
                                            This verification will be reviewed as an organization claim using the
                                            website and official email you provided.
                                        </p>
                                    ) : null}
                                    {!usesPilotPublishFlow && isDraft && unpublishedIdentity ? (
                                        <p className="text-sm text-muted-foreground">
                                            {canRepublishDirectly
                                                ? `This ${workflowEntityLabel} was published before and its name and handle haven't changed, so it can go live again without a new verification.`
                                                : `This ${workflowEntityLabel}'s name or handle changed since it was unpublished, so it needs verification again.`}
                                        </p>
                                    ) : null}
                                    {!usesPilotPublishFlow && isDraft && !canRepublishDirectly && !verificationReadiness.isReady ? (
                                        <VerificationReadinessChecklist readiness={verificationReadiness} />
                                    ) : null}
                                </>
                            )}
                            {isDraft && pilotArtistCircleReadiness ? (
                                <VerificationReadinessChecklist readiness={pilotArtistCircleReadiness} />
                            ) : null}
                        </div>
                        {isDraft ? (
                            usesPilotPublishFlow ? (
                                <form action={publishCircleAction}>
                                    <input type="hidden" name="circleId" value={circle._id} />
                                    <Button type="submit" disabled={!pilotArtistCirclePublishReady}>
                                        Publish {workflowEntityLabel}
                                    </Button>
                                </form>
                            ) : canRepublishDirectly ? (
                                <form action={republishCircleAction}>
                                    <input type="hidden" name="circleId" value={circle._id} />
                                    <Button type="submit">Publish {workflowEntityLabel} again</Button>
                                </form>
                            ) : (
                                <form action={submitCircleForVerificationAction}>
                                    <input type="hidden" name="circleId" value={circle._id} />
                                    <Button type="submit" variant="outline" disabled={!verificationReadiness.isReady}>
                                        Submit for verification
                                    </Button>
                                </form>
                            )
                        ) : null}
                    </div>
                </div>
            ) : null}
            {showWorkflowCard && !isProfileCircle && publishStatus === "pending_verification" ? (
                <CircleVerificationThreadCard circleId={String(circle._id)} />
            ) : null}
            {showWorkflowCard && !isPeerifyManagedCircle && circle._id ? (
                <CircleStructureCard
                    circleId={String(circle._id)}
                    adminCount={adminMembers.length}
                    isAdmin={member?.userGroups?.includes("admins") === true}
                    isIndependent={resolvedCircleLevel !== "profile_child"}
                    circleHandle={circle.handle || ""}
                    parentCircleName={parentCircle?.name || "this parent circle"}
                    pendingAttachRequest={
                        pendingAttachRequest
                            ? {
                                  requestId: pendingAttachRequest._id?.toString?.() ?? "",
                                  status: pendingAttachRequest.status,
                                  targetParentName: pendingAttachTargetParent?.name || "the requested parent",
                              }
                            : null
                    }
                    pendingRequest={
                        pendingDetachRequest
                            ? {
                                  requestId: pendingDetachRequest._id?.toString?.() ?? "",
                                  approvedByDids: pendingDetachRequest.approvedByDids,
                                  requiredAdmins: pendingDetachRequest.requiredAdminDids.map((did) => {
                                      const admin = adminMembers.find((member) => member.userDid === did);
                                      return {
                                          did,
                                          name: admin?.name || admin?.handle || did.slice(0, 12),
                                      };
                                  }),
                              }
                            : null
                    }
                    incomingAttachRequests={incomingAttachRequests.map((request) => {
                        const movingCircle = incomingAttachRequestCircles.find(
                            (requestCircle) => requestCircle?._id?.toString?.() === request.circleId,
                        );
                        const fromParentCircle = incomingAttachRequestCircles.find(
                            (requestCircle) => requestCircle?._id?.toString?.() === request.fromParentCircleId,
                        );

                        return {
                            requestId: request._id?.toString?.() ?? "",
                            movingCircleName: movingCircle?.name || "This circle",
                            movingCircleHandle: movingCircle?.handle || "",
                            fromParentCircleName: fromParentCircle?.name || null,
                        };
                    })}
                    viewerDid={userDid || null}
                />
            ) : null}
            <AboutSettingsForm circle={circle} ownAutoProvisionedArtistCircle={ownAutoProvisionedArtistCircle} />
        </div>
    );
}

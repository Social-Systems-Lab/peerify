// member.ts - membership management
import {
    Circle,
    Content,
    FileInfo,
    Member,
    MemberDisplay,
    SortingOptions,
    Weights,
    TourTeamOffering,
    USER_CIRCLE_OWNER_ONLY_USER_GROUPS,
    ADMIN_INVITATION_ALLOWED_USER_GROUPS,
} from "@/models/models";
import { AdminInvitations, ChatRoomMembers, Circles, Members } from "./db";
import { getFullProfileOwnerDids } from "./personal-profile-access";
import { ObjectId } from "mongodb";
import { capPersonalLocationForOthers, viewerOwnsPersonalLocation, type LocationViewerContext } from "../utils";
import { toPublicLocation } from "../utils/public-circle";
import { getMetrics } from "../utils/metrics";
import { SAFE_CIRCLE_PROJECTION } from "./circle";
import { isListedOffering } from "./tour-team-offerings";
import { addChatRoomMember, getChatRoomByHandle, removeChatRoomMember } from "./chat";
import { upsertFollowState } from "./relationships";
import { PUBLIC_MEMBER_GROUP_LABELS } from "../peerify/follower-list";

export const getMember = async (userDid: string, circleId: string): Promise<Member | null> => {
    return await Members.findOne({ userDid: userDid, circleId: circleId });
};

// A platform admin ("superadmin": user.isAdmin), read from the database.
export const isSuperadmin = async (userDid: string): Promise<boolean> => {
    const user = await Circles.findOne({ did: userDid }, { projection: { isAdmin: 1 } });
    return user?.isAdmin === true;
};

// Who besides the creator may see an unpublished (draft/pending) circle. Shared by /api/access and
// the circle layout so the two gates can't drift. This only decides whether the page loads: what
// it shows is still shaped by the edit_about check (toPublicCircle's viewerCanManage), so a
// moderator gets the same redacted circle as on a published one.
export const DRAFT_CIRCLE_VIEWER_USER_GROUPS = ["admins", "moderators"] as const;

export const canViewUnpublishedCircle = async (
    circle: Pick<Circle, "_id" | "createdBy">,
    userDid: string | undefined,
): Promise<boolean> => {
    // Checked first: a circle with no createdBy must never match a logged-out visitor.
    if (!userDid) return false;
    if (circle.createdBy === userDid) return true;
    if (!circle._id) return false;
    const membership = await getMember(userDid, circle._id.toString());
    return DRAFT_CIRCLE_VIEWER_USER_GROUPS.some((group) => membership?.userGroups?.includes(group));
};

export const OWNER_ONLY_ROLE_MESSAGE = "This role can't be given to this member.";

// True if moving userDid from existingGroups to newGroups would give a non-owner a group only the
// owner may hold on a personal profile (USER_CIRCLE_OWNER_ONLY_USER_GROUPS). Only groups being
// ADDED count, so a non-owner who already holds one (granted before this rule) can still have
// other groups edited, or drop it, without being blocked.
export const grantsOwnerOnlyGroup = (
    circle: Pick<Circle, "circleType" | "did">,
    userDid: string,
    newGroups: string[],
    existingGroups: string[] = [],
): boolean => {
    if (circle.circleType !== "user" || circle.did === userDid) return false;
    return newGroups.some(
        (group) =>
            (USER_CIRCLE_OWNER_ONLY_USER_GROUPS as readonly string[]).includes(group) && !existingGroups.includes(group),
    );
};

export const isCircleAdmin = async (userDid: string, circleId: string): Promise<boolean> => {
    const member = await getMember(userDid, circleId);
    return !!member?.userGroups?.includes("admins");
};

// True if userDid administers at least one of the given circles. Used for permission checks that
// should pass if the user is an admin of ANY of a set of circles (e.g. any additional artist
// circle attached to an event), not a specific one.
export const isCircleAdminOfAny = async (userDid: string, circleIds?: string[]): Promise<boolean> => {
    if (!circleIds || circleIds.length === 0) return false;
    const results = await Promise.all(circleIds.map((circleId) => isCircleAdmin(userDid, circleId)));
    return results.some(Boolean);
};

// Member rows reach anonymous visitors (followers and crew lists, and their map view). Like the
// public profile pages (toPublicCircle), everyone but that member and platform admins gets city
// level at most — never street or lngLat, whatever precision the member stored (mostly
// LocationPicker's "Exact" default). The member's own row and admins keep the full location.
const toPublicMemberLocations = (members: MemberDisplay[], viewer: LocationViewerContext): MemberDisplay[] =>
    members.map((member) => {
        // Only the member themself gets the stored value; platform admins get the city like everyone else.
        if (!member.location || viewerOwnsPersonalLocation(member.userDid, viewer)) return member;
        return {
            ...member,
            // A member row is always a personal profile: the city at most, whatever is stored.
            location: toPublicLocation(capPersonalLocationForOthers(member.location)),
        };
    });

// Top for followers: the default weights without proximity (recentness 0.35, popularity 0.4).
const FOLLOWER_TOP_WEIGHTS: Weights = { similarity: 0, proximity: 0, recentness: 0.35, popularity: 0.4, activity: 0 };

export const getMembersWithMetrics = async (
    userDid: string | undefined,
    circleId?: string,
    sort?: SortingOptions,
): Promise<MemberDisplay[]> => {
    let members = await getMembers(circleId, userDid);

    const currentDate = new Date();
    let user = undefined;
    if (userDid) {
        user = (await Circles.findOne({ did: userDid }, { projection: SAFE_CIRCLE_PROJECTION })) ?? undefined;
    }

    // Followers lists show no distance, for anyone (Tim, 2026-11-24): "near" sorts like Top, Top
    // leaves proximity out (the other lists keep it), and the rows carry no distance or proximity
    // (the distance on a 0–1 scale). The other sorts already give proximity no weight.
    const topOrder = !sort || sort === "top" || sort === "near";
    for (const member of members) {
        const {
            distance: _distance,
            proximity: _proximity,
            ...metrics
        } = topOrder
            ? await getMetrics(user, member, currentDate, "custom", FOLLOWER_TOP_WEIGHTS)
            : await getMetrics(user, member, currentDate, sort);
        member.metrics = metrics;
    }

    // sort members by rank
    members.sort((a, b) => (a.metrics?.rank ?? 0) - (b.metrics?.rank ?? 0));
    const shaped = circleId ? await shapeMemberGroupsForViewer(members, circleId, userDid) : members;
    return limitMemberRowsForViewer(shaped, userDid);
};

// Personal profiles in the follower list (Tim, 2026-11-22): a row whose person the viewer has no
// relationship with (getFullProfileOwnerDids: they are the viewer, the viewer is a superadmin, or
// an accepted connection) carries name, handle and picture only, plus what the row itself needs
// (who, which circle, groups, when they followed). No about text, images, location, follower
// count, distance or settings. Rows that aren't personal profiles are left alone.
const MEMBER_ROW_FIELDS = [
    "_id",
    "userDid",
    "circleId",
    "userGroups",
    "joinedAt",
    "circleType",
    "did",
    "handle",
    "name",
];
export const limitMemberRowsForViewer = async (
    members: MemberDisplay[],
    viewerDid: string | undefined,
): Promise<MemberDisplay[]> => {
    const personal = members.filter((member) => member.circleType === "user").map((member) => member.userDid);
    if (personal.length === 0) return members;
    const full = await getFullProfileOwnerDids(viewerDid, personal);
    return members.map((member) => {
        if (member.circleType !== "user" || full.has(member.userDid)) return member;
        const limited: Record<string, unknown> = {};
        for (const key of MEMBER_ROW_FIELDS) {
            const value = (member as unknown as Record<string, unknown>)[key];
            if (value !== undefined) limited[key] = value;
        }
        const pictureUrl = member.picture?.url;
        if (pictureUrl) limited.picture = { url: pictureUrl };
        return limited as unknown as MemberDisplay;
    });
};

/**
 * The follower list (getMembersWithMetrics) shows each member's groups. For anyone but the circle's
 * admins/moderators and platform admins, other people's rows carry only the "members" label:
 * Admin, Moderator, Crew and custom groups are dropped (leak round 3, M2: a Crew member who chose
 * crewVisible: false was labelled Crew in public; D2 and Tim's decision 2026-11-07: group labels
 * for the circle's admins and moderators only). Your own row keeps your groups. The list itself is
 * for managers only now (canViewFollowerList); this is the second line.
 */
const shapeMemberGroupsForViewer = async (
    members: MemberDisplay[],
    circleId: string,
    viewerDid: string | undefined,
): Promise<MemberDisplay[]> => {
    const isPublicLabel = (group: string) => PUBLIC_MEMBER_GROUP_LABELS.includes(group);
    if (!members.some((member) => member.userDid !== viewerDid && member.userGroups?.some((g) => !isPublicLabel(g)))) {
        return members;
    }
    if (viewerDid) {
        const viewer = await Circles.findOne({ did: viewerDid }, { projection: { isAdmin: 1 } });
        if (viewer?.isAdmin === true) return members;
        const viewerMember = await Members.findOne({ userDid: viewerDid, circleId }, { projection: { userGroups: 1 } });
        if (viewerMember?.userGroups?.some((group: string) => group === "admins" || group === "moderators")) {
            return members;
        }
    }
    return members.map((member) =>
        member.userDid === viewerDid ? member : { ...member, userGroups: (member.userGroups ?? []).filter(isPublicLabel) },
    );
};

export const getMembers = async (circleId?: string, viewerDid?: string): Promise<MemberDisplay[]> => {
    if (!circleId) return [];

    let members = await Members.aggregate([
        { $match: { circleId: circleId } },
        {
            $lookup: {
                from: "circles",
                localField: "userDid",
                foreignField: "did",
                as: "userDetails",
            },
        },
        { $unwind: "$userDetails" },
        {
            $project: {
                _id: { $toString: "$_id" },
                userDid: 1,
                circleId: 1,
                userGroups: 1,
                joinedAt: 1,
                name: "$userDetails.name",
                picture: "$userDetails.picture",
                images: "$userDetails.images",
                location: "$userDetails.location",
                description: "$userDetails.description",
                members: "$userDetails.members",
                circleType: "$userDetails.circleType",
                handle: "$userDetails.handle",
                did: "$userDetails.did",
                searchable: "$userDetails.searchable",
                mapVisible: "$userDetails.mapVisible",
            },
        },
    ]).toArray();

    // Each member's location belongs to them, not to the circle they're a member of — full value
    // only for that member viewing their own row, or a platform admin; every other viewer gets
    // city level (see toPublicMemberLocations). viewerIsAdmin is resolved from a trusted DB
    // lookup, mirroring getSwipeCircles/searchDiscoverableCircles.
    let viewerIsAdmin = false;
    if (viewerDid) {
        const viewer = await Circles.findOne({ did: viewerDid }, { projection: { isAdmin: 1 } });
        viewerIsAdmin = viewer?.isAdmin === true;
    }
    return toPublicMemberLocations(members as MemberDisplay[], { viewerDid, viewerIsAdmin });
};

// Approved Crew members are just Members docs whose userGroups includes "crew" (assigned by
// approveCrewApplicationAction) — there's no separate "crew membership" collection, so this is
// getMembers filtered to that group plus the crewVisible flag projected through.
export const getCrewMembers = async (circleId?: string, viewerDid?: string): Promise<MemberDisplay[]> => {
    if (!circleId) return [];

    let members = await Members.aggregate([
        { $match: { circleId: circleId, userGroups: "crew" } },
        {
            $lookup: {
                from: "circles",
                localField: "userDid",
                foreignField: "did",
                as: "userDetails",
            },
        },
        { $unwind: "$userDetails" },
        {
            $project: {
                _id: { $toString: "$_id" },
                userDid: 1,
                circleId: 1,
                userGroups: 1,
                joinedAt: 1,
                crewVisible: 1,
                name: "$userDetails.name",
                picture: "$userDetails.picture",
                handle: "$userDetails.handle",
                location: "$userDetails.location",
            },
        },
    ]).toArray();

    let viewerIsAdmin = false;
    if (viewerDid) {
        const viewer = await Circles.findOne({ did: viewerDid }, { projection: { isAdmin: 1 } });
        viewerIsAdmin = viewer?.isAdmin === true;
    }
    return toPublicMemberLocations(members as MemberDisplay[], { viewerDid, viewerIsAdmin });
};

/**
 * The Crew roster as crew.tsx may send it to this viewer (leak round 3, M3, 2026-11-07). A member
 * who set crewVisible: false is hidden from Crew peers; the rail only drew a silhouette over their
 * real name, picture, handle and city, which still reached the browser. Now, unless the viewer
 * sees everyone (the circle's admins/moderators, getCrewProfileAccessAction's rule) or it's their
 * own row, such a member is sent as a placeholder: no name, picture, handle, location, DID or join
 * date. The rail draws the same silhouette with a lock as before.
 */
export const toCrewRosterForViewer = (
    members: MemberDisplay[],
    viewerDid: string | undefined,
    viewerSeesEveryone: boolean,
): MemberDisplay[] => {
    if (viewerSeesEveryone) return members;
    return members.map((member) =>
        member.crewVisible === false && member.userDid !== viewerDid
            ? ({
                  _id: member._id,
                  userDid: `hidden:${member._id}`,
                  circleId: member.circleId,
                  userGroups: ["crew"],
                  crewVisible: false,
              } as MemberDisplay)
            : member,
    );
};

// Admins are just Members docs whose userGroups includes "admins", same as getCrewMembers above -
// no separate "admin membership" collection. Doesn't project location, so unlike
// getCrewMembers/getMembers there's no toPublicMemberLocations pass needed here.
export const getAdminMembers = async (circleId?: string, viewerDid?: string): Promise<MemberDisplay[]> => {
    if (!circleId) return [];

    const members = await Members.aggregate([
        { $match: { circleId: circleId, userGroups: "admins" } },
        {
            $lookup: {
                from: "circles",
                localField: "userDid",
                foreignField: "did",
                as: "userDetails",
            },
        },
        { $unwind: "$userDetails" },
        {
            $project: {
                _id: { $toString: "$_id" },
                userDid: 1,
                circleId: 1,
                userGroups: 1,
                joinedAt: 1,
                name: "$userDetails.name",
                picture: "$userDetails.picture",
                handle: "$userDetails.handle",
                circleType: "$userDetails.circleType",
                did: "$userDetails.did",
            },
        },
    ]).toArray();

    // An admin who is a personal profile the viewer has no relationship with: name, handle and
    // picture URL only, plus the row's own fields (limitMemberRowsForViewer, Tim 2026-11-23).
    const sorted = (members as MemberDisplay[]).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    return limitMemberRowsForViewer(sorted, viewerDid);
};

export type CrewOfferer = {
    userDid: string;
    name: string;
    picture?: FileInfo;
    handle?: string;
    tourTeamOfferings: TourTeamOffering[];
};

// Crew Offers widget's data source — deliberately scoped to THIS circle's crew members only
// (same $match as getCrewMembers), never a global "all offers" query filtered down afterward.
// excludeUserDid drops the viewer's own entry (they already see their own offers on their own
// profile; this widget is about discovering peers'). Access control (who's allowed to call this
// at all) lives in the caller (getCrewOffersAction) — this function only decides what a caller
// with access sees, matching the existing getCrewMembers/getCrewProfileAccessAction split.
// bypassCrewVisible mirrors the same admin/moderator bypass isSuppressedCrewMember's caller
// applies to the member list — a peer viewer must not see an offer from someone who's hidden
// their profile from Crew peers (crewVisible: false), but the circle's own admins/moderators
// still see everything regardless of the toggle.
export const getCrewOfferings = async (
    circleId: string,
    excludeUserDid?: string,
    bypassCrewVisible: boolean = false,
): Promise<CrewOfferer[]> => {
    if (!circleId) return [];

    const match: Record<string, any> = { circleId, userGroups: "crew" };
    if (excludeUserDid) {
        match.userDid = { $ne: excludeUserDid };
    }
    if (!bypassCrewVisible) {
        // Same "missing/true counts as visible, only literal false is hidden" semantics as
        // isSuppressedCrewMember's member.crewVisible === false check.
        match.crewVisible = { $ne: false };
    }

    const offerers = await Members.aggregate([
        { $match: match },
        {
            $lookup: {
                from: "circles",
                localField: "userDid",
                foreignField: "did",
                as: "userDetails",
            },
        },
        { $unwind: "$userDetails" },
        // Only circle members who've actually set up at least one offering are relevant here.
        { $match: { "userDetails.tourTeamOfferings": { $exists: true, $not: { $size: 0 } } } },
        {
            $project: {
                _id: 0,
                userDid: 1,
                name: "$userDetails.name",
                picture: "$userDetails.picture",
                handle: "$userDetails.handle",
                tourTeamOfferings: "$userDetails.tourTeamOfferings",
            },
        },
    ]).toArray();

    // Retired types (Show space) are kept on the profile for its owner only; someone left with
    // nothing else drops out, the same as a member with no offerings at all.
    return (offerers as CrewOfferer[])
        .map((offerer) => ({ ...offerer, tourTeamOfferings: offerer.tourTeamOfferings.filter(isListedOffering) }))
        .filter((offerer) => offerer.tourTeamOfferings.length > 0);
};

// Self-service only — callers must derive userDid from the authenticated viewer's own session,
// never accept it as a parameter from elsewhere, so a member can only toggle their own row.
export const setCrewVisibility = async (userDid: string, circleId: string, crewVisible: boolean): Promise<void> => {
    const result = await Members.updateOne({ userDid, circleId }, { $set: { crewVisible } });
    if (result.matchedCount === 0) {
        throw new Error("Member not found");
    }
};

// One membership per person per circle (item 88, 2026-12-15). addMember checks first, but two
// follows at the same moment (a double tap) could both pass that check and store the person twice.
// Added when the app starts. If duplicates already exist the database refuses the rule: that is
// logged and the app carries on without it (scripts/repair-follower-counts.mongosh.js counts them).
export const UNIQUE_MEMBERSHIP_INDEX_NAME = "circleId_userDid_unique";
export const ensureUniqueMemberships = async (): Promise<boolean> => {
    try {
        await Members.createIndex({ circleId: 1, userDid: 1 }, { unique: true, name: UNIQUE_MEMBERSHIP_INDEX_NAME });
        return true;
    } catch (error) {
        const reason = (error as { codeName?: string; code?: number })?.codeName ?? (error as { code?: number })?.code;
        console.error(
            `Memberships: couldn't add the one-follow-per-person rule (${reason ?? "unknown error"}); ` +
                "duplicate follows may exist. The app carries on without it; " +
                "scripts/repair-follower-counts.mongosh.js reports them.",
        );
        return false;
    }
};
if (process.env.IS_BUILD !== "true") {
    void ensureUniqueMemberships();
}

const isDuplicateKeyError = (error: unknown): boolean => (error as { code?: number })?.code === 11000;

// Sets a circle's stored follower number (circles.members, the header's "N Followers") from its
// real membership rows. Follow and unfollow call it instead of adding or subtracting one, so a
// number that had drifted (tim-solo said 6 with 4 followers on staging, 2026-12-15: follows lost
// before the July 2026 deletion fix) corrects itself on the next follow or unfollow.
export const syncMemberCount = async (circleId: string): Promise<number> => {
    const members = await Members.countDocuments({ circleId });
    await Circles.updateOne({ _id: new ObjectId(circleId) }, { $set: { members } });
    return members;
};

export const addMember = async (
    userDid: string,
    circleId: string,
    userGroups: string[],
    answers?: Record<string, string>,
): Promise<Member> => {
    const circle = await Circles.findOne(
        { _id: new ObjectId(circleId) },
        { projection: { did: 1, circleType: 1 } },
    );
    if (!circle) {
        throw new Error("Circle not found");
    }

    const existingMember = await Members.findOne({ userDid: userDid, circleId: circleId });
    if (existingMember) {
        throw new Error("User is already a member of this circle");
    }

    // if circle has no members, add user as admin - except a non-owner on a personal profile
    // (e.g. a follower arriving before the owner's own membership exists), who joins as given
    let memberCount = await Members.countDocuments({ circleId: circleId });
    if (memberCount === 0 && (circle.circleType !== "user" || circle.did === userDid)) {
        userGroups = ["admins", "moderators", "members"];
    }

    if (grantsOwnerOnlyGroup(circle, userDid, userGroups)) {
        throw new Error(OWNER_ONLY_ROLE_MESSAGE);
    }

    let member: Member = {
        userDid: userDid,
        circleId: circleId,
        userGroups: userGroups,
        joinedAt: new Date(),
        // Left out without answers: this client has no ignoreUndefined, so undefined is stored as null.
        ...(answers ? { questionnaireAnswers: answers } : {}),
    };
    try {
        await Members.insertOne(member);
    } catch (error) {
        // The same person followed at the same moment and the unique rule kept the second one out.
        if (isDuplicateKeyError(error)) {
            throw new Error("User is already a member of this circle");
        }
        throw error;
    }

    // add member to chat
    await autoAddToMemberChats(userDid, circleId);

    await syncMemberCount(circleId);

    if (circle.circleType === "user" && circle.did && circle.did !== userDid) {
        await upsertFollowState(userDid, circle.did, true);
    }

    return member;
};

// Closes someone's pending admin invitations for a circle. Called when they lose the Admin or
// Moderator role, or stop following: since an invitation can now add roles to an existing follower
// (item 64), an invitation sent before a demotion must not give the role back.
export const cancelPendingAdminInvitationsFor = async (userDid: string, circleId: string): Promise<void> => {
    await AdminInvitations.updateMany(
        { circleId, invitedUserDid: userDid, status: "pending" },
        { $set: { status: "cancelled", cancelledAt: new Date() } },
    );
};

export const removeMember = async (userDid: string, circleId: string): Promise<boolean> => {
    // ensure user can't be removed from their own circle
    const circle = await Circles.findOne({ _id: new ObjectId(circleId) });
    if (!circle) {
        throw new Error("Circle not found");
    }
    if (circle.did === userDid) {
        throw new Error("User can't leave their own circle");
    }

    let result = await Members.deleteOne({ userDid: userDid, circleId: circleId });
    if (result.deletedCount === 0) {
        throw new Error("User is not a member of this circle");
    }

    await syncMemberCount(circleId);

    await cancelPendingAdminInvitationsFor(userDid, circleId);

    // remove user from all chat rooms in the circle
    await ChatRoomMembers.deleteMany({ userDid: userDid, circleId: circleId });

    // remove member from members chat
    await autoRemoveFromMemberChats(userDid, circleId);

    if (circle.circleType === "user" && circle.did && circle.did !== userDid) {
        await upsertFollowState(userDid, circle.did, false);
    }

    return true;
};

export const updateMemberUserGroups = async (
    userDid: string,
    circleId: string,
    newGroups: string[],
): Promise<Member> => {
    let existingMember = await Members.findOne({ userDid: userDid, circleId: circleId });
    if (!existingMember) {
        throw new Error("Member not found");
    }

    const circle = await Circles.findOne({ _id: new ObjectId(circleId) }, { projection: { did: 1, circleType: 1 } });
    if (circle && grantsOwnerOnlyGroup(circle, userDid, newGroups, existingMember.userGroups ?? [])) {
        throw new Error(OWNER_ONLY_ROLE_MESSAGE);
    }

    let updatedMember: Member = {
        ...existingMember,
        userGroups: newGroups,
    };
    await Members.updateOne({ userDid: userDid, circleId: circleId }, { $set: updatedMember });

    const lostAdminLevelRole = (existingMember.userGroups ?? []).some(
        (group) =>
            (ADMIN_INVITATION_ALLOWED_USER_GROUPS as readonly string[]).includes(group) && !newGroups.includes(group),
    );
    if (lostAdminLevelRole) {
        await cancelPendingAdminInvitationsFor(userDid, circleId);
    }
    return updatedMember;
};

export const countAdmins = async (circleId: string): Promise<number> => {
    return await Members.countDocuments({ circleId: circleId, userGroups: "admins" });
};

// Circles where `did` is currently the SOLE admin — i.e. removing this account/circle would
// leave that circle with zero admins. Mirrors the same "cannot remove the last admin" rule
// removeMemberAction already enforces for direct membership removal (via countAdmins above),
// reused here so account/circle deletion can't silently bypass it via a different code path
// (see deleteCircle in ./circle.ts, whose otherMemberships cleanup strips this same DID's
// membership from every circle it belongs to — including any it solely administers — with no
// such check today). excludeCircleId lets a caller skip the very circle being deleted itself,
// since that one ceasing to have this admin is expected, not a problem.
export const getSoleAdminCircles = async (
    did: string,
    excludeCircleId?: string,
): Promise<Array<{ _id: string; name?: string; handle?: string }>> => {
    const adminMemberships = await Members.find({ userDid: did, userGroups: "admins" }).toArray();
    const soleAdminCircles: Array<{ _id: string; name?: string; handle?: string }> = [];

    for (const membership of adminMemberships) {
        if (excludeCircleId && membership.circleId === excludeCircleId) continue;

        const adminCount = await countAdmins(membership.circleId);
        if (adminCount <= 1) {
            const circle = await Circles.findOne(
                { _id: new ObjectId(membership.circleId) },
                { projection: { name: 1, handle: 1 } },
            );
            if (circle) {
                soleAdminCircles.push({ _id: membership.circleId, name: circle.name, handle: circle.handle });
            }
        }
    }

    return soleAdminCircles;
};

async function autoAddToMemberChats(userDid: string, circleId: string) {
    // Find the “members” chat in that circle
    const membersChat = await getChatRoomByHandle(circleId, "members");
    if (!membersChat?._id) return;

    // Add the user to the DB membership for that chat
    await addChatRoomMember(userDid, membersChat._id);
}

async function autoRemoveFromMemberChats(userDid: string, circleId: string) {
    const membersChat = await getChatRoomByHandle(circleId, "members");
    if (!membersChat?._id) return;

    // Remove from DB membership
    await removeChatRoomMember(userDid, membersChat._id);
}

/**
 * Get the user IDs (_id from circles collection) of members belonging to a specific user group within a circle.
 * @param circleId The ID of the circle
 * @param userGroupHandle The handle of the user group (e.g., "moderators")
 * @returns Array of user IDs (strings)
 */
export const getMemberIdsByUserGroup = async (circleId: string, userGroupHandle: string): Promise<string[]> => {
    try {
        const members = await Members.aggregate([
            // 1. Match members of the specific circle and user group
            {
                $match: {
                    circleId: circleId,
                    userGroups: userGroupHandle,
                },
            },
            // 2. Lookup the user's details from the 'circles' collection using userDid
            {
                $lookup: {
                    from: "circles",
                    localField: "userDid",
                    foreignField: "did",
                    pipeline: [
                        // Ensure we only get user documents
                        { $match: { circleType: "user" } },
                        // Project only the _id
                        { $project: { _id: 1 } },
                    ],
                    as: "userDetails",
                },
            },
            // 3. Unwind the userDetails array (should usually be one)
            { $unwind: { path: "$userDetails", preserveNullAndEmptyArrays: false } },
            // 4. Project just the user's _id as a string
            {
                $project: {
                    _id: 0, // Exclude the member _id
                    userId: { $toString: "$userDetails._id" },
                },
            },
        ]).toArray();

        // Extract the user IDs into a simple array
        return members.map((m) => m.userId);
    } catch (error) {
        console.error(`Error getting member IDs for group ${userGroupHandle} in circle ${circleId}:`, error);
        throw error; // Re-throw error to be handled by the caller
    }
};

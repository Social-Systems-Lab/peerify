// Run: IS_BUILD=true bun test src/components/modules/members/admin-invite-followers.test.ts
// Item 64 (2026-12-15): an admin can invite an existing follower (or a moderator) as Admin or
// Moderator. Accepting adds the offered roles to their membership; Follower, Crew and the follower
// count stay as they are. Someone who already holds every offered role can't be invited. An
// invitation is cancelled when the person loses the Admin or Moderator role or stops following,
// and it expires after 30 days. Invitees must still be the inviter's accepted connections, and
// every older refusal still holds.
// The database is in-memory fakes (removal requests too); the session is stubbed, permissions are
// the real isAuthorized.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";
import { createFakeCollection } from "@/lib/testing/fake-collection";
import { defaultUserGroups } from "@/lib/data/constants";
import type { Circle, MemberDisplay } from "@/models/models";

const fakeDb = createFakeDb();
let requests = createFakeCollection();
// The driver cursor's next(), which getPendingAdminRoleRemovalRequest uses.
const withNext = (cursor: any): any => ({
    sort: (spec: any) => withNext(cursor.sort(spec)),
    limit: (n: number) => withNext(cursor.limit(n)),
    toArray: () => cursor.toArray(),
    next: async () => (await cursor.toArray())[0] ?? null,
});
const requestsCollection = {
    find: (filter: any) => withNext(requests.find(filter)),
    findOne: (...a: any[]) => (requests as any).findOne(...a),
    insertOne: (...a: any[]) => (requests as any).insertOne(...a),
    updateOne: (...a: any[]) => (requests as any).updateOne(...a),
};
mock.module("@/lib/data/db", () => ({ ...fakeDb.module, db: { collection: () => requestsCollection } }));

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({
    ...realAuth,
    getAuthenticatedUserDid: async () => sessionDid,
}));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
let detachPending = false;
const realDetach = await import("@/lib/data/circle-detach");
mock.module("@/lib/data/circle-detach", () => ({
    ...realDetach,
    getPendingDetachCircleRequest: async () => (detachPending ? { _id: "detach" } : null),
}));
const realCircle = await import("@/lib/data/circle");
mock.module("@/lib/data/circle", () => ({
    ...realCircle,
    getCirclePath: async (circle: Partial<Circle>) => `/circles/${circle.handle}/`,
}));
const realNotifications = await import("@/lib/data/notifications");
mock.module("@/lib/data/notifications", () => ({ ...realNotifications, sendNotifications: async () => undefined }));

const {
    inviteUserToAdminAction,
    acceptAdminInvitationAction,
    updateUserGroupsAction,
    approveAdminRoleRemovalRequestAction,
    removeMemberAction,
} = await import("./actions");
const { getAdminInvitationForInvitee } = await import("@/lib/data/admin-invitations");
const { hasPendingAdminInvitation } = await import("@/lib/data/follower-list-access");
const { removeMember } = await import("@/lib/data/member");
const { ADMIN_INVITATION_EXPIRED_MESSAGE } = await import("@/lib/data/admin-invitation-expiry");

const BAND_ID = "64c300000000000000000064";
const PERSONAL_ID = "64c300000000000000000065";
const CREATOR = "did:test:creator";
const ADMIN = "did:test:admin";
const MODERATOR = "did:test:moderator";
const FOLLOWER = "did:test:follower";
const CREW_FOLLOWER = "did:test:crew-follower";
const OUTSIDER = "did:test:outsider"; // a connection who doesn't follow
const STRANGER = "did:test:stranger"; // follows, but isn't the admin's connection
const OWNER = "did:test:owner"; // owner of a personal profile

const DAY = 24 * 60 * 60 * 1000;

const user = (did: string) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":").pop(),
    name: did.split(":").pop(),
    circleType: "user",
    verificationStatus: "verified",
});
const membership = (userDid: string, userGroups: string[], circleId = BAND_ID) => ({
    _id: new ObjectId(),
    userDid,
    circleId,
    userGroups,
});
const connection = (fromDid: string, toDid: string) => [
    { _id: new ObjectId(), fromDid, toDid, connectStatus: "accepted" },
    { _id: new ObjectId(), fromDid: toDid, toDid: fromDid, connectStatus: "accepted" },
];

const band = { _id: BAND_ID, handle: "band", name: "The Band" } as unknown as Circle;
const personal = { _id: PERSONAL_ID, handle: "owner", name: "Owner" } as unknown as Circle;
const row = (userDid: string) => ({ userDid, userGroups: [] }) as unknown as MemberDisplay;

const membersOf = (did: string, circleId = BAND_ID) =>
    fakeDb.col("Members").docs.filter((m: any) => m.userDid === did && m.circleId === circleId);
const groupsOf = (did: string) => membersOf(did)[0]?.userGroups;
const invitations = () => fakeDb.col("AdminInvitations").docs as any[];
const invitationFor = (did: string) => invitations().find((i) => i.invitedUserDid === did);
const followerCount = () => (fakeDb.col("Circles").docs.find((c: any) => String(c._id) === BAND_ID) as any).members;

beforeEach(() => {
    sessionDid = undefined;
    detachPending = false;
    requests = createFakeCollection();
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(BAND_ID),
                did: "did:test:band",
                handle: "band",
                name: "The Band",
                circleType: "circle",
                createdBy: CREATOR,
                userGroups: defaultUserGroups,
                members: 6,
            },
            {
                _id: new ObjectId(PERSONAL_ID),
                did: OWNER,
                handle: "owner",
                name: "Owner",
                circleType: "user",
                userGroups: defaultUserGroups,
                members: 2,
            },
            ...[CREATOR, ADMIN, MODERATOR, FOLLOWER, CREW_FOLLOWER, OUTSIDER, STRANGER].map(user),
        ],
        Members: [
            membership(CREATOR, ["admins", "members"]),
            membership(ADMIN, ["admins", "members"]),
            membership(MODERATOR, ["moderators", "members"]),
            membership(FOLLOWER, ["members"]),
            membership(CREW_FOLLOWER, ["members", "crew"]),
            membership(STRANGER, ["members"]),
            membership(OWNER, ["admins", "members"], PERSONAL_ID),
            membership(FOLLOWER, ["members"], PERSONAL_ID),
        ],
        UserRelationships: [
            ...connection(ADMIN, MODERATOR),
            ...connection(ADMIN, FOLLOWER),
            ...connection(ADMIN, CREW_FOLLOWER),
            ...connection(ADMIN, OUTSIDER),
            ...connection(OWNER, FOLLOWER),
        ],
    });
});

const invite = async (did: string, groups: string[], as = ADMIN, circle = band) => {
    sessionDid = as;
    return await inviteUserToAdminAction(circle, did, groups);
};
const accept = async (did: string) => {
    sessionDid = did;
    return await acceptAdminInvitationAction(String(invitationFor(did)._id));
};

describe("inviting an existing follower", () => {
    test("1. a follower can be invited as Admin, Moderator or both", async () => {
        for (const groups of [["admins"], ["moderators"], ["admins", "moderators"]]) {
            fakeDb.col("AdminInvitations").docs.length = 0;
            const result = await invite(FOLLOWER, groups);
            expect(result.success).toBe(true);
            expect(invitations()).toHaveLength(1);
            expect(invitationFor(FOLLOWER).status).toBe("pending");
            expect(invitationFor(FOLLOWER).userGroups).toEqual(groups);
        }
    });

    test("2. someone who already holds every offered role is refused; a moderator can be invited as Admin", async () => {
        const already = await invite(MODERATOR, ["moderators"]);
        expect(already).toEqual({ success: false, message: "They already have this role." });
        expect(invitations()).toHaveLength(0);

        const promoted = await invite(MODERATOR, ["admins", "moderators"]);
        expect(promoted.success).toBe(true);
        // Only the role they don't hold yet is offered.
        expect(invitationFor(MODERATOR).userGroups).toEqual(["admins"]);
    });

    test("3. a follower accepting: their roles gain the offer, Crew is kept, no second membership", async () => {
        await invite(CREW_FOLLOWER, ["admins"]);
        const before = followerCount();

        const result = await accept(CREW_FOLLOWER);

        expect(result).toEqual({ success: true, message: "You're now an admin of The Band." });
        expect(membersOf(CREW_FOLLOWER)).toHaveLength(1);
        expect(groupsOf(CREW_FOLLOWER)).toEqual(["members", "crew", "admins"]);
        expect(followerCount()).toBe(before);
        expect(invitationFor(CREW_FOLLOWER).status).toBe("accepted");
    });

    test("4. someone who doesn't follow accepting: a new membership, as before", async () => {
        await invite(OUTSIDER, ["moderators"]);
        const before = followerCount();

        const result = await accept(OUTSIDER);

        expect(result).toEqual({ success: true, message: "You're now a moderator of The Band." });
        expect(membersOf(OUTSIDER)).toHaveLength(1);
        expect(groupsOf(OUTSIDER)).toEqual(["moderators"]);
        expect(followerCount()).toBe(before + 1);
    });

    test("5. someone who started following after being invited can accept (this used to fail)", async () => {
        await invite(OUTSIDER, ["admins"]);
        fakeDb.col("Members").docs.push(membership(OUTSIDER, ["members"]));

        const result = await accept(OUTSIDER);

        expect(result.success).toBe(true);
        expect(membersOf(OUTSIDER)).toHaveLength(1);
        expect(groupsOf(OUTSIDER)).toEqual(["members", "admins"]);
    });
});

describe("6. a stale invitation can't give a role back", () => {
    test("demoted through Edit User Groups (by the creator, directly): the invitation is cancelled", async () => {
        await invite(MODERATOR, ["admins"]);
        sessionDid = CREATOR;
        expect((await updateUserGroupsAction(row(MODERATOR), band, ["members"])).success).toBe(true);

        expect(invitationFor(MODERATOR).status).toBe("cancelled");
        const result = await accept(MODERATOR);
        expect(result.success).toBe(false);
        expect(groupsOf(MODERATOR)).toEqual(["members"]);
    });

    test("an admin demoted by an approved removal request: their invitation is cancelled", async () => {
        (fakeDb.col("Members").docs.find((m: any) => m.userDid === MODERATOR) as any).userGroups = [
            "admins",
            "moderators",
            "members",
        ];
        // An earlier invitation offering Moderator is still open... (seeded directly: they hold it today)
        fakeDb.col("AdminInvitations").docs.push({
            _id: new ObjectId(),
            circleId: BAND_ID,
            invitedUserDid: MODERATOR,
            invitedByUserDid: ADMIN,
            userGroups: ["admins"],
            status: "pending",
            createdAt: new Date(),
        });
        sessionDid = ADMIN;
        const asked = await updateUserGroupsAction(row(MODERATOR), band, ["members"]);
        expect(asked.adminRoleRemovalRequestState).toBe("created");
        expect(invitationFor(MODERATOR).status).toBe("pending"); // nothing lost yet

        sessionDid = MODERATOR;
        const pending = requests.docs.find((r) => r.status === "pending");
        expect((await approveAdminRoleRemovalRequestAction(String(pending!._id), band)).success).toBe(true);

        expect(invitationFor(MODERATOR).status).toBe("cancelled");
    });

    test("removed from the circle, or stopped following: the invitation is cancelled", async () => {
        await invite(FOLLOWER, ["moderators"]);
        sessionDid = ADMIN;
        expect((await removeMemberAction(row(FOLLOWER), band)).success).toBe(true);
        expect(invitationFor(FOLLOWER).status).toBe("cancelled");

        await invite(CREW_FOLLOWER, ["moderators"]);
        await removeMember(CREW_FOLLOWER, BAND_ID); // the path unfollowing takes
        expect(invitationFor(CREW_FOLLOWER).status).toBe("cancelled");
    });

    test("leaving Crew alone (no Admin or Moderator role lost) leaves the invitation open", async () => {
        await invite(CREW_FOLLOWER, ["moderators"]);
        sessionDid = ADMIN;
        expect((await updateUserGroupsAction(row(CREW_FOLLOWER), band, ["members"])).success).toBe(true);
        expect(invitationFor(CREW_FOLLOWER).status).toBe("pending");
    });
});

describe("7. every older refusal still holds", () => {
    test("a non-admin can't invite (a moderator, a follower)", async () => {
        expect((await invite(FOLLOWER, ["moderators"], MODERATOR)).success).toBe(false);
        expect((await invite(MODERATOR, ["admins"], FOLLOWER)).success).toBe(false);
        expect(invitations()).toHaveLength(0);
    });

    test("an inviter who is no longer an admin when the person accepts", async () => {
        await invite(FOLLOWER, ["admins"]);
        (fakeDb.col("Members").docs.find((m: any) => m.userDid === ADMIN) as any).userGroups = ["members"];
        const result = await accept(FOLLOWER);
        expect(result.success).toBe(false);
        expect(groupsOf(FOLLOWER)).toEqual(["members"]);
    });

    test("a follower who isn't the admin's connection can't be invited", async () => {
        expect(await invite(STRANGER, ["admins"])).toEqual({
            success: false,
            message: "You can only invite one of your accepted connections",
        });
    });

    test("only Admin or Moderator may be offered", async () => {
        const result = await invite(FOLLOWER, ["crew", "members"]);
        expect(result).toEqual({
            success: false,
            message: "Admin invitations can only offer the Admin or Moderator role",
        });
    });

    test("Admin or Moderator on a personal profile: refused for a follower", async () => {
        const result = await invite(FOLLOWER, ["moderators"], OWNER, personal);
        expect(result).toEqual({ success: false, message: "This role can't be given to this member." });
    });

    test("a pending detach request blocks an Admin offer, at sending and at accepting", async () => {
        detachPending = true;
        expect((await invite(FOLLOWER, ["admins"])).success).toBe(false);

        detachPending = false;
        await invite(FOLLOWER, ["admins"]);
        detachPending = true;
        expect((await accept(FOLLOWER)).success).toBe(false);
        expect(groupsOf(FOLLOWER)).toEqual(["members"]);
    });

    test("someone else can't accept the invitation", async () => {
        await invite(FOLLOWER, ["admins"]);
        sessionDid = CREW_FOLLOWER;
        const result = await acceptAdminInvitationAction(String(invitationFor(FOLLOWER)._id));
        expect(result).toEqual({ success: false, message: "Only the invited user can accept this invitation" });
        expect(groupsOf(FOLLOWER)).toEqual(["members"]);
        expect(groupsOf(CREW_FOLLOWER)).toEqual(["members", "crew"]);
    });
});

describe("9. invitations expire after 30 days", () => {
    const age = (did: string, days: number) => {
        invitationFor(did).createdAt = new Date(Date.now() - days * DAY);
    };

    test("29 days old: can still be accepted", async () => {
        await invite(FOLLOWER, ["moderators"]);
        age(FOLLOWER, 29);
        expect((await accept(FOLLOWER)).success).toBe(true);
    });

    test("31 days old: refused, the page says so, and it no longer opens the Followers page", async () => {
        await invite(FOLLOWER, ["moderators"]);
        age(FOLLOWER, 31);

        expect(await accept(FOLLOWER)).toEqual({ success: false, message: ADMIN_INVITATION_EXPIRED_MESSAGE });
        expect(groupsOf(FOLLOWER)).toEqual(["members"]);

        const page = await getAdminInvitationForInvitee(String(invitationFor(FOLLOWER)._id), FOLLOWER);
        expect(page?.invalidReason).toBe(ADMIN_INVITATION_EXPIRED_MESSAGE);
        expect(await hasPendingAdminInvitation({ _id: BAND_ID, circleType: "circle" } as any, FOLLOWER)).toBe(false);
    });

    test("an expired invitation doesn't block a new one; the old one is closed", async () => {
        await invite(FOLLOWER, ["moderators"]);
        age(FOLLOWER, 31);
        const oldId = String(invitationFor(FOLLOWER)._id);

        const again = await invite(FOLLOWER, ["moderators"]);
        expect(again.success).toBe(true);
        expect(invitations()).toHaveLength(2);
        expect(invitations().find((i) => String(i._id) === oldId).status).toBe("cancelled");
        const fresh = invitations().find((i) => String(i._id) !== oldId);
        expect(fresh.status).toBe("pending");

        sessionDid = FOLLOWER;
        expect((await acceptAdminInvitationAction(String(fresh._id))).success).toBe(true);
        expect(groupsOf(FOLLOWER)).toEqual(["members", "moderators"]);
    });
});

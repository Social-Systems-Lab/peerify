import { getCircleByHandle, isCirclePublished } from "@/lib/data/circle";
import { canViewUnpublishedCircle, getMember } from "@/lib/data/member";
import { Circle } from "@/models/models";
import { NextResponse } from "next/server";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import { isModuleEnabled } from "@/lib/auth/client-auth";
import { canViewProfileCirclesList } from "@/lib/data/profile-circles-access";
import { PROFILE_CIRCLES_MODULE } from "@/lib/peerify/profile-circles-list";
import { canViewFullPersonalProfile } from "@/lib/data/personal-profile-access";
import { isPlaylistOwner, PLAYLIST_MODULE } from "@/lib/peerify/playlist-access";

export async function POST(req: Request) {
    try {
        // The viewer comes from the session cookie (middleware forwards the visitor's Cookie
        // header), never from the body: this route is reachable from outside, and a claimed
        // userDid let anyone ask "may person X see circle Y / module Z?", e.g. whether a draft
        // handle exists or whether X is in a members-only group. A bad or missing token is a
        // signed-out viewer; middleware already cleared bad cookies before calling here.
        const { circleHandle, moduleHandle, circleRoot } = await req.json();
        const userDid = await getAuthenticatedUserDid().catch(() => undefined);

        // get circle
        let circle: Circle | null = null;
        if (circleHandle) {
            circle = await getCircleByHandle(circleHandle);
        } else {
            // user is authorized
            return NextResponse.json({ authenticated: true, authorized: true });
        }

        if (!circle) {
            return NextResponse.json({ notFound: true, notFoundType: "circle" }, { status: 404 });
        }

        if (!isCirclePublished(circle)) {
            const canViewUnpublished = await canViewUnpublishedCircle(circle, userDid);
            if (!canViewUnpublished) {
                return NextResponse.json({ notFound: true, notFoundType: "circle" }, { status: 404 });
            }
        }

        // The Playlist (item 73, Tim 2026-12-11): a personal profile's owner only, never in
        // enabledModules and whatever the access rules say. Signed out: sign in (as on every other tab,
        // so it says nothing). Anyone else, platform admins included, and any circle that isn't a
        // personal profile: not found.
        if (moduleHandle === PLAYLIST_MODULE) {
            if (!userDid && circle.circleType === "user") {
                return NextResponse.json({ authenticated: false, authorized: false });
            }
            if (!isPlaylistOwner(circle, userDid)) {
                return NextResponse.json({ notFound: true, notFoundType: "module" }, { status: 404 });
            }
            return NextResponse.json({ authenticated: true, authorized: true });
        }

        // Anyone who gets a personal profile's limited version (everyone but the owner,
        // superadmins and accepted connections) sees it on the home tab only, where the layout
        // renders it; every other tab is refused: sign in when signed out, access denied otherwise
        // (Tim, 2026-11-22). The bare /circles/<handle> URL passes: it only redirects to home.
        if (moduleHandle !== "home" && circleRoot !== true && !(await canViewFullPersonalProfile(circle, userDid))) {
            return NextResponse.json({ authenticated: !!userDid, authorized: false });
        }

        const isFundingRoute = moduleHandle === "funding";
        if (isFundingRoute && circle.circleType !== "circle") {
            return NextResponse.json({ notFound: true, notFoundType: "module" }, { status: 404 });
        }

        // Check if module is enabled using enabledModules.
        const moduleEnabled = isModuleEnabled(circle, moduleHandle);
        if (!moduleEnabled) {
            return NextResponse.json({ notFound: true, notFoundType: "module" }, { status: 404 });
        }

        // A personal profile's Circles list: its owner and platform admins only, whatever the
        // module's access rule says (Tim, 2026-11-15). Not found for everyone else.
        if (moduleHandle === PROFILE_CIRCLES_MODULE && !(await canViewProfileCirclesList(circle, userDid))) {
            return NextResponse.json({ notFound: true, notFoundType: "module" }, { status: 404 });
        }

        // Shifts is a separate module for routing/navigation, but shift records are task-backed
        // and intentionally reuse Tasks view permissions.
        const accessModuleHandle = moduleHandle === "shifts" ? "tasks" : moduleHandle;

        // Check access rules
        const accessRules = circle.accessRules || {};

        // First try module-specific access rule
        let allowedUserGroups = accessRules[accessModuleHandle]?.view;

        // If still not found, funding defaults to members-only and all other routes preserve the older everyone fallback.
        if (!allowedUserGroups) {
            allowedUserGroups = isFundingRoute ? ["admins", "moderators", "members"] : ["everyone"];
        }

        // if the module allows access to "everyone", consider it authorized
        if (allowedUserGroups.includes("everyone")) {
            return NextResponse.json({ authenticated: true, authorized: true });
        }

        // otherwise the user needs to be authenticated
        if (!userDid) {
            return NextResponse.json({ authenticated: false, authorized: false });
        }

        // check if user is in the user group that has access
        const membership = await getMember(userDid, circle._id);
        if (!membership) {
            return NextResponse.json({ authenticated: true, authorized: false });
        }

        const isUserAuthorized = allowedUserGroups.some((group) => membership.userGroups?.includes(group));
        return NextResponse.json({ authenticated: true, authorized: isUserAuthorized });
    } catch (error) {
        console.error("Error in /api/access:", error);
        return NextResponse.json({ error: true }, { status: 500 });
    }
}

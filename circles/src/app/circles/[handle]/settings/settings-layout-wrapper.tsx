"use client";

import { useIsCompact } from "@/components/utils/use-is-compact";
import { Circle, UserAndCircleInfo } from "@/models/models";
import { FormNav, NavItem } from "@/components/forms/form-nav";
import { useAtom } from "jotai";
import { userAtom } from "@/lib/data/atoms";
import { getUserOrCircleInfo } from "@/lib/utils/form";
import { usePathname } from "next/navigation";
import { isOwnerOrCircleAdmin } from "@/lib/auth/client-auth";
import { CommunityParticipationBanner } from "@/components/modules/community/community-participation-banner";
import { isPeerifyVenueIdentity } from "@/lib/peerify/artist-profile";
import { usesPresenceSettings } from "@/lib/legacy-offers-needs";

type SettingsForm = {
    name: string | UserAndCircleInfo;
    handle: string;
};

const settingsForms: SettingsForm[] = [
    {
        name: "About",
        handle: "about",
    },
    {
        name: {
            user: "Offers",
            circle: "Offers and needs",
        },
        handle: "presence",
    },
    {
        name: "Spaces",
        handle: "spaces",
    },
    {
        name: "Modules",
        handle: "pages",
    },
    {
        name: "User Groups",
        handle: "user-groups",
    },
    {
        name: "Access Rules",
        handle: "access-rules",
    },
    {
        name: "Follow Requests",
        handle: "membership-requests",
    },
    {
        name: "Crew Applications",
        handle: "crew-applications",
    },
    {
        name: "Event Host Requests",
        handle: "event-host-requests",
    },
    {
        name: "Questionnaire",
        handle: "questionnaire",
    },
    {
        name: "Server",
        handle: "server-settings",
    },
    {
        name: "Account Settings",
        handle: "subscription",
    },
    {
        name: "General",
        handle: "general",
    },
];

export type SettingsLayoutWrapperProps = {
    circle: Circle;
    children: React.ReactNode;
};

export const SettingsLayoutWrapper = ({ children, circle }: SettingsLayoutWrapperProps) => {
    const isCompact = useIsCompact();
    const isUser = circle.circleType === "user";
    const isVenue = isPeerifyVenueIdentity(circle);
    const [user] = useAtom(userAtom);
    const pathname = usePathname();
    const hideSettingsNav = pathname.endsWith("/settings/pledges") || pathname.endsWith("/settings/crew");
    // On a personal profile's own Settings/About page, the banner's "Complete profile" button
    // links back to this same page (readinessSubject === circle here), making it a dead,
    // self-referential no-op. The checklist is redundant there too — the actual picture/About
    // fields are right below. Everywhere else (other Settings subpages, or an artist/venue
    // circle's own Settings, where the button correctly points at the viewer's PERSONAL
    // profile instead) the banner is a real, functional link, so only suppress this one case.
    const isOwnAboutPage = isUser && pathname.endsWith("/settings/about");
    const navItems = settingsForms
        .filter((item) => {
            if (item.handle === "subscription") {
                return user?.handle === circle.handle;
            }

            // A person's own pop-up and private spaces: only on their own personal profile (the
            // page itself 404s for anyone else).
            if (item.handle === "spaces") {
                return isUser && user?.handle === circle.handle;
            }

            // Offers: personal profiles and venues only (Crew offers). For artists and plain circles it
            // was the legacy Kamooni "Offers and needs" page, hidden since 2026-12-06 (Tim): see
            // lib/legacy-offers-needs.ts. The page redirects them to About.
            if (item.handle === "presence") {
                return usesPresenceSettings(circle);
            }

            // Questionnaire is legacy Kamooni functionality (pre-join screening questions), not
            // currently relevant to Peerify. Intentionally hidden — not a bug.
            if (item.handle === "questionnaire") {
                return false;
            }

            // De-Kamooni: personal profiles aren't communities — hide circle-management
            // chrome that doesn't apply to an individual (Peerify has no "your circle" for fans).
            if (
                isUser &&
                (item.handle === "pages" ||
                    item.handle === "user-groups" ||
                    item.handle === "access-rules" ||
                    item.handle === "membership-requests" ||
                    item.handle === "crew-applications")
            ) {
                return false;
            }

            return true;
        })
        .map((item) => ({
            // Venue circles hide the Needs section on this page (see presence-settings-form.tsx),
            // making "Offers and needs" stale for them — a third case getUserOrCircleInfo/
            // UserAndCircleInfo (a shared user-vs-circle type used well beyond this one nav item,
            // e.g. dynamic-field.tsx form labels) has no notion of, so it's special-cased here
            // instead of widening that shared type for one label.
            name: item.handle === "presence" && isVenue ? "Offers" : getUserOrCircleInfo(item.name, isUser),
            handle: item.handle,
        })) as NavItem[];

    return (
        <div className="flex w-full flex-col">
            <div className="mx-auto w-full max-w-[1100px] px-0 md:px-4">
                {!isOwnAboutPage && (
                    <CommunityParticipationBanner
                        circle={circle}
                        viewerPersonalProfile={user}
                        isViewerOwnerOrAdmin={isOwnerOrCircleAdmin(user, circle)}
                        showChecklist
                    />
                )}
            </div>
            <div
                className="relative z-10 flex w-full"
                style={{
                    flexDirection: isCompact ? "column" : "row",
                    paddingTop: isCompact ? "0" : "20px",
                }}
            >
                {!hideSettingsNav && (
                    <div
                        className="relative z-10 flex flex-col items-center pb-2"
                        style={{
                            flex: isCompact ? "0" : "1",
                            alignItems: isCompact ? "normal" : "flex-end",
                            minWidth: isCompact ? "0px" : "272px",
                            paddingLeft: isCompact ? "0px" : "16px",
                        }}
                    >
                        <FormNav items={navItems} circle={circle} />
                    </div>
                )}
                {children}
            </div>
        </div>
    );
};

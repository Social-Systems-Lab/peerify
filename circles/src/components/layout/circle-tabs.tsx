// circle-tabs.tsx

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { playlistStatusAtom, userAtom } from "@/lib/data/atoms";
import { canSeePlaylistTab, isPlaylistOwner, PLAYLIST_MODULE } from "@/lib/peerify/playlist-access";
import { getMyPlaylistStatusAction } from "@/components/modules/music/favorite-actions";
import { canSeeProfileCirclesTab, PROFILE_CIRCLES_MODULE } from "@/lib/peerify/profile-circles-list";
import { canSeeFollowersLink } from "@/lib/peerify/follower-list";
import { useAtom } from "jotai";
import { useMemo, useCallback, useEffect, useState, useRef } from "react";
import type { Circle, Module } from "@/models/models";
import {
    features,
    getFeature,
    hiddenPublicModuleHandles,
    LOG_LEVEL_TRACE,
    logLevel,
    modules,
} from "@/lib/data/constants";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import { isPeerifyVenueIdentity } from "@/lib/peerify/artist-profile";

const PLAYLIST_TAB: Module = {
    name: "Playlist",
    handle: PLAYLIST_MODULE,
    description: "The songs you favourited. Only you can see it.",
    component: null,
};

type CircleTabsProps = {
    circle: Circle;
};

export function CircleTabs({ circle }: CircleTabsProps) {
    const pathname = usePathname();
    const [user] = useAtom(userAtom);
    const [playlistStatus, setPlaylistStatus] = useAtom(playlistStatusAtom);
    const isOwnPersonalProfile = isPlaylistOwner(circle, user?.did);

    // The owner's own Playlist flag, when the client doesn't have it for this account yet (e.g. after
    // signing in without a page load). Only ever asked on the person's own profile.
    useEffect(() => {
        if (!isOwnPersonalProfile || !user?.did || playlistStatus?.did === user.did) return;
        let cancelled = false;
        getMyPlaylistStatusAction()
            .then((status) => {
                if (!cancelled && status) setPlaylistStatus(status);
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [isOwnPersonalProfile, user?.did, playlistStatus?.did, setPlaylistStatus]);

    useEffect(() => {
        if (logLevel >= LOG_LEVEL_TRACE) {
            console.log("useEffect.CircleTab.1");
        }
    }, []);

    // Determine user's access groups for the current circle
    const userGroups = useMemo(() => {
        const membership = user?.memberships?.find((m) => m.circleId === circle?._id);
        return membership ? membership.userGroups : [];
    }, [user, circle?._id]);

    // Check if the user has access to a specific module
    const hasAccess = useCallback(
        (moduleHandle: string) => {
            // Shifts is exposed as its own module tab, but shift records and permissions
            // are task-backed in Phase 1.
            const accessModuleHandle = moduleHandle === "shifts" ? "tasks" : moduleHandle;
            // The Followers tab is for the circle's admins and moderators (a personal profile's owner);
            // everyone else sees only the follower count (privacy by default, 2026-11-07).
            if (moduleHandle === "followers" && !canSeeFollowersLink(circle, user)) return false;
            // A personal profile's Circles tab: its owner and platform admins only (2026-11-15).
            if (moduleHandle === PROFILE_CIRCLES_MODULE && !canSeeProfileCirclesTab(circle, user)) return false;
            let allowedUserGroups =
                circle.accessRules?.[accessModuleHandle]?.view ||
                getFeature(accessModuleHandle, "view")?.defaultUserGroups ||
                [];
            return (
                allowedUserGroups.includes("everyone") || userGroups.some((group) => allowedUserGroups.includes(group))
            );
        },
        [circle, user, userGroups],
    );

    // Community and Crew used to be force-enabled here regardless of the stored enabledModules
    // array (backfill-avoidance hacks from when those modules first shipped). Now that every
    // circle has been backfilled to actually store them (see the one-time migration run
    // alongside this change) and new circles get them set at creation (createCircle() in
    // circle.ts), enabledModules is the single source of truth — same as every other module
    // below — so Settings → Modules toggles reliably control tab visibility.

    const enabledModules = useMemo(() => {
        // loop through all modules and check if they are enabled for the circle
        let moduleList: string[] = [];
        if (!circle.enabledModules && !isPeerifyVenueIdentity(circle)) {
            return moduleList;
        }

        const effectiveEnabledModules = Array.from(
            new Set([
                ...(circle.enabledModules ?? []),
                ...(isPeerifyVenueIdentity(circle) ? ["events"] : []),
            ]),
        ).filter((moduleHandle) => {
            // Crew has a second, independent control on top of enabledModules: the About
            // settings page's crewEnabled boolean, which also gates Crew UI elsewhere (profile
            // preview, home widgets) — matches the same veto in isModuleEnabled() (client-auth.ts).
            if (moduleHandle === "crew" && circle.crewEnabled === false) {
                return false;
            }
            return true;
        });

        for (let moduleHandle of modules.map((m) => m.handle)) {
            let isModuleEnabled = effectiveEnabledModules?.includes(moduleHandle);
            if (isModuleEnabled && hasAccess(moduleHandle)) {
                moduleList.push(moduleHandle);
            }
        }
        return moduleList;
    }, [circle, hasAccess]);

    const showPlaylistTab = canSeePlaylistTab(circle, user, playlistStatus);

    // Filter modules based on enabledModules and excludeFromMenu
    const visibleModules = useMemo(() => {
        const list = enabledModules
            .filter((moduleHandle) => {
                let m = modules.find((x) => x.handle === moduleHandle);
                return m && !hiddenPublicModuleHandles.includes(moduleHandle) && hasAccess(moduleHandle);
            })
            .map((moduleHandle) => modules.find((x) => x.handle === moduleHandle)!);
        // The Playlist (item 73): not a module in the modules list or enabledModules, so it can never be
        // switched on in settings or seen by anyone else. Second, after Home, for the owner only.
        if (showPlaylistTab) {
            const homeIndex = list.findIndex((m) => m.handle === "home");
            list.splice(homeIndex + 1, 0, PLAYLIST_TAB);
        }
        return list;
    }, [enabledModules, hasAccess, showPlaylistTab]);

    const [visibleTabs, setVisibleTabs] = useState<Module[]>([]);
    const [hiddenTabs, setHiddenTabs] = useState<Module[]>([]);
    const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
    const tabsContainerRef = useRef<HTMLDivElement>(null);
    const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
    const moreButtonRef = useRef<HTMLButtonElement>(null);

    // Generate the correct path for a module based on default circle status
    const getPath = useCallback(
        (moduleHandle: string) => {
            if (moduleHandle === "settings") {
                return `/circles/${circle.handle}/${moduleHandle}/about`;
            }

            return `/circles/${circle.handle}/${moduleHandle}`;
        },
        [circle.handle],
    );

    const activeModule = useMemo(() => {
        return visibleModules.find((module) => pathname.startsWith(getPath(module.handle)));
    }, [visibleModules, pathname, getPath]);

    useEffect(() => {
        const calculateVisibleTabs = () => {
            if (!tabsContainerRef.current || visibleModules.length === 0) {
                setVisibleTabs(visibleModules);
                setHiddenTabs([]);
                return;
            }

            const containerWidth = tabsContainerRef.current.offsetWidth;
            let currentWidth = 0;
            const newVisibleTabs: Module[] = [];
            const newHiddenTabs: Module[] = [];
            // Get the actual width if possible, otherwise estimate
            const moreButtonWidth = moreButtonRef.current?.offsetWidth || 100;

            tabRefs.current = tabRefs.current.slice(0, visibleModules.length); // Ensure refs array matches modules

            // Determine which tabs fit
            for (let i = 0; i < visibleModules.length; i++) {
                const tabModule = visibleModules[i];
                const tabElement = tabRefs.current[i];
                // Use offsetWidth if available, otherwise estimate
                const tabWidth = tabElement?.offsetWidth || 100;

                // Calculate width needed *if* this tab is added AND a "More" button is potentially needed later
                // A "More" button is needed if this isn't the last tab OR if we already decided previous tabs must be hidden
                const requiresMoreButton = i < visibleModules.length - 1 || newHiddenTabs.length > 0;
                // Calculate the potential total width IF this tab remains visible
                // Add the 'more' button width only if we anticipate needing it (i.e., if this isn't the last possible visible tab)
                const potentialTotalWidth = currentWidth + tabWidth + (requiresMoreButton ? moreButtonWidth : 0);

                if (potentialTotalWidth <= containerWidth || newVisibleTabs.length === 0) {
                    // Ensure at least one tab is visible if possible
                    newVisibleTabs.push(tabModule);
                    currentWidth += tabWidth;
                } else {
                    // This tab and all remaining tabs go into the hidden list
                    newHiddenTabs.push(...visibleModules.slice(i));
                    break; // No need to check further tabs
                }
            }

            // Final check: If we have hidden tabs, ensure the visible tabs + More button fit.
            // If not, move visible tabs to hidden until it fits.
            while (
                newHiddenTabs.length > 0 &&
                newVisibleTabs.length > 0 && // Keep at least one visible tab if possible
                currentWidth + moreButtonWidth > containerWidth
            ) {
                const lastVisible = newVisibleTabs.pop();
                if (lastVisible) {
                    const lastVisibleElement = tabRefs.current[newVisibleTabs.length]; // Get ref of the moved tab
                    const lastVisibleWidth = lastVisibleElement?.offsetWidth || 100;
                    currentWidth -= lastVisibleWidth; // Subtract its width
                    newHiddenTabs.unshift(lastVisible); // Add to the beginning of hidden tabs
                } else {
                    break; // Should not happen if newVisibleTabs.length > 0
                }
            }

            setVisibleTabs(newVisibleTabs);
            setHiddenTabs(newHiddenTabs);
        };

        calculateVisibleTabs(); // Initial calculation

        const resizeObserver = new ResizeObserver(() => {
            // Debounce or throttle might be good here in a real app
            calculateVisibleTabs();
        });
        let observedElement = tabsContainerRef.current; // Capture the value for cleanup

        if (observedElement) {
            resizeObserver.observe(observedElement);
        }

        // Also recalculate when modules change (e.g., permissions change)
        // No need to call calculateVisibleTabs() again here, ResizeObserver handles initial size

        return () => {
            if (observedElement) {
                resizeObserver.unobserve(observedElement);
            }
            resizeObserver.disconnect();
        };
    }, [visibleModules, getPath]); // Rerun when modules list changes or getPath changes (circle handle)

    const activeTabInMore = hiddenTabs.find((module) => pathname.startsWith(getPath(module.handle)));

    return (
        <div id="circle-tabs">
            <div className="mx-auto max-w-6xl px-4 pt-2">
                <nav ref={tabsContainerRef} className="flex items-center gap-1 overflow-hidden" aria-label="Tabs">
                    {visibleTabs.map((tabModule, index) => {
                        const modulePath = getPath(tabModule.handle);
                        const isActive = pathname.startsWith(modulePath);

                        return (
                            <Link
                                key={tabModule.handle}
                                ref={(el) => {
                                    tabRefs.current[index] = el;
                                }}
                                href={modulePath}
                                className={cn(
                                    "whitespace-nowrap rounded-t-lg px-4 py-2 text-sm font-medium",
                                    isActive
                                        ? "border-b-2 border-primary text-primary"
                                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                                )}
                            >
                                {tabModule.name}
                            </Link>
                        );
                    })}

                    {hiddenTabs.length > 0 && (
                        <DropdownMenu open={isMoreMenuOpen} onOpenChange={setIsMoreMenuOpen}>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    ref={moreButtonRef}
                                    variant="ghost"
                                    size="sm"
                                    className={cn(
                                        "flex items-center gap-1 rounded-b-none rounded-t-lg px-4 py-2 text-sm font-medium",
                                        activeTabInMore
                                            ? "border-b-2 border-primary text-primary"
                                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                                        isMoreMenuOpen && "bg-muted", // Indicate open state
                                    )}
                                >
                                    {activeTabInMore ? activeTabInMore.name : "More"}
                                    <ChevronDown
                                        className={cn("h-4 w-4 transition-transform", isMoreMenuOpen && "rotate-180")}
                                    />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                {hiddenTabs.map((tabModule) => {
                                    const modulePath = getPath(tabModule.handle);
                                    const isActive = pathname.startsWith(modulePath);
                                    return (
                                        <DropdownMenuItem key={tabModule.handle} asChild>
                                            <Link
                                                href={modulePath}
                                                className={cn("w-full", isActive && "font-semibold text-primary")}
                                            >
                                                {tabModule.name}
                                            </Link>
                                        </DropdownMenuItem>
                                    );
                                })}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </nav>
            </div>
        </div>
    );
}

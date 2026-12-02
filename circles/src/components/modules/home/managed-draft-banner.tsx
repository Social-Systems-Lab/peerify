"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PublishManagedProfileButton } from "@/components/profiles/publish-managed-profile-button";
import { DRAFT_BANNER_READY, draftBannerStillNeeded } from "@/lib/peerify/draft-banner-copy";

type ManagedDraftBannerProps = {
    circleId?: string;
    // Server-computed (getDraftPublishMissing): what's still needed before publishing, in the
    // checklist's words, the creator's email confirmation included (F24). Empty: it can be published.
    missing: string[];
    // "Continue setup": the viewer's own pilot artist circle with setup steps left (not just the email).
    showContinueSetup: boolean;
};

// The Draft banner on a draft profile's home page, for those who can edit it (moved out of
// HomeContent for F24, Tim 2026-12-01).
export function ManagedDraftBanner({ circleId, missing, showContinueSetup }: ManagedDraftBannerProps) {
    const router = useRouter();
    const stillNeeded = missing.length > 0 ? draftBannerStillNeeded(missing) : null;

    return (
        <div
            data-managed-draft-banner
            className="mb-4 flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
            <p>
                <span className="font-semibold">Draft profile</span> — only admins and moderators can see this.{" "}
                {stillNeeded ?? DRAFT_BANNER_READY}
            </p>
            <div className="flex shrink-0 items-center gap-2">
                {/* Only for the pilot-auto-provisioned circle the guided wizard actually knows how
                    to resume — a manually-created (CircleWizard) managed identity isn't reachable
                    from /onboarding/pilot, which would otherwise silently land the owner on the
                    fan path instead of this circle. */}
                {showContinueSetup ? (
                    <Button
                        variant="outline"
                        size="sm"
                        className="border-amber-900 text-amber-900 hover:bg-amber-100"
                        onClick={() => {
                            // A plain <Link> here can resolve to a stale RSC payload for /onboarding/pilot
                            // cached from earlier in this browser session, because the route has no
                            // distinguishing search params and no loading.tsx to force a real fetch on
                            // click; router.refresh() right after navigating (the idiom PilotOnboardingFlow's
                            // advanceStep uses) makes page.tsx's resume-point logic actually run.
                            router.push("/onboarding/pilot");
                            router.refresh();
                        }}
                    >
                        Continue setup
                    </Button>
                ) : null}
                {circleId ? (
                    <PublishManagedProfileButton
                        circleId={circleId}
                        label="Publish profile"
                        className="bg-amber-900 text-white hover:bg-amber-800"
                        disabled={missing.length > 0}
                        disabledReason={stillNeeded ?? undefined}
                    />
                ) : null}
            </div>
        </div>
    );
}

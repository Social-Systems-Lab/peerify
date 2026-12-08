import Image from "next/image";
import type { Circle } from "@/models/models";
import { cn } from "@/lib/utils";

type UserStatusBadgeProps = {
    user: Pick<Circle, "circleType" | "isFoundingMember" | "foundingMemberNumber" | "isVerified" | "verificationStatus"> | null | undefined;
    className?: string;
};

// Next to an author's name on posts, comments and forum posts: the Founding Member badge, or nothing.

export function UserStatusBadge({ user, className }: UserStatusBadgeProps) {
    if (!user || user.circleType !== "user") {
        return null;
    }

    const isFoundingMember = user.isFoundingMember === true;

    if (isFoundingMember) {
        return (
            <span
                className={cn(
                    "inline-flex items-center rounded-full bg-[hsl(var(--founding-member-bg))] px-2 py-1 text-xs font-medium text-[hsl(var(--founding-member-foreground))]",
                    className,
                )}
            >
                <Image
                    src="/images/member-badge.png"
                    alt="Member Badge"
                    width={16}
                    height={16}
                    className="mr-1 h-4 w-4"
                />
                Founding Member
            </span>
        );
    }

    // No profile-status badge (Tim, 2026-12-08): only complete profiles can post or comment, so
    // "Complete profile" next to an author carried no information. Founding Member stays.
    return null;
}

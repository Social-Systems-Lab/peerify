// sending-as.tsx: the line above the Messages box saying who a message goes out from.
// Tim, 2026-12-17: messages always go out from the signed-in personal account (sendMessageAction
// has no acting identity), even while acting as a band or venue in the profile switcher. Until
// messaging as a profile exists (BACKLOG 23/24), this line makes that visible.
"use client";

import { UserPicture } from "@/components/modules/members/user-picture";
import { Circle, UserPrivate } from "@/models/models";

type SendingAsProps = {
    user: UserPrivate | undefined;
    acting: Circle | undefined;
};

export const SendingAs = ({ user, acting }: SendingAsProps) => {
    if (!user) return null;
    const actingAsProfile = !!acting && acting._id !== user._id;
    return (
        <div className="mb-1 flex min-w-0 items-center gap-2 px-1 text-xs text-gray-500" data-testid="sending-as">
            <UserPicture name={user.name} picture={user.picture?.url} size="18px" />
            <span className="min-w-0 truncate">
                Sending as <span className="font-medium text-gray-700">{user.name}</span>
                {actingAsProfile && <> · not as {acting.name}: messaging as a profile isn&apos;t available yet</>}
            </span>
        </div>
    );
};

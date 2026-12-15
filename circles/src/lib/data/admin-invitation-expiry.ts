// Admin invitations expire 30 days after they were sent (item 64, Tim's decision 2026-12-15).
// Kept in its own module with no imports so member.ts, follower-list-access.ts and notifications.ts
// can share it without an import cycle through admin-invitations.ts.

export const ADMIN_INVITATION_LIFETIME_DAYS = 30;
export const ADMIN_INVITATION_LIFETIME_MS = ADMIN_INVITATION_LIFETIME_DAYS * 24 * 60 * 60 * 1000;

export const ADMIN_INVITATION_EXPIRED_MESSAGE = "This invitation has expired. Ask an admin to send a new one.";

export const adminInvitationExpiryCutoff = (now: Date = new Date()): Date =>
    new Date(now.getTime() - ADMIN_INVITATION_LIFETIME_MS);

// An invitation without a createdAt counts as expired, as the query filter below can't match it.
export const isAdminInvitationExpired = (invitation: { createdAt?: Date | null }, now: Date = new Date()): boolean =>
    !(invitation.createdAt instanceof Date) ||
    invitation.createdAt.getTime() < adminInvitationExpiryCutoff(now).getTime();

// The filter for an invitation that can still be answered: pending and not yet expired. Every
// "is there a pending invitation" lookup uses it, so an expired one stops showing anywhere.
export const activeAdminInvitationFilter = (now: Date = new Date()) => ({
    status: "pending" as const,
    createdAt: { $gte: adminInvitationExpiryCutoff(now) },
});

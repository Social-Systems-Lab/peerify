import { ObjectId } from "mongodb";
import { Circles, Notifications } from "./db";
import { sendEmail } from "./email";
import type { NotificationType } from "@/models/models";

// Digest safety (reviews build plan, step 9b, 2026-12-08). A notification counts toward a digest only if
// it is unread, has never been emailed (lastEmailedAt unset) and was created between 24 and 48 hours ago.
// So a first run after the job has been off can't flood (only the last two days count, whatever piled
// up), and nothing is ever emailed twice. Before this, any unread notification older than a day counted,
// with no upper limit and no "already emailed" check: the same "N unread messages" email went out every
// day for as long as they stayed unread.
const HOUR_MS = 60 * 60 * 1000;
export const DIGEST_WINDOW_NEWEST_MS = 24 * HOUR_MS;
export const DIGEST_WINDOW_OLDEST_MS = 48 * HOUR_MS;
// At most one digest per user in this time. Shorter than a day so that, with hourly runs, a notification
// that enters the window just after a user's digest still goes out in a later run before it leaves it.
export const DIGEST_MIN_GAP_MS = 20 * HOUR_MS;
const DEFAULT_PROCESS_LIMIT = 100;

const DIGEST_CATEGORY_DEFINITIONS = [
    {
        preferenceKey: "emailMissedMessages",
        notificationTypes: ["pm_received"],
        summaryLabel: "unread direct message",
        defaultEnabled: true,
    },
    {
        preferenceKey: "emailTaskAssigned",
        notificationTypes: ["task_assigned"],
        summaryLabel: "task assignment",
        defaultEnabled: false,
    },
    {
        preferenceKey: "emailTaskUpdates",
        notificationTypes: ["task_changes_requested", "task_verified", "task_status_changed"],
        summaryLabel: "task update",
        defaultEnabled: false,
    },
    {
        preferenceKey: "emailVerificationUpdates",
        notificationTypes: ["user_verification_clarification_requested", "user_verification_reply_received"],
        summaryLabel: "verification or admin thread needing your response",
        defaultEnabled: false,
    },
] as const;

type DigestCategoryDefinition = (typeof DIGEST_CATEGORY_DEFINITIONS)[number];
type ActionableNotificationType = DigestCategoryDefinition["notificationTypes"][number];

type DigestCandidateUser = {
    _id: ObjectId;
    did: string;
    email: string;
    name?: string;
    handle?: string;
    emailMissedMessages?: boolean;
    emailTaskAssigned?: boolean;
    emailTaskUpdates?: boolean;
    emailVerificationUpdates?: boolean;
    lastActionableEmailDigestAt?: Date;
};

const getEmailBaseUrl = (): string => (process.env.CIRCLES_URL || "http://localhost:3000").replace(/\/+$/, "");

const pluralize = (count: number, singular: string): string => (count === 1 ? singular : `${singular}s`);

const isCategoryEnabled = (user: DigestCandidateUser, category: DigestCategoryDefinition): boolean => {
    const value = user[category.preferenceKey];
    if (category.defaultEnabled) {
        return value !== false;
    }

    return value === true;
};

const buildDigestSummaryLines = (counts: Map<string, number>): string[] =>
    DIGEST_CATEGORY_DEFINITIONS.flatMap((category) => {
        const count = counts.get(category.preferenceKey) || 0;
        if (count <= 0) {
            return [];
        }

        return [`${count} ${pluralize(count, category.summaryLabel)}`];
    });

const markNotificationsEmailed = async (notificationIds: ObjectId[], sentAt: Date) => {
    if (!notificationIds.length) {
        return;
    }

    await Notifications.updateMany({ _id: { $in: notificationIds } }, { $set: { lastEmailedAt: sentAt } });
};

const markUserDigestSent = async (userId: ObjectId, sentAt: Date) => {
    await Circles.updateOne(
        { _id: userId },
        {
            $set: {
                lastActionableEmailDigestAt: sentAt,
            },
        },
    );
};

const ALL_DIGEST_NOTIFICATION_TYPES: NotificationType[] = DIGEST_CATEGORY_DEFINITIONS.flatMap((category) => [
    ...category.notificationTypes,
]);

type WindowNotification = { _id: ObjectId; userId: string; type: NotificationType };

// The notifications that may go into a digest now: unread, never emailed, created in the window.
const getWindowNotifications = async (now: Date): Promise<WindowNotification[]> =>
    (await Notifications.find(
        {
            isRead: false,
            lastEmailedAt: { $exists: false },
            type: { $in: ALL_DIGEST_NOTIFICATION_TYPES },
            createdAt: {
                $gt: new Date(now.getTime() - DIGEST_WINDOW_OLDEST_MS),
                $lte: new Date(now.getTime() - DIGEST_WINDOW_NEWEST_MS),
            },
        },
        { projection: { _id: 1, userId: 1, type: 1 } },
    ).toArray()) as unknown as WindowNotification[];

const getCandidateUsers = async (
    dids: string[],
    lastDigestCutoff: Date,
    limit: number,
): Promise<DigestCandidateUser[]> =>
    (await Circles.find(
        {
            circleType: "user",
            did: { $in: dids, $type: "string", $ne: "" },
            email: { $exists: true, $type: "string", $ne: "" },
            // No digest to an address marked unconfirmed (2026-11-29): it may be a stranger's address a bot
            // signed up with, or an account a superadmin made that the owner hasn't claimed yet. Every
            // account made since email verification has the field; legacy accounts without it keep
            // their digests.
            isEmailVerified: { $ne: false },
            $or: [
                { emailMissedMessages: { $ne: false } },
                { emailTaskAssigned: true },
                { emailTaskUpdates: true },
                { emailVerificationUpdates: true },
            ],
            $and: [
                {
                    $or: [
                        { lastActionableEmailDigestAt: { $exists: false } },
                        { lastActionableEmailDigestAt: { $lte: lastDigestCutoff } },
                    ],
                },
            ],
        },
        {
            projection: {
                did: 1,
                email: 1,
                name: 1,
                handle: 1,
                emailMissedMessages: 1,
                emailTaskAssigned: 1,
                emailTaskUpdates: 1,
                emailVerificationUpdates: 1,
                lastActionableEmailDigestAt: 1,
            },
        },
    )
        .sort({ lastActionableEmailDigestAt: 1, _id: 1 })
        .limit(Math.max(1, limit))
        .toArray()) as DigestCandidateUser[];

const getEnabledNotificationTypes = (user: DigestCandidateUser): NotificationType[] =>
    DIGEST_CATEGORY_DEFINITIONS.flatMap((category) =>
        isCategoryEnabled(user, category) ? [...category.notificationTypes] : [],
    );

export type DigestRunOptions = {
    limit?: number;
    // Count only: nothing is sent and nothing is written. Works without Postmark configured.
    dryRun?: boolean;
    now?: Date;
};

// Counts only, never names, addresses or DIDs: the route returns this as is.
export type DigestRunStats = {
    dryRun: boolean;
    emailConfigured: boolean;
    windowFrom: string;
    windowTo: string;
    windowNotifications: number;
    usersWithWindowNotifications: number;
    scannedUsers: number;
    eligibleUsers: number;
    sent: number;
    skipped: number;
    failed: number;
};

export const processDailyActionableEmailDigests = async (options: DigestRunOptions = {}): Promise<DigestRunStats> => {
    const now = options.now ?? new Date();
    const limit = options.limit ?? DEFAULT_PROCESS_LIMIT;
    const dryRun = !!options.dryRun;
    const emailConfigured = !!process.env.POSTMARK_API_TOKEN && !!process.env.POSTMARK_SENDER_EMAIL;
    const stats: DigestRunStats = {
        dryRun,
        emailConfigured,
        windowFrom: new Date(now.getTime() - DIGEST_WINDOW_OLDEST_MS).toISOString(),
        windowTo: new Date(now.getTime() - DIGEST_WINDOW_NEWEST_MS).toISOString(),
        windowNotifications: 0,
        usersWithWindowNotifications: 0,
        scannedUsers: 0,
        eligibleUsers: 0,
        sent: 0,
        skipped: 0,
        failed: 0,
    };

    if (!dryRun && !emailConfigured) {
        return stats;
    }

    const windowNotifications = await getWindowNotifications(now);
    const byUser = new Map<string, WindowNotification[]>();
    for (const notification of windowNotifications) {
        if (!notification.userId) continue;
        byUser.set(notification.userId, [...(byUser.get(notification.userId) ?? []), notification]);
    }
    stats.windowNotifications = windowNotifications.length;
    stats.usersWithWindowNotifications = byUser.size;
    if (!byUser.size) {
        return stats;
    }

    const candidateUsers = await getCandidateUsers(
        Array.from(byUser.keys()),
        new Date(now.getTime() - DIGEST_MIN_GAP_MS),
        limit,
    );
    const baseUrl = getEmailBaseUrl();

    for (const user of candidateUsers) {
        stats.scannedUsers += 1;

        const enabledNotificationTypes = getEnabledNotificationTypes(user);
        const unreadNotifications = (byUser.get(user.did) ?? []).filter((notification) =>
            enabledNotificationTypes.includes(notification.type),
        );
        if (!unreadNotifications.length) {
            stats.skipped += 1;
            continue;
        }

        const counts = new Map<string, number>();
        for (const category of DIGEST_CATEGORY_DEFINITIONS) {
            if (!isCategoryEnabled(user, category)) {
                continue;
            }

            const notificationTypes = category.notificationTypes as readonly ActionableNotificationType[];
            const count = unreadNotifications.filter((notification) =>
                notificationTypes.includes(notification.type as ActionableNotificationType),
            ).length;
            if (count > 0) {
                counts.set(category.preferenceKey, count);
            }
        }

        const summaryLines = buildDigestSummaryLines(counts);
        if (!summaryLines.length) {
            stats.skipped += 1;
            continue;
        }

        stats.eligibleUsers += 1;
        if (dryRun) {
            continue;
        }

        try {
            await sendEmail({
                to: user.email,
                templateAlias: "notification-reminder",
                templateModel: {
                    name: user.name || user.handle || "there",
                    notifications: summaryLines,
                    actionUrl: baseUrl,
                    productUrl: baseUrl,
                    introText: "You have unread activity on Peerify from yesterday.",
                    bodyText: "Here is what is still waiting for you.",
                    summaryText: summaryLines.join(" • "),
                    actionText: "Open Peerify",
                },
            });

            // Only the notifications this email counted: each is emailed once, never again.
            await Promise.all([
                markNotificationsEmailed(
                    unreadNotifications
                        .map((notification) => notification._id)
                        .filter((id): id is ObjectId => id instanceof ObjectId),
                    now,
                ),
                markUserDigestSent(user._id, now),
            ]);

            stats.sent += 1;
        } catch (error) {
            console.error(`Failed to send actionable email digest to ${user.did}:`, error);
            stats.failed += 1;
        }
    }

    return stats;
};

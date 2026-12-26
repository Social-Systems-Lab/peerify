import { Circles, Events, EventRsvps, Feeds, Posts, EventInvitations, Members } from "./db";
import { migrateEventTasksToCircle } from "./task";
import { ObjectId } from "mongodb";
import { RRule, RRuleSet, rrulestr } from "rrule";
import {
    Event,
    EventDisplay,
    EventStage,
    EventRsvp,
    Circle,
    Post,
    Media,
    EventInvitation,
    Location,
    PeerifyEventAccessMode,
    PeerifyEventLocationDisclosure,
    PeerifyEventMetadata,
    PeerifyEventVenueDisclosure,
} from "@/models/models";
import { IDENTITY_CIRCLE_PROJECTION } from "./circle";
import { createPost } from "./feed";
import { upsertVbdEvents } from "./vdb";
import { notifyEventInvitation } from "./notifications";
import { getUserPrivate } from "./user";
import { isAuthorized } from "../auth/auth";
import { features } from "./constants";
import { getCircleById, isCirclePublished, resolveViewerIsAdmin } from "./circle";
import { isAcceptedConnectionForUserDid } from "./relationships";
import { canViewUnpublishedCircle, isCircleAdmin, isCircleAdminOfAny } from "./member";
import { isPeerifyManagedIdentity } from "@/lib/peerify/artist-profile";
import { placesTakenExpr } from "@/lib/events/guest-capacity";
import { EVENT_HAS_ENDED, eventHasEnded } from "@/lib/events/guest-attendance";
import { stripEventHost } from "@/lib/events/event-host-rules";
import { trimEventForSingleEventEditor } from "@/lib/events/single-event-editor";

// Safe projection for event queries
export const SAFE_EVENT_PROJECTION = {
    _id: 1,
    circleId: 1,
    additionalArtistCircleIds: 1,
    artistAdminCircleIds: 1,
    createdBy: 1,
    createdAt: 1,
    updatedAt: 1,
    title: 1,
    description: 1,
    stage: 1,
    userGroups: 1,
    location: 1,
    metadata: 1,
    commentPostId: 1,
    noticeboardPostId: 1,
    publishToNoticeboard: 1,
    images: 1,
    isVirtual: 1,
    virtualUrl: 1,
    isHybrid: 1,
    startAt: 1,
    endAt: 1,
    allDay: 1,
    categories: 1,
    causes: 1,
    tags: 1,
    capacity: 1,
    visibility: 1,
    invitations: 1,
    recurrence: 1,
} as const;

const PUBLIC_EVENT_PROJECTION = {
    _id: 1,
    circleId: 1,
    additionalArtistCircleIds: 1,
    artistAdminCircleIds: 1,
    createdBy: 1,
    createdAt: 1,
    updatedAt: 1,
    title: 1,
    description: 1,
    stage: 1,
    location: 1,
    metadata: 1,
    images: 1,
    isVirtual: 1,
    virtualUrl: 1,
    isHybrid: 1,
    startAt: 1,
    endAt: 1,
    allDay: 1,
    categories: 1,
    causes: 1,
    tags: 1,
    capacity: 1,
    visibility: 1,
    recurrence: 1,
} as const;

type Range = { from?: Date; to?: Date };
// Events whose audience (userGroups) includes everyone; an empty or missing list is the schema
// default from before the audience picker existed. The logged-out paths only ever serve these
// (leak round 3, H5, 2026-11-05).
const OPEN_AUDIENCE_MATCH = { $or: [{ userGroups: null }, { userGroups: { $size: 0 } }, { userGroups: "everyone" }] };
const RECURRING_INSTANCE_ID_PATTERN = /^([a-f\d]{24})_(\d+)$/i;
const DEFAULT_PUBLIC_LOCATION_DISCLOSURE: PeerifyEventLocationDisclosure = "public";
const DEFAULT_PUBLIC_VENUE_DISCLOSURE: PeerifyEventVenueDisclosure = "public";
const DEFAULT_PUBLIC_ACCESS_MODE: PeerifyEventAccessMode = "open_rsvp";
const DEFAULT_PUBLIC_MAP_AREA_RADIUS_KM = 3;
const SECRET_LOCATION_LABEL = "Location revealed after acceptance";
const TBD_LOCATION_LABEL = "Location to be announced";

function getPeerifyEventMetadata(event: Pick<EventDisplay, "metadata">): PeerifyEventMetadata {
    const peerify = event.metadata?.peerify;
    if (!peerify || typeof peerify !== "object" || Array.isArray(peerify)) {
        return {};
    }

    return peerify;
}

function getPeerifyEventLocationDisclosure(event: EventDisplay): PeerifyEventLocationDisclosure {
    const disclosure = getPeerifyEventMetadata(event).locationDisclosure;
    return disclosure ?? DEFAULT_PUBLIC_LOCATION_DISCLOSURE;
}

function getPublicLocationLabel(event: EventDisplay, fallback: string): string {
    const label = getPeerifyEventMetadata(event).publicLocationLabel?.trim();
    return label || fallback;
}

function buildPublicLabelLocation(label: string): Location {
    return {
        precision: 2,
        country: undefined,
        region: undefined,
        city: label,
        street: undefined,
        lngLat: undefined,
    };
}

function sanitizePeerifyPublicMapLocation(location?: Location): Location | undefined {
    if (!location?.lngLat) {
        return undefined;
    }

    return {
        precision: Math.min(location.precision ?? 2, 2),
        country: location.country,
        region: location.region,
        city: location.city,
        street: undefined,
        lngLat: location.lngLat,
    };
}

function sanitizeApproximatePublicLocation(event: EventDisplay): Location | undefined {
    const label = getPeerifyEventMetadata(event).publicLocationLabel?.trim();
    if (label) {
        return buildPublicLabelLocation(label);
    }

    if (!event.location) {
        return undefined;
    }

    return {
        ...event.location,
        precision: Math.min(event.location.precision ?? 2, 2),
        street: undefined,
        lngLat: undefined,
    };
}

export function getNormalizedPeerifyEventMetadata(
    event: EventDisplay,
): Required<Pick<PeerifyEventMetadata, "locationDisclosure" | "venueDisclosure" | "accessMode">> &
    PeerifyEventMetadata {
    const peerify = getPeerifyEventMetadata(event);
    return {
        ...peerify,
        locationDisclosure: peerify.locationDisclosure ?? DEFAULT_PUBLIC_LOCATION_DISCLOSURE,
        venueDisclosure: peerify.venueDisclosure ?? DEFAULT_PUBLIC_VENUE_DISCLOSURE,
        accessMode: peerify.accessMode ?? DEFAULT_PUBLIC_ACCESS_MODE,
    };
}

function sanitizePeerifyPublicEventMetadata(event: EventDisplay): EventDisplay["metadata"] {
    const peerify = getNormalizedPeerifyEventMetadata(event);
    const locationDisclosure = getPeerifyEventLocationDisclosure(event);
    const publicPeerify: PeerifyEventMetadata = {
        locationDisclosure: peerify.locationDisclosure,
        venueDisclosure: peerify.venueDisclosure,
        accessMode: peerify.accessMode,
        publicMapDisplay: locationDisclosure === "public" ? "exact" : "area",
    };

    const publicMapLocation = sanitizePeerifyPublicMapLocation(peerify.publicMapLocation);
    if (publicMapLocation) {
        publicPeerify.publicMapLocation = publicMapLocation;
        if (locationDisclosure !== "public") {
            publicPeerify.publicMapRadiusKm = DEFAULT_PUBLIC_MAP_AREA_RADIUS_KM;
        }
    }

    if (peerify.publicLocationLabel) {
        publicPeerify.publicLocationLabel = peerify.publicLocationLabel;
    }

    if (peerify.venueDisclosure === "public" && peerify.venueCircleId) {
        publicPeerify.venueCircleId = peerify.venueCircleId;
    }

    // Pricing is informational only, but still gated on `ticketed` for anonymous/public viewers
    // exactly as it is for authenticated ones (event-detail.tsx) — this allowlist previously
    // dropped all four fields unconditionally, silently hiding pricing from every logged-out
    // visitor of a ticketed, published event regardless of the toggle.
    if (peerify.ticketed === true && typeof peerify.price === "number") {
        publicPeerify.ticketed = true;
        publicPeerify.price = peerify.price;
        publicPeerify.currency = peerify.currency;
        if (peerify.paymentInfo) {
            publicPeerify.paymentInfo = peerify.paymentInfo;
        }
    }

    return { peerify: publicPeerify };
}

/** An online event's join link is gated when its access mode isn't open RSVP (D1). */
export const isJoinLinkGated = (event: EventDisplay): boolean =>
    !!event.virtualUrl && getNormalizedPeerifyEventMetadata(event).accessMode !== "open_rsvp";

/**
 * Whether this viewer gets the join link (virtualUrl): always for open-RSVP events; otherwise only
 * the event's managers (canManageEvent) and its invitees, not declined (leak round 3, M1 / D1).
 */
export const canViewerGetJoinLink = async (event: EventDisplay, viewerDid?: string): Promise<boolean> => {
    if (!isJoinLinkGated(event)) return true;
    if (!viewerDid) return false;
    if (await canManageEvent(event, viewerDid)) return true;
    return isEventInvitee(event, viewerDid);
};

// Invited to the event (the event's own list or an invitation not declined). A recurring
// occurrence's invitations are stored on its base event.
const isEventInvitee = async (event: EventDisplay, viewerDid: string): Promise<boolean> => {
    if (event.invitations?.includes(viewerDid)) return true;
    const eventId = String((event as { originalEventId?: unknown }).originalEventId ?? event._id).split("_")[0];
    return !!(await EventInvitations.findOne({ eventId, userDid: viewerDid, status: { $ne: "declined" } }));
};

export const RSVP_EVENT_NOT_FOUND = "Event not found";
export const RSVP_EVENT_NOT_OPEN = "This event isn't taking RSVPs";
export const RSVP_INVITE_ONLY = "This event is by invitation only";

/**
 * Why this viewer may not Attend or mark Interested on this event, or null if they may (event
 * guests G1, 2026-11-20). Before, the RSVP actions never loaded the event: an RSVP could go to
 * another circle's event, a draft or a cancelled one, and an RSVP opened a private event (getEventById
 * lets in anyone who has RSVPed). `event` is getEventById's (unshaped) result; `circleId` is the
 * circle in the URL. Rules:
 * - the event exists and belongs to that circle;
 * - a non-manager may see it (shapeEventsForViewer: no draft or review, audience respected);
 * - it is open (not draft, review or cancelled), for managers too;
 * - a private event: its managers, invitees and admins of a listed artist circle only. Having
 *   RSVPed doesn't count, so an RSVP can't let itself in;
 * - access mode invite_only: managers and invitees only (D9). Open RSVP, ticket required and
 *   approval required: anyone who may see it (for approval required, confirming is the approval).
 */
export const getEventRsvpRefusal = async (
    event: EventDisplay | null,
    circleId: string,
    viewerDid: string,
): Promise<string | null> => {
    if (!event || String(event.circleId) !== String(circleId)) return RSVP_EVENT_NOT_FOUND;
    const isManager = await canManageEvent(event, viewerDid);
    if (!isManager && !(await shapeEventForViewer(event, viewerDid))) return RSVP_EVENT_NOT_FOUND;
    if (event.stage !== "open") return RSVP_EVENT_NOT_OPEN;
    // Reviews, step 4: no RSVP changes once a (non-repeating) event has ended, organisers included.
    if (eventHasEnded(event)) return EVENT_HAS_ENDED;
    if (isManager) return null;
    const invited = await isEventInvitee(event, viewerDid);
    if (
        event.visibility === "private" &&
        !invited &&
        !(await isCircleAdminOfAny(viewerDid, event.additionalArtistCircleIds))
    ) {
        return RSVP_EVENT_NOT_FOUND;
    }
    if (getNormalizedPeerifyEventMetadata(event).accessMode === "invite_only" && !invited) return RSVP_INVITE_ONLY;
    return null;
};

export function sanitizePeerifyPublicEventDisplay(fullEvent: EventDisplay): EventDisplay {
    // Invitee DIDs are for the event's managers only (leak round 3, 2026-11-05). So is the audience
    // (userGroups): its group handles name hidden groups such as Crew (M1, 2026-11-07). Callers that
    // filter by audience must do so before sanitizing (filterEventsByAudience, shapeEventsForViewer).
    // Typed as EventDisplay although userGroups is absent: never fill it in with [], which would
    // read as "open to everyone".
    // The join link of an online event whose access mode isn't open RSVP is for its managers and
    // invitees only (Tim's decision D1, 2026-11-07); shapeEventsForViewer gives it back to invitees.
    // So is who made the event (createdBy, author: the personal account's DID, name, handle and
    // picture): a venue run from a personal account must not name its owner (Tim, 2026-11-15).
    // Nothing a non-manager sees reads them; the managers' checks (canManageEvent) run on the
    // unshaped event.
    // The raw host record (event host v1) is for no browser at all (stripEventHost).
    const {
        invitations: _invitations,
        userGroups: _userGroups,
        createdBy: _createdBy,
        author: _author,
        ...withoutPrivate
    } = stripEventHost(fullEvent);
    const event = (isJoinLinkGated(fullEvent) ? { ...withoutPrivate, virtualUrl: undefined } : withoutPrivate) as EventDisplay;
    const locationDisclosure = getPeerifyEventLocationDisclosure(event);
    const metadata = sanitizePeerifyPublicEventMetadata(event);
    const publicMapLocation = sanitizePeerifyPublicMapLocation(getPeerifyEventMetadata(event).publicMapLocation);

    if (locationDisclosure === "public") {
        return {
            ...event,
            metadata,
        };
    }

    if (publicMapLocation) {
        return {
            ...event,
            metadata,
            location: publicMapLocation,
        };
    }

    if (locationDisclosure === "approximate") {
        return {
            ...event,
            metadata,
            location: sanitizeApproximatePublicLocation(event),
        };
    }

    const label =
        locationDisclosure === "secret_after_acceptance"
            ? getPublicLocationLabel(event, SECRET_LOCATION_LABEL)
            : getPublicLocationLabel(event, TBD_LOCATION_LABEL);

    return {
        ...event,
        metadata,
        location: buildPublicLabelLocation(label),
    };
}

function parseRecurringInstanceId(eventId: string): { baseEventId: string; occurrenceStart: Date } | null {
    const match = RECURRING_INSTANCE_ID_PATTERN.exec(eventId);
    if (!match) return null;

    const occurrenceTimestamp = Number(match[2]);
    if (!Number.isFinite(occurrenceTimestamp)) return null;

    const occurrenceStart = new Date(occurrenceTimestamp);
    if (Number.isNaN(occurrenceStart.getTime())) return null;

    return {
        baseEventId: match[1],
        occurrenceStart,
    };
}

function buildRecurringInstance(event: EventDisplay, occurrenceStart: Date): EventDisplay {
    const duration = new Date(event.endAt).getTime() - new Date(event.startAt).getTime();
    const instanceEnd = new Date(occurrenceStart.getTime() + duration);

    return {
        ...event,
        _id: `${event._id}_${occurrenceStart.getTime()}`,
        startAt: occurrenceStart,
        endAt: instanceEnd,
        isRecurringInstance: true,
        originalEventId: event._id,
    } as unknown as EventDisplay;
}

/**
 * Build $match for optional date range. Includes events that overlap the range window.
 */
function buildRangeMatch(range?: Range) {
    if (!range || (!range.from && !range.to)) return {};
    const clauses: any[] = [];
    if (range.from) {
        // event ends at/after from
        clauses.push({ endAt: { $gte: range.from } });
    }
    if (range.to) {
        // event starts at/before to
        clauses.push({ startAt: { $lte: range.to } });
    }
    return clauses.length ? { $and: clauses } : {};
}

function buildPublicEventDisplayPipeline(match: Record<string, unknown>) {
    return [
        { $match: match },
        {
            $lookup: {
                from: "circles",
                let: { authorDid: "$createdBy" },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $and: [
                                    { $eq: ["$did", "$$authorDid"] },
                                    { $eq: ["$circleType", "user"] },
                                    { $ne: ["$$authorDid", null] },
                                ],
                            },
                        },
                    },
                    {
                        $project: {
                            ...IDENTITY_CIRCLE_PROJECTION,
                            _id: { $toString: "$_id" },
                        },
                    },
                ],
                as: "authorDetails",
            },
        },
        { $unwind: { path: "$authorDetails", preserveNullAndEmptyArrays: false } },
        {
            $lookup: {
                from: "circles",
                let: { cId: { $toObjectId: "$circleId" } },
                pipeline: [
                    { $match: { $expr: { $eq: ["$_id", "$$cId"] } } },
                    {
                        $project: {
                            _id: { $toString: "$_id" },
                            name: 1,
                            handle: 1,
                            picture: 1,
                            enabledModules: 1,
                        },
                    },
                ],
                as: "circleDetails",
            },
        },
        { $unwind: { path: "$circleDetails", preserveNullAndEmptyArrays: true } },
        {
            $lookup: {
                from: "eventRsvps",
                let: { eId: { $toString: "$_id" } },
                pipeline: [
                    {
                        $match: {
                            $expr: { $eq: ["$eventId", "$$eId"] },
                        },
                    },
                    {
                        $group: {
                            _id: "$status",
                            count: { $sum: 1 },
                        },
                    },
                ],
                as: "rsvpCounts",
            },
        },
        {
            $project: {
                ...PUBLIC_EVENT_PROJECTION,
                _id: { $toString: "$_id" },
                author: "$authorDetails",
                circle: "$circleDetails",
                // Places taken (confirmed + outside Peerify), for "N tickets left": never who, and never
                // the outside count on its own (organisers only).
                placesTaken: placesTakenExpr,
                attendees: {
                    $let: {
                        vars: {
                            goingObj: {
                                $first: {
                                    $filter: {
                                        input: "$rsvpCounts",
                                        as: "rc",
                                        cond: { $eq: ["$$rc._id", "going"] },
                                    },
                                },
                            },
                        },
                        in: { $ifNull: ["$$goingObj.count", 0] },
                    },
                },
                userRsvpStatus: "none",
            },
        },
        { $sort: { startAt: 1 } },
    ];
}

function normalizeRecurringUntil(endDate?: Date | string): Date | undefined {
    if (!endDate) return undefined;
    const parsed = new Date(endDate);
    if (Number.isNaN(parsed.getTime())) return undefined;
    if (
        parsed.getUTCHours() === 0 &&
        parsed.getUTCMinutes() === 0 &&
        parsed.getUTCSeconds() === 0 &&
        parsed.getUTCMilliseconds() === 0
    ) {
        parsed.setUTCHours(23, 59, 59, 999);
    }
    return parsed;
}

/**
 * Expand a recurring event into multiple instances within a range.
 */
function expandRecurringEvent(event: EventDisplay, range: Range): EventDisplay[] {
    if (!event.recurrence || !range.from || !range.to) return [event];

    const { frequency, interval, endDate, count } = event.recurrence;
    const rruleFreq =
        frequency === "daily"
            ? RRule.DAILY
            : frequency === "weekly"
              ? RRule.WEEKLY
              : frequency === "monthly"
                ? RRule.MONTHLY
                : RRule.YEARLY;

    const rule = new RRule({
        freq: rruleFreq,
        interval: interval,
        dtstart: new Date(event.startAt),
        until: normalizeRecurringUntil(endDate),
        count: count,
    });

    // Get instances between range.from and range.to
    // Note: rrule.between(after, before, inc)
    const instances = rule.between(range.from, range.to, true);

    return instances.map((date: Date) => buildRecurringInstance(event, date));
}

/**
 * Get all events for a circle (optionally within a time range),
 * including author, circle, user RSVP status and 'going' count.
 */
export const getEventsByCircleId = async (
    circleId: string,
    userDid: string,
    range?: Range,
    includeCreated?: boolean,
    includeParticipating?: boolean,
): Promise<EventDisplay[]> => {
    try {
        const dateMatch = buildRangeMatch(range);
        const circle = await Circles.findOne({ _id: new ObjectId(circleId) });
        const matchQuery: any = {
            circleId,
            $or: [
                dateMatch,
                { recurrence: { $exists: true } }, // Always fetch recurring events to check for expansion
            ],
        };
        // Clean up if dateMatch is empty (meaning no range)
        if (Object.keys(dateMatch).length === 0) {
            delete matchQuery.$or;
        } else {
            // If we have a range, use the $or. But wait, $or requires array of expressions.
            // If dateMatch is empty, $or is invalid if used blindly.
            // A better way: match (circleId) AND ( (dateMatch) OR (recurrence exists) )
            // If dateMatch is empty, this logic simplifies to just circleId.
            // Code below handles this manually.
        }

        const baseMatch: any = { circleId };
        if (Object.keys(dateMatch).length > 0) {
            baseMatch.$or = [dateMatch, { recurrence: { $exists: true, $ne: null } }];
        }

        let hiddenCancelledObjectIds: ObjectId[] = [];
        try {
            const viewer = await getUserPrivate(userDid);
            const hiddenIds = (viewer?.hiddenCancelledEventIds || []) as string[];
            hiddenCancelledObjectIds = hiddenIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
        } catch (err) {
            hiddenCancelledObjectIds = [];
        }

        if (circle && circle.circleType === "user" && circle.did === userDid) {
            const userQueries = [];
            if (includeCreated) {
                userQueries.push({ createdBy: userDid });
            }
            if (includeParticipating) {
                const rsvps = await EventRsvps.find({ userDid, status: "going" }).toArray();
                const eventIds = rsvps.map((rsvp) => new ObjectId(rsvp.eventId));
                userQueries.push({ _id: { $in: eventIds } });
            }

            if (userQueries.length > 0) {
                // User profile circle:
                // show events the user CREATED or is PARTICIPATING in,
                // regardless of which circle the event belongs to
                matchQuery.$or = userQueries;
                delete matchQuery.circleId;
            }
        }

        const hideCancelledMatchStage =
            hiddenCancelledObjectIds.length > 0
                ? [
                      {
                          $match: {
                              $or: [{ stage: { $ne: "cancelled" } }, { _id: { $nin: hiddenCancelledObjectIds } }],
                          },
                      },
                  ]
                : [];

        const events = (await Events.aggregate([
            // 1) Match circle and optional date overlap
            // 1) Match circle and optional date overlap OR recurrence
            {
                $match: matchQuery,
            },
            ...hideCancelledMatchStage,

            // 2) Lookup author details
            {
                $lookup: {
                    from: "circles",
                    let: { authorDid: "$createdBy" },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$did", "$$authorDid"] },
                                        { $eq: ["$circleType", "user"] },
                                        { $ne: ["$$authorDid", null] },
                                    ],
                                },
                            },
                        },
                        {
                            $project: {
                                ...IDENTITY_CIRCLE_PROJECTION,
                                _id: { $toString: "$_id" },
                            },
                        },
                    ],
                    as: "authorDetails",
                },
            },
            { $unwind: { path: "$authorDetails", preserveNullAndEmptyArrays: false } },

            // 3) Lookup circle details
            {
                $lookup: {
                    from: "circles",
                    let: { cId: { $toObjectId: "$circleId" } },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$_id", "$$cId"] } } },
                        {
                            $project: {
                                _id: { $toString: "$_id" },
                                name: 1,
                                handle: 1,
                                picture: 1,
                                enabledModules: 1,
                            },
                        },
                    ],
                    as: "circleDetails",
                },
            },
            { $unwind: { path: "$circleDetails", preserveNullAndEmptyArrays: true } },

            // 4) RSVP counts (going)
            {
                $lookup: {
                    from: "eventRsvps",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$eventId", "$$eId"] },
                            },
                        },
                        {
                            $group: {
                                _id: "$status",
                                count: { $sum: 1 },
                            },
                        },
                    ],
                    as: "rsvpCounts",
                },
            },

            // 5) Current user's RSVP
            {
                $lookup: {
                    from: "eventRsvps",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [{ $eq: ["$eventId", "$$eId"] }, { $eq: ["$userDid", userDid] }],
                                },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                status: 1,
                            },
                        },
                    ],
                    as: "userRsvpDocs",
                },
            },

            // 6) Current user's invitation
            {
                $lookup: {
                    from: "eventInvitations",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [{ $eq: ["$eventId", "$$eId"] }, { $eq: ["$userDid", userDid] }],
                                },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                status: 1,
                            },
                        },
                    ],
                    as: "userInvDocs",
                },
            },

            // 7) Visibility gating
            {
                $match: {
                    $expr: {
                        $or: [
                            { $ne: ["$visibility", "private"] }, // default/undefined treated as public
                            { $eq: ["$createdBy", userDid] },
                            { $gt: [{ $size: "$userRsvpDocs" }, 0] },
                            { $gt: [{ $size: "$userInvDocs" }, 0] },
                        ],
                    },
                },
            },

            // 8) Final projection
            {
                $project: {
                    ...SAFE_EVENT_PROJECTION,
                    _id: { $toString: "$_id" },
                    author: "$authorDetails",
                    circle: "$circleDetails",
                    // Places taken (confirmed + outside Peerify), for "N tickets left": never who, and never
                    // the outside count on its own (organisers only).
                    placesTaken: placesTakenExpr,
                    attendees: {
                        $let: {
                            vars: {
                                goingObj: {
                                    $first: {
                                        $filter: {
                                            input: "$rsvpCounts",
                                            as: "rc",
                                            cond: { $eq: ["$$rc._id", "going"] },
                                        },
                                    },
                                },
                            },
                            in: { $ifNull: ["$$goingObj.count", 0] },
                        },
                    },
                    userRsvpStatus: {
                        $let: {
                            vars: { firstRsvp: { $first: "$userRsvpDocs" } },
                            in: {
                                $ifNull: ["$$firstRsvp.status", "none"],
                            },
                        },
                    },
                },
            },

            // 7) Sort by soonest start date
            { $sort: { startAt: 1 } },
        ]).toArray()) as EventDisplay[];

        const expandedEvents =
            range?.from && range?.to ? events.flatMap((event) => expandRecurringEvent(event, range)) : events;

        return expandedEvents.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
    } catch (error) {
        console.error("Error getting events by circle ID:", error);
        throw error;
    }
};

export const getPublicEventsByCircleId = async (circleId: string, range?: Range): Promise<EventDisplay[]> => {
    try {
        const dateMatch = buildRangeMatch(range);
        const matchQuery: Record<string, unknown> = {
            circleId,
            stage: "open",
            visibility: { $ne: "private" },
            $and: [OPEN_AUDIENCE_MATCH],
        };

        if (Object.keys(dateMatch).length > 0) {
            matchQuery.$or = [dateMatch, { recurrence: { $exists: true, $ne: null } }];
        }

        const events = (await Events.aggregate(
            buildPublicEventDisplayPipeline(matchQuery),
        ).toArray()) as EventDisplay[];
        const expandedEvents =
            range?.from && range?.to ? events.flatMap((event) => expandRecurringEvent(event, range)) : events;

        return expandedEvents
            .map(sanitizePeerifyPublicEventDisplay)
            .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
    } catch (error) {
        console.error("Error getting public events by circle ID:", error);
        throw error;
    }
};

/**
 * Get a single event by ID with author, circle and RSVP info.
 */
export const getEventById = async (eventId: string, userDid: string): Promise<EventDisplay | null> => {
    try {
        const recurringInstance = parseRecurringInstanceId(eventId);
        const lookupEventId = recurringInstance?.baseEventId ?? eventId;

        if (!ObjectId.isValid(lookupEventId)) {
            return null;
        }

        const events = (await Events.aggregate([
            { $match: { _id: new ObjectId(lookupEventId) } },

            // Author
            {
                $lookup: {
                    from: "circles",
                    let: { authorDid: "$createdBy" },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$did", "$$authorDid"] },
                                        { $eq: ["$circleType", "user"] },
                                        { $ne: ["$$authorDid", null] },
                                    ],
                                },
                            },
                        },
                        {
                            $project: {
                                ...IDENTITY_CIRCLE_PROJECTION,
                                _id: { $toString: "$_id" },
                            },
                        },
                    ],
                    as: "authorDetails",
                },
            },
            { $unwind: { path: "$authorDetails", preserveNullAndEmptyArrays: false } },

            // Circle
            {
                $lookup: {
                    from: "circles",
                    let: { cId: { $toObjectId: "$circleId" } },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$_id", "$$cId"] } } },
                        {
                            $project: {
                                _id: { $toString: "$_id" },
                                name: 1,
                                handle: 1,
                                picture: 1,
                                enabledModules: 1,
                            },
                        },
                    ],
                    as: "circleDetails",
                },
            },
            { $unwind: { path: "$circleDetails", preserveNullAndEmptyArrays: true } },

            // RSVP counts
            {
                $lookup: {
                    from: "eventRsvps",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$eventId", "$$eId"] },
                            },
                        },
                        {
                            $group: {
                                _id: "$status",
                                count: { $sum: 1 },
                            },
                        },
                    ],
                    as: "rsvpCounts",
                },
            },

            // user RSVP
            {
                $lookup: {
                    from: "eventRsvps",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [{ $eq: ["$eventId", "$$eId"] }, { $eq: ["$userDid", userDid] }],
                                },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                status: 1,
                            },
                        },
                    ],
                    as: "userRsvpDocs",
                },
            },

            // Current user's invitation
            {
                $lookup: {
                    from: "eventInvitations",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [{ $eq: ["$eventId", "$$eId"] }, { $eq: ["$userDid", userDid] }],
                                },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                status: 1,
                            },
                        },
                    ],
                    as: "userInvDocs",
                },
            },

            // Current user's admin status on any listed additional-artist circle — lets a band's
            // own admin load an event they're not otherwise the creator of, RSVP'd to, or invited
            // to (e.g. a private/invite-only show), so artist-management actions like
            // removeSelfAsEventArtist can actually reach the event for them.
            {
                $lookup: {
                    from: "members",
                    let: { artistIds: { $ifNull: ["$additionalArtistCircleIds", []] } },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$userDid", userDid] },
                                        { $in: ["$circleId", "$$artistIds"] },
                                        { $in: ["admins", { $ifNull: ["$userGroups", []] }] },
                                    ],
                                },
                            },
                        },
                        { $project: { _id: 0 } },
                    ],
                    as: "viewerArtistAdminDocs",
                },
            },

            // Visibility gating
            {
                $match: {
                    $expr: {
                        $or: [
                            { $ne: ["$visibility", "private"] },
                            { $eq: ["$createdBy", userDid] },
                            { $gt: [{ $size: "$userRsvpDocs" }, 0] },
                            { $gt: [{ $size: "$userInvDocs" }, 0] },
                            { $gt: [{ $size: "$viewerArtistAdminDocs" }, 0] },
                        ],
                    },
                },
            },

            // Final
            {
                $project: {
                    ...SAFE_EVENT_PROJECTION,
                    _id: { $toString: "$_id" },
                    author: "$authorDetails",
                    circle: "$circleDetails",
                    // Places taken (confirmed + outside Peerify), for "N tickets left": never who, and never
                    // the outside count on its own (organisers only).
                    placesTaken: placesTakenExpr,
                    attendees: {
                        $let: {
                            vars: {
                                goingObj: {
                                    $first: {
                                        $filter: {
                                            input: "$rsvpCounts",
                                            as: "rc",
                                            cond: { $eq: ["$$rc._id", "going"] },
                                        },
                                    },
                                },
                            },
                            in: { $ifNull: ["$$goingObj.count", 0] },
                        },
                    },
                    userRsvpStatus: {
                        $let: {
                            vars: { firstRsvp: { $first: "$userRsvpDocs" } },
                            in: {
                                $ifNull: ["$$firstRsvp.status", "none"],
                            },
                        },
                    },
                },
            },
        ]).toArray()) as EventDisplay[];

        if (events.length === 0) {
            return null;
        }

        const event = events[0];
        if (!recurringInstance) {
            return event;
        }

        if (!event.recurrence) {
            return null;
        }

        const occurrenceEvent = buildRecurringInstance(event, recurringInstance.occurrenceStart);
        return {
            ...occurrenceEvent,
            _id: event._id,
        } as EventDisplay;
    } catch (error) {
        console.error(`Error getting event by ID (${eventId}):`, error);
        throw error;
    }
};

export const getPublicEventByIdForCircle = async (circleId: string, eventId: string): Promise<EventDisplay | null> => {
    try {
        const recurringInstance = parseRecurringInstanceId(eventId);
        const lookupEventId = recurringInstance?.baseEventId ?? eventId;

        if (!ObjectId.isValid(lookupEventId)) {
            return null;
        }

        const events = (await Events.aggregate(
            buildPublicEventDisplayPipeline({
                _id: new ObjectId(lookupEventId),
                circleId,
                stage: "open",
                visibility: { $ne: "private" },
                $and: [OPEN_AUDIENCE_MATCH],
            }),
        ).toArray()) as EventDisplay[];

        if (events.length === 0) {
            return null;
        }

        const event = events[0];
        if (!recurringInstance) {
            return sanitizePeerifyPublicEventDisplay(event);
        }

        if (!event.recurrence) {
            return null;
        }

        const occurrenceEvent = buildRecurringInstance(event, recurringInstance.occurrenceStart);
        return sanitizePeerifyPublicEventDisplay({
            ...occurrenceEvent,
            _id: event._id,
        } as EventDisplay);
    } catch (error) {
        console.error(`Error getting public event by ID (${eventId}):`, error);
        throw error;
    }
};

/**
 * Create a new event and shadow post for comments (if a feed exists).
 * Returns the created event (with commentPostId if created).
 */
/**
 * Invite users to an event, create invitation records, and send notifications.
 */
// What happened to each DID passed to inviteUsersToEvent. skippedReason says why skippedDids
// weren't invited: on a personal profile's event only the inviter's connections can be invited;
// elsewhere only people who can see the circle's events.
export type InviteUsersToEventResult = {
    invitedDids: string[];
    alreadyInvitedDids: string[];
    skippedDids: string[];
    skippedReason: "not_connected" | "no_event_access";
};

export const inviteUsersToEvent = async (
    eventId: string,
    circleId: string,
    userDids: string[],
    inviter: Circle,
): Promise<InviteUsersToEventResult> => {
    const result: InviteUsersToEventResult = {
        invitedDids: [],
        alreadyInvitedDids: [],
        skippedDids: [],
        skippedReason: "no_event_access",
    };
    if (!userDids || userDids.length === 0) {
        return result;
    }

    const circle = await getCircleById(circleId);
    if (!circle) {
        result.skippedDids = [...userDids];
        return result;
    }

    const existingInvitations = await EventInvitations.find({ eventId, userDid: { $in: userDids } }).toArray();
    const existingUserDids = new Set(existingInvitations.map((inv) => inv.userDid));
    const newUserDids = userDids.filter((did) => !existingUserDids.has(did));
    result.alreadyInvitedDids = userDids.filter((did) => existingUserDids.has(did));

    if (newUserDids.length === 0) {
        return result;
    }

    let targetUserDids = newUserDids;

    if (circle.circleType === "user" && inviter.did) {
        result.skippedReason = "not_connected";
        const acceptedChecks = await Promise.all(
            newUserDids.map((did) => isAcceptedConnectionForUserDid(inviter.did!, did)),
        );
        targetUserDids = newUserDids.filter((_, idx) => acceptedChecks[idx]);
    } else {
        // Only invite users who are permitted to view events in this circle
        const permissionChecks = await Promise.all(
            newUserDids.map((did) => isAuthorized(did, circleId, features.events.view)),
        );
        targetUserDids = newUserDids.filter((_, idx) => permissionChecks[idx]);
    }

    const targetUserDidSet = new Set(targetUserDids);
    result.skippedDids = newUserDids.filter((did) => !targetUserDidSet.has(did));

    if (targetUserDids.length === 0) {
        return result;
    }

    const now = new Date();
    const invitations: Omit<EventInvitation, "_id">[] = targetUserDids.map((userDid) => ({
        eventId,
        circleId,
        userDid,
        status: "pending",
        createdAt: now,
        updatedAt: now,
    }));

    await EventInvitations.insertMany(invitations);
    result.invitedDids = targetUserDids;

    const event = await getEventById(eventId, inviter.did!);
    if (!event) {
        console.error(`Event not found for invitation: ${eventId}`);
        return result;
    }

    // Send notifications
    for (const userDid of targetUserDids) {
        const user = await getUserPrivate(userDid);
        if (user) {
            await notifyEventInvitation(event, inviter, user);
        }
    }

    return result;
};

export const createEvent = async (data: Omit<Event, "_id" | "commentPostId">, inviter: Circle): Promise<Event> => {
    const eventToInsert = {
        ...data,
        createdAt: data.createdAt || new Date(),
        updatedAt: new Date(),
    };
    const result = await Events.insertOne(eventToInsert);
    if (!result.insertedId) {
        throw new Error("Failed to insert event into database.");
    }

    const createdEventId = result.insertedId;
    let createdEvent = (await Events.findOne({
        _id: createdEventId,
    })) as Event | null;

    if (!createdEvent) {
        throw new Error("Failed to retrieve created event after insertion.");
    }

    // Create shadow post for comments (if feed exists)
    try {
        const feed = await Feeds.findOne({ circleId: data.circleId });
        if (feed) {
            const shadowPostData: Omit<Post, "_id"> = {
                feedId: feed._id.toString(),
                createdBy: data.createdBy,
                createdAt: new Date(),
                content: `Event: ${data.title}`,
                postType: "event",
                parentItemId: createdEventId.toString(),
                parentItemType: "event",
                userGroups: data.userGroups || [],
                comments: 0,
                reactions: {},
            };

            const shadowPost = await createPost(shadowPostData);

            if (shadowPost && shadowPost._id) {
                const commentPostIdString = shadowPost._id.toString();
                const updateResult = await Events.updateOne(
                    { _id: createdEventId },
                    { $set: { commentPostId: commentPostIdString } },
                );
                if (updateResult.modifiedCount === 1) {
                    createdEvent.commentPostId = commentPostIdString;
                    console.log(`Shadow post ${commentPostIdString} created and linked to event ${createdEventId}`);
                } else {
                    console.error(`Failed to link shadow post ${commentPostIdString} to event ${createdEventId}`);
                }
            } else {
                console.error(`Failed to create shadow post for event ${createdEventId}`);
            }
        } else {
            console.warn(
                `No feed found for circle ${data.circleId} to create shadow post for event ${createdEventId}.`,
            );
        }
    } catch (postError) {
        console.error(`Error creating/linking shadow post for event ${createdEventId}:`, postError);
    }

    // Upsert into vector DB
    try {
        await upsertVbdEvents([createdEvent as Event]);
    } catch (e) {
        console.error("Error upserting event to VDB:", e);
    }

    // Handle invitations
    if (createdEvent.invitations && createdEvent.invitations.length > 0) {
        await inviteUsersToEvent(createdEvent._id.toString(), createdEvent.circleId, createdEvent.invitations, inviter);
    }

    return createdEvent as Event;
};

/**
 * Re-point an event's linked comment shadow post at its new host circle's feed. createEvent
 * pins the shadow post to `feed.circleId = data.circleId` once, at creation, via the post's own
 * `feedId` — it's never recomputed on its own, so without this, comments would stay gated by the
 * old host's feed/membership rules after a host change. Only moves the post to the new feed;
 * the comments themselves (and their reactions/replies) are untouched.
 */
export const recomputeEventCommentFeed = async (eventId: string, newCircleId: string): Promise<boolean> => {
    try {
        if (!ObjectId.isValid(eventId)) return false;

        const event = await Events.findOne({ _id: new ObjectId(eventId) });
        if (!event?.commentPostId) return true; // Nothing to move — no shadow post exists.

        const newFeed = await Feeds.findOne({ circleId: newCircleId });
        if (!newFeed) {
            console.warn(`No feed found for circle ${newCircleId}; leaving event ${eventId}'s comment post as-is.`);
            return false;
        }

        const result = await Posts.updateOne(
            { _id: new ObjectId(event.commentPostId) },
            { $set: { feedId: newFeed._id.toString() } },
        );
        return result.matchedCount > 0;
    } catch (error) {
        console.error(`Error recomputing comment feed for event (${eventId}):`, error);
        return false;
    }
};

/**
 * Actually move an event to a new host circle — the one place that touches event.circleId itself
 * plus every piece of event data that denormalizes it (see migrateEventTasksToCircle,
 * recomputeEventCommentFeed). Used identically by both the instant-reassignment path (requester is
 * already an admin of the target) and the approval path's approve step (target circle approved a
 * pending request) — the only difference between those two is what gates calling this function,
 * not what it does. RSVPs are deliberately left untouched (historical snapshot, not a live
 * reference to the event's current host).
 */
export const applyEventHostChange = async (
    eventId: string,
    fromCircleId: string,
    toCircleId: string,
): Promise<boolean> => {
    if (!ObjectId.isValid(eventId) || !fromCircleId || !toCircleId || fromCircleId === toCircleId) {
        return false;
    }

    // Event host (2026-12-26), in the same write as the move: an accepted host stays named but loses
    // edit access (the new venue can give it again); a pending invitation came from the old venue, so
    // it is withdrawn. The filter pins the host state read just before, so a host change in between
    // can't be missed; then it reads again (a few tries).
    let moved = false;
    for (let attempt = 0; attempt < 3 && !moved; attempt++) {
        const stored = (await Events.findOne({ _id: new ObjectId(eventId) } as any, {
            projection: { host: 1 },
        })) as { host?: { userDid?: string; status?: string } } | null;
        if (!stored) return false;
        const host = stored.host;
        const $set = { circleId: toCircleId, updatedAt: new Date() };
        const result = !host
            ? await Events.updateOne({ _id: new ObjectId(eventId), host: { $exists: false } } as any, { $set })
            : await Events.updateOne(
                  { _id: new ObjectId(eventId), "host.userDid": host.userDid, "host.status": host.status } as any,
                  host.status === "accepted"
                      ? ({ $set, $unset: { "host.editAccess": "" } } as any)
                      : ({ $set, $unset: { host: "" } } as any),
              );
        moved = result.matchedCount > 0;
    }
    if (!moved) {
        return false;
    }

    await migrateEventTasksToCircle(eventId, fromCircleId, toCircleId);
    await recomputeEventCommentFeed(eventId, toCircleId);

    return true;
};

/**
 * Update an event
 */
// onlyIf: more conditions for the write (e.g. hostEditAccessFilter: only while the editor still has
// the access the save was allowed by). Nothing is saved if they no longer hold.
export const updateEvent = async (
    eventId: string,
    updates: Partial<Event>,
    inviter: Circle,
    onlyIf?: Record<string, unknown>,
): Promise<boolean> => {
    try {
        if (!ObjectId.isValid(eventId)) {
            console.error("Invalid eventId provided for update:", eventId);
            return false;
        }

        const existingEvent = await Events.findOne({ _id: new ObjectId(eventId) });
        if (!existingEvent) {
            return false;
        }

        const updateData: any = { ...updates, updatedAt: new Date() };
        delete updateData._id;

        const updateOp: any = {};
        if (Object.keys(updateData).length > 0) {
            updateOp.$set = updateData;
        }

        if (Object.keys(updateOp).length === 0) {
            return true;
        }

        const result = await Events.updateOne({ _id: new ObjectId(eventId), ...(onlyIf ?? {}) }, updateOp);
        if (onlyIf && result.matchedCount === 0) return false;

        // Handle new invitations
        if (updates.invitations) {
            const existingInvitations = existingEvent.invitations || [];
            const newInvitations = updates.invitations.filter((did) => !existingInvitations.includes(did));
            if (newInvitations.length > 0) {
                await inviteUsersToEvent(eventId, existingEvent.circleId, newInvitations, inviter);
            }
        }

        return result.matchedCount > 0 || result.modifiedCount > 0;
    } catch (error) {
        console.error(`Error updating event (${eventId}):`, error);
        return false;
    }
};

/**
 * Delete an event and (optionally) its RSVPs.
 */
export const deleteEvent = async (eventId: string): Promise<boolean> => {
    try {
        if (!ObjectId.isValid(eventId)) {
            console.error("Invalid eventId provided for delete:", eventId);
            return false;
        }

        // Delete RSVPs
        await EventRsvps.deleteMany({ eventId });

        // TODO: Delete associated shadow post? Would need to find Posts by parentItemId/Type.
        // await Posts.deleteOne({ _id: new ObjectId(createdPostId) });

        const result = await Events.deleteOne({ _id: new ObjectId(eventId) });
        return result.deletedCount > 0;
    } catch (error) {
        console.error(`Error deleting event (${eventId}):`, error);
        return false;
    }
};

/**
 * Change the stage of an event.
 */
export const changeEventStage = async (eventId: string, newStage: EventStage): Promise<boolean> => {
    try {
        if (!ObjectId.isValid(eventId)) {
            console.error("Invalid eventId for stage change:", eventId);
            return false;
        }

        const updates: Partial<Event> = { stage: newStage, updatedAt: new Date() };

        const result = await Events.updateOne({ _id: new ObjectId(eventId) }, { $set: updates });
        return result.matchedCount > 0;
    } catch (error) {
        console.error(`Error changing stage for event (${eventId}):`, error);
        return false;
    }
};

// Events this circle hosts that haven't ended and aren't cancelled — the ones whose pages and links
// stop working if the circle goes back to draft (the unpublish confirmation names the count).
// Events store circleId as the host circle's _id string (createEventAction). endAt is required by
// the schema, but an event without one still counts while its startAt is in the future.
export const countUpcomingEventsHostedByCircle = async (circleId: string): Promise<number> => {
    const now = new Date();
    return Events.countDocuments({
        circleId,
        stage: { $ne: "cancelled" },
        $or: [{ endAt: { $gte: now } }, { endAt: { $exists: false }, startAt: { $gte: now } }],
    });
};

/**
 * Whether a logged-out visitor may use the public events path (getPublicEventsByCircleId /
 * getPublicEventByIdForCircle) for this circle: its events tab and event pages. Peerify managed
 * identities always may; any other circle may when it is published and not a personal profile
 * and its events.view rule includes "everyone".
 *
 * The published / non-personal part mirrors the host-circle $match in getOpenEventsForMap and
 * getOpenEventsForList below (publishStatus "published" or missing, circleType not "user"), so an
 * event those queries surface links to a page that can open. Keep the two in sync by hand: they
 * are separate expressions of the same rule.
 */
export const canAnonymousViewCircleEvents = async (circle: Circle): Promise<boolean> => {
    if (!circle._id) return false;

    // First, before the managed-identity shortcut: a draft artist's events were readable logged
    // out by handle (L3, draft artist profiles, 2026-11-21).
    const isPublished = circle.publishStatus === "published" || circle.publishStatus === undefined;
    if (!isPublished) return false;
    if (isPeerifyManagedIdentity(circle)) return true;
    if (circle.circleType === "user") return false;

    return isAuthorized(undefined, circle._id.toString(), features.events.view);
};

/**
 * Whether this viewer may open the circle at all: published, or an unpublished circle they may
 * already see (canViewUnpublishedCircle: creator, admins, moderators). The circle layout's rule,
 * for server actions that take a handle and so never pass through the layout.
 */
export const canViewerOpenCircle = async (circle: Circle, viewerDid?: string): Promise<boolean> =>
    isCirclePublished(circle) || (await canViewUnpublishedCircle(circle, viewerDid));

/**
 * Whether this viewer may see the circle's events at all: the same rule getEventAction and the
 * event page use (logged out: canAnonymousViewCircleEvents; logged in: events.view). It doesn't
 * look at single events: callers must still keep logged-out viewers away from private events, as
 * getPublicEventsByCircleId does.
 */
export const canViewerSeeCircleEvents = async (circle: Circle, viewerDid?: string): Promise<boolean> => {
    if (!viewerDid) return canAnonymousViewCircleEvents(circle);
    if (!circle._id) return false;
    if (!(await canViewerOpenCircle(circle, viewerDid))) return false;
    return isAuthorized(viewerDid, circle._id.toString(), features.events.view);
};

/**
 * The event location to hand this viewer outside the app's own pages (ICS export). The stored
 * location as is when locationDisclosure is "public" (the default), or for the event's author, the
 * host circle's event moderators and platform admins. Everyone else gets the public display from
 * sanitizePeerifyPublicEventDisplay with street and coordinates removed, even an organiser-chosen
 * public map point: an address line only ever names the area.
 */
export const getEventLocationForViewer = async (
    event: Pick<EventDisplay, "location" | "metadata" | "createdBy" | "circleId" | "guestConfirmations">,
    viewerDid?: string,
): Promise<Location | undefined> => {
    const disclosure = getPeerifyEventLocationDisclosure(event as EventDisplay);
    if (disclosure === "public") {
        return event.location;
    }
    if (viewerDid) {
        if (event.createdBy === viewerDid || (await resolveViewerIsAdmin(viewerDid))) {
            return event.location;
        }
        if (event.circleId && (await isAuthorized(viewerDid, event.circleId, features.events.moderate))) {
            return event.location;
        }
        // D7 (event guests, 2026-11-20): "Address revealed after acceptance" means once confirmed.
        if (
            disclosure === "secret_after_acceptance" &&
            (event.guestConfirmations ?? []).some((confirmation) => confirmation.userDid === viewerDid)
        ) {
            return event.location;
        }
    }
    const publicLocation = sanitizePeerifyPublicEventDisplay(event as EventDisplay).location;
    if (!publicLocation) return undefined;
    const { street: _street, lngLat: _lngLat, ...areaOnly } = publicLocation;
    return areaOnly;
};

/**
 * The event's managers: its author, the host circle's event moderators, admins of a delegated
 * artist circle (artistAdminCircleIds, full edit rights) and platform admins. The same people the
 * event page lets edit the event.
 */
export const canManageEvent = async (
    event: Pick<EventDisplay, "createdBy" | "circleId" | "artistAdminCircleIds">,
    viewerDid?: string,
): Promise<boolean> => {
    if (!viewerDid) return false;
    if (event.createdBy === viewerDid || (await resolveViewerIsAdmin(viewerDid))) return true;
    if (event.circleId && (await isAuthorized(viewerDid, event.circleId, features.events.moderate))) return true;
    return isCircleAdminOfAny(viewerDid, event.artistAdminCircleIds);
};

// An admin of the event's own circle, or the personal account a personal-profile venue belongs to.
const isVenueAdminOrOwner = async (viewerDid: string, circleId: string): Promise<boolean> => {
    if (await isCircleAdmin(viewerDid, circleId)) return true;
    const venue = await getCircleById(circleId);
    return !!venue?.did && venue.did === viewerDid;
};

/**
 * Whether this viewer keeps the full view of an event when they also have edit access given on that
 * one event (lib/events/single-event-editor.ts): its creator, platform admins, the event circle's
 * event moderators (events.moderate) and admins, or the personal account that circle belongs to.
 * Not admins of an added artist: their access is for this event only.
 */
export const hasVenueSideEventAccess = async (
    event: Pick<EventDisplay, "createdBy" | "circleId">,
    viewerDid?: string,
): Promise<boolean> => {
    if (!viewerDid) return false;
    if (event.createdBy === viewerDid || (await resolveViewerIsAdmin(viewerDid))) return true;
    if (!event.circleId) return false;
    if (await isAuthorized(viewerDid, event.circleId, features.events.moderate)) return true;
    return isVenueAdminOrOwner(viewerDid, event.circleId);
};

/**
 * Who sees an event's guests (the people who clicked Attend or Interested) and may message them
 * (event guests, D1, 2026-11-20): the event's creator, platform admins, and whoever has "See and
 * manage guests" (events.guests: admins and moderators by default, verified profile) on the
 * event's own circle. Narrower than canManageEvent: admins of a delegated artist circle may edit
 * the event but don't see the host's guests.
 */
export const canSeeEventGuests = async (
    event: Pick<EventDisplay, "createdBy" | "circleId">,
    viewerDid?: string,
): Promise<boolean> => {
    if (!viewerDid) return false;
    if (event.createdBy === viewerDid || (await resolveViewerIsAdmin(viewerDid))) return true;
    return !!event.circleId && (await isAuthorized(viewerDid, event.circleId, features.events.guests));
};

/**
 * Whether senderDid may start a DM with recipientDid as an organiser of this event (event guests,
 * the Message button, 2026-11-20): the event belongs to circleId, the sender sees its guests
 * (canSeeEventGuests) and the recipient clicked Attend or Interested on it. eventId may be a
 * recurring occurrence's id (RSVPs are stored under it); the event itself is read by its base id.
 * Lives here, not in a "use server" file, so it can't be called from the browser to find out who
 * RSVPed.
 */
export const mayMessageEventGuest = async (
    senderDid: string,
    recipientDid: string,
    circleId: string,
    eventId: string,
): Promise<boolean> => {
    if (!senderDid || !recipientDid || senderDid === recipientDid || !circleId || !eventId) return false;
    const baseEventId = String(eventId).split("_")[0];
    if (!ObjectId.isValid(baseEventId)) return false;
    const event = await Events.findOne(
        { _id: new ObjectId(baseEventId) },
        { projection: { circleId: 1, createdBy: 1 } },
    );
    if (!event || String(event.circleId) !== String(circleId)) return false;
    if (!(await canSeeEventGuests({ createdBy: event.createdBy, circleId: String(event.circleId) }, senderDid))) {
        return false;
    }
    return !!(await EventRsvps.findOne(
        { eventId: String(eventId), userDid: recipientDid, status: { $in: ["going", "interested"] } },
        { projection: { _id: 1 } },
    ));
};

/**
 * The event as a viewer-facing page or action may send it: unchanged for the event's managers;
 * everyone else gets sanitizePeerifyPublicEventDisplay, so a hidden address (non-public
 * locationDisclosure) and the private organiser note never reach them. null when a non-manager may
 * not see it at all: a draft or an event in review, or an audience (userGroups) that leaves them out
 * (shapeEventsForViewer's rules; leak round 3, H5). getEventById itself stays unshaped for the
 * server-side callers that write the event back.
 */
export const shapeEventForViewer = async <T extends EventDisplay>(event: T, viewerDid?: string): Promise<T | null> =>
    (await shapeEventsForViewer([event], viewerDid))[0] ?? null;

const EVENT_STAGES_FOR_MANAGERS_ONLY = new Set(["draft", "review"]);

/**
 * A list of events as a viewer-facing page or action may send it (leak round 3, 2026-11-05;
 * getEventsByCircleId returns them unshaped). Per event, its managers (the canManageEvent rules:
 * creator, platform admin, events.moderate on the event's circle, admin of a delegated artist
 * circle) get it unchanged, except admins of a delegated artist circle who don't also run the venue
 * (hasVenueSideEventAccess): they get it without who made it or who is invited
 * (trimEventForSingleEventEditor, 2026-12-26). Everyone else never gets drafts or events in review, nor an event whose
 * audience (userGroups) leaves them out, and gets the rest through sanitizePeerifyPublicEventDisplay.
 * The admin check runs once and the per-circle checks are cached, so a list costs a few queries.
 */
// Event host v1 (2026-12-26): every event this returns is without its raw `host` record, for every
// viewer, managers and platform admins included (stripEventHost). Pages get hostedBy/hostInvite
// from loadEventHostView instead.
export const shapeEventsForViewer = async <T extends EventDisplay>(events: T[], viewerDid?: string): Promise<T[]> =>
    (await shapeEventsForViewerWithHost(events, viewerDid)).map((event) => stripEventHost(event));

const shapeEventsForViewerWithHost = async <T extends EventDisplay>(events: T[], viewerDid?: string): Promise<T[]> => {
    if (viewerDid && (await resolveViewerIsAdmin(viewerDid))) return events;

    const cache = new Map<string, Promise<unknown>>();
    const cached = <V>(key: string, load: () => Promise<V>): Promise<V> => {
        if (!cache.has(key)) cache.set(key, load());
        return cache.get(key) as Promise<V>;
    };
    const canModerate = (circleId: string) =>
        cached(`moderate:${circleId}`, () => isAuthorized(viewerDid, circleId, features.events.moderate));
    const isArtistAdmin = (circleId: string) => cached(`artist:${circleId}`, () => isCircleAdmin(viewerDid!, circleId));
    const memberGroups = (circleId: string) =>
        cached(`groups:${circleId}`, async () => {
            const member = await Members.findOne({ userDid: viewerDid, circleId }, { projection: { userGroups: 1 } });
            return (member?.userGroups ?? []) as string[];
        });

    const isVenueAdmin = (circleId: string) =>
        cached(`venue-admin:${circleId}`, () => isVenueAdminOrOwner(viewerDid!, circleId));

    // "full": the event as stored; "single": edit access on this event only (an added artist's
    // admin), so without who made it or who is invited.
    const managerView = async (event: T): Promise<"full" | "single" | null> => {
        if (!viewerDid) return null;
        if (event.createdBy === viewerDid) return "full";
        if (event.circleId && (await canModerate(event.circleId))) return "full";
        for (const circleId of event.artistAdminCircleIds ?? []) {
            if (await isArtistAdmin(circleId)) {
                return event.circleId && (await isVenueAdmin(event.circleId)) ? "full" : "single";
            }
        }
        return null;
    };
    const inAudience = async (event: T): Promise<boolean> => {
        const audience = event.userGroups ?? [];
        if (audience.length === 0 || audience.includes("everyone")) return true;
        if (!viewerDid || !event.circleId) return false;
        const groups = await memberGroups(event.circleId);
        return audience.some((group) => groups.includes(group));
    };

    const shaped = await Promise.all(
        events.map(async (event): Promise<T | null> => {
            const view = await managerView(event);
            if (view === "full") return event;
            if (view === "single") return trimEventForSingleEventEditor(event);
            if (EVENT_STAGES_FOR_MANAGERS_ONLY.has(event.stage)) return null;
            if (!(await inAudience(event))) return null;
            const shaped = sanitizePeerifyPublicEventDisplay(event) as T;
            // An invitee keeps a gated event's join link (D1).
            if (isJoinLinkGated(event) && (await canViewerGetJoinLink(event, viewerDid))) {
                return { ...shaped, virtualUrl: event.virtualUrl };
            }
            return shaped;
        }),
    );
    return shaped.filter((event): event is Awaited<T> => event !== null) as T[];
};

const hasOpenAudience = (event: Pick<EventDisplay, "userGroups">): boolean =>
    !event.userGroups?.length || event.userGroups.includes("everyone");

/**
 * Drops the events whose audience (userGroups) leaves this viewer out, unless they manage the event
 * (shapeEventsForViewer's rule; leak round 3, H5, 2026-11-05). Events open to everyone cost no
 * queries and come back as given.
 */
export const filterEventsByAudience = async <T extends EventDisplay>(events: T[], viewerDid?: string): Promise<T[]> => {
    const restricted = events.filter((event) => !hasOpenAudience(event));
    if (restricted.length === 0) return events.map((event) => stripEventHost(event));
    const visible = new Set(
        (await shapeEventsForViewer(restricted, viewerDid || undefined)).map((event) => String(event._id)),
    );
    return events
        .filter((event) => hasOpenAudience(event) || visible.has(String(event._id)))
        .map((event) => stripEventHost(event));
};

/**
 * The events a calendar (ICS) feed may include for this viewer, as stored (leak round 3, H4,
 * 2026-11-05). Only the events shapeEventsForViewer keeps: no drafts or events in review, and the
 * audience (userGroups) respected, except for the event's managers. A private event only for the
 * people the event page lets open it: its managers, its invitees, people who RSVPed and admins of a
 * listed artist circle (getEventById's rule). The caller still shapes locations with
 * getEventLocationForViewer.
 */
export const filterEventsForCalendar = async <T extends EventDisplay>(events: T[], viewerDid?: string): Promise<T[]> => {
    const kept = new Set((await shapeEventsForViewer(events, viewerDid)).map((event) => String(event._id)));
    const visible = await Promise.all(
        events.map(async (event) => {
            if (!kept.has(String(event._id))) return false;
            if (event.visibility !== "private") return true;
            if (!viewerDid) return false;
            if (await canManageEvent(event, viewerDid)) return true;
            const eventId = String(event._id);
            if (await EventInvitations.findOne({ eventId, userDid: viewerDid })) return true;
            if (await EventRsvps.findOne({ eventId, userDid: viewerDid })) return true;
            return isCircleAdminOfAny(viewerDid, event.additionalArtistCircleIds);
        }),
    );
    return events.filter((_, index) => visible[index]);
};

/**
 * Get open events across all circles for map display.
 * Filters by optional date range overlap or, if no range provided, to upcoming (endAt >= now).
 * Ensures events have either an exact location or a Peerify public-safe map location with lngLat.
 */
export const getOpenEventsForMap = async (
    userDid: string,
    range?: Range,
    primaryGenres?: string[],
): Promise<EventDisplay[]> => {
    try {
        const dateMatch = buildRangeMatch(range);
        const now = new Date();

        // Base match: must be open, and either have a geocoded point for exact or public-safe map
        // placement, or be virtual — a virtual event has no venue to pin, but should still surface
        // in the map feed's underlying dataset (event counts, category list, deep-linking) exactly
        // like getOpenEventsForList already does. MapDisplay itself already skips placing a marker
        // for any item without location.lngLat (see map.tsx), so a virtual event with no location
        // simply renders with no pin rather than being excluded from the feed entirely. A virtual
        // event that does have a location (e.g. an approximate public area) still matches the first
        // two clauses too and gets a pin like any other event.
        const baseMatch: any = {
            stage: "open",
            $or: [
                { "location.lngLat": { $exists: true } },
                { "metadata.peerify.publicMapLocation.lngLat": { $exists: true } },
                { isVirtual: true },
            ],
        };

        // Apply date overlap if provided, otherwise only upcoming
        if (range?.from || range?.to) {
            Object.assign(baseMatch, dateMatch);
        } else {
            baseMatch.endAt = { $gte: now };
        }

        // Events have no genre field of their own — they inherit genre from their host circle
        // (the artist/venue hosting the event), the same $in overlap match used for circle search
        // (see buildCandidateQuery in ./search.ts). Pre-resolve matching host circle ids rather than
        // matching inside the existing circleDetails $lookup below, so an event with no resolvable
        // circle still behaves the same as it does today when no genre filter is active.
        if (primaryGenres && primaryGenres.length > 0) {
            const matchingCircles = await Circles.find(
                { primaryGenres: { $in: primaryGenres } },
                { projection: { _id: 1 } },
            ).toArray();
            baseMatch.circleId = { $in: matchingCircles.map((c) => c._id.toString()) };
        }

        const events = (await Events.aggregate([
            { $match: baseMatch },

            // Author
            {
                $lookup: {
                    from: "circles",
                    let: { authorDid: "$createdBy" },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$did", "$$authorDid"] },
                                        { $eq: ["$circleType", "user"] },
                                        { $ne: ["$$authorDid", null] },
                                    ],
                                },
                            },
                        },
                        {
                            $project: {
                                ...IDENTITY_CIRCLE_PROJECTION,
                                _id: { $toString: "$_id" },
                            },
                        },
                    ],
                    as: "authorDetails",
                },
            },
            { $unwind: { path: "$authorDetails", preserveNullAndEmptyArrays: false } },

            // Circle
            {
                $lookup: {
                    from: "circles",
                    let: { cId: { $toObjectId: "$circleId" } },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$_id", "$$cId"] } } },
                        {
                            $project: {
                                _id: { $toString: "$_id" },
                                name: 1,
                                handle: 1,
                                picture: 1,
                                enabledModules: 1,
                                publishStatus: 1,
                                circleType: 1,
                            },
                        },
                    ],
                    as: "circleDetails",
                },
            },
            { $unwind: { path: "$circleDetails", preserveNullAndEmptyArrays: true } },

            // Host-circle visibility gating — mirrors getSwipeCircles' own rule (circle.ts) so an
            // event can't surface on the map for a circle that couldn't surface there itself: the
            // host circle must be published and must not be a personal ("user") profile. Events
            // hosted by a personal profile never reach the map, whatever its stored mapVisible says
            // (mapVisible retired for personal profiles, Tim 2026-11-24). A missing host circle
            // (e.g. deleted) fails closed.
            // canAnonymousViewCircleEvents (above) mirrors this rule for logged-out event pages — keep in sync.
            {
                $match: {
                    $and: [
                        { circleDetails: { $ne: null } },
                        {
                            $or: [
                                { "circleDetails.publishStatus": "published" },
                                { "circleDetails.publishStatus": { $exists: false } },
                            ],
                        },
                        { "circleDetails.circleType": { $ne: "user" } },
                    ],
                },
            },

            // Drop the gating-only fields just added to circleDetails' projection above, so the
            // client-facing `circle` shape is unchanged from before this fix.
            { $unset: ["circleDetails.publishStatus", "circleDetails.circleType"] },

            // RSVP counts
            {
                $lookup: {
                    from: "eventRsvps",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$eventId", "$$eId"] },
                            },
                        },
                        {
                            $group: {
                                _id: "$status",
                                count: { $sum: 1 },
                            },
                        },
                    ],
                    as: "rsvpCounts",
                },
            },

            // user RSVP
            {
                $lookup: {
                    from: "eventRsvps",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [{ $eq: ["$eventId", "$$eId"] }, { $eq: ["$userDid", userDid] }],
                                },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                status: 1,
                            },
                        },
                    ],
                    as: "userRsvpDocs",
                },
            },

            // Current user's invitation
            {
                $lookup: {
                    from: "eventInvitations",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [{ $eq: ["$eventId", "$$eId"] }, { $eq: ["$userDid", userDid] }],
                                },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                status: 1,
                            },
                        },
                    ],
                    as: "userInvDocs",
                },
            },

            // Visibility gating
            {
                $match: {
                    $expr: {
                        $or: [
                            { $ne: ["$visibility", "private"] },
                            { $eq: ["$createdBy", userDid] },
                            { $gt: [{ $size: "$userRsvpDocs" }, 0] },
                            { $gt: [{ $size: "$userInvDocs" }, 0] },
                        ],
                    },
                },
            },

            // Final projection
            {
                $project: {
                    ...SAFE_EVENT_PROJECTION,
                    _id: { $toString: "$_id" },
                    author: "$authorDetails",
                    circle: "$circleDetails",
                    // Places taken (confirmed + outside Peerify), for "N tickets left": never who, and never
                    // the outside count on its own (organisers only).
                    placesTaken: placesTakenExpr,
                    attendees: {
                        $let: {
                            vars: {
                                goingObj: {
                                    $first: {
                                        $filter: {
                                            input: "$rsvpCounts",
                                            as: "rc",
                                            cond: { $eq: ["$$rc._id", "going"] },
                                        },
                                    },
                                },
                            },
                            in: { $ifNull: ["$$goingObj.count", 0] },
                        },
                    },
                    userRsvpStatus: {
                        $let: {
                            vars: { firstRsvp: { $first: "$userRsvpDocs" } },
                            in: {
                                $ifNull: ["$$firstRsvp.status", "none"],
                            },
                        },
                    },
                },
            },

            // Sort soonest first
            { $sort: { startAt: 1 } },
        ]).toArray()) as EventDisplay[];

        // TODO: Visually differentiate approximate/secret/TBD Peerify event markers on the map.
        // Audience first: the sanitized shape no longer carries userGroups.
        return (await filterEventsByAudience(events, userDid)).map(sanitizePeerifyPublicEventDisplay);
    } catch (error) {
        console.error("Error getting open events for map:", error);
        throw error;
    }
};

/**
 * Get open events across all circles for list display (includes virtual/no-geo events).
 * - Includes events regardless of geocoded point
 * - Filters by optional date range overlap or, if no range provided, to upcoming (endAt >= now)
 * - Stage must be "open"
 * - Applies visibility gating (public, creator, invited, or RSVP'ed)
 */
export const getOpenEventsForList = async (userDid: string, range?: Range): Promise<EventDisplay[]> => {
    try {
        const dateMatch = buildRangeMatch(range);
        const now = new Date();

        // Base match: open events; no lngLat requirement for list
        const baseMatch: any = {
            stage: "open",
        };

        // Apply date overlap if provided, otherwise only upcoming
        if (range?.from || range?.to) {
            Object.assign(baseMatch, dateMatch);
        } else {
            baseMatch.endAt = { $gte: now };
        }

        const events = (await Events.aggregate([
            { $match: baseMatch },

            // Author
            {
                $lookup: {
                    from: "circles",
                    let: { authorDid: "$createdBy" },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$did", "$$authorDid"] },
                                        { $eq: ["$circleType", "user"] },
                                        { $ne: ["$$authorDid", null] },
                                    ],
                                },
                            },
                        },
                        {
                            $project: {
                                ...IDENTITY_CIRCLE_PROJECTION,
                                _id: { $toString: "$_id" },
                            },
                        },
                    ],
                    as: "authorDetails",
                },
            },
            { $unwind: { path: "$authorDetails", preserveNullAndEmptyArrays: false } },

            // Circle
            {
                $lookup: {
                    from: "circles",
                    let: { cId: { $toObjectId: "$circleId" } },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$_id", "$$cId"] } } },
                        {
                            $project: {
                                _id: { $toString: "$_id" },
                                name: 1,
                                handle: 1,
                                picture: 1,
                                enabledModules: 1,
                                publishStatus: 1,
                                circleType: 1,
                            },
                        },
                    ],
                    as: "circleDetails",
                },
            },
            { $unwind: { path: "$circleDetails", preserveNullAndEmptyArrays: true } },

            // Host-circle visibility gating — mirrors getSwipeCircles' own rule (circle.ts), same
            // as the identical fix already applied to getOpenEventsForMap: the host circle must be
            // published and must not be a personal ("user") profile (mapVisible retired for personal
            // profiles, Tim 2026-11-24). A missing host circle (e.g. deleted) fails closed.
            // canAnonymousViewCircleEvents mirrors this rule for logged-out event pages — keep in sync.
            {
                $match: {
                    $and: [
                        { circleDetails: { $ne: null } },
                        {
                            $or: [
                                { "circleDetails.publishStatus": "published" },
                                { "circleDetails.publishStatus": { $exists: false } },
                            ],
                        },
                        { "circleDetails.circleType": { $ne: "user" } },
                    ],
                },
            },

            // Drop the gating-only fields just added to circleDetails' projection above, so the
            // client-facing `circle` shape is unchanged from before this fix.
            { $unset: ["circleDetails.publishStatus", "circleDetails.circleType"] },

            // RSVP counts
            {
                $lookup: {
                    from: "eventRsvps",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$eventId", "$$eId"] },
                            },
                        },
                        {
                            $group: {
                                _id: "$status",
                                count: { $sum: 1 },
                            },
                        },
                    ],
                    as: "rsvpCounts",
                },
            },

            // user RSVP
            {
                $lookup: {
                    from: "eventRsvps",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [{ $eq: ["$eventId", "$$eId"] }, { $eq: ["$userDid", userDid] }],
                                },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                status: 1,
                            },
                        },
                    ],
                    as: "userRsvpDocs",
                },
            },

            // Current user's invitation
            {
                $lookup: {
                    from: "eventInvitations",
                    let: { eId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [{ $eq: ["$eventId", "$$eId"] }, { $eq: ["$userDid", userDid] }],
                                },
                            },
                        },
                        {
                            $project: {
                                _id: 0,
                                status: 1,
                            },
                        },
                    ],
                    as: "userInvDocs",
                },
            },

            // Visibility gating
            {
                $match: {
                    $expr: {
                        $or: [
                            { $ne: ["$visibility", "private"] },
                            { $eq: ["$createdBy", userDid] },
                            { $gt: [{ $size: "$userRsvpDocs" }, 0] },
                            { $gt: [{ $size: "$userInvDocs" }, 0] },
                        ],
                    },
                },
            },

            // Final projection
            {
                $project: {
                    ...SAFE_EVENT_PROJECTION,
                    _id: { $toString: "$_id" },
                    author: "$authorDetails",
                    circle: "$circleDetails",
                    // Places taken (confirmed + outside Peerify), for "N tickets left": never who, and never
                    // the outside count on its own (organisers only).
                    placesTaken: placesTakenExpr,
                    attendees: {
                        $let: {
                            vars: {
                                goingObj: {
                                    $first: {
                                        $filter: {
                                            input: "$rsvpCounts",
                                            as: "rc",
                                            cond: { $eq: ["$$rc._id", "going"] },
                                        },
                                    },
                                },
                            },
                            in: { $ifNull: ["$$goingObj.count", 0] },
                        },
                    },
                    userRsvpStatus: {
                        $let: {
                            vars: { firstRsvp: { $first: "$userRsvpDocs" } },
                            in: {
                                $ifNull: ["$$firstRsvp.status", "none"],
                            },
                        },
                    },
                },
            },

            // Sort soonest first
            { $sort: { startAt: 1 } },
        ]).toArray()) as EventDisplay[];

        // This list reaches anonymous visitors (events panels): same public shape as the map —
        // locationDisclosure applied, privateLocationNote and other private metadata dropped.
        // Audience first: the sanitized shape no longer carries userGroups.
        return (await filterEventsByAudience(events, userDid)).map(sanitizePeerifyPublicEventDisplay);
    } catch (error) {
        console.error("Error getting open events for list:", error);
        throw error;
    }
};

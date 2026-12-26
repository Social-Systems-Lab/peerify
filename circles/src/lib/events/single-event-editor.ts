// Edit access given on a single event (2026-12-26): admins of an added artist with edit access
// (artistAdminCircleIds) and the event's host with edit access (event host, edit access). They may
// edit that one event, but never receive who made it (createdBy, author: the creator's DID, name,
// handle and picture), who is invited (invitations: invitee DIDs) or the raw host record. Someone who
// is also the creator, a platform admin, a venue moderator or a venue admin keeps the full view
// (hasVenueSideEventAccess in lib/data/event.ts).
//
// Everything else stays, so the edit form shows and saves what it always did: the audience
// (userGroups), the join link, the address, the private location note, the guest note and the
// places taken outside. Saving never writes createdBy, invitations, host or artistAdminCircleIds
// (updateEventAction), so what is left out here can't be erased by a save.

export function trimEventForSingleEventEditor<T extends object>(event: T): T {
    const {
        createdBy: _createdBy,
        author: _author,
        invitations: _invitations,
        host: _host,
        ...rest
    } = event as T & { createdBy?: unknown; author?: unknown; invitations?: unknown; host?: unknown };
    return rest as T;
}

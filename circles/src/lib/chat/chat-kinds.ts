// Contact threads (a person writes to an artist or other profile; its admins answer) and booking
// enquiries are stored as group chats, but they are one-to-one conversations (Tim, 2026-12-12).
export const CIRCLE_CONTACT_SOURCE = "circle_contact";
export const PEERIFY_BOOKING_SOURCE = "peerify_booking_enquiry";

type ChatLike = { conversationType?: string; type?: string; metadata?: Record<string, unknown> | null };

export const isContactOrBookingThread = (chat: ChatLike): boolean =>
    chat.metadata?.source === CIRCLE_CONTACT_SOURCE || chat.metadata?.source === PEERIFY_BOOKING_SOURCE;

// "· N members" only on real group chats: not on Announcements, contact threads, booking enquiries,
// or any chat with 2 people or fewer (they read as one-to-one chats).
export const shouldShowMemberCount = (chat: ChatLike, memberCount: number | undefined): boolean =>
    typeof memberCount === "number" &&
    memberCount > 2 &&
    (chat.conversationType ?? chat.type) !== "announcement" &&
    !isContactOrBookingThread(chat);

const sanitizeHandleSegment = (value: string): string =>
    value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

// The person who wrote in: the handle is "contact-circle-<circle id>-<their id>", and they are the
// first participant (the profile's admins are added after them).
export const getContactThreadRequesterDid = (conversation: {
    handle?: string;
    circleId?: string;
    participants?: string[];
}): string | undefined => {
    const participants = conversation.participants || [];
    const prefix = `contact-circle-${conversation.circleId}-`;
    if (conversation.handle?.startsWith(prefix)) {
        const segment = conversation.handle.slice(prefix.length);
        const match = participants.find((did) => sanitizeHandleSegment(did) === segment);
        if (match) return match;
    }
    return participants[0];
};

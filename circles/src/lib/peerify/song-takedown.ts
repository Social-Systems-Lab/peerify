// A song hidden by a superadmin (BACKLOG 101, part 1, 2026-12-24): the texts and limits shared by the
// Hide dialog (client), the server actions, the Music tab notice and the emails. No database access.
//
// Two texts per hide (Tim, 2026-12-24): the reason, which the artist's admins see (Music tab, email),
// and an optional private note, which only superadmins see (Admin → Hidden songs). The form warns not
// to name the reporter in the reason.

export const TAKEDOWN_REASON_MAX_LENGTH = 1000;
export const TAKEDOWN_NOTE_MAX_LENGTH = 2000;

export const TAKEDOWN_CONTACT_EMAIL = "hello@peerify.net";
export const TAKEDOWN_OBJECTION_DAYS = 7;

// The Hide dialog.
export const HIDE_REASON_LABEL = "Reason (the artist sees this)";
export const HIDE_REASON_WARNING =
    "The artist sees this reason in Peerify and by email. Don't name the person or organisation who reported the song.";
export const HIDE_NOTE_LABEL = "Private note (superadmins only, optional)";
export const RESTORE_NOTE_LABEL = "Why is it coming back? (superadmins only)";

// Server answers.
export const TAKEDOWN_NOT_FOUND = "Song not found.";
export const TAKEDOWN_ALREADY_HIDDEN = "This song is already hidden.";
export const TAKEDOWN_NOT_HIDDEN = "This song isn't hidden.";
export const TAKEDOWN_NEEDS_REASON = "Write the reason the artist will see.";
export const TAKEDOWN_REASON_TOO_LONG = `The reason can be up to ${TAKEDOWN_REASON_MAX_LENGTH} characters.`;
export const TAKEDOWN_NOTE_TOO_LONG = `The note can be up to ${TAKEDOWN_NOTE_MAX_LENGTH} characters.`;
export const TAKEDOWN_NEEDS_RESTORE_NOTE = "Write why the song is coming back.";
export const TAKEDOWN_UNAUTHORIZED = "Only Peerify superadmins can hide or restore songs.";

// To the artist's admins when they try to edit or delete a hidden song (Tim, 2026-12-24: they can't).
export const SONG_HIDDEN_LOCKED = `Peerify hid this song, so it can't be edited or deleted. If you disagree, write to ${TAKEDOWN_CONTACT_EMAIL}.`;

/** "24 December 2026", in UTC so the server and every email agree. */
export const formatTakedownDate = (when: Date | string): string =>
    new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(when),
    );

/** The Music tab's notice under a hidden song, for the artist's admins only. */
export const hiddenSongNotice = (hiddenAt: Date | string): string =>
    `Hidden by Peerify on ${formatTakedownDate(hiddenAt)}. A person at Peerify made this decision, and only Peerify can make the song visible again. If you disagree, write to ${TAKEDOWN_CONTACT_EMAIL}.`;

// Postmark template aliases (create them in Postmark before deploying; the wording to paste is in the
// build report). Both get the shared defaults (sign-off, support address).
export const SONG_HIDDEN_TEMPLATE = "song-hidden";
export const SONG_RESTORED_TEMPLATE = "song-restored";

type EmailRecipient = { name?: string | null; handle?: string | null };

/** The hide email's data: the song, the reason, that a person decided, and how to object. */
export const buildSongHiddenEmailModel = (
    recipient: EmailRecipient,
    song: { title: string; artistName: string },
    reason: string,
    when: Date,
): Record<string, string> => ({
    subject: `Your song "${song.title}" is hidden on Peerify`,
    name: recipient.name || recipient.handle || "there",
    song_title: song.title,
    artist_name: song.artistName,
    hidden_date: formatTakedownDate(when),
    intro_text: `On ${formatTakedownDate(when)} we hid your song "${song.title}" on ${song.artistName}'s Peerify profile. Nobody can find or play it on Peerify while it is hidden. It hasn't been deleted.`,
    reason_text: reason,
    decision_text:
        "A person on the Peerify team made this decision after looking at the song. It wasn't made automatically.",
    objection_text: `If you think this is wrong, write to ${TAKEDOWN_CONTACT_EMAIL} within ${TAKEDOWN_OBJECTION_DAYS} days and tell us why. Please include the song title. We'll look at it again and answer you.`,
});

/** The restore email's data. */
export const buildSongRestoredEmailModel = (
    recipient: EmailRecipient,
    song: { title: string; artistName: string },
    when: Date,
): Record<string, string> => ({
    subject: `Your song "${song.title}" is visible again on Peerify`,
    name: recipient.name || recipient.handle || "there",
    song_title: song.title,
    artist_name: song.artistName,
    restored_date: formatTakedownDate(when),
    intro_text: `On ${formatTakedownDate(when)} we made your song "${song.title}" on ${song.artistName}'s Peerify profile visible again. Fans can find and play it as before.`,
});

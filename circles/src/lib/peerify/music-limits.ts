// How many songs an artist profile can have, and how many of them it can feature (item 72,
// 2026-12-14). One place for both: the upload action enforces the song limit on the server; the
// Music tab and the onboarding songs step only read it to show "N of 12" and hide the upload form.
// Raising MAX_SONGS_PER_ARTIST later is safe; lowering it leaves artists over the limit (they can
// still play and delete their songs, but can't upload until they're under it).
export const MAX_SONGS_PER_ARTIST = 12;

// One song file, checked by the upload action and, before anything is sent, by the upload form.
// Every layer the upload passes (nginx, Next.js middleware and server actions) allows more.
export const MAX_SONG_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

// Featured songs: up to 3, one of them the Main song (lib/peerify/song-sections.ts).
export const MAX_FEATURED_SONGS = 3;

export const songLimitMessage = () => `You can have up to ${MAX_SONGS_PER_ARTIST} songs. Delete one to upload another.`;

// An optional album name per song (item 72): plain text, trimmed, at most this many characters.
export const MAX_ALBUM_LENGTH = 100;

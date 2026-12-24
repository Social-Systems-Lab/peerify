"use server";

import { randomBytes } from "crypto";
import path from "path";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuthenticatedUserDid, isAuthorized } from "@/lib/auth/auth";
import { features } from "@/lib/data/constants";
import { getCircleById } from "@/lib/data/circle";
import { putPrivateObject } from "@/lib/data/storage";
import {
    createTrack,
    getTracksByCircleId,
    getTrackById,
    isTrackHidden,
    deleteTrack,
    removeTrackIfOverLimit,
    updateTrackDetails,
    setCircleFeaturedSongs,
    addTrackToFeaturedIfRoom,
} from "@/lib/data/track";
import {
    MAX_ALBUM_LENGTH,
    MAX_FEATURED_SONGS,
    MAX_SONGS_PER_ARTIST,
    songLimitMessage,
} from "@/lib/peerify/music-limits";
import { normalizeAlbum } from "@/lib/peerify/song-albums";
import { songFileProblem } from "@/lib/peerify/song-file-check";
import { generateMp3Preview } from "@/lib/audio/ffmpeg";
import {
    CURRENT_TRACK_RIGHTS_TEXT,
    CURRENT_TRACK_RIGHTS_VERSION,
    TRACK_RIGHTS_REQUIRED_MESSAGE,
    TRACK_RIGHTS_STALE_MESSAGE,
} from "@/lib/peerify/track-rights";
import { SONG_HIDDEN_LOCKED } from "@/lib/peerify/song-takedown";

// Accepted upload formats → canonical mime used when storing the original.
const ACCEPTED_EXTENSIONS: Record<string, string> = {
    ".mp3": "audio/mpeg",
};

const titleField = z.string().trim().min(1, "Title is required").max(200, "Title is too long");
// Optional (item 72). Empty or only spaces = no album.
const albumField = z
    .string()
    .optional()
    .transform(normalizeAlbum)
    .refine((album) => !album || album.length <= MAX_ALBUM_LENGTH, "Album name is too long");

const uploadSchema = z.object({
    title: titleField,
    album: albumField,
    circleId: z.string().min(1, "Missing artist profile"),
    rightsConfirmed: z.literal(true, {
        errorMap: () => ({ message: TRACK_RIGHTS_REQUIRED_MESSAGE }),
    }),
    // The rights wording the form showed. Only the current one is accepted, so the version and
    // text stored below are always what the person ticked (see lib/peerify/track-rights.ts).
    rightsVersion: z.literal(CURRENT_TRACK_RIGHTS_VERSION, {
        errorMap: () => ({ message: TRACK_RIGHTS_STALE_MESSAGE }),
    }),
});

export type UploadTrackResult = { success: boolean; message?: string; trackId?: string };

export async function uploadTrackAction(formData: FormData): Promise<UploadTrackResult> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in" };
    }

    try {
        const parsed = uploadSchema.safeParse({
            title: formData.get("title"),
            album: formData.get("album") ?? undefined,
            circleId: formData.get("circleId"),
            rightsConfirmed: formData.get("rightsConfirmed") === "true",
            rightsVersion: formData.get("rightsVersion"),
        });
        if (!parsed.success) {
            return { success: false, message: parsed.error.errors.map((e) => e.message).join(", ") };
        }
        const { title, album, circleId } = parsed.data;

        const file = formData.get("audio");
        if (!(file instanceof File) || file.size === 0) {
            return { success: false, message: "Please choose an audio file" };
        }
        // Size (20 MB) and MP3 (name and browser-reported type): the same check the form makes as soon
        // as a file is chosen (lib/peerify/song-file-check.ts), with the same message.
        const problem = songFileProblem(file);
        if (problem) {
            return { success: false, message: problem };
        }

        const ext = path.extname(file.name).toLowerCase();
        const originalMimeType = ACCEPTED_EXTENSIONS[ext];
        if (!originalMimeType) {
            return { success: false, message: "Songs need to be MP3 files." }; // not reached: checked above
        }

        // Must own/administer this artist profile (same check the profile editor uses).
        const circle = await getCircleById(circleId);
        if (!circle) {
            return { success: false, message: "Artist profile not found" };
        }
        const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
        if (!authorized) {
            return { success: false, message: "You are not authorized to upload tracks to this profile" };
        }

        // Enforce the per-artist song limit (lib/peerify/music-limits.ts). Checked again after the
        // song is stored, below, in case another upload passed this check at the same moment.
        // Hidden songs (BACKLOG 101) still count: hiding one doesn't free a place for another upload.
        const existingTracks = await getTracksByCircleId(circleId, undefined, { includeHidden: true });
        if (existingTracks.length >= MAX_SONGS_PER_ARTIST) {
            return { success: false, message: songLimitMessage() };
        }

        const buffer = Buffer.from(await file.arrayBuffer());

        // Random key id keeps the storage keys non-enumerable.
        const keyId = randomBytes(12).toString("hex");
        const originalKey = `audio/${circleId}/${keyId}/original${ext}`;
        const previewKey = `audio/${circleId}/${keyId}/preview.mp3`;

        // 1) Store the original (private, never served directly).
        await putPrivateObject(originalKey, buffer, originalMimeType);

        // 2) Generate ONE web-playable MP3 derivative and store it (private too).
        let durationSec: number | undefined;
        try {
            const derivative = await generateMp3Preview(buffer, ext);
            durationSec = derivative.durationSec;
            await putPrivateObject(previewKey, derivative.buffer, "audio/mpeg");
        } catch (err) {
            console.error("Error generating MP3 derivative:", err);
            return {
                success: false,
                message: "Could not process the audio (ffmpeg). The original was not published.",
            };
        }

        // 3) Record the Track, including rights consent.
        const now = new Date();
        const track = await createTrack({
            artistProfileId: circleId,
            title,
            ...(album ? { album } : {}),
            originalKey,
            previewKey,
            durationSec,
            originalMimeType,
            rightsConfirmed: true,
            rightsConfirmedAt: now,
            rightsAttestationVersion: CURRENT_TRACK_RIGHTS_VERSION,
            rightsAttestationText: CURRENT_TRACK_RIGHTS_TEXT,
            commentCount: 0,
            createdAt: now,
            createdBy: userDid,
        });

        // The late re-check: if a concurrent upload got in first and this song is now past the
        // limit, it is deleted again, audio files included (removeTrackIfOverLimit).
        const trackId = track._id!.toString();
        if (await removeTrackIfOverLimit(circleId, trackId, MAX_SONGS_PER_ARTIST)) {
            return { success: false, message: songLimitMessage() };
        }
        // Joins the artist's chosen Featured songs while there's room (fewer than 3).
        await addTrackToFeaturedIfRoom(circleId, trackId);

        if (circle.handle) {
            revalidatePath(`/circles/${circle.handle}/music`);
        }

        return { success: true, message: "Song uploaded", trackId };
    } catch (error) {
        console.error("Error uploading track:", error);
        return { success: false, message: "Failed to upload track" };
    }
}

export async function deleteTrackAction(trackId: string): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in" };
    }

    try {
        const track = await getTrackById(trackId, { includeHidden: true });
        if (!track) {
            return { success: false, message: "Track not found" };
        }

        const circleId = track.artistProfileId;
        const authorized = await isAuthorized(userDid, circleId, features.settings.edit_about);
        if (!authorized) {
            return { success: false, message: "You are not authorized to delete this track" };
        }
        // A song hidden by Peerify stays until Peerify decides (Tim, 2026-12-24: the artist can ask).
        if (isTrackHidden(track)) {
            return { success: false, message: SONG_HIDDEN_LOCKED };
        }

        // deleteTrack removes both private storage objects (explicit keys, no
        // wildcards) and the Track document.
        await deleteTrack(trackId);

        const circle = await getCircleById(circleId);
        if (circle?.handle) {
            revalidatePath(`/circles/${circle.handle}/music`);
        }

        return { success: true };
    } catch (error) {
        console.error("Error deleting track:", error);
        return { success: false, message: "Failed to delete track" };
    }
}

// The Edit song dialog (item 72): a song's title and album. Only the admins of the song's own artist
// circle (settings.edit_about, the same check as upload and delete), checked here on the server.
const songDetailsSchema = z.object({ title: titleField, album: albumField });

export async function updateSongDetailsAction(
    trackId: string,
    input: { title: string; album?: string },
): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in" };
    }

    try {
        const parsed = songDetailsSchema.safeParse({ title: input?.title, album: input?.album ?? undefined });
        if (!parsed.success) {
            return { success: false, message: parsed.error.errors.map((e) => e.message).join(", ") };
        }

        const track = typeof trackId === "string" ? await getTrackById(trackId, { includeHidden: true }) : null;
        if (!track) {
            return { success: false, message: "Song not found" };
        }
        const circleId = track.artistProfileId;
        if (!(await isAuthorized(userDid, circleId, features.settings.edit_about))) {
            return { success: false, message: "You are not authorized to edit this song" };
        }
        if (isTrackHidden(track)) {
            return { success: false, message: SONG_HIDDEN_LOCKED };
        }

        await updateTrackDetails(trackId, parsed.data);

        const circle = await getCircleById(circleId);
        if (circle?.handle) {
            revalidatePath(`/circles/${circle.handle}/music`);
        }
        return { success: true };
    } catch (error) {
        console.error("Error updating song details:", error);
        return { success: false, message: "Failed to update the song" };
    }
}

// "Choose featured songs" (item 72): the artist's Featured songs (1 to 3) and the Main song, saved
// together. Only the circle's admins (settings.edit_about, as for upload, edit and delete). Every id
// must be one of THIS circle's songs, so nobody can feature another artist's song, and Main must be
// one of the Featured songs.
const featuredSongsSchema = z
    .object({
        circleId: z.string().min(1),
        featuredIds: z
            .array(z.string().min(1))
            .min(1, "Pick at least one featured song")
            .max(MAX_FEATURED_SONGS, `You can feature up to ${MAX_FEATURED_SONGS} songs`)
            .refine((ids) => new Set(ids).size === ids.length, "A song is listed twice"),
        mainId: z.string().min(1, "Pick a Main song"),
    })
    .refine((input) => input.featuredIds.includes(input.mainId), "The Main song must be one of the featured songs");

export async function setFeaturedSongsAction(
    circleId: string,
    featuredIds: string[],
    mainId: string,
): Promise<{ success: boolean; message?: string }> {
    const userDid = await getAuthenticatedUserDid();
    if (!userDid) {
        return { success: false, message: "You need to be logged in" };
    }

    try {
        const parsed = featuredSongsSchema.safeParse({ circleId, featuredIds, mainId });
        if (!parsed.success) {
            return { success: false, message: parsed.error.errors.map((e) => e.message).join(", ") };
        }

        const authorized = await isAuthorized(userDid, parsed.data.circleId, features.settings.edit_about);
        if (!authorized) {
            return { success: false, message: "You are not authorized to edit this profile's music" };
        }

        const ownIds = new Set((await getTracksByCircleId(parsed.data.circleId)).map((track) => String(track._id)));
        if (!parsed.data.featuredIds.every((id) => ownIds.has(id))) {
            return { success: false, message: "Song not found on this profile" };
        }

        await setCircleFeaturedSongs(parsed.data.circleId, parsed.data.featuredIds, parsed.data.mainId);

        const circle = await getCircleById(parsed.data.circleId);
        if (circle?.handle) {
            revalidatePath(`/circles/${circle.handle}/music`);
        }

        return { success: true };
    } catch (error) {
        console.error("Error setting featured songs:", error);
        return { success: false, message: "Failed to update the featured songs" };
    }
}

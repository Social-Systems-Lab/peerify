// Superadmin takedown of a song (BACKLOG 101, part 1, 2026-12-24). A superadmin hides any song, without a
// role in its circle, and can restore it. Hide, never delete: the row and the audio files stay.
//
// - Hidden: tracks.hiddenAt/hiddenBy/hiddenReason. Every read in lib/data/track.ts and track-favorites.ts
//   leaves hidden songs out (NOT_HIDDEN), and the audio route refuses them, so the song can't be found or
//   played anywhere. The artist's admins see it on their Music tab as "Hidden by Peerify" with the reason,
//   and can't edit, delete or restore it.
// - Every hide and restore goes to trackTakedowns: who, when, the reason the artist saw, and a private
//   note for superadmins only. The log is kept when the song or profile is deleted (Tim's Q4: 12 months
//   after the case closes, then deleted automatically; the automatic deletion comes with part 2).
// - The artist's admins get a bell notification and an email on hide and on restore. Neither names the
//   superadmin or carries the private note.
// The callers (song-takedown-actions.ts) check that the session is a superadmin's.

import { ObjectId } from "mongodb";
import { Circles, Members, TrackTakedowns, Tracks } from "./db";
import { sendNotifications } from "./notifications";
import { trySendEmail } from "./email";
import { sanitizeObjectForJSON } from "@/lib/utils/sanitize";
import type { Circle, Track, TrackTakedown } from "@/models/models";
import {
    buildSongHiddenEmailModel,
    buildSongRestoredEmailModel,
    SONG_HIDDEN_TEMPLATE,
    SONG_RESTORED_TEMPLATE,
    TAKEDOWN_ALREADY_HIDDEN,
    TAKEDOWN_NEEDS_REASON,
    TAKEDOWN_NEEDS_RESTORE_NOTE,
    TAKEDOWN_NOT_FOUND,
    TAKEDOWN_NOT_HIDDEN,
    TAKEDOWN_NOTE_MAX_LENGTH,
    TAKEDOWN_NOTE_TOO_LONG,
    TAKEDOWN_REASON_MAX_LENGTH,
    TAKEDOWN_REASON_TOO_LONG,
} from "@/lib/peerify/song-takedown";

TrackTakedowns?.createIndex({ trackId: 1, at: 1 });

export type TakedownResult = { ok: true; circleHandle?: string } | { ok: false; message: string };

const clean = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

const loadTrack = async (trackId: string): Promise<Track | null> => {
    if (typeof trackId !== "string" || !ObjectId.isValid(trackId)) return null;
    return (await Tracks.findOne({ _id: new ObjectId(trackId) })) as Track | null;
};

const loadCircle = async (circleId: string) =>
    ObjectId.isValid(circleId)
        ? ((await Circles.findOne(
              { _id: new ObjectId(circleId) },
              { projection: { _id: 1, name: 1, handle: 1, picture: 1, circleType: 1 } },
          )) as Circle | null)
        : null;

/** Hide a song. reason: shown to the artist's admins. note: superadmins only. */
export const hideTrack = async (
    trackId: string,
    adminDid: string,
    input: { reason?: unknown; note?: unknown },
    now: Date = new Date(),
): Promise<TakedownResult> => {
    const reason = clean(input?.reason);
    const note = clean(input?.note);
    if (!reason) return { ok: false, message: TAKEDOWN_NEEDS_REASON };
    if (reason.length > TAKEDOWN_REASON_MAX_LENGTH) return { ok: false, message: TAKEDOWN_REASON_TOO_LONG };
    if (note.length > TAKEDOWN_NOTE_MAX_LENGTH) return { ok: false, message: TAKEDOWN_NOTE_TOO_LONG };

    const track = await loadTrack(trackId);
    if (!track) return { ok: false, message: TAKEDOWN_NOT_FOUND };
    if (track.hiddenAt) return { ok: false, message: TAKEDOWN_ALREADY_HIDDEN };

    const result = await Tracks.updateOne({ _id: new ObjectId(trackId), hiddenAt: { $exists: false } } as any, {
        $set: { hiddenAt: now, hiddenBy: adminDid, hiddenReason: reason },
    });
    if (!result.modifiedCount) return { ok: false, message: TAKEDOWN_ALREADY_HIDDEN };

    const entry: TrackTakedown = {
        trackId: String(track._id),
        artistProfileId: String(track.artistProfileId),
        title: track.title,
        action: "hide",
        by: adminDid,
        at: now,
        reason,
        ...(note ? { note } : {}),
        source: "app",
    };
    await TrackTakedowns.insertOne(entry as any);

    const circle = await loadCircle(String(track.artistProfileId));
    await tellArtist("song_hidden", track, circle, reason, now);
    return { ok: true, ...(circle?.handle ? { circleHandle: circle.handle } : {}) };
};

/** Restore a hidden song. note (required): why, superadmins only. */
export const restoreTrack = async (
    trackId: string,
    adminDid: string,
    input: { note?: unknown },
    now: Date = new Date(),
): Promise<TakedownResult> => {
    const note = clean(input?.note);
    if (!note) return { ok: false, message: TAKEDOWN_NEEDS_RESTORE_NOTE };
    if (note.length > TAKEDOWN_NOTE_MAX_LENGTH) return { ok: false, message: TAKEDOWN_NOTE_TOO_LONG };

    const track = await loadTrack(trackId);
    if (!track) return { ok: false, message: TAKEDOWN_NOT_FOUND };
    if (!track.hiddenAt) return { ok: false, message: TAKEDOWN_NOT_HIDDEN };

    const result = await Tracks.updateOne({ _id: new ObjectId(trackId), hiddenAt: { $exists: true } } as any, {
        $unset: { hiddenAt: "", hiddenBy: "", hiddenReason: "" },
    });
    if (!result.modifiedCount) return { ok: false, message: TAKEDOWN_NOT_HIDDEN };

    await TrackTakedowns.insertOne({
        trackId: String(track._id),
        artistProfileId: String(track.artistProfileId),
        title: track.title,
        action: "restore",
        by: adminDid,
        at: now,
        note,
        source: "app",
    } as any);

    const circle = await loadCircle(String(track.artistProfileId));
    await tellArtist("song_restored", track, circle, undefined, now);
    return { ok: true, ...(circle?.handle ? { circleHandle: circle.handle } : {}) };
};

// The artist's admins: a bell notification and an email each. Never who decided, never the note. A
// failure is logged and never undoes the hide or restore.
const tellArtist = async (
    type: "song_hidden" | "song_restored",
    track: Track,
    circle: Circle | null,
    reason: string | undefined,
    when: Date,
) => {
    if (!circle?._id) return;
    try {
        const admins = await Members.find({ circleId: String(circle._id), userGroups: "admins" } as any, {
            projection: { userDid: 1 },
        }).toArray();
        const dids = Array.from(
            new Set(admins.map((m: any) => m.userDid).filter((d: unknown) => typeof d === "string")),
        );
        if (!dids.length) return;

        await sendNotifications(
            type,
            dids.map((did) => ({ did })),
            sanitizeObjectForJSON({ circle, trackId: String(track._id), trackTitle: track.title }),
        );

        const people = await Circles.find({ did: { $in: dids }, circleType: "user" } as any, {
            projection: { email: 1, name: 1, handle: 1 },
        }).toArray();
        const song = { title: track.title, artistName: circle.name || circle.handle || "your artist" };
        for (const person of people as any[]) {
            if (!person.email) continue;
            const result = await trySendEmail({
                to: person.email,
                templateAlias: type === "song_hidden" ? SONG_HIDDEN_TEMPLATE : SONG_RESTORED_TEMPLATE,
                templateModel:
                    type === "song_hidden"
                        ? buildSongHiddenEmailModel(person, song, reason ?? "", when)
                        : buildSongRestoredEmailModel(person, song, when),
            });
            if (!result.ok) console.error(`Song ${type} email not sent (${result.reason}).`);
        }
    } catch (error) {
        console.error(`Telling the artist (${type}) failed:`, error);
    }
};

// --- Admin → Hidden songs ----------------------------------------------------------------------------

export type HiddenSongLogEntry = {
    action: "hide" | "restore";
    at: string;
    by: { name?: string; handle?: string } | null; // null: a deleted account
    reason?: string;
    note?: string;
    source?: "app" | "emergency-script";
};

export type HiddenSongItem = {
    trackId: string;
    title: string;
    album?: string;
    artist: { circleId: string; name?: string; handle?: string } | null;
    hiddenAt: string;
    reason: string;
    note?: string; // the private note of the hide that is in force
    log: HiddenSongLogEntry[];
};

/** Every hidden song, most recently hidden first, with its whole log. Superadmins only (the caller checks). */
export const listHiddenTracks = async (): Promise<HiddenSongItem[]> => {
    const hidden = (await Tracks.find({ hiddenAt: { $exists: true } } as any)
        .sort({ hiddenAt: -1 })
        .toArray()) as Track[];
    if (!hidden.length) return [];

    const trackIds = hidden.map((t) => String(t._id));
    const log = (await TrackTakedowns.find({ trackId: { $in: trackIds } } as any)
        .sort({ at: 1 })
        .toArray()) as TrackTakedown[];
    const circleIds = Array.from(new Set(hidden.map((t) => String(t.artistProfileId)))).filter((id) =>
        ObjectId.isValid(id),
    );
    const circles = circleIds.length
        ? await Circles.find({ _id: { $in: circleIds.map((id) => new ObjectId(id)) } } as any, {
              projection: { name: 1, handle: 1 },
          }).toArray()
        : [];
    const circleById = new Map(circles.map((c: any) => [String(c._id), c]));
    const byDids = Array.from(new Set(log.map((e) => e.by).filter(Boolean)));
    const admins = byDids.length
        ? await Circles.find({ did: { $in: byDids }, circleType: "user" } as any, {
              projection: { did: 1, name: 1, handle: 1 },
          }).toArray()
        : [];
    const adminByDid = new Map(admins.map((a: any) => [a.did as string, a]));

    return hidden.map((track) => {
        const id = String(track._id);
        const entries = log.filter((e) => e.trackId === id);
        const lastHide = [...entries].reverse().find((e) => e.action === "hide");
        const circle = circleById.get(String(track.artistProfileId));
        return {
            trackId: id,
            title: track.title,
            ...(track.album ? { album: track.album } : {}),
            artist: circle
                ? {
                      circleId: String(circle._id),
                      ...(circle.name ? { name: String(circle.name) } : {}),
                      ...(circle.handle ? { handle: String(circle.handle) } : {}),
                  }
                : null,
            hiddenAt: new Date(track.hiddenAt!).toISOString(),
            reason: track.hiddenReason ?? "",
            ...(lastHide?.note ? { note: lastHide.note } : {}),
            log: entries.map((e) => {
                const admin = adminByDid.get(e.by);
                return {
                    action: e.action,
                    at: new Date(e.at).toISOString(),
                    by: admin
                        ? {
                              ...(admin.name ? { name: String(admin.name) } : {}),
                              ...(admin.handle ? { handle: String(admin.handle) } : {}),
                          }
                        : null,
                    ...(e.reason ? { reason: e.reason } : {}),
                    ...(e.note ? { note: e.note } : {}),
                    ...(e.source ? { source: e.source } : {}),
                };
            }),
        };
    });
};

// Run: IS_BUILD=true bun test src/lib/data/delete-circle-tracks.test.ts
// Deleting an artist circle left its songs behind: the track rows, their comments, ovations and
// favourites, and the audio files in the private bucket (3 such songs found on prod, 2026-12-11).
// deleteCircle now removes them, and only them: another circle's songs stay. In-memory DB and storage.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

let bucket: Set<string>;
let listFails = false;
let removeFails = false;
const realStorage = await import("@/lib/data/storage");
mock.module("@/lib/data/storage", () => ({
    ...realStorage,
    listObjectKeysByPrefix: async (which: string, prefix: string) => {
        if (listFails) throw new Error("storage down");
        return which === "private" ? [...bucket].filter((k) => k.startsWith(prefix)) : [];
    },
    listPrivateObjectsByPrefix: async (prefix: string) => {
        if (listFails) throw new Error("storage down");
        return [...bucket].filter((k) => k.startsWith(prefix)).map((k) => ({ key: k }));
    },
    removeObjectKeys: async (which: string, keys: string[]) => {
        if (removeFails) throw new Error("storage down");
        if (which === "private") keys.forEach((k) => bucket.delete(k));
        return new Set(keys).size;
    },
}));
const realVdb = await import("@/lib/data/vdb");
mock.module("@/lib/data/vdb", () => ({
    ...realVdb,
    deleteVbdCircle: async () => undefined,
    deleteVbdPost: async () => undefined,
    upsertVbdCircles: async () => undefined,
}));

const { deleteCircle } = await import("@/lib/data/circle");
const { retryAudioDeletions } = await import("@/lib/data/audio-deletion");
const retryLater = () =>
    retryAudioDeletions({ now: new Date(Date.now() + 60 * 60 * 1000), sendAlert: async () => true });
const recorded = () =>
    fakeDb
        .col("AudioDeletions")
        .docs.map((r: any) => r.key ?? r.prefix)
        .sort();

const ARTIST = new ObjectId("6a40ee541b387a97b3cd8414");
const OTHER = new ObjectId("6a40ee541b387a97b3cd8999");
const T1 = new ObjectId();
const T2 = new ObjectId();
const T_OTHER = new ObjectId();
const key = (circle: ObjectId, id: string, file: string) => `audio/${circle}/${id}/${file}`;

beforeEach(() => {
    listFails = false;
    removeFails = false;
    bucket = new Set([
        key(ARTIST, "k1", "original.wav"),
        key(ARTIST, "k1", "preview.mp3"),
        key(ARTIST, "k2", "original.mp3"),
        key(ARTIST, "k2", "preview.mp3"),
        key(ARTIST, "orphan", "original.mp3"), // an upload whose track row never got saved
        key(OTHER, "k3", "preview.mp3"),
    ]);
    fakeDb.reset({
        Circles: [
            { _id: ARTIST, handle: "tim-solo", name: "Tim Solo", circleType: "circle", featuredTrackId: String(T1) },
            { _id: OTHER, handle: "other-band", name: "Other Band", circleType: "circle" },
        ],
        Members: [],
        MembershipRequests: [],
        Feeds: [],
        Posts: [],
        ChatRooms: [],
        Tracks: [
            { _id: T1, artistProfileId: String(ARTIST), originalKey: key(ARTIST, "k1", "original.wav"), previewKey: key(ARTIST, "k1", "preview.mp3") },
            { _id: T2, artistProfileId: String(ARTIST), originalKey: key(ARTIST, "k2", "original.mp3"), previewKey: key(ARTIST, "k2", "preview.mp3") },
            { _id: T_OTHER, artistProfileId: String(OTHER), originalKey: key(OTHER, "k3", "original.mp3"), previewKey: key(OTHER, "k3", "preview.mp3") },
        ],
        Comments: [
            { _id: new ObjectId(), trackId: String(T1), content: "x" },
            { _id: new ObjectId(), trackId: String(T_OTHER), content: "y" },
        ],
        Reactions: [
            { _id: new ObjectId(), contentType: "track", contentId: String(T1), userDid: "fan", reactionType: "ovation", count: 3 },
            { _id: new ObjectId(), contentType: "track", contentId: String(T2), userDid: "fan", reactionType: "favorite", count: 1 },
            { _id: new ObjectId(), contentType: "track", contentId: String(T_OTHER), userDid: "fan", reactionType: "favorite", count: 1 },
            { _id: new ObjectId(), contentType: "post", contentId: String(T1), userDid: "fan", reactionType: "like", count: 1 },
        ],
    });
});

const ids = (name: "Tracks" | "Circles") => fakeDb.col(name).docs.map((d: any) => String(d._id));

describe("deleting an artist circle", () => {
    test("removes its songs, their comments, ovations and favourites, and its audio files", async () => {
        await deleteCircle(String(ARTIST));
        expect(ids("Tracks")).toEqual([String(T_OTHER)]);
        expect(fakeDb.col("Comments").docs.map((c: any) => c.trackId)).toEqual([String(T_OTHER)]);
        expect(fakeDb.col("Reactions").docs.map((r: any) => `${r.contentType}:${r.contentId}`)).toEqual([
            `track:${T_OTHER}`,
            `post:${T1}`, // not a song reaction: untouched
        ]);
        expect([...bucket]).toEqual([key(OTHER, "k3", "preview.mp3")]);
    });

    test("if listing the audio folder fails, the songs and their own files are still deleted", async () => {
        listFails = true;
        await deleteCircle(String(ARTIST));
        expect(ids("Tracks")).toEqual([String(T_OTHER)]);
        expect(ids("Circles")).toEqual([String(OTHER)]);
        // The songs' own files still go; only the folder listing (the orphan upload) failed.
        expect([...bucket].sort()).toEqual([key(ARTIST, "orphan", "original.mp3"), key(OTHER, "k3", "preview.mp3")]);
        // The folder stays recorded, and the retry removes the orphan once listing works again.
        expect(recorded()).toEqual([`audio/${ARTIST}/`]);
        listFails = false;
        await retryLater();
        expect([...bucket]).toEqual([key(OTHER, "k3", "preview.mp3")]);
        expect(recorded()).toEqual([]);
    });

    // Leftover audio (2026-12-25): storage down while the profile is deleted.
    test("storage down: the songs go at once; every file is recorded and the retry removes them", async () => {
        removeFails = true;
        await deleteCircle(String(ARTIST));
        expect(ids("Tracks")).toEqual([String(T_OTHER)]);
        expect(bucket.size).toBe(6);
        expect(recorded()).toEqual(
            [
                `audio/${ARTIST}/`,
                key(ARTIST, "k1", "original.wav"),
                key(ARTIST, "k1", "preview.mp3"),
                key(ARTIST, "k2", "original.mp3"),
                key(ARTIST, "k2", "preview.mp3"),
            ].sort(),
        );
        removeFails = false;
        const result = await retryLater();
        expect(result.failed).toBe(0);
        expect([...bucket]).toEqual([key(OTHER, "k3", "preview.mp3")]);
        expect(recorded()).toEqual([]);
    });

    test("nothing is left recorded after a deletion that worked", async () => {
        await deleteCircle(String(ARTIST));
        expect(recorded()).toEqual([]);
    });

    test("another circle's songs and files are not touched", async () => {
        await deleteCircle(String(OTHER));
        expect(ids("Tracks")).toEqual([String(T1), String(T2)]);
        expect(fakeDb.col("Reactions").docs.length).toBe(3);
        expect(bucket.size).toBe(5);
        expect(bucket.has(key(ARTIST, "orphan", "original.mp3"))).toBe(true);
    });
});

// BACKLOG 101, part 1 (2026-12-24): a song a superadmin hid (hiddenAt) and a song the emergency script held
// aside (tracksTakenDown, { _id, track }) are songs too. Deleting the profile deletes them with their files,
// comments and reactions; the app's "leave hidden songs out" filter must not make deletion miss them.
describe("hidden and held-aside songs", () => {
    const T_HIDDEN = new ObjectId();
    const T_HELD = new ObjectId();
    const T_HELD_OTHER = new ObjectId();
    beforeEach(() => {
        for (const k of [
            key(ARTIST, "kh", "original.wav"),
            key(ARTIST, "kh", "preview.mp3"),
            key(ARTIST, "kd", "original.wav"),
            key(ARTIST, "kd", "preview.mp3"),
            key(OTHER, "kd2", "preview.mp3"),
        ])
            bucket.add(k);
        const tracks = fakeDb.col("Tracks").docs as any[];
        tracks.push({
            _id: T_HIDDEN,
            artistProfileId: String(ARTIST),
            originalKey: key(ARTIST, "kh", "original.wav"),
            previewKey: key(ARTIST, "kh", "preview.mp3"),
            hiddenAt: new Date(),
            hiddenBy: "did:test:superadmin",
            hiddenReason: "rights",
        });
        const held = fakeDb.col("TracksTakenDown").docs as any[];
        held.push(
            {
                _id: T_HELD,
                track: {
                    _id: T_HELD,
                    artistProfileId: String(ARTIST),
                    originalKey: key(ARTIST, "kd", "original.wav"),
                    previewKey: key(ARTIST, "kd", "preview.mp3"),
                },
                hiddenAt: new Date(),
            },
            {
                _id: T_HELD_OTHER,
                track: {
                    _id: T_HELD_OTHER,
                    artistProfileId: String(OTHER),
                    previewKey: key(OTHER, "kd2", "preview.mp3"),
                },
                hiddenAt: new Date(),
            },
        );
        (fakeDb.col("Comments").docs as any[]).push({ _id: new ObjectId(), trackId: String(T_HIDDEN), content: "h" });
        (fakeDb.col("Comments").docs as any[]).push({ _id: new ObjectId(), trackId: String(T_HELD), content: "d" });
        (fakeDb.col("Reactions").docs as any[]).push({
            _id: new ObjectId(),
            contentType: "track",
            contentId: String(T_HIDDEN),
            userDid: "fan",
            reactionType: "favorite",
            count: 1,
        });
        (fakeDb.col("TrackTakedowns").docs as any[]).push({
            _id: new ObjectId(),
            trackId: String(T_HIDDEN),
            action: "hide",
        });
    });

    test("deleting the profile deletes them, their files, comments and reactions; the takedown log is kept", async () => {
        await deleteCircle(String(ARTIST));
        expect(ids("Tracks")).toEqual([String(T_OTHER)]);
        expect(fakeDb.col("TracksTakenDown").docs.map((d: any) => String(d._id))).toEqual([String(T_HELD_OTHER)]);
        expect([...bucket].sort()).toEqual([key(OTHER, "k3", "preview.mp3"), key(OTHER, "kd2", "preview.mp3")]);
        expect(fakeDb.col("Comments").docs.map((c: any) => c.trackId)).toEqual([String(T_OTHER)]);
        expect(fakeDb.col("Reactions").docs.filter((r: any) => r.contentId === String(T_HIDDEN)).length).toBe(0);
        // Tim's Q4: takedown logs are kept (12 months after the case closes; deletion comes with part 2).
        expect(fakeDb.col("TrackTakedowns").docs.length).toBe(1);
    });

    test("their files go even when the folder can't be listed (each song's own keys)", async () => {
        listFails = true;
        await deleteCircle(String(ARTIST));
        expect(bucket.has(key(ARTIST, "kh", "preview.mp3"))).toBe(false);
        expect(bucket.has(key(ARTIST, "kd", "preview.mp3"))).toBe(false);
        expect(bucket.has(key(ARTIST, "kd", "original.wav"))).toBe(false);
    });
});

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
const realStorage = await import("@/lib/data/storage");
mock.module("@/lib/data/storage", () => ({
    ...realStorage,
    listObjectKeysByPrefix: async (which: string, prefix: string) => {
        if (listFails) throw new Error("storage down");
        return which === "private" ? [...bucket].filter((k) => k.startsWith(prefix)) : [];
    },
    removeObjectKeys: async (which: string, keys: string[]) => {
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

const ARTIST = new ObjectId("6a40ee541b387a97b3cd8414");
const OTHER = new ObjectId("6a40ee541b387a97b3cd8999");
const T1 = new ObjectId();
const T2 = new ObjectId();
const T_OTHER = new ObjectId();
const key = (circle: ObjectId, id: string, file: string) => `audio/${circle}/${id}/${file}`;

beforeEach(() => {
    listFails = false;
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
    });

    test("another circle's songs and files are not touched", async () => {
        await deleteCircle(String(OTHER));
        expect(ids("Tracks")).toEqual([String(T1), String(T2)]);
        expect(fakeDb.col("Reactions").docs.length).toBe(3);
        expect(bucket.size).toBe(5);
        expect(bucket.has(key(ARTIST, "orphan", "original.mp3"))).toBe(true);
    });
});

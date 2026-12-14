"use client";

import React, { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/use-toast";
import { uploadTrackAction } from "./actions";
import { CURRENT_TRACK_RIGHTS_TEXT, CURRENT_TRACK_RIGHTS_VERSION } from "@/lib/peerify/track-rights";
import { MAX_ALBUM_LENGTH } from "@/lib/peerify/music-limits";

type TrackUploadFormProps = {
    circleId: string;
    // The artist's existing album names (albumSuggestions), offered while typing so a second song
    // lands in the same album instead of a near-duplicate one.
    albums?: string[];
};

export const TrackUploadForm: React.FC<TrackUploadFormProps> = ({ circleId, albums = [] }) => {
    const { toast } = useToast();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [title, setTitle] = useState("");
    const [album, setAlbum] = useState("");
    const [rightsConfirmed, setRightsConfirmed] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const file = fileInputRef.current?.files?.[0];
        if (!title.trim()) {
            toast({ title: "Error", description: "Please enter a title.", variant: "destructive" });
            return;
        }
        if (!file) {
            toast({ title: "Error", description: "Please choose an audio file.", variant: "destructive" });
            return;
        }
        if (file.size > 20 * 1024 * 1024) {
            toast({ title: "File too large", description: "Maximum size is 20MB.", variant: "destructive" });
            return;
        }
        if (!rightsConfirmed) {
            toast({
                title: "Rights confirmation required",
                description: "You must confirm you own or control the rights to this audio.",
                variant: "destructive",
            });
            return;
        }

        const formData = new FormData();
        formData.append("title", title.trim());
        formData.append("album", album);
        formData.append("circleId", circleId);
        formData.append("rightsConfirmed", "true");
        formData.append("rightsVersion", CURRENT_TRACK_RIGHTS_VERSION);
        formData.append("audio", file);

        startTransition(async () => {
            const result = await uploadTrackAction(formData);
            if (result.success) {
                toast({ title: "Track uploaded", description: "Your track is ready to play." });
                setTitle("");
                setAlbum("");
                setRightsConfirmed(false);
                if (fileInputRef.current) fileInputRef.current.value = "";
                router.refresh();
            } else {
                toast({
                    title: "Upload failed",
                    description: result.message || "Something went wrong.",
                    variant: "destructive",
                });
            }
        });
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-lg border p-4">
            <div className="flex items-center gap-2 font-semibold">
                <Music className="h-4 w-4" />
                Upload a track
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="track-title">Title</Label>
                <Input
                    id="track-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Track title"
                    disabled={isPending}
                />
            </div>

            <AlbumInput id="track-album" value={album} onChange={setAlbum} albums={albums} disabled={isPending} />

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="track-file">Audio file</Label>
                <Input id="track-file" ref={fileInputRef} type="file" accept=".mp3,audio/mpeg" disabled={isPending} />
                <span className="text-xs text-gray-500">mp3 only (max 20MB)</span>
            </div>

            <div className="flex items-start gap-2">
                <Checkbox
                    id="track-rights"
                    checked={rightsConfirmed}
                    onCheckedChange={(checked) => setRightsConfirmed(checked === true)}
                    disabled={isPending}
                />
                <Label htmlFor="track-rights" className="text-sm font-normal leading-snug">
                    {CURRENT_TRACK_RIGHTS_TEXT}
                </Label>
            </div>

            <div>
                <Button type="submit" disabled={isPending}>
                    {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isPending ? "Uploading…" : "Upload track"}
                </Button>
            </div>
        </form>
    );
};

// The optional album field, shared with the Edit song dialog: a text box that suggests the artist's
// existing album names (a native datalist, so it works the same on phones).
export const AlbumInput: React.FC<{
    id: string;
    value: string;
    onChange: (value: string) => void;
    albums: string[];
    disabled?: boolean;
}> = ({ id, value, onChange, albums, disabled }) => (
    <div className="flex flex-col gap-1.5">
        <Label htmlFor={id}>
            Album <span className="font-normal text-gray-500">(optional)</span>
        </Label>
        <Input
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Leave empty if it's not on an album"
            maxLength={MAX_ALBUM_LENGTH}
            list={albums.length > 0 ? `${id}-suggestions` : undefined}
            autoComplete="off"
            disabled={disabled}
        />
        {albums.length > 0 && (
            <datalist id={`${id}-suggestions`}>
                {albums.map((name) => (
                    <option key={name} value={name} />
                ))}
            </datalist>
        )}
    </div>
);

export default TrackUploadForm;

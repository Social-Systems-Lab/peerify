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
import { runSongUpload } from "./song-upload";
import {
    CURRENT_TRACK_RIGHTS_TEXT,
    CURRENT_TRACK_RIGHTS_VERSION,
    MUSIC_RIGHTS_UPLOAD_HREF,
    TRACK_RIGHTS_HELP_TEXT,
    TRACK_RIGHTS_REQUIRED_MESSAGE,
    TRACK_RIGHTS_REQUIRED_TITLE,
} from "@/lib/peerify/track-rights";
import { MAX_ALBUM_LENGTH } from "@/lib/peerify/music-limits";
import { songFileProblem } from "@/lib/peerify/song-file-check";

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
    // What's wrong with the chosen file (too big, not an MP3), shown under the file field as soon as
    // it's chosen. The upload is blocked until another file is chosen.
    const [fileError, setFileError] = useState<string | null>(null);
    // Why the last upload failed, shown in the form above the button (also as a toast).
    const [uploadError, setUploadError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const chosen = e.target.files?.[0];
        setFileError(chosen ? songFileProblem(chosen) : null);
        setUploadError(null);
    };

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
        const problem = songFileProblem(file);
        if (problem) {
            setFileError(problem);
            toast({ title: "Can't upload this file", description: problem, variant: "destructive" });
            return;
        }
        if (!rightsConfirmed) {
            toast({
                title: TRACK_RIGHTS_REQUIRED_TITLE,
                description: TRACK_RIGHTS_REQUIRED_MESSAGE,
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

        setUploadError(null);
        startTransition(async () => {
            // Never throws: a failed or unreadable upload comes back as a message, not a crashed page.
            const result = await runSongUpload(uploadTrackAction, formData);
            if (result.success) {
                toast({ title: "Song uploaded", description: "Your song is ready to play." });
                setTitle("");
                setAlbum("");
                setRightsConfirmed(false);
                if (fileInputRef.current) fileInputRef.current.value = "";
                router.refresh();
            } else {
                setUploadError(result.message ?? null);
                toast({
                    title: "Upload failed",
                    description: result.message,
                    variant: "destructive",
                });
            }
        });
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-lg border p-4">
            <div className="flex items-center gap-2 font-semibold">
                <Music className="h-4 w-4" />
                Upload a song
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="track-title">Title</Label>
                <Input
                    id="track-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Song title"
                    disabled={isPending}
                />
            </div>

            <AlbumInput id="track-album" value={album} onChange={setAlbum} albums={albums} disabled={isPending} />

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="track-file">Audio file</Label>
                <Input
                    id="track-file"
                    ref={fileInputRef}
                    type="file"
                    accept=".mp3,audio/mpeg"
                    onChange={handleFileChange}
                    aria-invalid={!!fileError}
                    aria-describedby="track-file-hint"
                    disabled={isPending}
                />
                {fileError ? (
                    <p id="track-file-hint" role="alert" className="text-sm font-medium text-red-600">
                        {fileError}
                    </p>
                ) : (
                    <span id="track-file-hint" className="text-xs text-gray-500">
                        MP3 only, up to 20 MB
                    </span>
                )}
            </div>

            <div className="flex items-start gap-2">
                <Checkbox
                    id="track-rights"
                    checked={rightsConfirmed}
                    onCheckedChange={(checked) => setRightsConfirmed(checked === true)}
                    aria-describedby="track-rights-help"
                    disabled={isPending}
                />
                <div className="flex flex-col gap-1">
                    <Label htmlFor="track-rights" className="text-sm font-normal leading-snug">
                        {CURRENT_TRACK_RIGHTS_TEXT}
                    </Label>
                    <p id="track-rights-help" className="text-xs text-gray-500">
                        {TRACK_RIGHTS_HELP_TEXT} {/* A new tab, so a half-filled form here isn't lost. */}
                        <a
                            href={MUSIC_RIGHTS_UPLOAD_HREF}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-gray-700 underline underline-offset-2"
                        >
                            What can I upload?<span className="sr-only"> (opens in a new tab)</span>
                        </a>
                    </p>
                </div>
            </div>

            {uploadError && (
                <p role="alert" className="rounded-md bg-red-50 p-3 text-sm font-medium text-red-700">
                    {uploadError}
                </p>
            )}

            <div>
                <Button type="submit" disabled={isPending || !!fileError}>
                    {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isPending ? "Uploading…" : "Upload song"}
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

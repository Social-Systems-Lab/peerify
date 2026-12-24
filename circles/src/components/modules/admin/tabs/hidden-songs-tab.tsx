"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { getHiddenSongsAction, restoreSongAction } from "@/components/modules/music/song-takedown-actions";
import { useSetSongJustHidden } from "@/components/modules/music/just-hidden-songs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import type { HiddenSongItem } from "@/lib/data/track-takedown";
import { RESTORE_NOTE_LABEL, TAKEDOWN_NOTE_MAX_LENGTH } from "@/lib/peerify/song-takedown";

// Admin → Hidden songs (BACKLOG 101, part 1, 2026-12-24): every song a superadmin hid, newest first, with
// the artist, the reason the artist sees, the private note, the date and the whole log; Restore brings
// one back (a short private "why" is required). Songs are hidden from their ⋯ menu, not here. Superadmins
// only, like the whole dashboard; the actions check again.

const formatDate = (value: string) => new Date(value).toLocaleString();
const byName = (by: HiddenSongItem["log"][number]["by"]) =>
    by ? by.name || (by.handle ? `@${by.handle}` : "a superadmin") : "a deleted account";

export default function HiddenSongsTab() {
    const [items, setItems] = useState<HiddenSongItem[]>([]);
    const setJustHidden = useSetSongJustHidden();
    const [isLoading, setIsLoading] = useState(true);
    const [restoring, setRestoring] = useState<string | null>(null);
    const [restoreNote, setRestoreNote] = useState("");
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();

    const load = useCallback(async () => {
        setIsLoading(true);
        try {
            setItems(await getHiddenSongsAction());
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const restore = (trackId: string) => {
        startTransition(async () => {
            const result = await restoreSongAction(trackId, restoreNote);
            toast({
                title: result.success ? "Song restored" : "Couldn't restore the song",
                description: result.message,
                ...(result.success ? {} : { variant: "destructive" as const }),
            });
            if (result.success) {
                setJustHidden(trackId, false);
                setRestoring(null);
                setRestoreNote("");
                await load();
            }
        });
    };

    if (isLoading) return <p className="text-sm text-muted-foreground">Loading hidden songs…</p>;
    if (!items.length) return <p className="text-sm text-muted-foreground">No hidden songs.</p>;

    return (
        <div className="flex flex-col gap-4" data-testid="hidden-songs-tab">
            {items.map((item) => (
                <Card key={item.trackId} data-testid="hidden-song">
                    <CardHeader className="pb-2">
                        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                            <span>&ldquo;{item.title}&rdquo;</span>
                            {item.album && <span className="text-muted-foreground">· {item.album}</span>}
                            <span className="text-muted-foreground">by</span>
                            {item.artist?.handle ? (
                                <Link
                                    href={`/circles/${item.artist.handle}/music`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:underline"
                                >
                                    {item.artist.name || item.artist.handle}
                                </Link>
                            ) : (
                                <span>{item.artist?.name || "an unknown artist"}</span>
                            )}
                            <Badge variant="destructive">Hidden</Badge>
                        </CardTitle>
                        <CardDescription>Hidden {formatDate(item.hiddenAt)}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3 text-sm">
                        <div>
                            <div className="font-medium">Reason (the artist sees this)</div>
                            <p className="mb-0 whitespace-pre-wrap rounded-md border bg-muted/30 p-2">{item.reason}</p>
                        </div>
                        <div>
                            <div className="font-medium">Private note</div>
                            <p className="mb-0 whitespace-pre-wrap rounded-md border bg-muted/30 p-2">
                                {item.note || <span className="text-muted-foreground">None</span>}
                            </p>
                        </div>
                        <div>
                            <div className="font-medium">Log</div>
                            <ul className="mb-0 flex list-none flex-col gap-1 pl-0">
                                {item.log.map((entry, index) => (
                                    <li key={index} className="rounded-md border p-2">
                                        <span className="font-medium">
                                            {entry.action === "hide" ? "Hidden" : "Restored"}
                                        </span>{" "}
                                        {formatDate(entry.at)} by {byName(entry.by)}
                                        {entry.source === "emergency-script" && (
                                            <span className="text-muted-foreground"> (emergency script)</span>
                                        )}
                                        {entry.reason && (
                                            <div className="whitespace-pre-wrap text-muted-foreground">
                                                Reason: {entry.reason}
                                            </div>
                                        )}
                                        {entry.note && (
                                            <div className="whitespace-pre-wrap text-muted-foreground">
                                                Note: {entry.note}
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        {restoring === item.trackId ? (
                            <div className="flex flex-col gap-2 rounded-md border p-2">
                                <Label htmlFor={`restore-note-${item.trackId}`}>{RESTORE_NOTE_LABEL}</Label>
                                <Textarea
                                    id={`restore-note-${item.trackId}`}
                                    value={restoreNote}
                                    maxLength={TAKEDOWN_NOTE_MAX_LENGTH}
                                    onChange={(e) => setRestoreNote(e.target.value)}
                                    disabled={isPending}
                                    rows={2}
                                />
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        onClick={() => restore(item.trackId)}
                                        disabled={isPending || restoreNote.trim().length === 0}
                                    >
                                        Restore song
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => setRestoring(null)}
                                        disabled={isPending}
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setRestoring(item.trackId);
                                        setRestoreNote("");
                                    }}
                                >
                                    Restore…
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

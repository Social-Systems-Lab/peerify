"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { decideReviewReportsAction, getOpenReportsAction } from "@/components/modules/admin/report-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { REPORT_REASON_LABELS } from "@/lib/reviews/report-reasons";
import { notifyAdminAttentionChanged } from "@/lib/utils/admin-attention-event";
import type { ReportDecision, ReportQueueItem } from "@/lib/data/report";

// Superadmin "Reports" tab (reviews, step 13, 2026-12-08). One card per reported review with its open
// reports. Who reported is never shown, only whether it was the artist's admin or someone else. Who
// wrote the review is shown, also for anonymous and private reviews (Tim, 2026-12-08).
// - Hidden review (an artist admin flagged it): Remove or Restore.
// - Visible review: Remove or Dismiss.
// - A review that no longer exists: Dismiss.
// The reviewer is told when their review is removed or restored. "Restored flags" counts the reviews of
// that artist its admins flagged and a superadmin restored.

const ROLE_LABELS: Record<string, string> = {
    subject_admin: "Artist's admin",
    user: "Someone else",
};

const VISIBILITY_LABELS: Record<string, string> = {
    public_anonymous: "Public, anonymous",
    public_named: "Public, named",
    private: "Private",
};

const formatDate = (value: string) => new Date(value).toLocaleString();

export default function ReportsTab() {
    const [items, setItems] = useState<ReportQueueItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();

    const load = useCallback(async () => {
        setIsLoading(true);
        try {
            setItems(await getOpenReportsAction());
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const decide = (reviewId: string, decision: ReportDecision) => {
        startTransition(async () => {
            const result = await decideReviewReportsAction(reviewId, decision);
            toast({
                title: result.success ? result.message : "Something went wrong",
                ...(result.success ? {} : { description: result.message, variant: "destructive" as const }),
            });
            if (result.success) {
                notifyAdminAttentionChanged();
                await load();
            }
        });
    };

    if (isLoading) return <p className="text-sm text-muted-foreground">Loading reports…</p>;
    if (!items.length) return <p className="text-sm text-muted-foreground">No open reports.</p>;

    return (
        <div className="flex flex-col gap-4" data-testid="reports-tab">
            {items.map((item) => (
                <Card key={`${item.targetType}:${item.targetId}`} data-testid="report-item">
                    <CardHeader className="pb-2">
                        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                            Review of{" "}
                            {item.subject?.handle ? (
                                <Link
                                    href={`/circles/${item.subject.handle}/reviews`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:underline"
                                >
                                    {item.subject.name || item.subject.handle}
                                </Link>
                            ) : (
                                <span>{item.subject?.name || "an unknown artist"}</span>
                            )}
                            {item.review?.hidden && <Badge variant="destructive">Hidden</Badge>}
                            {item.review && (
                                <Badge variant="outline">
                                    {item.review.kind === "member" ? "Member review" : "Event review"} ·{" "}
                                    {VISIBILITY_LABELS[item.review.visibility] ?? item.review.visibility}
                                </Badge>
                            )}
                        </CardTitle>
                        <CardDescription>Restored flags for this artist: {item.restoredFlags}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        {item.review && (
                            <div className="text-sm" data-testid="report-author">
                                Written by{" "}
                                {item.author?.handle ? (
                                    <Link
                                        href={`/circles/${item.author.handle}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-medium hover:underline"
                                    >
                                        {item.author.name || item.author.handle}
                                    </Link>
                                ) : (
                                    <span className="font-medium">{item.author?.name || "a deleted account"}</span>
                                )}
                                {item.author?.handle && (
                                    <span className="text-muted-foreground"> @{item.author.handle}</span>
                                )}
                                {item.review.visibility !== "public_named" && (
                                    <span className="text-muted-foreground"> (not shown to anyone else)</span>
                                )}
                            </div>
                        )}
                        {item.review ? (
                            <p className="mb-0 whitespace-pre-wrap rounded-md border bg-muted/30 p-3 text-sm">
                                {item.review.text}
                            </p>
                        ) : (
                            <p className="mb-0 text-sm text-muted-foreground">This review no longer exists.</p>
                        )}
                        <ul className="mb-0 flex list-none flex-col gap-2 pl-0">
                            {item.reports.map((report, index) => (
                                <li key={index} className="rounded-md border p-2 text-sm">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-medium">{REPORT_REASON_LABELS[report.reason]}</span>
                                        <Badge
                                            variant={report.reporterRole === "subject_admin" ? "secondary" : "outline"}
                                        >
                                            {ROLE_LABELS[report.reporterRole]}
                                        </Badge>
                                        <span className="text-xs text-muted-foreground">
                                            {formatDate(report.createdAt)}
                                        </span>
                                    </div>
                                    {report.note && (
                                        <p className="mb-0 mt-1 whitespace-pre-wrap text-muted-foreground">
                                            {report.note}
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>
                        <div className="flex flex-wrap gap-2">
                            {item.review && (
                                <Button
                                    variant="destructive"
                                    size="sm"
                                    disabled={isPending}
                                    onClick={() => decide(item.targetId, "remove")}
                                >
                                    Remove review
                                </Button>
                            )}
                            {item.review?.hidden ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isPending}
                                    onClick={() => decide(item.targetId, "restore")}
                                >
                                    Restore review
                                </Button>
                            ) : (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isPending}
                                    onClick={() => decide(item.targetId, "dismiss")}
                                >
                                    Dismiss reports
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

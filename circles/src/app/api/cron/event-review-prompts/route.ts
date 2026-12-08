import { NextRequest, NextResponse } from "next/server";
import { processEventReviewPrompts } from "@/lib/data/event-review-prompts";

// "Review this show" prompts (reviews, step 11). Called hourly by peerify-cron@event-review-prompts.timer
// (scripts/cron). ?dryRun=1: counts only; notifies nobody and writes nothing.
export async function GET(req: NextRequest) {
    const authToken = process.env.CRON_SECRET;
    const bearerToken = req.headers.get("authorization");

    if (!authToken || !bearerToken || bearerToken.split(" ")[1] !== authToken) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const dryRun = req.nextUrl.searchParams.get("dryRun") === "1";
        const result = await processEventReviewPrompts({ dryRun });
        return NextResponse.json({ success: true, ...result });
    } catch (error) {
        console.error("Error processing event review prompts:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

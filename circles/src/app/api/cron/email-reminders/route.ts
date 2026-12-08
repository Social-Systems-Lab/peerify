import { NextRequest, NextResponse } from "next/server";
import { processDailyActionableEmailDigests } from "@/lib/data/actionable-email-digests";

export async function GET(req: NextRequest) {
    const authToken = process.env.CRON_SECRET;
    const bearerToken = req.headers.get("authorization");

    if (!authToken || !bearerToken || bearerToken.split(" ")[1] !== authToken) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        // ?dryRun=1: counts only (how many would get a digest now); sends nothing, writes nothing.
        const dryRun = req.nextUrl.searchParams.get("dryRun") === "1";
        const result = await processDailyActionableEmailDigests({ dryRun });
        return NextResponse.json({ success: true, ...result });
    } catch (error) {
        console.error("Error processing actionable email digests:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

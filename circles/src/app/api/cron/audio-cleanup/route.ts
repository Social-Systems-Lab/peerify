import { NextRequest, NextResponse } from "next/server";
import { AUDIO_DELETION_STUCK_TEMPLATE, retryAudioDeletions } from "@/lib/data/audio-deletion";
import { trySendEmail } from "@/lib/data/email";

// Audio files song deletions couldn't remove yet (lib/data/audio-deletion.ts): retried hourly by
// peerify-cron@audio-cleanup.timer (scripts/cron). Superadmins get an email, at most once a day, about
// files still there after 3 days. ?dryRun=1: counts only; removes, writes and emails nothing.
export async function GET(req: NextRequest) {
    const authToken = process.env.CRON_SECRET;
    const bearerToken = req.headers.get("authorization");

    if (!authToken || !bearerToken || bearerToken.split(" ")[1] !== authToken) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const dryRun = req.nextUrl.searchParams.get("dryRun") === "1";
        const result = await retryAudioDeletions({
            dryRun,
            sendAlert: async (to, model) =>
                (await trySendEmail({ to, templateAlias: AUDIO_DELETION_STUCK_TEMPLATE, templateModel: model })).ok,
        });
        return NextResponse.json({ success: true, dryRun, ...result });
    } catch (error) {
        console.error("Error retrying audio deletions:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

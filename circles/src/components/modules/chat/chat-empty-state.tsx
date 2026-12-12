"use client";

import Image from "next/image";
import Link from "next/link";

// "No Messages Yet", on the Messages page (desktop) and in the chat list (mobile). Styled like the
// Page not found card (orange PEERIFY eyebrow, charcoal heading, warm grey copy, orange pill
// button). The drawing is the landing page's two-phones line drawing, a placeholder until Tim
// draws one for messages (2026-12-12); it replaced the Kamooni-era mailbox.png.
export function ChatEmptyState({ size = 220 }: { size?: number }) {
    return (
        <div data-chat-empty-state className="flex w-full flex-col items-center justify-center px-6 py-8 text-center">
            <Image
                src="/peerify/illustrations/feature-player.svg"
                alt=""
                width={size}
                height={size}
                unoptimized
                className="h-auto max-w-full"
            />
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.28em] text-[#e8720c]">Peerify</p>
            <h4 className="mt-2 text-2xl font-semibold text-[#181512]">No Messages Yet</h4>
            <p className="mt-3 max-w-md text-sm text-[#6b5f52]">
                You haven&apos;t joined any message groups yet. Try exploring artists, hosts, and music communities to
                message.
            </p>
            <Link
                href="/circles?tab=discover"
                className="mt-6 rounded-full bg-[#e8720c] px-5 py-3 text-sm font-semibold text-[#181512] hover:bg-[#ff8c2a]"
            >
                Explore Peerify
            </Link>
        </div>
    );
}

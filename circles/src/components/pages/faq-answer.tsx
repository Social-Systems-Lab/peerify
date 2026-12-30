import React from "react";
import Link from "next/link";

// One FAQ answer (src/lib/peerify/faq.ts) as text with real links. The only markup the answers use:
// `<hello@peerify.net>` or `<https://…>` (shown as written) and `[text](href)`. Anything else stays
// plain text, so nothing in the data can turn into HTML.
const LINK_PATTERN = /<([^<>\s]+)>|\[([^\]]+)\]\(([^()\s]+)\)/g;

const hrefFor = (target: string): string =>
    /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/") || !target.includes("@")
        ? target
        : `mailto:${target}`;

export default function FaqAnswer({ text, linkClassName }: { text: string; linkClassName?: string }) {
    const parts: React.ReactNode[] = [];
    let last = 0;
    for (const match of text.matchAll(LINK_PATTERN)) {
        const index = match.index ?? 0;
        if (index > last) parts.push(text.slice(last, index));
        const label = match[1] ?? match[2];
        const href = hrefFor(match[1] ?? match[3]);
        parts.push(
            href.startsWith("/") ? (
                <Link key={index} href={href} className={linkClassName}>
                    {label}
                </Link>
            ) : (
                <a key={index} href={href} className={linkClassName}>
                    {label}
                </a>
            ),
        );
        last = index + match[0].length;
    }
    if (last < text.length) parts.push(text.slice(last));
    return <p>{parts}</p>;
}

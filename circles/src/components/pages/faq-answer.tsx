import React from "react";
import Link from "next/link";

// One FAQ answer (src/lib/peerify/faq.ts) as text with real links. The only markup the answers use:
// `<hello@peerify.net>` or `<https://…>` (shown as written), `[text](href)`, and a blank line ("\n\n")
// between paragraphs. Anything else stays plain text, so nothing in the data can turn into HTML.
// A link with a #hash (such as /#get-in-touch, which opens the landing page's Get in touch form) is a
// plain <a>: on the landing page itself it then fires hashchange, and from /faq it loads the page.
const LINK_PATTERN = /<([^<>\s]+)>|\[([^\]]+)\]\(([^()\s]+)\)/g;

const hrefFor = (target: string): string =>
    /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/") || !target.includes("@")
        ? target
        : `mailto:${target}`;

function Paragraph({ text, linkClassName }: { text: string; linkClassName?: string }) {
    const parts: React.ReactNode[] = [];
    let last = 0;
    for (const match of text.matchAll(LINK_PATTERN)) {
        const index = match.index ?? 0;
        if (index > last) parts.push(text.slice(last, index));
        const label = match[1] ?? match[2];
        const href = hrefFor(match[1] ?? match[3]);
        parts.push(
            href.startsWith("/") && !href.includes("#") ? (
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

export default function FaqAnswer({ text, linkClassName }: { text: string; linkClassName?: string }) {
    const paragraphs = text.split("\n\n");
    if (paragraphs.length === 1) return <Paragraph text={text} linkClassName={linkClassName} />;
    return (
        <>
            {paragraphs.map((paragraph, index) => (
                <Paragraph key={index} text={paragraph} linkClassName={linkClassName} />
            ))}
        </>
    );
}

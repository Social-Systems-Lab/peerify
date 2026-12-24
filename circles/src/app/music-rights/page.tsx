// \app\music-rights\page.tsx - public "Your music and your rights" page (no login), BACKLOG 101 Part 4.
// Text lives in src/content/music-rights.md. Its years change every 1 January (see docs/BACKLOG.md).
import fs from "fs";
import path from "path";
import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import LegalPageLinks from "@/components/pages/legal-page-links";

export const metadata: Metadata = { title: "Your music and your rights" };

const textOf = (children: React.ReactNode): string =>
    React.Children.toArray(children)
        .map((child) => (typeof child === "string" ? child : ""))
        .join("");

// "What you can upload" -> "what-you-can-upload": the upload form links to that heading.
const headingId = (text: string): string =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

const linkClassName =
    "text-[hsl(var(--task-link))] underline-offset-2 hover:text-[hsl(var(--task-link-hover))] hover:underline";

// Styled like /terms (the same .formatted look). The table becomes one card per row on a phone:
// the song on top in bold, the answer under it; from sm up it is an ordinary two-column table.
const components = {
    h2: ({ children }: { children?: React.ReactNode }) => (
        <h2 id={headingId(textOf(children))} className="scroll-mt-24">
            {children}
        </h2>
    ),
    p: ({ children }: { children?: React.ReactNode }) => <p className="mb-3 break-words last:mb-0">{children}</p>,
    a: ({ href, children }: { href?: string; children?: React.ReactNode }) =>
        href?.startsWith("/") ? (
            <Link href={href} className={linkClassName}>
                {children}
            </Link>
        ) : (
            <a href={href} className={linkClassName}>
                {children}
            </a>
        ),
    table: ({ children }: { children?: React.ReactNode }) => (
        <div className="my-4">
            <table className="w-full border-collapse text-sm sm:text-base">{children}</table>
        </div>
    ),
    thead: ({ children }: { children?: React.ReactNode }) => (
        <thead className="hidden sm:table-header-group">{children}</thead>
    ),
    tbody: ({ children }: { children?: React.ReactNode }) => (
        <tbody className="block sm:table-row-group">{children}</tbody>
    ),
    tr: ({ children }: { children?: React.ReactNode }) => (
        <tr className="mb-3 block rounded-lg border p-3 sm:mb-0 sm:table-row sm:rounded-none sm:border-0 sm:border-b sm:p-0 [&>td:first-child]:font-semibold sm:[&>td:first-child]:font-normal">
            {children}
        </tr>
    ),
    th: ({ children }: { children?: React.ReactNode }) => (
        <th className="border-b-2 px-3 py-2 text-left align-bottom font-semibold">{children}</th>
    ),
    td: ({ children }: { children?: React.ReactNode }) => (
        <td className="block py-0.5 align-top sm:table-cell sm:px-3 sm:py-2">{children}</td>
    ),
};

// Read at request time from the traced file (outputFileTracingIncludes in next.config.mjs keeps it in
// the standalone build), like /terms and /privacy.
export default function MusicRightsPage() {
    const content = fs.readFileSync(path.join(process.cwd(), "src/content/music-rights.md"), "utf8");

    return (
        <div className="mx-auto w-full max-w-2xl px-4 pb-24 pt-8 md:pt-12">
            <div className="formatted break-words">
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
                    {content}
                </ReactMarkdown>
            </div>
            <LegalPageLinks current="/music-rights" />
        </div>
    );
}

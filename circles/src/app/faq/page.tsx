// \app\faq\page.tsx - public "Questions and answers" page (no login), styled like /music-rights.
// The text lives in src/lib/peerify/faq.ts, shared with the landing page's short version.
import React from "react";
import type { Metadata } from "next";
import FaqAnswer from "@/components/pages/faq-answer";
import { FAQ_GROUPS } from "@/lib/peerify/faq";

export const metadata: Metadata = {
    title: "Questions and answers",
    description:
        "Questions and answers about Peerify: pledges, Crews, hosting a show, what artists keep, and who runs Peerify.",
};

const linkClassName =
    "text-[hsl(var(--task-link))] underline underline-offset-2 hover:text-[hsl(var(--task-link-hover))]";

// Every answer visible (no accordions). Each group and question has a stable id, so /faq#<id> lands on it.
// Flat headings and paragraphs, like the markdown of /music-rights, so the .formatted spacing applies.
export default function FaqPage() {
    return (
        <div className="mx-auto w-full max-w-2xl px-4 pb-24 pt-8 md:pt-12">
            <div className="formatted break-words">
                <h1>Questions and answers</h1>
                {FAQ_GROUPS.map((group) => (
                    <React.Fragment key={group.id}>
                        <h2 id={group.id} className="scroll-mt-24">
                            {group.title}
                        </h2>
                        {group.items.map((item) => (
                            <React.Fragment key={item.id}>
                                <h3 id={item.id} className="scroll-mt-24 font-semibold">
                                    {item.question}
                                </h3>
                                <FaqAnswer text={item.answer} linkClassName={linkClassName} />
                            </React.Fragment>
                        ))}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
}

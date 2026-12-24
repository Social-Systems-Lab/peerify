// \app\privacy\page.tsx - public Privacy Policy (no login); text lives in src/content/privacy-policy.md
import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import RichText from "@/components/modules/feeds/RichText";
import LegalPageLinks from "@/components/pages/legal-page-links";

export const metadata: Metadata = { title: "Privacy Policy" };

// Read at request time from the traced file (outputFileTracingIncludes in next.config.mjs keeps it in
// the standalone build). Markdown rendering is the same RichText the app uses for posts.
export default function PrivacyPage() {
    const content = fs.readFileSync(path.join(process.cwd(), "src/content/privacy-policy.md"), "utf8");

    return (
        <div className="mx-auto w-full max-w-2xl px-4 pb-24 pt-8 md:pt-12">
            <div className="formatted break-words">
                <RichText content={content} />
            </div>
            <LegalPageLinks current="/privacy" />
        </div>
    );
}

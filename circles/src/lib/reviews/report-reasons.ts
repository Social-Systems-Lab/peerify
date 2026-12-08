// Report reasons and their labels (reviews, step 12, 2026-12-08). No database access: the report
// dialog (client) and the superadmin Reports tab both use these.

import type { ReportReason } from "@/models/models";

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
    spam: "Spam or advertising",
    abusive: "Abusive or hateful",
    not_genuine: "Not a genuine review",
    private_info: "Shares private information",
    other: "Something else",
};

export const REPORT_REASONS = Object.keys(REPORT_REASON_LABELS) as ReportReason[];

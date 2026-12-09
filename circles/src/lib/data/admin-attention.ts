// What's waiting for a superadmin (2026-12-09): the count on the Admin icon in the left sidebar. One entry
// per source, each with the admin tab it belongs to; add a source (e.g. pending verification requests) by
// adding a counter to ADMIN_ATTENTION_SOURCES. Superadmins only (the caller checks). No bell notifications.

import { Reports } from "./db";

export type AdminAttentionSource = { key: string; tab: string; count: number };
export type AdminAttention = { total: number; sources: AdminAttentionSource[] };

/** Reported reviews with an open report: one per card on the Reports tab, however many reports it has. */
export const countOpenReportedItems = async (): Promise<number> => {
    const open = await Reports.find({ status: "open" } as any, {
        projection: { targetType: 1, targetId: 1 },
    }).toArray();
    return new Set(open.map((r: any) => `${r.targetType}:${r.targetId}`)).size;
};

const ADMIN_ATTENTION_SOURCES: { key: string; tab: string; count: () => Promise<number> }[] = [
    { key: "reports", tab: "reports", count: countOpenReportedItems },
];

export const getAdminAttention = async (): Promise<AdminAttention> => {
    const sources = await Promise.all(
        ADMIN_ATTENTION_SOURCES.map(async (source) => ({
            key: source.key,
            tab: source.tab,
            count: await source.count().catch((error) => {
                console.error(`Admin attention count "${source.key}" failed:`, error);
                return 0;
            }),
        })),
    );
    return { total: sources.reduce((sum, s) => sum + s.count, 0), sources };
};

"use client";

import type { CSSProperties, ReactNode } from "react";
import { useAtomValue } from "jotai";
import { sidePanelContentVisibleAtom } from "@/lib/data/atoms";

// The landing and /hosts pages cover the app at layer 9999 (.peerify-home). The side panel
// (messages, tasks, notifications) opens at layer 50, so from these pages it opened out of sight;
// on a phone the header avatar also hides while the panel is open, which left nothing to tap until
// a reload (Tim's iPhone test, 2026-12-12). While the panel is open the page drops just below it.
export const PEERIFY_HOME_UNDER_PANEL_Z = 49;

export const getPeerifyHomeLayerStyle = (
    sidePanelContentVisible: "content" | "toolbox" | undefined,
): CSSProperties | undefined =>
    sidePanelContentVisible === "toolbox" ? { zIndex: PEERIFY_HOME_UNDER_PANEL_Z } : undefined;

export default function PeerifyHomeShell({ children }: { children: ReactNode }) {
    const sidePanelContentVisible = useAtomValue(sidePanelContentVisibleAtom);
    return (
        <div className="peerify-home page" style={getPeerifyHomeLayerStyle(sidePanelContentVisible)}>
            {children}
        </div>
    );
}

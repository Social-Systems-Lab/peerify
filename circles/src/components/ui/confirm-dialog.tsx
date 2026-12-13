"use client";

// A Peerify confirm dialog in place of the browser's own window.confirm pop-up ("JavaScript from
// https://… says"), Tim 2026-12-13: a title, plain wording, and Cancel / Delete buttons. It opens on
// top of other dialogs (the Comments dialog, group settings): see the layer in alert-dialog.tsx.
//
//   const { confirm, confirmDialog } = useConfirmDialog();
//   if (!(await confirm({ title: "Delete your comment?", confirmLabel: "Delete" }))) return;
//   ...
//   return <>{...}{confirmDialog}</>;

import React, { useCallback, useRef, useState } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

export type ConfirmOptions = {
    title: string;
    description?: React.ReactNode;
    // The button that goes ahead, e.g. "Delete" or "Leave". Default "Delete".
    confirmLabel?: string;
    cancelLabel?: string;
    // Red confirm button, for deleting or removing something. Default true.
    destructive?: boolean;
};

type ConfirmDialogProps = ConfirmOptions & {
    open: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
    open,
    title,
    description,
    confirmLabel = "Delete",
    cancelLabel = "Cancel",
    destructive = true,
    onConfirm,
    onCancel,
}) => (
    <AlertDialog
        open={open}
        onOpenChange={(next) => {
            if (!next) onCancel();
        }}
    >
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-lg">
            <AlertDialogHeader>
                <AlertDialogTitle>{title}</AlertDialogTitle>
                {description ? (
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                ) : (
                    // Radix asks for a description; an empty one keeps screen readers quiet.
                    <AlertDialogDescription className="sr-only">{title}</AlertDialogDescription>
                )}
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2 sm:gap-0">
                <AlertDialogCancel className="mt-0 h-11 sm:h-10" onClick={onCancel}>
                    {cancelLabel}
                </AlertDialogCancel>
                <AlertDialogAction
                    className={cn(
                        "h-11 sm:h-10",
                        destructive && "bg-destructive text-destructive-foreground hover:bg-destructive/90",
                    )}
                    onClick={onConfirm}
                >
                    {confirmLabel}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
);

/** confirm(options) opens the dialog and resolves true (confirmed) or false (cancelled, Escape). */
export const useConfirmDialog = () => {
    const [open, setOpen] = useState(false);
    // Kept after closing, so the text doesn't vanish during the closing animation.
    const [options, setOptions] = useState<ConfirmOptions>({ title: "" });
    const resolver = useRef<((confirmed: boolean) => void) | null>(null);

    const settle = useCallback((confirmed: boolean) => {
        const resolve = resolver.current;
        resolver.current = null;
        setOpen(false);
        resolve?.(confirmed);
    }, []);

    const confirm = useCallback((next: ConfirmOptions) => {
        resolver.current?.(false); // a second request cancels an unanswered first
        return new Promise<boolean>((resolve) => {
            resolver.current = resolve;
            setOptions(next);
            setOpen(true);
        });
    }, []);

    const confirmDialog = (
        <ConfirmDialog {...options} open={open} onConfirm={() => settle(true)} onCancel={() => settle(false)} />
    );

    return { confirm, confirmDialog };
};

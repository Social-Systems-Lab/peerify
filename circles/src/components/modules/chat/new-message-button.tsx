"use client";

import { useState } from "react";
import { SquarePen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CreateChatModal } from "./create-chat-modal";

// "New message", on /chat and in the side-panel Messages tab. A labelled button rather than a bare
// pencil in the header's top-right corner, where the fixed profile avatar covered it on phones
// (Tim, 2026-12-12). Opens the existing new-message flow (CreateChatModal).
export function NewMessageButton({ className }: { className?: string }) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <Button
                type="button"
                variant="outline"
                data-new-message-button
                className={cn("h-11 w-full justify-center gap-2 rounded-full font-semibold", className)}
                onClick={() => setIsOpen(true)}
            >
                <SquarePen className="h-4 w-4" aria-hidden />
                New message
            </Button>
            <CreateChatModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
        </>
    );
}

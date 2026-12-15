"use client";

import React, { useTransition } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAtom } from "jotai";
import { createPostDialogAtom, userAtom } from "@/lib/data/atoms";
import { useActingIdentity, postAsCircleIdFor } from "@/lib/utils/acting-identity";
import { PostForm } from "@/components/modules/feeds/post-form";
import { UserPrivate } from "@/models/models";
import { createPostAction } from "@/components/modules/feeds/actions";
import { useToast } from "@/components/ui/use-toast";
import { useRouter } from "next/navigation";
import { POST_SAVE_FAILED_TITLE } from "@/components/modules/feeds/post-send";
import { UPLOAD_FAILED_MESSAGE } from "@/lib/utils/run-upload";

export function FeedPostDialog() {
    const [dialogState, setDialogState] = useAtom(createPostDialogAtom);
    const [user] = useAtom(userAtom);
    const actingIdentity = useActingIdentity();
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();
    const router = useRouter();

    const handleClose = () => {
        setDialogState({ isOpen: false });
    };

    const handleSubmit = async (formData: FormData, targetCircleId?: string, targetCircleHandle?: string) => {
        // Added targetCircleId parameter
        const finalCircleId = targetCircleId || dialogState.circle?._id; // Use targetCircleId if available

        if (!finalCircleId) {
            toast({ title: "Error", description: "Circle ID is missing.", variant: "destructive" });
            return;
        }
        // Ensure circleId is on the formData for createPostAction.
        // PostForm's onSubmit provides the most up-to-date circleId.
        formData.append("circleId", finalCircleId);
        // Posted as exactly the identity the form shows (see postAsCircleIdFor), not the target
        // circle; the server refuses rather than posting as you if that can't be honoured.
        const postAsCircleId = postAsCircleIdFor(user ?? undefined, actingIdentity);
        if (postAsCircleId) formData.append("postAsCircleId", postAsCircleId);

        startTransition(async () => {
            // This runs in the dialog's own transition, after PostForm's try/catch has returned, so a
            // send that fails (offline, or the upload cut off) is caught here; otherwise it crashed the
            // whole page. The dialog stays open with the text and photos, to try again.
            let response: Awaited<ReturnType<typeof createPostAction>>;
            try {
                response = await createPostAction(formData);
            } catch (error) {
                console.error("Post upload failed:", error);
                toast({ title: POST_SAVE_FAILED_TITLE, description: UPLOAD_FAILED_MESSAGE, variant: "destructive" });
                return;
            }

            if (!response.success) {
                toast({
                    title: response.message || "Failed to create post",
                    variant: "destructive",
                });
                return;
            } else {
                toast({
                    title: "Post created successfully",
                    variant: "success",
                });
            }
            handleClose();
            if (targetCircleHandle) {
                router.push(`/circles/${targetCircleHandle}/feed`);
            }
        });
    };

    if (!dialogState.isOpen || !user || !dialogState.circle || !dialogState.feed) {
        return null;
    }

    const initialSelectedCircleId = dialogState.sharedPost ? user._id : dialogState.circle._id;

    return (
        <Dialog open={dialogState.isOpen} onOpenChange={handleClose}>
            <DialogContent
                className="flex h-[90vh] w-[95vw] max-w-3xl flex-col rounded-[15px] bg-white p-0"
                onInteractOutside={(e) => {
                    e.preventDefault();
                }}
            >
                <div className="hidden">
                    <DialogTitle>Create a new post</DialogTitle>
                </div>
                <PostForm
                    user={user as UserPrivate}
                    onSubmit={handleSubmit}
                    onCancel={handleClose}
                    itemKey="post" // This is for the PostForm's internal logic for CircleSelector
                    moduleHandle="feed"
                    createFeatureHandle="post"
                    initialSelectedCircleId={initialSelectedCircleId}
                    isSubmitting={isPending}
                    sharedPost={dialogState.sharedPost}
                />
            </DialogContent>
        </Dialog>
    );
}

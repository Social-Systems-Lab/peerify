// Run: IS_BUILD=true bun test src/lib/utils/run-upload.test.ts
// Item 83 (2026-12-15): photo and attachment uploads show a friendly error in the form when the upload
// fails, never a crashed page ("Application error"), like the song upload. runUpload turns a thrown
// server action into a normal failed result; the forms below use it (or catch around their submit).

import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import { runUpload, UPLOAD_FAILED_MESSAGE } from "./run-upload";

describe("runUpload", () => {
    test("an answer comes back as it is, success or not", async () => {
        const ok = { success: true, message: "Saved", circle: { _id: "c" } };
        expect(await runUpload(async () => ok)).toBe(ok);
        const no = { success: false, message: "Only images" };
        expect(await runUpload(async () => no)).toBe(no);
    });

    test("a thrown action (cut-off request, lost connection, deploy): a friendly failed result", async () => {
        const result = await runUpload<{ success: boolean; message?: string }>(async () => {
            throw new Error("An unexpected response was received from the server.");
        });
        expect(result).toEqual({ success: false, message: UPLOAD_FAILED_MESSAGE });
    });

    test("no answer at all: the same", async () => {
        expect(await runUpload(async () => undefined as unknown as { success: boolean })).toEqual({
            success: false,
            message: UPLOAD_FAILED_MESSAGE,
        });
    });

    test("the message is plain and says what to do", () => {
        expect(UPLOAD_FAILED_MESSAGE.startsWith("The upload didn't go through.")).toBe(true);
        expect(UPLOAD_FAILED_MESSAGE).toContain("try again");
    });
});

// The forms that send photos or attachments and didn't catch a failed upload before.
const read = (file: string) => readFileSync(join(process.cwd(), "src", file), "utf8");
const GUARDED: [string, string][] = [
    ["components/modules/community/community-composer.tsx", "runUpload(() => createPostAction(formData))"],
    ["components/spaces/space-form-dialog.tsx", "runUpload(() =>"],
    ["components/modules/funding/funding-form.tsx", "runUpload(() =>"],
    ["components/modules/home/editable-image.tsx", "runUpload(() => updateCircleField(circleId, formData))"],
    [
        "app/circles/[handle]/settings/about/circle-verification-thread-card.tsx",
        "runUpload(() => replyToIndependentCircleVerificationThreadAction(formData))",
    ],
    [
        "components/onboarding/pilot/frames/photo-step.tsx",
        "runUpload(() => savePilotPictureAction(circleId, pictureFile, images))",
    ],
    [
        "app/circles/[handle]/settings/subscription/verification-settings-card.tsx",
        "runUpload(() => replyToVerificationThreadAction(formData))",
    ],
];

describe("the photo and attachment forms", () => {
    for (const [file, call] of GUARDED) {
        test(`${file}: the upload goes through runUpload`, () => {
            expect(read(file)).toContain(call);
        });
    }

    test("the post form (new and edited posts, with photos): a failed save says so", () => {
        const source = read("components/modules/feeds/post-form.tsx");
        const submit = source.slice(source.indexOf("// Item 83: a failed upload"));
        expect(submit.slice(0, 400)).toContain("await onSubmit(formData, selectedCircleId, selectedCircle?.handle);");
        expect(submit.slice(0, 400)).toContain("description: UPLOAD_FAILED_MESSAGE");
    });

    // Already caught before this round (checked 2026-12-15), so not changed.
    const ALREADY: [string, string][] = [
        ["components/modules/chat/chat-room.tsx", "await sendAttachmentAction(formData)"],
        ["components/modules/chat/group-settings-modal.tsx", "await updateGroupAvatarAction(formData)"],
        ["components/modules/chat/create-chat-modal.tsx", "await createMongoGroupChatAction(formData)"],
        ["components/modules/home/home-cover.tsx", "await updateCircleCoverAction(circle._id, formData)"],
        ["components/onboarding/profile-step.tsx", "await updateCircleField(circleId, formData)"],
        ["components/circle-wizard/profile-step.tsx", "await updateCircleField(circleData._id, formData)"],
    ];
    for (const [file, call] of ALREADY) {
        test(`${file}: inside a try/catch already`, () => {
            const source = read(file);
            const at = source.indexOf(call);
            expect(at > 0).toBe(true);
            const before = source.slice(0, at);
            const tryAt = before.lastIndexOf("try {");
            expect(tryAt > 0 && at - tryAt < 1500).toBe(true);
            expect(source.slice(at, at + 2500)).toContain("catch");
        });
    }
});

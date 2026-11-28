// Run: IS_BUILD=true bun test "src/app/circles/[handle]/tasks/edit-pages.test.ts"
// Staging 83038a8d (Tim, 2026-11-28): a moderator created a task (it started open, 84ef658a) and got
// "Access Denied" on /tasks/<id>/edit. 38c80504 moved the server actions, the task page and the lists
// to canEditTask, but the two edit pages (tasks/[taskId]/edit and shifts/[shiftId]/edit) still had the
// old inline check (author only while in review, or Moderate Tasks). They now use canEditTask too.
// The pages run for real against the fake database (real isAuthorized, access rules and verification);
// only the session, the profile and the client form are stubbed.

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ObjectId } from "mongodb";
import { createFakeDb } from "@/lib/testing/fake-db";

const fakeDb = createFakeDb();
mock.module("@/lib/data/db", () => fakeDb.module);

const CIRCLE_ID = "64f800000000000000000d01";
const ADMIN = "did:test:admin";
const MODERATOR = "did:test:moderator";
const MEMBER = "did:test:member";

let sessionDid: string | undefined;
const realAuth = await import("@/lib/auth/auth");
mock.module("@/lib/auth/auth", () => ({ ...realAuth, getAuthenticatedUserDid: async () => sessionDid }));
mock.module("next/cache", () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined }));
const realUser = await import("@/lib/data/user");
mock.module("@/lib/data/user", () => ({
    ...realUser,
    getUserPrivate: async (did: string) => ({ did, handle: did.split(":").pop(), name: did, circleType: "user" }),
}));
const realCircle = await import("@/lib/data/circle");
mock.module("@/lib/data/circle", () => ({
    ...realCircle,
    getCircleByHandle: async (handle: string) => {
        const circle = fakeDb.col("Circles").docs.find((c) => c.handle === handle);
        return circle ? { ...circle, _id: circle._id.toString() } : null;
    },
}));
mock.module("@/lib/data/public-circle-for-viewer", () => ({
    getPublicCircleForViewer: async (circle: unknown) => circle,
}));
// The client form isn't under test: a stub that only carries its props.
mock.module("@/components/modules/tasks/task-form", () => ({
    TaskForm: Object.assign(() => null, { displayName: "TaskForm" }),
}));

const { default: EditTaskPage } = await import("./[taskId]/edit/page");
const { default: EditShiftPage } = await import("../shifts/[shiftId]/edit/page");

const TASK_ID = "64f800000000000000000d11";
const SHIFT_ID = "64f800000000000000000d12";

const person = (did: string) => ({
    _id: new ObjectId(),
    did,
    handle: did.split(":").pop(),
    circleType: "user",
    verificationStatus: "verified",
});
const member = (userDid: string, userGroups: string[]) => ({ _id: new ObjectId(), circleId: CIRCLE_ID, userDid, userGroups });

const seed = (stage: string, createdBy: string, accessRules?: Record<string, Record<string, string[]>>) => {
    const item = (id: string, taskType: string) => ({
        _id: new ObjectId(id),
        circleId: CIRCLE_ID,
        createdBy,
        title: taskType,
        description: "d",
        taskType,
        stage,
        userGroups: ["admins", "moderators", "crew"],
        ...(taskType === "shift" ? { slots: 2, shiftStartTime: "18:00", shiftDurationMinutes: 120 } : {}),
    });
    fakeDb.reset({
        Circles: [
            {
                _id: new ObjectId(CIRCLE_ID),
                handle: "secret-space",
                name: "Secret Space",
                circleType: "circle",
                createdBy: "did:test:creator",
                enabledModules: ["tasks", "shifts"],
                ...(accessRules ? { accessRules } : {}),
            },
            person(ADMIN),
            person(MODERATOR),
            person(MEMBER),
        ],
        Members: [
            member(ADMIN, ["admins", "members"]),
            member(MODERATOR, ["moderators", "members"]),
            member(MEMBER, ["members", "crew"]),
        ],
        Tasks: [item(TASK_ID, "outcome"), item(SHIFT_ID, "shift")],
    });
    fakeDb.setAggregateResult("Tasks", fakeDb.col("Tasks").docs, { applyLeadingMatch: true });
};

// Walks the returned element tree: true if the form is rendered, false if the Access Denied block is.
const showsForm = (node: any): boolean => {
    if (!node || typeof node !== "object") return false;
    if (Array.isArray(node)) return node.some(showsForm);
    if (node.type?.displayName === "TaskForm") return true;
    return showsForm(node.props?.children);
};
const text = (node: any): string =>
    !node || typeof node !== "object"
        ? String(node ?? "")
        : Array.isArray(node)
          ? node.map(text).join("")
          : text(node.props?.children);

const openTask = async (did: string) => {
    sessionDid = did;
    return await EditTaskPage({ params: Promise.resolve({ handle: "secret-space", taskId: TASK_ID }) });
};
const openShift = async (did: string) => {
    sessionDid = did;
    return await EditShiftPage({ params: Promise.resolve({ handle: "secret-space", shiftId: SHIFT_ID }) });
};

beforeEach(() => seed("open", MODERATOR));

describe("the edit pages follow canEditTask", () => {
    test("a moderator opens the edit page of their own open task and shift (failed on staging 83038a8d)", async () => {
        expect(showsForm(await openTask(MODERATOR))).toBe(true);
        expect(showsForm(await openShift(MODERATOR))).toBe(true);
    });

    test("a moderator, on an admin's open task and shift: Access Denied", async () => {
        seed("open", ADMIN);
        const page = await openTask(MODERATOR);
        expect(showsForm(page)).toBe(false);
        expect(text(page)).toContain("Access Denied");
        expect(showsForm(await openShift(MODERATOR))).toBe(false);
    });

    test("the admin (Moderate Tasks) edits anyone's open task", async () => {
        expect(showsForm(await openTask(ADMIN))).toBe(true);
        expect(showsForm(await openShift(ADMIN))).toBe(true);
    });

    test("the circle took Approve tasks away from moderators: their own open task is locked again", async () => {
        seed("open", MODERATOR, { tasks: { review: ["admins"] } });
        expect(showsForm(await openTask(MODERATOR))).toBe(false);
    });

    test("a member's own task: editable in review, not once open", async () => {
        seed("review", MEMBER);
        expect(showsForm(await openTask(MEMBER))).toBe(true);
        seed("open", MEMBER);
        expect(showsForm(await openTask(MEMBER))).toBe(false);
    });

    test("resolved: nobody, not even the admin", async () => {
        seed("resolved", MODERATOR);
        expect(showsForm(await openTask(MODERATOR))).toBe(false);
        expect(showsForm(await openTask(ADMIN))).toBe(false);
        expect(showsForm(await openShift(ADMIN))).toBe(false);
    });
});

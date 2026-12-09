# Creating a new module

A module is a tab on a circle's profile (Home, Noticeboard, Events, Crew, Reviews, …) with its own page, its own permissions and, usually, its own data. Admins switch modules on and off in **Settings → Pages**; the circle's `enabledModules` array is the only record of which are on.

This guide follows how the **Reviews** module was added (December 2026), because it is the most recent and touches every part. Paths are relative to `circles/`.

_Updated 9 December 2026. The previous version described a `modules.ts` registry with components and a `page-icon.tsx` switch, which no longer exist._

## Where a module is wired in

| What | Where | Reviews example |
|---|---|---|
| Name, handle, description, tab order | `modules` in `src/lib/data/constants.ts` | `{ name: "Reviews", handle: "reviews", … }`, placed after Crew |
| Permissions (features) | `features` in `src/lib/data/constants.ts` | `features.reviews.view`, `.reply`, `.feature` |
| On by default for new circles? | `defaultUserModules`, `defaultCircleModules`, `defaultProjectModules` in `constants.ts` | Not in any list: off by default |
| The route (page) | `src/app/circles/[handle]/<handle>/page.tsx` | `src/app/circles/[handle]/reviews/page.tsx` |
| The module's components | `src/components/modules/<handle>/` | `src/components/modules/reviews/reviews.tsx` |
| Data model | `src/models/models.ts` (zod schema and type) | `reviewSchema`, `Review` |
| Collection | `src/lib/data/db.ts` (declare, assign, export) | `Reviews = db.collection<Review>("reviews")` |
| Test fake | `COLLECTION_NAMES` in `src/lib/testing/fake-db.ts` | `"Reviews"` |
| Data layer | `src/lib/data/<name>.ts` | `src/lib/data/review.ts` |
| Server actions | next to the route, or in the module folder | `src/app/circles/[handle]/reviews/review-reply-actions.ts`, `report-actions.ts`, … |
| Account erasure | `src/lib/data/account-erasure.ts` (+ its test) | the person's reviews, and reviews of their own circles, are deleted |
| Who may switch it on | `src/app/circles/[handle]/settings/pages/actions.ts` and `src/components/forms/circle-settings/pages-settings-form.tsx` | artist profiles only |
| Notifications (if any) | see "Notifications" below | `event_review_prompt`, `review_reply`, … |

There is no module icon to add: the circle tabs show names only.

## 1. Register the module

Add it to `modules` in `src/lib/data/constants.ts`. The array order is the tab order.

```ts
{
    name: "Reviews",
    handle: "reviews",
    description: "Public reviews of the artist from people who came to their shows, with the artist's replies.",
},
```

- **handle** is used everywhere: the URL segment, `enabledModules`, the access rules key and the `features` key. Keep them the same.
- **readOnly: true** means admins can't switch it off (Home and Settings only).
- To keep a finished module out of the tabs for now, add its handle to `hiddenPublicModuleHandles`.

`src/components/layout/circle-tabs.tsx` shows a tab for each enabled module the viewer may view. It reads `modules`, `enabledModules` and the module's `view` permission; there is nothing to add there.

## 2. Add its permissions

Add a block to `features` in the same file. Every module needs a `view` feature: `/api/access` uses it to decide who may open the tab.

```ts
reviews: {
    view: {
        name: "View Reviews",
        handle: "view",
        description: "View the public reviews on the Reviews tab",
        defaultUserGroups: ["admins", "moderators", "members", "everyone"],
        module: "reviews",
    } as Feature,
    reply: {
        name: "Reply to Reviews",
        handle: "reply",
        description: "Write the artist's public reply to a review",
        defaultUserGroups: ["admins"],
        module: "reviews",
        needsToBeVerified: true,
    } as Feature,
},
```

- **defaultUserGroups**: who has it by default. `"everyone"` includes signed-out visitors. The groups are `admins`, `moderators`, `crew` (circles only), `members` (shown as Followers) and `everyone`.
- **needsToBeVerified**: the person also needs a complete profile (`isVerified`). The refusal text comes from `getRestrictedActionMessage` in `src/lib/auth/verification.ts`.
- Existing circles have no access rule stored for a new feature. `isAuthorized` then uses the feature's `defaultUserGroups`, so nothing needs migrating. Admins can change the groups in Settings → Access Rules, which stores them in `circle.accessRules`.
- `/api/access` (called by `src/middleware.ts`) is different: with no stored `view` rule it falls back to `["everyone"]`, not to the feature's defaults. A module whose tab must not be public needs its own check in the page as well.

Check permissions on the server, in every action and data function, with:

```ts
import { isAuthorized } from "@/lib/auth/auth";
import { features } from "@/lib/data/constants";

if (!(await isAuthorized(userDid, circleId, features.reviews.reply))) return { success: false, message: "Unauthorized" };
```

The UI may hide buttons for the same reason, but the server check is the one that counts.

## 3. Add the route

Create `src/app/circles/[handle]/<handle>/page.tsx`. `/api/access` has already answered "not found" if the module is off, and applied the `view` permission, before the page runs.

```tsx
import { notFound } from "next/navigation";
import { getCircleByHandle } from "@/lib/data/circle";
import { getPublicCircleForViewer } from "@/lib/data/public-circle-for-viewer";
import { getAuthenticatedUserDid } from "@/lib/auth/auth";
import ReviewsModule from "@/components/modules/reviews/reviews";

type PageProps = { params: Promise<{ handle: string }> };

export default async function ReviewsPage({ params }: PageProps) {
    const { handle } = await params;
    const circle = await getCircleByHandle(handle);
    if (!circle || !circle._id) notFound();

    const userDid = await getAuthenticatedUserDid();
    const publicCircle = await getPublicCircleForViewer(circle, userDid);
    return <ReviewsModule circle={publicCircle} />;
}
```

Pass the module `getPublicCircleForViewer(...)`, not the raw circle: it strips what this viewer may not see.

## 4. Data: model, collection, data layer

1. **Model** in `src/models/models.ts`: a zod schema and its type.
   ```ts
   export const reviewSchema = z.object({
       _id: z.any().optional(),
       subjectCircleId: z.string(),
       authorDid: didSchema,
       text: z.string().max(REVIEW_MAX_LENGTH),
       createdAt: z.date(),
   });
   export type Review = z.infer<typeof reviewSchema>;
   ```
2. **Collection** in `src/lib/data/db.ts`: declare `let Reviews: Collection<Review>;`, assign it where the others are (`Reviews = db.collection<Review>("reviews");`) and add it to the export list.
3. **Test fake**: add `"Reviews"` to `COLLECTION_NAMES` in `src/lib/testing/fake-db.ts`, or tests that use the collection will fail.
4. **Data layer** in `src/lib/data/<name>.ts`. Create indexes at the top of the file (`Reviews?.createIndex(...)`); a unique index is the simplest way to enforce "one per person". Return only the fields a viewer may see: Reviews has one function that shapes a review for the public (`shapeReviewForPublic`) and a fixed projection (`SAFE_REVIEW_PROJECTION`).
5. **Account erasure**: decide what happens to the module's records when a person deletes their account, and add it to `src/lib/data/account-erasure.ts` and its test. Don't run prettier on those two files; edit them by hand.

## 5. Components and server actions

- Put the module's components in `src/components/modules/<handle>/`. Server components can read the database; interactive parts are client components (`"use client"`).
- Server actions (`"use server"`) start by reading the viewer with `getAuthenticatedUserDid()`, then check permissions with `isAuthorized`. Return `{ success, message }` and let the client show the message in a toast (`useToast`).
- After a change, call `revalidatePath(\`/circles/${handle}/<handle>\`)`, or `revalidatePath(\`/circles/${handle}\`, "layout")` when other tabs show the change too.

## 6. Switching it on

- **Settings → Pages** lists every module in `modules`. To limit which circles may switch a module on, filter it in `pages-settings-form.tsx` and refuse it in `settings/pages/actions.ts` (Reviews: artist profiles only). Always allow switching off.
- **On by default for new circles**: add the handle to the right default list in `constants.ts`. Existing circles don't change.
- **Switched on by the app**: Reviews switches itself on at the first public review, once (`enableReviewsModuleIfFirstTime` sets `reviewsAutoEnabledAt`), so a module the artist switched off stays off.

## 7. Notifications (if the module sends any)

A new notification type has to be added in five places, or it won't show or link anywhere:

1. the type union and its list of values in `src/models/models.ts`;
2. its text in `buildNotificationBody` (`src/lib/data/notifications.ts`);
3. its push category in `PUSH_NOTIFICATION_CATEGORIES` (`src/lib/data/push.ts`), if it may be pushed;
4. its push link in `resolvePushUrl` (`src/lib/data/push.ts`);
5. its link in the bell in `getNotificationHref` (`src/components/layout/notifications.tsx`).

Types in `summaryNotificationTypeDetails` can be switched off in the person's notification settings; others always send.

## 8. Scheduled jobs (if any)

Hourly jobs are an API route under `src/app/api/cron/<name>/route.ts`, protected by `Authorization: Bearer $CRON_SECRET`, with a `?dryRun=1` mode that only counts. They are run by the systemd timer in `scripts/cron/` (see `scripts/cron/INSTALL.md`). Add the route name to the allowed list in `scripts/cron/peerify-cron.sh`.

## 9. Tests

Tests run one file at a time: `IS_BUILD=true bun test <file>`. They use the in-memory fake database (`createFakeDb` from `src/lib/testing/fake-db.ts`) and stub the session with `mock.module("@/lib/auth/auth", …)`. Never point a test at a real database.

For a module that shows other people's content, add a leak test: seed records containing unique strings ("canaries"), render the page for each kind of viewer, and check that private data never appears. `src/app/circles/[handle]/reviews/review-leaks.test.ts` is the example.

## Checklist

- [ ] `modules` entry (tab order) and `features` block with a `view` feature
- [ ] default module lists, if it should be on for new circles
- [ ] route `src/app/circles/[handle]/<handle>/page.tsx`
- [ ] components in `src/components/modules/<handle>/`
- [ ] model, collection in `db.ts`, fake-db entry, indexes
- [ ] permission checks in every server action
- [ ] account erasure, with a test
- [ ] Settings → Pages rules, if only some circles may use it
- [ ] notifications wired in all five places
- [ ] tests, including a leak test if it shows other people's content

# Peerify backlog

_Last updated: 1 January 2027_

Each item can become one GitHub issue: the heading is the issue title, and the rest is the issue body. Sizes are rough guesses (S = under a day, M = 1–3 days, L = more than 3 days). Priorities are suggestions: **P1** means now (the December–January artist onboarding push), **P2** means soon after, **P3** means later.

> **Security:** never file security weaknesses here. Report them privately to Tim (or as a private GitHub security advisory). Security work is tracked separately and always takes precedence over this backlog.

> **Routine:** Every release round updates this file (shipped items, newly agreed items) and SESSION_LOG.md before the release is approved.

---

## Holiday plan (December 2026 – early January 2027)

- Tim spends about half his time onboarding artists, so the build pace is lower.
- One staging round and one prod release a week, until the break.
- **No prod deploys 23 December – 2 January**, with ten exceptions: BACKLOG 101 Part 1 (superadmin takedown) at `a4f087d7` on 24 December 2026, and `9086b4b8` on 25 December 2026 (the two song fixes, the new upload wording and `/music-rights`; prod checks passed), both after Tim's staging and prod checks; event host v1 at `aea106a4` on 26 December 2026, after Tim's staging test; and the explainer video and FAQ (items 109 and 110) at `c976b943` on 30 December 2026, after Tim's staging test (prod checks passed); the explainer video v2 (item 111) at `05ece8bb`, also on 30 December 2026; the explainer video v3 with Tim's own voiceover (item 112) at `75c8feda` on 31 December 2026; the explainer video v4 with a new script and Tim's new voiceover (item 113) at `6bd92a4d`, also on 31 December 2026; and the landing page release with video v5, the "How it works" heading and the FAQ changes (items 114 and 116) at `4fcf91b0` on 1 January 2027, after Tim's staging test (prod checks passed); the privacy policy release at `93c26809`, also on 1 January 2027; and the landing cards release (items 121 and 122) at `bbe6bc33`, also on 1 January 2027. Otherwise the pause holds until 2 January.
- **On staging, not on prod yet:** the host edit access round (`2f3bedb4`, `7ffdc29d`, `fb84a001`, `d3a7681b`, `76785cb5`, `faac637e`) and the leftover audio fix (`2d6ca52c`, `16580ec0`, `bfed8692`). The landing cards (items 121 and 122) went to prod in `bbe6bc33` (1 January 2027). Also on staging only: the sign-up "How offers work" points 1 and 2 and the two spaces texts (item 122), for the next release. The privacy policy, the site address fallback and the deploy check went to prod in `93c26809` (1 January 2027).
- **Next prod release (January):** the leftover audio fix (staging `2d6ca52c`, `16580ec0`, `bfed8692`; tested on staging 25 December). It needs the steps in BACKLOG 101, in order. The branch isn't built yet (Tim asked for the steps first, 1 January 2027).
- **Week 1: done.** Mobile check of signup and profile setup (item 46); its fixes shipped 12 December (see below). Thumbnails (item 49) only if pages are slow.
- **Week 3's Playlist module (item 73): done early,** shipped 11 December.
- **Shipped:** more songs, albums and featured songs (item 72, prod at `6116cfef`); Share a song (item 85, prod at `d12a3602`); then six releases up to `1bdec9b2` (22 December): `accb0fb4`, `4a8d17f0`, `3ff5b8f1`, `32438d23` (offer spots, item 100), `758a3765` (personal location stopgap, item 99) and `1bdec9b2` (draft banner 45, audio fade 76, seek bar 84, artist link previews). See Recently shipped.
- **January's first items, in this order:**
  1. **Items 96 and 97:** one public location for every space, public meeting spots for house and private spaces, space types, venue pins (with the dry-run count of venues first). Ready: the count script and the build plan, `docs/VENUE_LOCATION_PLAN.md` (22 December).
  2. **Item 99:** the "Your area" search instead of the map, and the clean-up script for stored personal locations (staging first, prod with Tim's go-ahead).
  3. **Items 23 and 24:** messaging as a profile (hosts reply as the venue, private venues).
  4. **Item 74:** Now listening.
- **Waiting until 2027:** the venue option at signup (item 28), and the Peerify Billboard (item 75).

## Old server references (listed 25 December 2026, not changed yet)

The old Hetzner box (65.21.91.96) has been wiped and is no longer in use. These still point to it (its IP, `~/apps/...` paths or the `peerify` hostname). Change them only with Tim's go-ahead; SESSION_LOG history stays as it is.

- **Instructions and docs that read as current:** `AGENTS.md`, `README.md`, `circles/README.md`, `circles/ARCHITECTURE.md`, `circles/OPERATIONS.md`, `docs/DEPLOYMENT.md`, `docs/ENVIRONMENT.md`, `docs/TROUBLESHOOTING.md`, `docs/circles-deployment.md`, `docs/cleura_deployment.md`, `circles/docs/peerify-production-notes.md`, `circles/peerify-dev-server-roadmap.md`.
- **Notes that call it "being retired":** `circles/CLAUDE.md`, `circles/PEERIFY_CONTEXT.md`, the "old box" line in SESSION_LOG's Current Status.
- **Scripts and code:** `circles/scripts/deploy-peerify.sh` (the `peerify)` hostname case), `circles/deploy-staging.sh` (old staging paths), the example run lines in `circles/scripts/scrub-comment-author-snapshots.mongosh.js`, `count-admin-and-notification-exposure.mongosh.js` and `count-dm-legacy-permissions.mongosh.js`, and ~~the fallback URL `http://65.21.91.96:3000` in `circles/src/config/app.ts`~~ (fixed: on prod since `93c26809`, 1 January 2027).
- **Public text:** ~~`circles/src/content/privacy-policy.md` still says Peerify runs at Hetzner in Helsinki~~ fixed: the policy names Cleura in Stockholm, on prod since `93c26809` (1 January 2027).

## Privacy policy update, January

**Published 1 January 2027 (`93c26809`):** hosting and backups, the server's copy of uploaded files, Mapbox searches and taps, push notifications, songs on shared artist profiles, and song takedowns kept 12 months (the automatic deletion is item 119). The notes below say which points are still open.

Found 25 December 2026 while fixing the hosting line (report `20261225-privacy-and-site-address.tar.gz`). Not changed yet. Already fixed on `staging` and going with the January release: the hosting and backup lines, the two empty bullets, and the "Last updated" line.

- **Backups "kept for up to 30 days":** true only while the nightly job runs; old snapshots are pruned by that job (see BACKLOG 101, promises).
- **Server logs: confirmed about two weeks** (Tim checked prod, 25 December 2026: nginx keeps 14 daily files plus the current one, and the PM2 logs keep 14 files). The draft says "about two weeks". So restore runbook section 8, which finds deleted songs from `[SONG DELETED]` PM2 log lines, can't cover a restore from a snapshot older than that: see "Deleted-song ids that outlive a restore" below.
- **OpenAI:** not listed, and not used: `OPENAI_API_KEY` and `VDB_ENABLED` are not set in prod's env file (Tim checked, 25 December 2026). `src/lib/data/vdb.ts` only sends profile text to OpenAI when both are set. If it is ever turned on, add OpenAI to the policy first.
- **Web push:** browser push notifications (`web-push`, VAPID keys on prod) go through the browser makers' push services (Google, Apple, Mozilla). The content is encrypted, but the service sees that a push was sent. **Added to the policy on 1 January 2027** (`release/privacy-policy`).
- **Email:** "service emails such as login links and important notices" leaves out message notifications and reminders, and song hidden/restored notices to artists. Not wrong ("such as"), only incomplete.
- **Song uploads:** not mentioned. "What we collect" names neither the audio files nor the rights agreement stored with each song (the tick, its version and date). The deletion retry can keep a file longer than usual if storage keeps failing (superadmins are emailed after 3 days).
- **Hidden songs:** in the policy since 1 January 2027 ("Song takedowns", kept 12 months after the case closes; the automatic deletion is item 119). Takedown logs, the artist-facing reason and the private note are kept even when the artist's account is deleted (BACKLOG 101 Q4: 12 months after the case closes, pending legal advice). The policy's only exception is "where the law requires us to keep it", which doesn't cover this. Together with the lines on reporter data and rights agreements already needed for Part 2.
- **Messages after account deletion** (code checked 25 December 2026, `src/lib/data/account-erasure.ts`): it matches the policy. The person's own messages all go, and so do conversations about them; other people's messages in shared conversations stay.
  - **Deleted with everyone's messages in them:** contact threads and booking enquiries about the person's own artist profiles (the ones auto-created at signup with no other member); booking enquiries they sent; contact threads they started and their direct messages (both found by their DID in the conversation's handle); their welcome and other automatic conversations; and any conversation left with no messages.
  - **Kept:** other conversations they were in, such as group chats and threads about a profile they co-run with others. Their own messages, and every reply in a thread they started, are deleted; they are taken out of the participants; other people's messages stay.
  - The 12 December rule (contact threads and booking enquiries are kept) applies when a **profile** is deleted and the account stays, and to profiles co-run with others. Their messages are then still the account's, and go when the account is deleted.
  - **Holds only while** messages are sent as the person. When messaging as a profile is built (BACKLOG 23), messages sent with a profile's DID must also go when that profile's owner deletes their account; check this then.
  - Mentions of the person inside other people's messages ("[Name](/circles/<id>)") stay, as documented in the code. The policy could say so.
- **Draft for the lawyer:** `PRIVACY-DRAFT.md` (25 December 2026, corrected by Tim the same day), next to `TERMS-DRAFT.md` in `~/cc-reports/outbox/20261224-music-rights-page/`; both are packed in `~/cc-reports/outbox/20261225-legal-drafts.tar.gz`. Not published. Its last section lists where the draft doesn't match the code yet; the big one is the 12-month deletion of song decisions, marked "Not true yet" in the text.
- **January work before the new policy is published:**
  - **Deleted-song ids that outlive a restore.** The `[SONG DELETED]` lines are in the PM2 logs, which last about two weeks, but backups last 29 days, so a restore from an older snapshot can bring back songs nobody can list. Proposal:
    - the app also appends each line (`track`, `profile`, `via`, the time; ids only, no titles) to its own file, `/var/log/peerify/song-deletions.log`, outside the database, so a database restore can't touch it;
    - a logrotate rule keeps it 40 days (daily, `rotate 40`), so it always covers the 29-day backups plus a margin;
    - the nightly backup copies the file too, so that after the loss of the whole box a restore still has the list up to the night before;
    - runbook section 8 reads this file first, and the PM2 logs only as a fallback.
  - **Song decisions after 12 months:** checked 25 December 2026: **nothing deletes them.** `trackTakedowns` is only ever added to (`track-takedown.ts`), and kept when the song, profile or account is deleted. There is no "case closed" date yet either. **Tim, 1 January 2027:** the policy says 12 months now, as a commitment; the automatic deletion is item 119 (P1, live by 1 November 2027). The first takedown code reached main on 24 December 2026 (`db95024c`, `a4f087d7`), so no record on prod can pass 12 months before 24 December 2027.
  - **Location text (January privacy update):** out of date. The policy says location is shown "at city level by default" and that the exact location is shown if you choose it ("What we collect", "Who can see what"), but personal profiles now show the city at most. Update the wording to match.
  - **Test:** a contact thread a person started (`contact-circle-<circleId>-<their DID>`) is deleted with their account, with the artist's replies in it. Today only reading the code shows this (the erasure matches their DID in the conversation's handle); `account-erasure.test.ts` has no such case.

## Yearly reminders

- **Every 1 January: update the years on `/music-rights`** (`circles/src/content/music-rights.md`). In the "out of copyright" row, add 1 to each year: "In 2027, that means they died in 1956 or earlier and it was published in 1931 or earlier" becomes "In 2028 … 1957 … 1932". Change the "Last updated" date too.

## Recently shipped

- **Shipped to prod (`93c26809`), 1 January 2027:**
  - **Privacy policy release:** the updated privacy policy (Cleura hosting and backups, the server's nightly copy of uploaded files, Mapbox searches and taps, push notifications, songs on shared artist profiles, song takedowns kept 12 months; "Last updated: 1 January 2027"), the site address fallback (`localhost`, not the old server's IP) and the deploy check that stops a prod deploy of a checkout behind `origin/main`. `main` was fast-forwarded from `4fcf91b0` with the six commits of `release/privacy-policy`, so nothing else came along. Tim posted a note on the Noticeboard.

- **Shipped to prod (`4fcf91b0`), 1 January 2027:**
  - **Landing page release (items 114 and 116):** explainer video v5 (1:45, 1920×1080; v4 kept for cached pages, v3 removed), the heading "How it works" above the video and "Step by step" on the steps section, a new "What does it cost?" answer, "How do you protect my privacy and safety?" in place of "Will my home address be public?", the new question "How can I help?" whose "get in touch" opens the Get in touch form, and a new six on the landing page. `main` was fast-forwarded from `6bd92a4d` with the three commits of `release/landing-v5` (`c81a2051`, `44581b2d`, `4fcf91b0`), so nothing else came along.

- **Shipped to prod (`6bd92a4d`), 31 December 2026:**
  - **Explainer video v4 (item 113):** the same video with a new script and Tim's new voiceover, 1:44 and 1920×1080. The end buttons are unchanged. The v2 files are gone; v3 stays for cached pages. `main` was fast-forwarded from `75c8feda`, so nothing else came along.

- **Shipped to prod (`75c8feda`), 31 December 2026:**
  - **Explainer video v3 (item 112):** the same video with Tim's own voiceover, 1:38 and 1920×1080. The end buttons are unchanged. The v1 files are gone; v2 stays for cached pages. `main` was fast-forwarded from `05ece8bb`, so nothing else came along.

- **Shipped to prod (`05ece8bb`), 30 December 2026:**
  - **Explainer video v2 (item 111):** the new 1:45 cut, and when it ends "Join for free" (to sign-up) and "Watch again"; logged-in visitors only get "Watch again". `main` was fast-forwarded from `c976b943`, so nothing else came along.

- **Shipped to prod (`c976b943`), 30 December 2026 (an exception to the holiday pause; Tim's prod checks passed):**
  - **Explainer video (item 109):** "See how it works" below the hero on the landing page: the 1:43 video, self-hosted, with an amber play button over the poster; nothing downloads until play.
  - **Questions and answers (item 110):** `/faq` with all 23 questions (public, an anchor on each), six of them on the landing page before the join section, and FAQ in the footer. One data file for both.

- **Shipped to prod (`aea106a4`), 26 December 2026 (an exception to the holiday pause):**
  - **Event host v1:** the venue's managers name one person as host of an open, public, non-repeating event, from their own accepted connections with a published profile, until 30 days after the event ends. The person accepts or declines on the event page (notification from the venue). The event page then shows "Hosted by <name> at <venue>". The host can remove themselves; managers can remove the host. Later items: 102–108.

- **Shipped to prod (`a4f087d7`), 24 December 2026 (the one exception to the holiday pause):**
  - **Superadmin takedown (item 101, Part 1):** superadmins hide a song from its ⋯ menu, with a reason for the artist and a private note. The song is gone everywhere and can't be played. The artist's admins get a bell notification and an email, and can't edit, delete or restore it. Admin → Hidden songs restores it. Tim checked it on staging and prod. The Postmark templates `song-hidden` and `song-restored` exist on prod.

- **Shipped to prod (`1bdec9b2`), 22 December 2026:**
  - **Draft banner (item 45):** "Draft — not visible to others yet." on every page of a draft circle for those who can publish it, with "Go to Publish".
  - **Audio fade between songs (item 76):** the old song fades out over 1.5 s, then the new one fades in over 0.5 s. Tim's iPhone test passed (lock screen and silent switch), so the fade stays on for iPhones.
  - **Seek bar (item 84):** under the playing song in compact song rows (Music tab, About page, Discover, map popup).
  - **Artist profile link previews (item 85 follow-up):** a published artist profile's link previews with the name, profile picture and "Listen on Peerify". Never drafts or personal profiles.

- **Shipped to prod (`758a3765`):**
  - **Personal location stopgap (item 99):** personal profiles save only an area (City at most, no street, no "show exact" tick; the point as tapped), with the note under the map; everyone but the owner, platform admins included, sees at most the city. Stored data is cleaned up in January.

- **Shipped to prod (`32438d23`):**
  - **Offer spots (item 100):** personal profiles pick one public spot for their offer pins.

- **Shipped to prod (`3ff5b8f1`):**
  - **"Sending as" in Messages (item 23 stopgap):** the message box shows who a message goes out from, with the avatar, and "not as <profile>" while acting as one.
  - **Team card note author:** named only if that admin opted in to the Team card; otherwise "The team" ("The host" for a venue).
  - **Venue map labels and pins (item 30 stopgap):** honest "Public location display" labels; a neutral-spot hint above the map picker for venues, offers and the onboarding location step; the 250 m warning for venue pins. "Approximate" is a real pin 500 m–1 km from the venue's map location, always in the same direction (it first snapped to the ~5 km grid, which put a Cape Town venue on Table Mountain).
  - **Offers map stopgap (item 99):** a personal profile's offer pin is its stored point on the 0.1° grid, at city level with no street; Region or Country gets no offer pin.
  - **mongosh scripts (item 98):** projections passed directly, so the read-only count scripts read the fields they ask for.

- **Shipped to prod (`4a8d17f0`):**
  - **Followers count (item 88):** follow and unfollow set the header's number from the real followers; one follow per person per profile (a unique rule that can't stop the app); a one-off repair script for the numbers already off, run by Tim (staging first). Repair run: staging on 16 December (fixed 1, tim-solo 4 of 4); prod dry run by Tim when `4a8d17f0` was released (135 circles, 0 off, nothing to apply).
  - **Noticeboard posts on a phone:** tapping a post opens its own page (the post, comments, ⋯ with Edit, Back to Noticeboard) instead of reloading the Noticeboard at the top. The laptop popup is unchanged.
  - **Noticeboard sort tabs hidden:** no Top / Near / New / Activity / Resonates tabs on a profile's Noticeboard; always "New", and a leftover `?sort=` in a link is ignored. Events, the Circles list and Followers keep their tabs.
  - **Noticeboard strictly newest by date posted:** a comment never moves a post (the server orders the Noticeboard's "New" by date posted only). Community, Crew and the aggregate Feed are unchanged.
  - **Band posts open on their own page (item 92):** posts made as a band open on their own page (phone tap, shared links), show in shared-post previews, and @mentions in them send bells, for exactly the people who see them in the list.
  - **Signed-out Noticeboard (item 94):** a signed-out visitor sees a profile's Noticeboard again instead of "Feed loading…" for ever; a Noticeboard closed to visitors by its rules says "Nothing to show here."
  - **Community needs sign-in (item 94 follow-up):** visitors see "Sign in to see the community" instead of posts; the server refuses them too.

- **Shipped to prod (`accb0fb4`):**
  - **"Main" tag:** shown only to the artist's admins (Music tab and About page). Everyone sees the same order, Main first.
  - **Fresh play links (item 82):** Play in compact song lists (Music tab, About page, Discover, map popup) fetches a fresh link, so songs still play after a page has been open for more than an hour.
  - **Upload crash guard (item 83):** a failed photo or attachment upload shows an error in the form instead of crashing the page (posts, Community composer, spaces, funding requests, profile pictures, verification replies, onboarding photo).
  - **Offline crash on the Noticeboard (item 83 follow-up):** tapping Post, saving an edit or deleting a post with no connection said so instead of white-screening the page; the post or edit window stays open with the text and photos.
  - **App-wide error page:** any crash shows "You seem to be offline, or something went wrong. Try again." with Try again and Reload page, instead of the white "Application error" page. No error details are shown.
  - **Invite existing followers as admins (item 64):** Invite Admin works for followers and moderators; accepting adds the role to their membership (Follower and Crew kept). Refused only if they already hold every offered role. Invitations are cancelled when the person loses Admin or Moderator or stops following, and expire after 30 days. Still accepted connections only.

- **Shipped to prod (`d12a3602`), 15 December 2026:**
  - **Share a song (item 85):** a ⋯ menu on every song row (Music tab, About page, Discover, map popup, Playlist) with "Share song": the system share menu on phones and tablets, "Link copied" on laptops and desktops. The link opens the Music tab at that song, highlighted until the visitor taps, clicks or scrolls; pasted in WhatsApp or Messages it previews as "<song> · <artist>" with the artist's picture. Only for published artist profiles.
  - **Admin → Circles and Users:** names link to the profile in a new tab; the panel's Open does too inside /admin.
  - **Admin:** links from the admin pages to profiles and other user-facing pages open in a new tab.
  - **Messages:** the Peerify Announcements conversation has a megaphone icon.

- **Shipped to prod (`6116cfef`), 14–15 December 2026:**
  - **More songs, albums and featured songs (item 72):** up to 12 songs per artist; an optional album name per song; "Choose featured songs" (up to 3, one Main) and Edit (title, album) on the Music tab. The Music tab lists every song as a compact row: Featured first, then More songs grouped by album; Edit and Delete are in a ⋯ menu per row. The About page shows the Featured songs and, when there are more, an "All songs (N) →" link to the Music tab. Upload, Edit, Delete and Choose featured songs show only for the artist's admins.
  - **Song uploads up to 20 MB:** a song over 10 MB crashed the Music page (Next.js cut the upload off at 10 MB). Fixed; the upload form also checks size and type as soon as a file is chosen, and a failed upload shows a message instead of crashing.
  - **Songs with no audio file** say "not available" everywhere (Music tab, About page, compact lists), as the Playlist does, instead of the browser's own player error.
  - **Acting as a band or venue:** posting as a profile that can't post (no did) is refused instead of silently posting as the person; composers post as the identity they show; the profile switcher only offers profiles that can post.

- **On staging, 13 December 2026 (goes out with the next release):**
  - **Song comments:** the artist replies and reacts (❤️ 🙏 🔥 😂) as the artist; the commenter gets a bell that opens the comment. Fans edit and delete their own comments. Admins see "N new" on each song. "Comment as <profile>" above the comment box, and "Reply as <Artist>" as a green button. Quote & reply removed on song comments.
  - **Confirm dialogs:** a Peerify dialog instead of the browser's pop-up for deleting comments, replies and chat messages, and in group settings.
  - **Noticeboard fixes:** the post and comment ⋯ menus open on top of the post dialogs, not behind them. When an admin comments as an artist, the bells ("commented on your post", "replied", "mentioned you") name the artist, not the admin, and the admin gets no bell about their own comment.
  - **Mentions:** song-comment mention bells open the comment and go only to people who can see the song. Chat mentions link by the account's id, so a deleted person's reused handle never points old mentions at someone new.

- **Messaging** (12 December 2026):
  - A visible "New message" button on the Messages page and in the side panel.
  - "Load older messages" shows only when there are older messages, and no messages are skipped.
  - No double messages on phones (lost answer, double tap or dictation).
  - "Deleted account" with a neutral avatar instead of raw ids, and no sending to a deleted account (item 26).
  - Contact threads are named `<person> · about <profile>` for the profile's admins.
  - The member count shows only on groups of 3 or more people.
- **Landing page:** messages, tasks and notifications panels open on top of it, not behind it (12 December 2026).
- **Signup polish** (12 December 2026):
  - "What you do" adds Original music (first), Storytelling and Sing-along.
  - Show/hide eye buttons on every password field.
  - The "profile complete" notice opens your own profile.
  - A Peerify line drawing for "No Messages Yet".
  - The "Replies are disabled" bar uses the full width on phones.
  - No member count on Peerify Announcements.
  - New users get only recent announcements (the last 7 days).
  - Messages loading states: no false "No Messages Yet" while loading or searching, and no endless loading on desktop.
- **Playlist module** (item 73, 11 December 2026): a Favorite star on songs, and a Playlist tab on the fan's own profile. Fixes the same day:
  - A missing audio file says so.
  - No false error when you tap another song quickly.
  - Toasts show on top of everything, with a close button you can tap on phones.
  - Pale orange play buttons in compact song lists, grey only when a song can't play.
- **Reviews** (item 21), first version: in production 9 December 2026.
- **"Offers and needs" removed from Settings** (item 29).
- **Artist profiles:** Facebook and Instagram links, and an email contact for logged-out visitors.
- **Superadmin:** a Create account form and password features (5 December 2026).

---

## Crew and tasks

### 1. Pending crew applications on the Crew Dashboard
- **Area:** Crew · **Type:** UX · **Priority:** P1 · **Size:** S
- **Problem:** Crew applications are only visible under Settings, and the application notification has no Review button.
- **Proposal:** List pending applications on the Crew Dashboard, add a count badge on the Crew Dashboard button, and add a Review button to the notification.
- **Done when:** An artist can find and act on a new application from the notification, the dashboard and the badge.
- **Status:** ✓ Shipped. Built 6 November 2026 (`10214a46`, `f8ecfd05`), Tim's staging check passed 25 November, on prod. Checked again 15 December: the list, the badge and the notification's Review button are all there.

### 2. A clear way to leave a Crew
- **Area:** Crew · **Type:** UX · **Priority:** P1 · **Size:** S
- **Problem:** A Leave Crew action exists, but members can't easily find it.
- **Done when:** A crew member can leave from an obvious place on the Crew page, keeping their follower status.
- **Status:** ✓ Shipped. A visible Leave Crew button in the Crew page's Crew card, for Crew members (`81218bd7`, 25 November 2026); the confirm dialog says they'll still follow the artist, and leaving drops only the Crew role. Tim's staging check passed; on prod. Checked again 15 December.

### 3. Action buttons in task notifications
- **Area:** Notifications, Tasks · **Type:** UX · **Priority:** P1–P2 · **Size:** S
- **Problem:** Notices that need a decision only have a "View" button and look the same as information-only notices. After a claim is approved or a task assigned, people must still press "Confirm I'll do this", and they forget.
- **Proposal:**
  - Admins can approve a claim straight from the notice.
  - The assignee's notice reminds them to confirm, with an Accept button in the notice.
  - Notices that need action show a visible "action needed" state until handled.
- **Done when:** Both approvals and confirmations can be done from the notice, and action-needed notices stand out.

### 4. The "!" badge on notification avatars
- **Area:** Notifications · **Type:** UI · **Priority:** P3 · **Size:** S
- **Problem:** Some notifications show a "!" badge on the avatar, and its meaning isn't clear.
- **Proposal:** Give it one meaning (for example, action needed, tying in with item 3), or remove it.
- **Done when:** The badge has one clear meaning and appears only in that case.

### 5. Task and shift form tweaks
- **Area:** Crew, Tasks · **Type:** UX · **Priority:** P2 · **Size:** S
- **Proposal:**
  - Move the Event field to the top, just below "Create in", and preselect it when the task is created from an event.
  - Show a "Crew only" pill on crew-only tasks.
  - Shifts created by an admin start approved.
- **Done when:** All three behave as described.

### 6. Tapping a crew member opens their slider panel
- **Area:** Crew · **Type:** UX · **Priority:** P2 · **Size:** S
- **Done when:** Tapping a member in the crew list opens the same profile slider panel used elsewhere.

### 7. "My Crews" on the personal profile
- **Area:** Crew, Profiles · **Type:** Feature · **Priority:** P2 · **Size:** M
- **Proposal:** A section on the personal profile giving quick access to the person's crews and their latest updates, like a unified crew feed.
- **Done when:** A member of several crews can see all of them and their recent posts in one place.

---

## Events

### 8. Guest list is cramped on laptops
- **Area:** Events · **Type:** UI · **Priority:** P2 · **Size:** S
- **Problem:** On desktop the organiser guest list sits in the narrow right-hand column, so names and handles are cut short ("T…", "@t…"). On a phone the same layout works well.
- **Proposal:** Either hide the @handle when space is tight, or give the guest list the full page width below the event details on wide screens.
- **Done when:** Full display names are readable on a 13" laptop, and the mobile layout is unchanged.

### 9. Party size per RSVP (plus-ones)
- **Area:** Events · **Type:** Feature · **Priority:** P2 · **Size:** M
- **Problem:** Capacity counts RSVPs, not people. A guest who brings a friend takes two places but counts as one. Organisers work around this with "Places taken outside Peerify".
- **Proposal:**
  - A host setting per event: plus-ones allowed (yes/no, and a maximum per guest).
  - When attending, the guest chooses a party size.
  - Confirmed places, places left and Sold out all count people, not RSVPs. Each person still needs a ticket.
- **Done when:** A confirmed guest with party size 2 takes 2 places, and the confirm cap and places left both reflect it.

### 10. Tell the waiting list when a place opens
- **Area:** Events · **Type:** Feature · **Priority:** P2 · **Size:** S–M
- **Problem:** When an organiser presses Undo or raises the capacity on a sold-out event, people on the waiting list aren't told.
- **Proposal:** When places left goes from 0 to above 0, notify the people who attended while the event was full, in the order they joined. Decide first whether to notify all of them, or one at a time.
- **Done when:** Waiting guests get a notification linking to the event when a place frees up.

### 11. One form section for tickets and places
- **Area:** Events · **Type:** UI · **Priority:** P2 · **Size:** S
- **Problem:** Ticketed, price, capacity, places taken outside Peerify and the note for confirmed guests are spread across the event form. The price field is also cramped.
- **Proposal:** Rename the form's "Pricing (optional)" section to "Tickets & places" and gather in it, in a logical order: price, currency, payment info, capacity, places taken outside Peerify, and the note for confirmed guests. Give the price field more room.
- **Done when:** All the fields sit together under "Tickets & places", and validation still works.
- **When:** Planned right after the reviews round (item 21). Not built yet (Tim, 7 December 2026).

### 12. Payment link or copyable payment details
- **Area:** Events · **Type:** Feature · **Priority:** P2 · **Size:** S–M
- **Problem:** Until there's a payment system, hosts put payment details in free text, and guests have to copy them by hand.
- **Proposal:** An optional payment link (for example SnapScan, PayPal or a bank link) and/or a block of payment details with a Copy button, shown to confirmed guests only, like the guest note.
- **Done when:** A confirmed guest can open the link or copy the details in one tap, and nobody else sees them.

### 13. Ticketed values lost when toggling
- **Area:** Events · **Type:** Bug · **Priority:** P2 · **Size:** S
- **Problem:** Price, currency and payment values are lost if "Ticketed" is switched off and on again before saving.
- **Done when:** Values survive the toggle until the form is saved or discarded.

### 14. New events prefill the venue's location
- **Area:** Events, Venues · **Type:** UX · **Priority:** P2 · **Size:** S
- **Done when:** An event created from a venue starts with that venue's location (respecting its pin or area setting, item 30).

### 15. Simplify event location settings
- **Area:** Events · **Type:** UX · **Priority:** P2 · **Size:** M
- **Problem:** The location settings are confusing, even for the team. The private/home event toggle also reverts to on after saving. Private event creation is currently hidden, which hides the bug for now.
- **Proposal:** A design pass first, then a rebuild of the location section together with item 30.
- **Done when:** A host can set a public, private or area location without guessing, and the setting sticks.

### 16. Hide RSVP buttons on draft events
- **Area:** Events · **Type:** Bug/UX · **Priority:** P2 · **Size:** S
- **Problem:** Draft events show RSVP buttons, including in "Preview as a fan", although nobody can attend a draft.
- **Proposal:** Hide them on drafts, or replace them with a note such as "RSVP opens when the event is published".
- **Done when:** Drafts show no working RSVP buttons, and a published event is unchanged.

### 17. Clearer places wording for guests
- **Area:** Events · **Type:** UI copy · **Priority:** P3 · **Size:** S
- **Problem:** Guests see "Attendees (going): 3 · 2 tickets left". Places are counted from confirmed guests, so this reads as a contradiction.
- **Proposal:** Show only what guests need, for example "2 places left" or "Sold out".
- **Done when:** The wording is agreed and applied in the RSVP box and the map popup.

### 18. Places left or Sold out on event cards
- **Area:** Events, Map, Discover · **Type:** UI · **Priority:** P3 · **Size:** S
- **Problem:** Places left and Sold out only show on the event page.
- **Proposal:** A small label on event cards and pins ("5 left" or "Sold out"), and a Sold out badge on the event hero. Use the combined places count only, never the separate confirmed or outside numbers.
- **Done when:** Cards show the same places-left figure as the event page.

### 19. Clickable links in invite and description text
- **Area:** Events · **Type:** Feature · **Priority:** P3 · **Size:** S
- **Proposal:** Turn web addresses into links, opening in a new tab with `rel="noopener noreferrer"`.
- **Done when:** Addresses in event text can be clicked, and other formatting is unchanged.

### 20. Genre selection for events
- **Area:** Events, Discovery · **Type:** Feature · **Priority:** P3 · **Size:** M
- **Problem:** The map's genre filter only applies to artists and venues, so unrelated events stay visible.
- **Proposal:** Hosts choose one or more genres for an event, from the same list as artist profiles. The map and Discover filter events by genre.
- **Done when:** Events can be tagged and filtered by genre.

### 21. Reviews (event reviews, member reviews, host feedback)
- **Area:** Events, Trust · **Type:** Feature · **Priority:** P2 · **Size:** L
- **Status:** First version shipped to production 9 Dec 2026; small UI edits may follow as separate issues.
- **Still to come:** flagging (also needed for Now listening "why" texts, item 74), and limiting member reviews to paying members once payments exist (item 47).
- **Attendance:** organisers tick who attended on the guest list. Confirmed guests count as attended unless unticked; ticking a "going" guest confirms them (no capacity cap once the event has started).
- **Event reviews:** written by attended guests and by crew with a shift on the event (label "Crew"). One form: written text per artist on the bill (no ratings anywhere), visibility Private / Public anonymous (shown as "Verified guest") / Public with name. Badge "Verified attendee". Private venues are never named ("Home show · Cape Town · Dec 2026"). The window opens at the event's end and closes after 30 days; reviews are editable until then. No reviews of artists you admin or moderate. Crew may review the artist they crew for; those reviews are labelled "Crew".
- **Host feedback:** optional step after the review: 1–5 stars, fixed "what stood out" tags (Welcoming host, Great atmosphere, Good sound, Comfortable space, Easy to find, Matched the description), a private note and a private comment on the evening. Own collection; only the event's guest-list managers can read it (not platform admins).
- **Member reviews (no event):** need a verified profile and at least one proof-of-humanity vouch from a verified account (only verified accounts can vouch). One per member per artist, editable, not on circles you admin or moderate. Label "Member review". Hidden (not deleted) while the author doesn't meet these rules.
- **Reviews module:** public to view, including logged out. Switched on once by the first public review; if the artist switches it off it stays off. Reviews tab with all public reviews, one public artist reply per review, "Reviews highlights" card below Team (featured reviews, else the latest).
- **Ended events:** once an event has ended, its RSVP box says "This event has ended" instead of Attend / Interested / Join the waiting list / Cancel RSVP. Attendees who can review see a "Review this show" button there.
- **Prompt:** "Review this show" notification 24–48 h after the event ends (cron, UTC). Organisers of shows with no confirmed guests are asked to tick who came.
- **Reporting (first version):** report button on reviews, a generic reports collection and a superadmin queue. An artist's flag hides the review at once until a superadmin removes or restores it; the reviewer is told either way; a private count of restored flags per artist. See item 69 for the next step.
- **Not in this round:** guests reviewing each other, public venue ratings, account pausing, reviews of repeating events.
- **Later:** Discovery chips: one optional tap-only question on member and event reviews, 'How did you discover them?', with chips: at a live show · a friend's recommendation · online · radio · on Peerify. No free text, no location. Shown to the artist as counts (helps artists and Peerify see how discovery happens). Decide after the first 20–30 real reviews.
- **Done when:** all of the above works on staging and the reviews and host-feedback leak tests pass.

### 71. "My reviews" on a person's profile
- **Area:** Profiles, Events · **Type:** Feature · **Priority:** P3 · **Size:** M
- **Background:** Item 21 shows reviews on the reviewed artist's Reviews tab only.
- **Proposal:** A person's profile collects the reviews they wrote, so others can discover artists through people whose taste they trust. Each entry links to the reviewed artist (and, for an event review, shows the same show line as on the artist's tab).
- **Privacy:** only reviews that are public with the reviewer's name are listed. Anonymous and private reviews never appear there, and nothing on the profile may reveal that they exist (no counts, no gaps). Reviews that don't show on the artist's tab (hidden, removed, or failing the read-time rules) don't show here either.
- **Done when:** a profile lists its named public reviews, and a leak test shows that no anonymous or private review, nor any count of them, reaches the profile page.

### 22. Events backlog (to scope)
- **Area:** Events · **Type:** Feature · **Priority:** P3 · **Size:** M–L in total
- Each of these can become its own issue once scoped:
  - **Moving an event to another circle:** already possible. The event's creator uses "Move event" (called "Change host" until December 2026) on the event page; if they don't administer the new circle, its admins approve first. RSVPs, comments and tasks stay. Since 26 December 2026 a person can also be named host, separately from the venue (event host v1, see Recently shipped and items 102–108).
  - **Private/Public choice:** replace the "Public event" toggle with a clear Private/Public choice, with invitees picked at draft time.
  - **Co-hosting:** naming and credit only (the main host keeps control), instant add, the co-host can remove themselves, and the event is listed under the co-host while active. Build the co-host notification with a working deep link from the start. Event host v1 (26 December 2026) covers naming one person, with their accept; listing under that person is item 103.
  - **Tag filtering:** search and filter events by tag (extends the existing category filter).
  - **Review notification link:** the "event submitted for review" notification needs a link to the event. It's paired with a silent no-op in the function that sends it.

### 102. Separate host and space ratings; host ratings on the host's profile
- **Area:** Events, Trust · **Type:** Feature · **Priority:** P1 · **Size:** M–L
- **Deadline:** wanted before 25 January 2027, when reviews for the 26 December 2026 event close (30 days after it ends).
- **Background:** guests' host feedback (item 21) rates the evening as one thing, and only the event's guest-list managers read it. Since event host v1 a person can be named host, separately from the venue.
- **Proposal:** guests rate the host (the person) and the space separately. Host ratings are saved to the host's profile, not only to the venue's event.
- **Done when:** a guest of an event with a named host can rate host and space separately, and the host's ratings are kept on their profile; leak tests show who can read what.

### 103. Hosted events on the host's profile
- **Area:** Events, Profiles · **Type:** Feature · **Priority:** P2 · **Size:** M
- **Proposal:** events a person has accepted to host are listed on their profile's Events tab, with the same audience rules as the event itself.
- **Done when:** an accepted host's profile lists the events they host, and nobody sees an event there they couldn't open.

### 104. Guest list access for hosts
- **Area:** Events · **Type:** Feature · **Priority:** P2 · **Size:** M
- **Proposal:** the venue can let the event's host see and manage the guest list of that event (today only the creator and people with "See and manage guests" on the venue can).
- **Done when:** the venue can switch it on per event, it ends when the person stops being host, and leak tests cover it.

### 105. Notices to managers when a host declines or is removed
- **Area:** Events, Notifications · **Type:** Feature · **Priority:** P3 · **Size:** S
- **Proposal:** the venue's managers get a notice when the invited person declines, or when the host removes themselves.
- **Done when:** both notices arrive, from the event, naming only the host's public name.

### 106. Hosts on repeating events
- **Area:** Events · **Type:** Feature · **Priority:** P3 · **Size:** M
- **Background:** event host v1 is for non-repeating events only.
- **Proposal:** decide whether a host is named for the whole series or per date, then allow it.
- **Done when:** a repeating event can have a host, with the rules decided.

### 107. Event times rendered in the server's time zone
- **Area:** Events · **Type:** Bug · **Priority:** P2 · **Size:** S–M
- **Problem:** some event times are rendered on the server, in the server's time zone, instead of the event's or the viewer's. Found while scoping event host (26 December 2026).
- **Done when:** every event time shows in the intended time zone, with a test that runs with a different server time zone.

### 108. Organiser profiles
- **Area:** Events, Profiles · **Type:** Feature · **Priority:** P3 · **Size:** to scope
- **Proposal:** to scope with Tim.
- **Done when:** scoped.

### 115. A host can decline or remove a guest
- **Area:** Events, Trust · **Type:** Feature · **Priority:** P1 · **Size:** M
- **Problem:** today anyone who can see an event can click Attend and then stays on the guest list as "Attending". The organisers can confirm a guest and undo that (`confirmEventGuestAction`, `unconfirmEventGuestAction` in `app/circles/[handle]/events/actions.ts`), but can't decline or remove anyone. "Approval required" is switched off (`SHOW_EVENT_PRIVACY_SECTION = false` in `event-form.tsx`). It matters most for home shows, where the host needs to decide who comes. Found while checking the new FAQ answer "How do you protect my privacy and safety?" (1 January 2027).
- **Decide first:**
  - Is the guest told they were declined or removed (a bell notification, with or without a reason), or does their Attend just disappear?
  - How to stop them clicking Attend again: a per-event "declined" mark that blocks Attend, and whether the host can undo it.
  - Whether a confirmed guest can be removed too, and what happens to a DM that was opened through "Message the organisers".
- **Not now:** don't build it yet (Tim, 1 January 2027).
- **Done when:** an organiser can decline or remove a guest from the guest list, that person can't click Attend again on that event, they stop getting the note for confirmed guests, and tests cover who may do it.

---

## Messaging and venues

### 23. Hosts reply as the venue
- **Area:** Messaging, Venues · **Type:** Feature · **Priority:** P2 (January 2027) · **Size:** M–L
- **Problem:** A guest pressing "Message the organisers" reaches the one person who confirmed them, not the venue.
- **Proposal:** Build on the existing booking enquiry: a group conversation between the guest and all the venue's admins, linked to the venue. Showing the venue itself as the sender is a separate, larger step.
- **Done when:** A guest's message reaches all the venue's admins, and any of them can answer.
- **Stopgap (17 December 2026):** the Messages box says who a message goes out from ("Sending as Tim Olsson", with the avatar), and, while acting as a band or venue, "not as <profile>: messaging as a profile isn't available yet". Today every message goes out from the personal account (confirmed on prod).
- **Plan (agreed 17 December 2026):** [`docs/PROFILE_MESSAGING_PLAN.md`](PROFILE_MESSAGING_PLAN.md), together with item 24. The build starts in January 2027, after this week's last prod release; it is not released to prod before 2 January.
- **Note (13 December 2026):** in messages, admins should reply as the profile (venue, artist) by default, not as themselves, the way song comments already show "Comment as <profile>" and "Reply as <Artist>". Design it together with item 24.

### 24. Message a host without revealing who they are
- **Area:** Messaging, Privacy · **Type:** Feature · **Priority:** P2 (January 2027) · **Size:** M
- **Problem:** Home hosts and people making offers may not want their personal profile revealed to everyone who sends an enquiry.
- **Proposal:** Conversations go through the venue, home profile or offer, without revealing the host's personal account until they choose to.
- **Done when:** A guest can message a home venue or an offer, and the host's personal identity stays hidden unless the host shares it.
- **Note:** Design together with item 23, with a privacy review. Until then, a neutral venue profile is the workaround. This is also the foundation for Secret Soirées (item 55).
- **Plan (agreed 17 December 2026):** [`docs/PROFILE_MESSAGING_PLAN.md`](PROFILE_MESSAGING_PLAN.md). Private venues are regular venue profiles with a "private" setting; the host speaks as the venue until they introduce themselves. Offers: anonymity works by attaching the offer to the person's private venue profile, not their personal account. Build from January 2027.
- **Done before the freeze (17 December 2026):** the Team card note names its author only if they opted in to the card (otherwise "The team" / "The host").

### 25. Contact form on booking details
- **Area:** Venues, Bookings · **Type:** Feature · **Priority:** P3 · **Size:** S–M
- **Proposal:** A contact form in a venue's "View booking details" that sends a booking enquiry, so artists don't need the venue's email address.
- **Done when:** An artist can send an enquiry from the booking section, and it lands with the venue's admins.

### 26. Show "Deleted account" in old conversations
- **Area:** Messaging · **Type:** Bug · **Priority:** P3 · **Size:** S
- **Problem:** A conversation with a deleted account shows a raw internal ID as its name ("dm-644b5…").
- **Done when:** Such conversations show "Deleted account" with a neutral avatar, and no raw IDs appear in the Messages list.
- **Status:** ✓ Done, 12 December 2026. Sending to a deleted account is also blocked, and the chat says "This account has been deleted."

### 27. Venue-like setup for pop-up and private-home profiles
- **Area:** Profiles, Venues · **Type:** Feature · **Priority:** P2 · **Size:** M
- **Problem:** Pop-up venues and private homes host events, but don't get the venue setup (events, followers, booking details, capacity, facilities).
- **Proposal:** Give them a venue-like setup with simpler options, adjusted for privacy (item 30). Decide together with item 55 whether they become full venues or use stand-alone events.
- **Done when:** A private-home profile can host regular events with followers, like a venue.

### 28. Venue option at signup
- **Area:** Accounts, Onboarding · **Type:** Feature · **Priority:** P3 · **Size:** S–M
- **Problem:** Signup offers only Artist and Fan.
- **Done when:** A new user can choose Venue (and possibly Host) at signup and lands in venue setup.
- **When:** Wait until about 200 artists or a venue organisation partner.

### 29. Venue settings cleanup
- **Area:** Venues · **Type:** UX · **Priority:** P2 · **Size:** M
- **Proposal:**
  - Add a nav link to Presence/Offers settings.
  - The green "Use Current Location" button looks like "saved": restyle it.
  - End the Venue Identity card cleanly; move Room & Capacity and similar into a collapsible "Advanced settings" with its own Save.
  - Show website and Instagram as social-link icons.
  - Make clear where the contact email is used.
  - Overhaul the venue About page.
  - ✓ Done (Dec 2026): retire the legacy "Opportunities"/"Needs" fields in Presence settings (platform-wide decision).
- **Done when:** Agreed with Tim in a short design review, then applied.

### 79. Announcements admin: edit the latest, or post a new one on purpose
- **Area:** Messaging, Admin · **Type:** UX · **Priority:** P3 · **Size:** S
- **Problem:** Save or Broadcast in the announcements admin edits the latest announcement instead of adding a new one, which is easy to get wrong.
- **Proposal:** Make "New announcement" an explicit choice, separate from editing the latest one.
- **Done when:** An admin can tell, before saving, whether they are editing the latest announcement or posting a new one.

---

## Map, Discover and spaces

### 30. Area instead of a pin, with a written location
- **Area:** Events, Map, Offers, Spaces · **Type:** Feature · **Priority:** P2 · **Size:** M
- **Problem:** Private venues, home shows and offers need to show roughly where they are without giving away the address. Today a host must pick a neutral spot nearby, and randomised offer pins can drift too far. Mapbox has no point for some neighbourhoods (for example Observatory, Cape Town), and a typed location doesn't work.
- **Proposal:**
  - The host chooses "pin or area".
  - An area is a shaded circle (for example 500 m–1 km), placed by the host if possible, always within about 500 m of the real address, and can't be zoomed in on to find a street.
  - A location label written by the host ("Observatory, Cape Town"), shown in place of the looked-up address.
- **Done when:** An event, offer or space set to area shows a circle on the map and the host's label on its page, and the precise coordinates never reach anyone not allowed to see the address.
- **Next step (January 2027):** one public location for every space; house and private spaces pick a public meeting spot (item 96).
- **Until then (17 December 2026):**
  - Venue Settings say what visitors get, and "Approximate" is a real pin 500 m–1 km from the map location, in a fixed direction per venue (keyed from the server secret; nothing stored); before, it gave no pin, like Private.
  - A neutral-spot hint above the map picker in Create Venue, venue Settings, offer settings and the onboarding location step.
  - The artists' 250 m warning for venue pins.
  - A venue only gets a pin on the Explore map when its "Public location display" is Public or Approximate. A read-only prod check script for one venue is in `20261217-host-contact-plan.tar.gz` (written for the-secret-lounge).

### 31. Map pills: what deselecting shows
- **Area:** Map · **Type:** UX · **Priority:** P2 · **Size:** S
- **Problem:** Deselecting all pills shows every pin.
- **Proposal:** Show no pins, or only pins relevant to the user (connections, followed artists, events they're attending).
- **Done when:** Agreed behaviour is applied.

### 32. Progressive "Zoom in"
- **Area:** Map · **Type:** UX · **Priority:** P3 · **Size:** S
- **Done when:** Each click on "Zoom in" zooms one step further.

### 33. Discover opens an event in place
- **Area:** Discover · **Type:** UX · **Priority:** P3 · **Size:** S–M
- **Problem:** Opening an event from Discover leaves the Discover view and goes to the venue page.
- **Proposal:** Expand the event in place, like artist profiles, with a link to the full page.
- **Done when:** You can browse several events from Discover without losing your place.

### 34. Discover ordering
- **Area:** Discover · **Type:** Product decision · **Priority:** P3 · **Size:** S–M
- **Proposal:** Agree transparent ordering criteria (for example, artists without songs lower; paying artist members first, see item 47), then apply them. Criteria must be documented publicly.
- **Done when:** Ordering rules are written down and implemented.

### 35. Advanced search for spaces
- **Area:** Spaces · **Type:** Feature · **Priority:** P3 · **Size:** M
- **Done when:** Spaces can be filtered by minimum number of guests and other agreed parameters.

### 36. A venue's offers in the map slider panel
- **Area:** Map, Offers · **Type:** Feature · **Priority:** P3 · **Size:** S–M
- **Done when:** The slider panel for a venue lists its offers (tabs or a list).

### 37. Venues can opt out of the map and search
- **Area:** Venues, Map · **Type:** Feature · **Priority:** P3 · **Size:** S
- **Background:** Personal profiles have a map visibility toggle; venues don't.
- **Done when:** A venue can hide itself from the map and search with a toggle separate from offer visibility.

### 96. One public location for every space (decided 18 December 2026)
- **Area:** Map, Venues, Spaces, Offers, Privacy · **Type:** Feature · **Priority:** P2 · **Size:** L · **When:** January 2027, after the freeze. Needs item 23/24 (messaging as a profile) for the address step.
- **Problem:** A venue's pin needs three settings to line up ("Public location display", the precision slider, the "Show my exact location publicly" tick). Tim missed them himself: the-secret-lounge was hidden only by its Private display setting. And "Private" and "Approximate" both keep a home's real address and point in Peerify's database, where they don't need to be.
- **Decision (Tim, 18 December 2026):** every space has **one public location**.
  - A space with a public address (a venue, a pop-up) is pinned at that address.
  - **House venues, private spaces and place-to-stay offers** pick a **public meeting spot near, but not at, the home** (a square, a station, a café). That spot is their pin and the only location Peerify stores.
  - The real address goes to confirmed guests **by message, sent as the venue** (see docs/PROFILE_MESSAGING_PLAN.md).
  - **The Private and Approximate displays are retired.** That also retires the "Approximate" offset (`getVenueApproximatePinOffset`), so item 95 lapses for venues; it still applies to Offers pin ids.
- **Proposal:**
  1. **Location section:** one map picker, labelled by type: "Address" for a venue or pop-up, "Public meeting spot (not your home)" for a house venue, private space or place-to-stay offer. "Public location display", the precision slider and the exact tick go away. Keep the neutral-spot hint and the 250 m warning.
  2. **Full address for private spaces:** the field is shown but disabled, with this text: "Peerify doesn't store private addresses, to protect your location and identity. Pick a public meeting spot on the map instead. If this is a public address, such as a pop-up venue, choose that space type." The server refuses to store an address for these types too, not just the form.
  3. **One-time "not too close to home" check, on the device:** after a meeting spot is picked, an optional button "Check it isn't too close to home (do this at home)" asks the browser for the current position once and compares the two on the device. If they are under about 300 m apart it warns "This spot is very close to where you are now. Pick one further away." The position is never sent to the server, stored or logged. It's only a warning; the owner decides. It sits next to the existing server-side 250 m check against the personal profile's own location.
  4. **Clean-up script, dry run first** (`scripts/clear-private-space-addresses.ts`, node driver, the 14 December backfill style, run only with Tim's go-ahead):
     - Counts, by type: house or private venue circles (today: venue tag "House venue" or display Private/Approximate; after item 97, type Private) with `venueProfile.address`, `location.street`, `exactConfirmedAt` or a stored point; private space documents with `location.street` (expected 0, since `toAreaOnlyLocation` drops it); and place-to-stay offers whose owner has a street stored.
     - Prints counts and field names only: no names, handles, ids, addresses or coordinates.
     - With `APPLY=1 EXPECT_COUNT=<n from the dry run>`: `$unset` of `venueProfile.address`, `location.street` and `location.exactConfirmedAt`, and of the stored point where it may be the home (display Private: no pin today, so visitors see no change). The owner is asked to pick a meeting spot at their next visit to Settings.
     - It refuses if the count differs from `EXPECT_COUNT`, and touches only the listed fields. Backup first (`sudo peerify-backup --tag pre-clear-private-addresses`).
     - Tests: the dry run writes nothing; it refuses a wrong count; it unsets only the listed fields; venues and pop-ups with public addresses are untouched.
  5. **Existing venues:** a venue on display Public keeps its pin. A venue on Private or Approximate shows "Pick a public meeting spot" in Settings, and has no pin until it does.
- **Venues get one exact public pin, like artists (Tim, 19 December 2026):**
  - **Venues with a public address:** one map picker that places one exact public pin, labelled with the city, as artists already have (`audience: "artist-spot"`, `toPickedArtistSpot`). There is no precision slider, no "Show my exact location publicly" tick, and no separate "Public location display" (`metadata.peerify.venueProfile.addressVisibility`: Private / Approximate / Public). The pin the owner places is the pin everyone sees.
  - **House and private venues:** the pin is a public meeting spot near, but not at, the home (see the decision above), never the home.
  - **Dry-run count first, before the slider and the display setting are removed** (read-only, node driver, counts only: no names, handles, ids, addresses or coordinates; run on staging, then on prod only with Tim's go-ahead). It counts venue identities by `addressVisibility` (`private`, `city_area`, `public`, missing; a missing value defaults to `private`) and by `location.precision` below 4 or without `exactConfirmedAt`. One line per group, plus the total that would change.
  - **Count script ready (22 December 2026):** `circles/scripts/count-venue-locations.mongosh.js` (read-only, counts only, tested in the fake mongosh: `scripts/count-venue-locations.test.ts`). Staging command in its header and in the build plan; not run yet (it reads the live database, so Tim runs it or OKs it).
  - **Build plan:** [`docs/VENUE_LOCATION_PLAN.md`](VENUE_LOCATION_PLAN.md), for items 96 and 97 together (22 December 2026).
  - **Why the count matters:** once the slider and display setting are gone, the stored point would be shown exactly. **No venue on Private or Approximate, or below confirmed Exact, may have its pin become exact and public without the owner choosing first.** Those venues get no pin and a "Pick a public spot for your venue" prompt in Settings until the owner places one (step 5 above); only venues already on Public with a confirmed Exact location keep their pin as is. A test checks this for each of those groups, signed out.
- **Done when:** every space type stores at most one public location; house and private spaces can't save an address (form and server); the clean-up script's dry run and apply are rehearsed on staging; a signed-out test checks each type's pin; and the on-device check is proven to send nothing.
- **Related:** item 30 (area instead of a pin), item 97 (space types), item 99 (personal profiles store only an area), items 23/24 (messaging as a profile), item 95. Replaces the earlier plan for this item (one "On the map: No pin · Pin within about 1 km · Pin where I place it" choice).

### 99. Personal profiles store only an area, never an exact location
- **Area:** Profiles, Map, Offers, Privacy · **Type:** Feature · **Priority:** P2 · **Size:** M · **When:** January 2027, with item 96 (decided by Tim, 18 December 2026)
- **Problem:** precision only changes what is *shown*; the exact point is always stored.
  - **The picker:** the map picker (`location-picker.tsx`) always sends the exact point it was given, plus the reverse-geocoded street name. The precision slider only changes the `precision` number.
  - **The save:** the personal-profile save (`saveAbout`, `toUsableLocation`) stores all of it.
  - **What others get:** at read time, `redactCircleLocationForViewer` / `capLocationToPrecision` hide the street and point from other people (City: no pin, no street).
  - **What the owner gets:** the owner and platform admins get the stored value, which is why Tim's own City setting still shows the pin near his house.
  - **The exception:** the **Offers map** uses the exact point whatever the precision. A personal profile's offer pin is that point moved 200–400 m in a fixed direction (`getOfferPinLocation`, `offerPinOffset`), so a person with offers on City still has a pin a few hundred metres from home.
- **Decision:** personal profiles get a single **"Your area"** search instead of the map, pin, precision slider and "Show my exact location publicly" tick.
  - **The search:** city by default, optionally a suburb or ward in larger cities.
  - **What's stored:** only the area's name (country, region, city, optional suburb) and the area's own centre point from the geocoder, never anything derived from the home.
  - **Changed 19 December 2026 (Tim):** no snapping. While the map stays, a personal profile stores the point exactly where the person taps, so the pin stays where they put it (like offer spots); others never see it (the display cap below). Still no street or exact opt-in stored.
  - **Who keeps the map:** venues, pop-ups and events keep the map and pin (public places). Private spaces and offers keep the map but must use a public meeting spot (item 96).
- **Every feature that reads a personal profile's location, and whether an area is enough:**

| Feature | Reads | Area enough? |
|---|---|---|
| The owner's own About / Settings / onboarding location step | own stored location | Yes: it becomes the "Your area" search |
| Personal profile page for connections and superadmins | stored, capped by precision | Yes: city or suburb is what most people show today |
| Distance origin: Explore and circle lists "near" sort (`getMetrics`), feed "x km from your location", event detail distance, Events panel "Near" sort | the viewer's **own** point | Yes: km-level sorting. The wording becomes "from your area". Inside a big city, a suburb keeps it useful |
| Follower lists | no distance shown (since 24 November) | Unaffected |
| Chat, event invites, shifts, bookmarks, picker search (the F28 paths) | already redacted to the chosen precision | Yes. The F28 risk disappears, since nothing exact is stored |
| **Offers map, personal offers** | exact point + 200–400 m offset | **No longer from home.** Place-to-stay and show-space offers use a public meeting spot (item 96). Other personal offers pin at the area centre + offset |
| Pledge dialog prefill | city, region, country as text | Yes |
| 250 m warnings (venue pin `warnNearPersonal`, artist spot `isSpotNearPersonalLocation`) | the personal exact point | **No: they lose their meaning.** Replaced by item 96's on-device "not too close to home" check |
| Explore map | personal profiles never shown | Unaffected |
| Private space pins | the owner's `offerPinOffset` applied to the picked point, not the profile location | Unaffected (item 96 moves them to a meeting spot) |
| Post locations | each post's own chosen location | Out of scope |

- **Cleanup script, dry run first** (`scripts/strip-personal-location-streets.ts`, node driver, not mongosh, because of item 98; the 14 December backfill style). **Changed 19 December 2026 (Tim): it no longer snaps points.** It only removes stored streets and exact opt-ins:
  - **Dry run (default):** counts personal profiles (`circleType: "user"`) with `location.street`, with `location.exactConfirmedAt`, and with `location.publicSpotAt`. One line per field, plus the total. **Counts only:** no names, handles, ids, cities or coordinates.
  - **`APPLY=1 EXPECT_COUNT=<n>`:** unsets `location.street`, `location.exactConfirmedAt` and `location.publicSpotAt` (Tim, 19 December 2026: `publicSpotAt` goes too). It leaves `lngLat`, `precision`, the country, region and city names and `offerPinOffset` as stored. (Others already see city at most whatever the stored precision, through the display cap.)
  - **Safety:** it refuses if the count differs from `EXPECT_COUNT`; backup first (`sudo peerify-backup --tag pre-strip-personal-streets`).
  - **Tests:** the dry run writes nothing; it refuses a wrong count; it changes only the listed fields; venues, artists and other circles are untouched.
  - **Backups:** older backups still hold the exact points until they age out under the backup retention. Say so in the privacy record.
- **Done when:**
  - personal profiles never save a street or exact opt-in (form and server; the tapped point is kept, 19 December 2026);
  - the Offers map never uses a home-derived point;
  - the cleanup script is rehearsed on staging and run on prod with Tim's go-ahead;
  - a test checks that no personal profile shape carries a street, even for its owner, and no shape for anyone but the owner carries the point.
- **Stopgap for the Offers map (18 December 2026; prod at `3ff5b8f1`):** a personal profile's offer pin is now its stored point snapped to the 0.1° grid (`PERSONAL_OFFER_PIN_GRID_DEGREES`, `getOfferPinLocation`), at city level with no street, whatever the precision.
  - **No offset on the grid point:** it is not moved by `offerPinOffset`. The grid point is public, so an offset added to it would give the offset away. With an older pin (the real point plus that offset), that reveals the home, and the same offset also moves the person's private space pins.
  - **Shared grid points:** pins of people on the same grid point are spread by the map's existing 60–70 m same-point spread.
  - **Region or Country (Tim, 18 December 2026):** no point and no offer pin at all (`getOfferMapPins` skips a personal profile without a pin point), so the Offers count doesn't give them away either. The same goes for a personal profile without coordinates.
  - **Unchanged:** venue offer pins.
  - **Count script:** `scripts/count-personal-offer-pins.mongosh.js` (read-only, counts only) counts how many personal offers are on the map and how precisely those profiles' locations are stored.
- **Stopgap for saving (18 December 2026; prod at `758a3765`):** every save of a personal profile's location now stores only an area: precision at most City, no street or `exactConfirmedAt` (`toPersonalAreaLocation`, `lib/personal-location.ts`, called by `updateCircle`/`createCircle` for `circleType: "user"`, so every save path). Settings → About offers only Country, Region or City, without the "Show my exact location publicly" tick; the map stays until the "Your area" search.
  - **No snap (19 December 2026, Tim):** the 0.1° snap made the pin jump several km, so the point is stored exactly as tapped. The note under the map (Settings → About and both onboarding location steps) now reads: "Your pin is only used to show things near you. Others see only your town or city. For extra privacy, pick a nearby public spot instead of your home." The Offers map is unchanged: a personal offer pin without an offer spot is still the stored point snapped to the 0.1° grid when it is read.
  - **Display cap (same day, Tim):** whatever is stored, everyone but the owner, platform admins included, sees a personal profile's location at the city at most, with no street or point (`capPersonalLocationForOthers`, `lib/utils.ts`, in `redactCircleLocationForViewer` and member rows).
  - **Not done here:** existing stored data (the cleanup script above removes stored streets, `exactConfirmedAt` and `publicSpotAt`; old backups too).
  - **January:** the "Your area" search replaces the map; the cleanup script; the server refusal in "Done when" can build on `toPersonalAreaLocation`.
- **Related:** item 96 (one public location), item 98 (the F28 re-count is still needed for the past), item 30.


### 100. Offer spots: personal profiles pick a public spot for their offer pins
- **Area:** Offers, Map, Privacy · **Type:** Feature · **Priority:** P1 · **When:** the release of 22 December 2026 (Tim, 18 December 2026)
- **Status: ✓ Shipped (prod at `32438d23`).** Report `20261218-offer-spots`.
- **What it does:**
  - **The picker:** in a personal profile's Offers settings, a map picker: *"Pick a public spot near you: a park, corner, shop or landmark, not your home. People see this spot exactly."*
  - **What's stored:** only the tapped point and a short label (`Circle.offerSpot`). No street, no offset, no grid, and no reverse geocoding.
  - **One spot per person,** shared by all their offers.
  - **The home check:** a button *"Check it isn't too close to home (do this at home)"*. The browser compares its current position with the spot and warns under 300 m; the position is never sent or stored.
  - **Without a spot:** the 0.1° grid pin, as before. Region/Country profiles get no pin unless they choose a spot.
  - **On the map:** Explore shows the spot exactly, with its label instead of the town. Venue offers are unchanged.
- **Privacy:**
  - **Kept apart from the profile:** the spot never appears with the profile (not in `SAFE_CIRCLE_PROJECTION` or the public allow-lists). Otherwise it would link a person to their anonymous offer pins.
  - **One way in:** only `setOfferSpotAction` (owner, `edit_about`, personal profiles only) writes it. `updateCircle` and `createCircle` strip it.
- **Later, with item 99:** "Other personal offers pin at the area centre" can become "a chosen spot or the area centre". The onboarding location hint still says offer pins come from the profile location (true only without a spot).
### 97. Show a space's type, and let its admins change it
- **Area:** Venues, Spaces, Map · **Type:** Feature · **Priority:** P2 · **Size:** M · **When:** January 2027, with item 96
- **Problem:** Explore groups spaces as Venues, Pop-ups and Private spaces, but a venue's Settings show no type and can't change it. The venue tags (House venue, Studio, Outdoor, Other…) look like a type, but they are only category labels.
- **How it works today (code at `d09f568d`):**
  - **Venues** are venue profiles: circles marked `metadata.peerify.managedIdentity: true` with `identityType: "venue"`, made by Create → Add a space → Venue. Explore puts every venue profile under Venues; nothing stored can move it to another group.
  - **Pop-ups and private spaces** are not profiles. They are documents in the separate `spaces` collection, owned by a person (`ownerDid`), with `type: "popup"` or `"private"`, made from the personal profile's Settings → Spaces. Explore groups them by that `type` (`getSpaceMapPins`, `spaceKind`). They have no page, posts, events or followers.
  - **Venue tags** (`venueProfile.venueTags`) appear only on the venue's About and Home pages. No filter or rule reads them.
  - So the-secret-lounge shows under Venues because it is a venue profile. Its age doesn't matter: a venue profile can't be a private space, because a private space is a different kind of record.
- **Proposal:**
  - (a) **Type pill on the profile header:** "Venue", "Pop-up" or "Private space", next to the name, for everyone.
  - (b) **Type selector in Settings → About, admins only:** stored on the venue profile as `venueProfile.spaceType: "venue" | "popup" | "private"` (missing = venue, so nothing existing changes). Explore groups venue profiles by it. Spaces documents keep their own type; whether they later become profiles is a separate decision (SESSION_LOG "Secret Soirées").
- **What changing type affects:**
  - **Map group:** Explore's Venues, Pop-ups or Private spaces sub-filter.
  - **Filters:** the Spaces sub-filter only. Act and genre filters are artist-only.
  - **Location rules (item 96):** Venue or Pop-up allows a public address pinned at it. Private needs a public meeting spot, and the Full address field is disabled. Changing to Private asks for a meeting spot before saving; the old address and point are cleared in the same save, not kept.
  - **Access:** none. Followers, events, posts, admins and the profile's visibility stay as they are. Under the messaging plan, a Private venue also hides who runs it (`hideHost`).
- **Before the 23 December freeze?** Recommend waiting for January. The selector changes map grouping and location rules, which belong with item 96. On its own, a pill would say "Venue" on every venue profile, since no other type exists for profiles yet.
- **Build plan:** [`docs/VENUE_LOCATION_PLAN.md`](VENUE_LOCATION_PLAN.md), step 3 (22 December 2026).
- **Done when:** a venue profile's type is visible on its header and changeable by its admins, Explore groups it by that type, and changing to Private clears its address in the same save.
---

## Offers

### 38. The Meal offer card shows no text
- **Area:** Offers · **Type:** Bug · **Priority:** P2 · **Size:** S
- **Done when:** Meal offer cards show their title and details like other offer types. Check the other types at the same time.

### 39. The "Add offer" button looks disabled
- **Area:** Offers · **Type:** UI · **Priority:** P2 · **Size:** S
- **Done when:** It looks like the other main action buttons.

### 40. All offer types for venues
- **Area:** Offers, Venues · **Type:** Feature · **Priority:** P3 · **Size:** S–M
- **Problem:** Only personal profiles can make offers, but some venues can offer a bed, a meal or more to visiting artists. The offers editor only renders for personal profiles, and the offer pin query only looks at them.
- **Proposal:** A UI path for venues, a decision on offer visibility for venues, and a widened pin query. (Offers stay strictly free.)
- **Done when:** A venue can create any offer type, including a bed.

---

## Profiles, accounts and general UI

### 64. Invite existing followers as admins
- **Area:** Circles, Admins · **Type:** UX · **Priority:** P1–P2 · **Size:** S–M
- **Problem:** Invite Admin refuses anyone who already follows the circle ("use Edit User Groups on their row instead"). Being a follower says nothing about whether someone should be an admin, and the roundabout route frustrates users.
- **Proposal:** Drop the follower block in both places it exists. Inviting a follower sends the normal invitation, and accepting it adds the offered roles to their existing ones. Editing roles from the Followers list stays as a second option.
- **Done when:** A follower can be invited as admin or moderator from Invite Admin, and gets the role after accepting.
- **Status:** Built 15 December 2026 after Tim's go-ahead (30-day expiry: yes; accepted connections only: kept). ✓ Shipped (prod at `accb0fb4`; `20261215-item64.tar.gz`).

### 65. Transfer creatorship
- **Area:** Circles, Admins · **Type:** Feature · **Priority:** P2 · **Size:** M
- **Background:** The creator of a circle can't leave it or give up the admin role, and only a superadmin can change that. The team will create profiles for artists and needs to hand full control over when the artist joins (item 61).
- **Proposal:**
  - The creator can transfer creatorship to another admin, who must accept.
  - A superadmin can do the same from the Admin panel, since superadmins have no way into the settings of circles they're not in.
  - The former creator then becomes a normal admin and can leave.
- **Done when:** Creatorship can be handed over by the creator or a superadmin, the "Creator" label moves with it, and it's done before item 61 starts.

### 41. Artists can switch Pledges off
- **Area:** Artist settings · **Type:** Feature · **Priority:** P2 · **Size:** S
- **Done when:** Pledges have an on/off toggle in Modules, like Crew.

### 42. "Preview as visitor"
- **Area:** Profiles, Privacy · **Type:** Feature · **Priority:** P2 · **Size:** M
- **Done when:** A user can see exactly what their profile looks like to a signed-in stranger and to a signed-out visitor.

### 43. Profile completion nudge
- **Area:** Onboarding · **Type:** UX · **Priority:** P2 · **Size:** S
- **Done when:** Unverified personal profiles see a persistent "2 more steps to complete your profile" banner until done.

### 44. Artist welcome card explainers
- **Area:** Onboarding · **Type:** UX · **Priority:** P3 · **Size:** S
- **Done when:** The artist welcome card explains that band members can be added as admins, and shows the solo vs band default avatars more clearly.

### 45. Small UI fixes
- **Area:** UI · **Type:** UI · **Priority:** P2–P3 · **Size:** S each
  - ✓ Shipped (prod at `1bdec9b2`, 22 December 2026): a "Draft — not visible to others yet." banner on every page of a draft circle, for those who can edit it (who can publish), with "Go to Publish" to the publish card in Settings → About (`DraftCircleBanner`, `showsDraftCircleBanner`). Managed artist and venue drafts keep their own banner with its Publish button; it now opens with the same line. Not shown on personal profiles, published or pending-verification circles. (Was: a "Draft" label on the hero image of draft circles.)
  - Clearer selection ticks when adding an admin or moderator.
  - A more distinct "Act as" button in the profile switcher.
  - Hide the Community comment box from people who aren't allowed to comment (the server already blocks them).
  - "Show 1 reply" counts only direct replies: show a depth-aware count or "Show replies".
  - Update the membership/subscription page (after item 47 is decided).
  - ✓ Done (11 December 2026): Error messages must appear on top of any open dialog, not behind its dimmed background.

### 46. Mobile UI review
- **Area:** UI · **Type:** Review · **Priority:** P1 · **Size:** M
- **Done when:** Main flows are checked on a phone, and issues filed: signup and profile setup first, then song upload, map, events and crew.

### 67. Simpler sorting on the followers list
- **Area:** Circles, Followers · **Type:** UX · **Priority:** P3 · **Size:** S
- **Problem:** The followers list (admins only) shows the Top / New / Activity / Resonates tabs from the shared list filter. They mean little for a list of followers, and it isn't clear what Top ranks by.
- **Proposal:**
  - Hide the four tabs on the followers list only (hide, don't delete; feeds and events keep them).
  - Default to newest followers first.
  - Clickable Follower and Followed At column headers sort by name (A–Z) or by date.
  - Keep the user-group dropdown ("Everyone").
- **Done when:** The followers list has no tabs, opens newest first, and sorts by name or date from the column headers.

### 70. ✓ Human badge: separate state from action
- **Area:** Profiles, Trust · **Type:** UX · **Priority:** P3 · **Size:** S
- **Problem:** The profile header uses one green button both for the state (vouched for: "✓ Human") and for the action ("Verify Human"). The wording is also easy to confuse with the automatic "verified profile" status.
- **Proposal:**
  - The state becomes a small ✓ badge on the avatar, shown when at least one verified person has vouched for the profile.
  - A separate "Verify human" button, shown only to verified viewers who are connected to the person and haven't vouched for them yet.
  - Keep the wording distinct from the automatic "verified profile" status (picture + bio), so the two aren't confused.
- **Done when:** The badge and the button are separate, the button shows only to the right viewers, and the two kinds of "verified" read differently.
- **When:** Not built yet (Tim, 7 December 2026).

### 77. Similar-name warning when creating an artist profile
- **Area:** Profiles, Trust · **Type:** UX · **Priority:** P3 · **Size:** S
- **Problem:** Band members may create a second profile for a band that is already on Peerify.
- **Proposal:** When the name is close to an existing artist profile, show it with "Is this you? Ask to join instead."
- **Done when:** Creating an artist profile with a name like an existing one shows that profile and a way to ask to join it.

### 83. Crash guard for photo and attachment uploads
- **Area:** Profiles, Uploads · **Type:** Bug · **Priority:** P2 · **Size:** S
- **Problem:** A failed photo or attachment upload can crash the page ("Application error") instead of showing an error. Found 14 December 2026 with the song upload, whose form now catches it (item 72).
- **Proposal:** Give the photo and attachment forms the same guard as the song upload (`runSongUpload`): any failure becomes a friendly error in the form.
- **Done when:** A failed photo or attachment upload shows an error in the form, and the page keeps working.
- **Status:** ✓ Shipped (prod at `accb0fb4`; built 15 December) (`runUpload`, `lib/utils/run-upload.ts`). Changed: the post form, the Community composer, the space form, the funding request form, the click-to-change profile picture, both verification reply cards, the onboarding photo step. Already safe: chat attachments, group chat pictures, the profile cover, About settings, the profile setup steps, the Crew composer, the event form.

### 109. Explainer video on the landing page
- **Area:** Landing page · **Type:** Feature · **Priority:** P1 · **Size:** S
- **Proposal:** the 1:43 Peerify explainer video (captions burned in) directly below the hero, under "See how it works": self-hosted from `public/peerify/` (`peerify-explainer-v1.mp4`, `peerify-explainer-poster-v1.jpg`), native player, a large amber play button over the poster until the first play. The native controls appear only once that button is pressed (or if play fails), so the poster never shows two play buttons. No autoplay, no third-party player, no tracking; nothing is downloaded until play is pressed.
- **Done when:** the video plays on a phone (iPhone included) and a laptop from the landing page, and the page doesn't download the mp4 before play.
- **Status:** ✓ Shipped to prod 30 December 2026 (`c976b943`, an exception to the holiday pause; Tim's prod checks passed). Staging `72f8fa5e` passed Tim's staging test, iPhone included. Report `20261229-landing-video.tar.gz`. Before staging it was checked on a local check build: Range requests get 206 with `video/mp4`, no mp4 request before play, only the amber button on the poster, plays in Chrome at 390 and 1280 px; keyboard Tab → Enter plays, Space pauses; a failed play leaves the native controls usable.
- **Later, if wanted:** a new cut gets a new name (`-v2`), never the same name. Next.js serves `public/` with `Cache-Control: public, max-age=0` (browsers check back every visit and get a 304); since the names are versioned, nginx could give `/peerify/*.mp4` a long cache. Not changed.
- **Found while building, not changed:** `src/components/pages/peerify-landing-page.module.css` isn't imported anywhere (the page uses the global `peerify-landing-page.css`); and that file's tablet rule (769–1024 px) names `.heroInner`, `.ideaSection` and others without `.peerify-home`, so it loses to the main rules and the 40 px tablet padding never applies. For Developer housekeeping.

### 110. Questions and answers: /faq and a short version on the landing page
- **Area:** Landing page, Help · **Type:** Feature · **Priority:** P1 · **Size:** S
- **Proposal:** Tim's approved FAQ (4 groups, 23 questions, 30 December 2026), word for word, in one data file (`src/lib/peerify/faq.ts`) used by both places. `/faq`: a public page in the style of `/music-rights`, every answer visible, a stable anchor on each question (`/faq#who-can-join`). Landing page: "Questions and answers" just before the join section, six questions as native `<details>`, closed, then "See all questions". "FAQ" in the footer.
- **Done when:** both show the approved text, `/faq` works logged out, and the landing questions open and close with mouse, touch and keyboard.
- **Status:** ✓ Shipped to prod 30 December 2026 (`c976b943`, an exception to the holiday pause; Tim's prod checks passed), after Tim's staging test of `b1c85f13`. Report `20261230-landing-faq.tar.gz`.
- **Links in the text:** `/music-rights` ("Do I keep the rights to my music?") and two email links to hello@peerify.net, written `[text](href)`.
- **Changing the text later:** edit `faq.ts` **and** the copy of the approved text in `src/lib/peerify/__fixtures__/peerify-faq.md`; `faq.test.tsx` fails until the two match. Keep each question's `id`, so links to `/faq#…` keep working.
- **Found while building, not changed:** on a phone the floating Log in / Sign up buttons cover the right end of the heading on `/faq`, as they already do on `/music-rights` and the other app pages (the page starts under them). For the next UX round.

### 111. Explainer video v2, with "Join for free" at the end
- **Area:** Landing page · **Type:** Feature · **Priority:** P1 · **Size:** S
- **Proposal:** the new 1:45 cut (`peerify-explainer-v2.mp4`, `peerify-explainer-poster-v2.jpg`; the v1 files stay for cached pages). When it ends: "Join for free" (solid `#FF811C`, a link to the page's sign-up route `/signup/pilot`, shared with the hero's "Join Peerify" through `SIGN_UP_HREF`) and a quieter "Watch again". Logged-in visitors only get "Watch again". Over the band under the hand-written address above 768 px, under the video at 768 px and below. Native controls hidden while they show; playing or moving back hides them; leaves fullscreen at the end (iPhone included); the last picture stays.
- **Done when:** at the end of the video, on a phone and a laptop, both buttons show without covering the address or the native controls, "Join for free" opens sign-up and "Watch again" restarts it.
- **Status:** ✓ Shipped to prod 30 December 2026 (`05ece8bb`; `main` fast-forwarded from `c976b943`). Merged to staging first as `c8b13c19`. Built as `release/landing-video-v2` from `main` (`c976b943`), one commit `05ece8bb`. Report `landing-video-v2.tar.gz`. Not checked here: a real iPhone, and the logged-in case in a browser.
- **Later, if wanted:** the v1 files were removed in item 112 (`75c8feda`). Around 769–1024 px the buttons have less room under the address (about 20 px at 769 px); they could be smaller there, or move under the video from 1024 px.

### 112. Explainer video v3, with Tim's own voiceover
- **Area:** Landing page · **Type:** Content · **Priority:** P1 · **Size:** XS
- **What:** the same video with Tim's own voiceover, now 1:38 and 1920×1080 (`peerify-explainer-v3.mp4`, `peerify-explainer-poster-v3.jpg`; 15 MB, still downloaded only on play). The constants point to v3, the aria-label says "1 minute 38 seconds". The end buttons (item 111) are unchanged and still sit under the address. The v2 files stay for cached pages; the v1 files were removed (only a test still named them).
- **Status:** ✓ Shipped to prod 31 December 2026 (`75c8feda`; `main` fast-forwarded from `05ece8bb`). Merged to staging first as `b0a4cd6e`. Built as `release/landing-video-v3` from `main`, one commit. Report `landing-video-v3.tar.gz`.
- **Later, if wanted:** the v2 files were removed in item 113 (`6bd92a4d`).

### 113. Explainer video v4, with a new script and Tim's new voiceover
- **Area:** Landing page · **Type:** Content · **Priority:** P1 · **Size:** XS
- **What:** the same video with a new script and Tim's new voiceover, now 1:44 and 1920×1080 (`peerify-explainer-v4.mp4`, `peerify-explainer-poster-v4.jpg`; 16 MB, still downloaded only on play). The constants point to v4, the aria-label says "1 minute 44 seconds". The end buttons (item 111) are unchanged and still sit under the address. The v3 files stay for cached pages; the v2 files were removed (only a test still named them).
- **Status:** ✓ Shipped to prod 31 December 2026 (`6bd92a4d`; `main` fast-forwarded from `75c8feda`). Merged to staging first as `a5c9dd84`. Built as `release/landing-video-v4` from `main`, one commit. Report `landing-video-v4.tar.gz`.
- **Later, if wanted:** the v3 files were removed in item 116 (`4fcf91b0`).

### 114. Video heading: "How it works" instead of "See how it works"
- **Area:** Landing page · **Type:** Copy · **Priority:** P2 · **Size:** XS
- **What:** the heading above the explainer video says "How it works" instead of "See how it works". The steps section further down (`id="how"`) was labelled "How it works" too, so on Tim's choice its small label became "Step by step", and the words appear once on the page. No menu, link or test used either text.
- **Status:** ✓ Shipped to prod 1 January 2027 (`4fcf91b0`, with item 116). Staging first (`1dd4b5ba`). `peerify-explainer-video.test.tsx` now checks both texts and that "How it works" appears once.

### 116. Landing page release: video v5, heading, FAQ changes
- **Area:** Landing page, Help · **Type:** Content · **Priority:** P1 · **Size:** S
- **What:**
  - **Video v5:** 1:45 and 1920×1080 (`peerify-explainer-v5.mp4`, `peerify-explainer-poster-v5.jpg`). The aria-label says "1 minute 45 seconds", and the end buttons are unchanged. v4 stays for cached pages; v3 was removed.
  - **FAQ:** a new answer to "What does it cost?". "How do you protect my privacy and safety?" replaces "Will my home address be public?" (anchor `/faq#privacy-and-safety`). A new question, "How can I help?", is last in The basics, and its "get in touch" (`/#get-in-touch`) opens the landing page's Get in touch form, from /faq too. /faq has 24 questions.
  - **Landing six:** What is Peerify?, If joining is free, how is Peerify funded?, What happens when I pledge?, How do you protect my privacy and safety?, I'm an artist. How much do I keep?, How can I help?
- **Privacy answer checked in the code first (1 January 2027):** private spaces store only the area or a moved pin (`parseSpaceInput`, `placePrivateSpaceLocation`); the note for confirmed guests goes only to confirmed guests and organisers (`getEventGuestDetailsAction`); personal profiles are never on the Explore map (`getSwipeCircles`). The first draft said hosts can decline guests, which they can't: that is item 115.
- **Status:** ✓ Shipped to prod 1 January 2027 (`4fcf91b0`; `main` fast-forwarded from `6bd92a4d`). Staging first (`1dd4b5ba`, then `8a315163`). Reports `landing-v5.tar.gz` and `landing-v5b.tar.gz`. Not checked here: the form link while logged in (no database locally).

### 117. Pre-select "I'd like to help out" when the form is opened from "How can I help?"
- **Area:** Landing page, Help · **Type:** UX · **Priority:** P3 · **Size:** XS
- **What:** when the Get in touch form is opened from the FAQ's "get in touch" link (`/#get-in-touch`), the Reason field starts on "I'd like to help out" instead of "Choose one". The "Get in touch" button at the bottom of the landing page keeps "Choose one".
- **Where:** `components/pages/contact/peerify-contact-dialog.tsx`. It already takes `defaultReason`; the simplest way is to set the reason to `join` only when the dialog opens from the hash (`openOnHash`), so closing the form still resets it.
- **Done when:** the form opened from the FAQ link shows "I'd like to help out", the button at the bottom still shows "Choose one", and a test covers both.

### 118. Retry an account deletion that fails halfway, and alert us
- **Area:** Accounts, Privacy · **Type:** Fix · **Priority:** P1 · **Size:** M
- **Problem:** `eraseAccount` (`lib/data/account-erasure.ts`) stops when storage refuses to delete a file (pictures, verification files; after the leftover audio fix, not audio). The action returns an error, the account is not deleted, and nothing tries again or tells us. Found while checking the privacy policy (1 January 2027).
- **Done when:** a failed deletion is recorded and retried automatically until it succeeds, superadmins are emailed when it keeps failing (like `audio-deletion-stuck`), the person is told their deletion is in progress, and tests cover a storage failure and the retry.

### 119. Delete song takedown records automatically 12 months after the case closes
- **Area:** Music rights, Privacy · **Type:** Feature · **Priority:** P1 · **Size:** S–M · **Deadline:** live on prod by **1 November 2027**
- **Why:** the privacy policy (1 January 2027) promises it: "if we take a song down, we keep a record of the case for 12 months after it is closed, even if the account is deleted." Today nothing deletes `trackTakedowns`, and there is no "case closed" date.
- **Decide first:** when a case counts as closed (the song restored, the song or profile deleted, or a set time after the last hide with no appeal), and whether the song's `hiddenReason` goes at the same time. Covers Part 2's song reports too (BACKLOG 101 Q4).
- **Record the closing date soon** (Tim, 1 January 2027): start saving when a case closes well before the deletion job is built. Without that date we can't work out the 12 months later, and cases closed before it exists would have to be dated by guesswork.
- **Done when:** each case gets a closed date, a daily job deletes records 12 months after it, and tests cover open, closed and restored cases. The first records on prod date from 24 December 2026.

### 120. Remove the old Donorbox code
- **Area:** Payments, Admin · **Type:** Cleanup · **Priority:** P3 · **Size:** S
- **What:** no page or button users see leads to Donorbox (checked 1 January 2027). Left over: `createSubscription` in `app/circles/[handle]/settings/subscription/actions.ts` (nothing calls it; it would send the email to donorbox.org), the superadmin button "Sync All Donorbox Subscriptions" in Admin → Operations with `syncAllDonorboxSubscriptions` and the Donorbox status fetch in `components/modules/admin/actions.ts`, and the webhook `app/api/donorbox/route.ts`.
- **Check first:** whether any user still has `subscription.provider: "donorbox"` (a database question for Tim), and the `DONORBOX_*` env lines to remove afterwards.
- **Done when:** the code is gone, the subscription page still works, and the tests pass.


### 121. Landing page: "What makes Peerify different" cards match what the site does
- **Area:** Landing page · **Type:** Copy · **Priority:** P1 · **Size:** XS
- **What:** new text for the six cards, in a new order: map, pledge, Crew, host, support artists, Player. Drawings unchanged. "Join the tour team" became "Join the Crew", "Buy music directly" became "Support artists directly" (label "Planned for 2027"), and the Player keeps "Coming soon". Step by step, step 02: "When enough of you pledge, a show can start to take shape." replaces "When it tips, a tour team forms and the show moves from possibility to real life."
- **Checked in the code first (1 January 2027):** the old pledge card said "Start or join a tour pledge", which doesn't match the site: each fan pledges to one artist, and only the artist's managers see pledges. Tim chose the new wording. The old map card claimed a touring status filter and pledges building in real time; neither exists. The map search matches profiles by city, genre is a filter, and an artist's pin panel has their songs.
- **Status:** `release/landing-cards` from `main` (`93c26809`), one commit `705f2c5b`, merged into staging (`9476905f`). Both pushed after Tim's go. ✓ Shipped to prod 1 January 2027 (`bbe6bc33`, with item 122's round 2; `main` fast-forwarded from `93c26809`). `peerify-landing-cards.test.tsx` checks the text, order, labels, drawings and curly apostrophes. Report `landing-cards.tar.gz`.

### 122. Landing page and /hosts: texts that are out of date
- **Area:** Landing page, Hosts · **Type:** Copy · **Priority:** P2 · **Size:** XS
- **What:** the list from the landing cards check (1 January 2027), each item with the current text, what's true today and a suggested wording, is in `landing-cards.tar.gz` (REPORT.md, items L1–L11 and H1–H4).
- **Done (round 2, `bbe6bc33` on `release/landing-cards`, merged into staging; Tim's wording; ✓ shipped to prod 1 January 2027 as `bbe6bc33`):**
  - For Artists: "Keep at least 90% when sales open, planned for 2027", "See where fans want you to play", "Build a Crew and message them directly" (three bullets instead of four; checked first that an artist can message the whole Crew: "Message the Crew", `broadcastToCrewAction`).
  - Step by step: step 01 without "touring status"; step 02 "Pledge what you’d pay to see them in your city. When enough of you pledge, a show can start to take shape."
  - The "Coming soon: The Peerify Player" block under the steps is removed (card 6 covers it). Its CSS rules (`.playerBlock`, `.playerCircle`) are still in `peerify-landing-page.css`, unused.
  - Trust: "Non-profit" (run by the Social Systems Lab, owned by the non-profit Social Systems Foundation) and "Open by design" (without "No lock-in"; it comes back with item 124).
  - /hosts: the home-host sentence (public meeting spot, the address only for confirmed guests, the event page shows who is hosting), step 2 ("We introduce you to artists who want to play near you.") and step 5 (guests review the artists and can send the host private feedback).
- **Left as they are (Tim):** L1 (the idea, "buy the music"), L7 (step 04, "buy the record"), L11 ("Human music only") and H4 (/hosts step 1).
- **Still to fix before it's turned on:** the hidden venue role card (`SHOW_VENUE_SIGNUP = false`) says "Private events with guest vetting" and "10% on tickets, invoiced after the event". Neither is true today: nothing is sold on Peerify, and hosts can confirm guests but not decline them (item 115).
- **Found elsewhere in the site (search of 1 January 2027, not changed):**
  - **Sign-up, "How offers work"** (`onboarding/pilot/frames/fan/offers-explainer-step.tsx`) and **spaces** (the "Add a space" chooser, `lib/spaces/space-labels.ts`, and Settings → Spaces): **fixed on staging (1 January 2027), goes out with the next release.** Tim's wording:
    - Point 1: "If you choose to show your offers on the map, they appear anonymously. People you connect with, or ask to connect with, can see your offers on your profile. Artists can see them when you join their Crew." (Checked first: the old "can't be connected to you" wasn't true. A personal profile's About page shows an Offers card to everyone who sees the full profile: accepted connections, people the owner has asked to connect with, and superadmins; the artist's admins and moderators see Crew members' offers by name on the Crew Dashboard. Other Crew members see only counts per type, and strangers see the limited profile without offers.) To be shortened once item 125 is live.
    - Point 2: "If you join an artist’s Crew, they can see your offers and message you to ask for help." (replaces the "automatic invite", which nothing does).
    - "Add a space", Private: "A living room, garden, garage or shared co-op space. The space never shows your name or address. An event you host there shows who is hosting and the location you enter."
    - Settings → Spaces: "Pop-up and home spaces you could host shows in. Spaces you add to the map show as a pin near your place, or at a pop-up’s address if you choose. A space never shows your name, but an event you host shows who is hosting."
    - `src/lib/spaces/offers-and-spaces-texts.test.ts` checks all four.
  - **Event form:** the hidden-address options ("Reveal address after acceptance", city or area only) are switched off (`SHOW_EVENT_PRIVACY_SECTION = false`, refused by the server for new events); only events that already had them show "Location revealed after acceptance". Not offered to anyone new.
  - **Emails:** most are Postmark templates (`password-reset`, `email-verification`, `notification-reminder`, `user-verification-request`, `contact-form`, `new-member-welcome`); their text is in Postmark, not in the repo, so it wasn't checked. The emails written in the repo (password changed, song takedown, reports, verification) promise none of these things.
  - **"tour team"** no longer appears anywhere users see. The FAQ's ticket and sales answers already say "planned for 2027".
- **Done when:** the offers and spaces texts are on prod, the venue card is fixed before it's turned on, and the Postmark templates are checked.

### 123. Show how pledges are building, and "Pledges close to you"
- **Area:** Pledges, Discover, Map · **Type:** Feature · **Priority:** P2 · **Size:** M for step 1, M for step 2
- **Problem:** fans can't see that anyone else has pledged, so they don't know whether their town is close to a show. Only the artist's managers see pledges today (the Pledge Dashboard, "Private to profile managers").
- **Step 1, a count on the artist's profile:** "7 people in Cape Town have pledged", with the Pledge button next to it and a Share link, so people can invite friends.
- **Step 2, "Pledges close to you":** a list, for example on Discover or Home, of artists with pledges building near the user's city, with the closest to a show first. The aim is that one more pledge might tip the scale.
- **Privacy:**
  - Show only a number and a city. Never names, pictures or amounts.
  - Show nothing below a minimum number, so nobody can work out who pledged. Suggested: 3, the number that already highlights a city for the artist (`MOMENTUM_THRESHOLD` in `pledge-dashboard-client.tsx`). Below that, show "Be one of the first to pledge in Cape Town".
  - "Close to you" uses the city the user has saved, never their stored point.
  - Check what fans are told when they pledge today, and change that text and the privacy policy before the count goes live if they say pledges are private.
- **What fans are told today (checked 1 January 2027):** nothing says pledges are private. The dialog says "A pledge is not a ticket purchase. It helps signal local demand and support.", and the confirmation says "Thanks — your pledge has been added to this artist's support map." (that "map" is the artist-only dashboard). The privacy policy doesn't mention pledges at all; its "Who can see what" should get a line before this goes live (the artist's managers see your name, city, amount, help offered and note; everyone sees only the count per city).
- **Worth knowing before building:**
  - A pledge stores the fan's place only as the text they picked (`fanLocation`, e.g. "Cape Town, Western Cape, South Africa"), not a city field or a point. The dashboard groups by a label taken from that text (`getCityAreaLabel`). A public count per city needs one agreed way to get the city, or a city field saved with new pledges.
  - Pledges from deleted accounts are already left out of the dashboard's Momentum count; the public count should do the same.
  - The count must be worked out on the server and send only city and number, so no names or amounts reach the browser.
- **To decide:**
  - What "close to a show" means. Ideas: a number the artist sets, or the artist's fee and travel compared with the pledged total.
  - Whether nearby towns count together.
  - Whether the artist can switch the count off. Related: item 41 (switch Pledges off); an "Enable Pledges" switch already exists in About settings (`pledgesEnabled`), so item 41 may already be done.
- **Done when:** a fan can see on a profile how many people in their city have pledged, can find artists with pledges building nearby, and can't work out who pledged.


### 124. Let people export their data, songs and follower list
- **Area:** Accounts, Privacy, Music · **Type:** Feature · **Priority:** P2 · **Size:** M
- **Problem:** there is no way to take your data with you: only to delete the account. So the landing page can't say "No lock-in" or "You own your audience" (removed from "Open by design" on 1 January 2027, item 122). GDPR's right to data portability (Art. 20) points the same way.
- **Proposal:** a "Download my data" button in settings that builds a file with the person's profile, posts, events, pledges, offers and messages they sent; for artists also their songs (the original files) and their follower list.
- **Decide first:** what the follower list may contain. Followers haven't agreed to share their email with the artist, so probably names and handles only, or only followers who opt in.
- **Done when:** a person can download their data and an artist their songs and follower list, tests cover who can download what, and "No lock-in" can go back on the landing page.


### 125. Hide a sender's offers from the recipient of a pending connection request
- **Area:** Profiles, Offers, Privacy · **Type:** Fix · **Priority:** P2 · **Size:** S
- **Problem:** while a connection request is pending, the person who received it sees the sender's full profile (Tim, 24 November 2026), and that includes the Offers card on the About page. So someone you've only asked to connect with can see your offers, and match them to your anonymous offer pins on the map.
- **Proposal:** the recipient of a pending request still sees the sender's full profile, but not their offers. Offers show once the request is accepted.
- **Where:** `canViewFullPersonalProfile` (`lib/data/personal-profile-access.ts`) lets the recipient in through the `pending_received` edge; `app/circles/[handle]/home/page.tsx` then calls `toPublicCircle` with `includeTourTeamOfferings: true` for everyone who gets the page. Leave offers out when the viewer qualifies only through the pending request (not the owner, not an accepted connection, not a superadmin). Check the other places that read the full profile for the same viewer (the profile's tabs, the preview panel, which already shows offers only to the owner and the circle's admins).
- **Then:** shorten point 1 of the sign-up "How offers work" step (`offers-explainer-step.tsx`, item 122) to match, e.g. "People you connect with can see your offers on your profile." Tim words it.
- **Done when:** the recipient of a pending request sees the sender's profile without offers, offers appear once the request is accepted, tests cover pending, accepted, declined and the owner, and point 1 is updated.

---

## Music and listening

### 72. More songs, albums and featured songs
- **Area:** Music, Profiles · **Type:** Feature · **Priority:** P1 · **Size:** M
- **Problem:** Artists can upload only 3 songs.
- **Proposal:**
  - Raise the limit (for example to 20).
  - An optional album name per song, as a text field. Songs are grouped by album.
  - The artist ticks up to three Featured songs and one Main song. The rest show under "More songs".
  - Existing artists keep their current songs as Featured, with the first as Main.
- **Done when:** An artist can upload more than 3 songs, group them by album, and choose the Featured and Main songs, and existing profiles look the same as before.
- **Status:** ✓ Shipped (prod at `6116cfef`, December 2026), after Tim's staging checks. Tim's decisions (14 December): limit 12; compact lists keep the Featured songs (up to 3), the Discover play button plays Main; About page "More songs" as compact rows grouped by album, all visible; songs with no album last under "Other songs"; newest album first, upload order inside (no track numbers or reordering yet); Edit = title and album; no automatic fill when a Featured song is deleted; no song length limit; onboarding keeps the "up to three" nudge with a hard cap of 12; editing buttons for admins only; item 82 not included. No data migration: artists who never chose have their 3 oldest songs as Featured.
- **Staging check, 14 December:** steps 1–10 pass. Follow-ups the same day, all on staging:
  - **Upload size:** a 13 MB upload crashed the Music page. Next.js cut request bodies off at 10 MB in the middleware; now 50 MB there (songs stay at 20 MB). The form checks size and type when a file is chosen, and a failed upload shows a message.
  - **Missing audio:** songs with no audio file say "not available" everywhere, in the Playlist's words. Tim's question about a warning in "Choose featured songs" when Main has no audio: Claude recommended no (open).
  - **Ovation counts that differed between phone and laptop:** no bug found. The count is the same for every viewer; the laptop's page was not a fresh one from staging at that moment.
  - **Layout (Tim's change, replacing the About page "More songs" decision above):** the About page shows only the Featured card, plus "All songs (N) →" to the Music tab when there are more songs. The Music tab uses compact rows for every song (play, title, duration, comments, clap, star; the ovation count and a ⋯ menu with Edit and Delete for admins).

### 73. Playlist module on the fan's page
- **Area:** Music, Profiles · **Type:** Feature · **Priority:** P1 · **Size:** S–M
- **Proposal:**
  - The module switches on when a fan favourites their first song.
  - It lists the fan's favourited songs, each with its own play button. No play-all and no autoplay.
  - Uses the existing Favorites and the signed player.
  - The name "Playlist" is kept on purpose, for the later paid-member playlists (item 62).
- **Done when:** A fan who favourites a song gets a Playlist module on their page, and each song in it plays on its own.
- **Status:** ✓ Shipped 11 December 2026, with its fixes (see Recently shipped).

### 74. Now listening: a current favourite song
- **Area:** Music, Profiles · **Type:** Feature · **Priority:** P1 (built with the Playlist module, item 73) · **Size:** S–M
- **Proposal:**
  - Each user has one current favourite song, with an optional "why" (about 140 characters). Peerify songs only.
  - A pick lasts two weeks unless picked again. A reminder near the end, which the user can switch off.
  - One tap to pick, from the player or the Playlist module.
  - Shown fairly high up on the person's About page.
  - Visible only to the person's connections and to members of crews they belong to. Not to strangers, and not to logged-out visitors.
  - Artists see a private count of current picks per song.
  - "Why" texts can be reported, reusing the review flagging (item 21).
- **To decide before the build:** whether artists see the "why" texts.
- **Done when:** A user can pick a current song with an optional "why", the pick shows on their About page only to the right viewers and expires after two weeks, and the artist sees the pick count.

### 75. Peerify Billboard
- **Area:** Music, Discovery · **Type:** Feature · **Priority:** P3 (2027) · **Size:** M
- **Proposal:**
  - A page of what people are listening to now, built from Now listening picks (item 74): the most-picked songs of the past two weeks, and recent picks with their "why".
  - It stands in for a sales chart until there are proper sales.
  - Picks are shown without the picker's name unless they choose otherwise.
  - Later idea: picks on the map, without the person who picked them.
- **When:** Wait until there are roughly 50+ active picks.
- **Done when:** The Billboard page shows the most-picked songs and recent picks, and no picker is named without their consent.

### 76. Audio fade between songs
- **Area:** Music, Player · **Type:** Feature · **Priority:** P2 · **Size:** S–M
- **Plan:** `docs/AUDIO_FADE_PLAN.md`, with Tim's decisions (11 December 2026).
- **Status: ✓ Shipped (prod at `1bdec9b2`, 22 December 2026).** Old song fades out over 1.5 s, then the new one fades in over 0.5 s (strict order), through one shared Web Audio graph, with an instant-change fallback. **iPhone test passed (Tim, 22 December 2026):** lock screen and silent switch fine, so decision 3 is settled: the fade stays on for iPhones (`SONG_FADES_ON_IOS = true`).
- **When:** After item 72.
- **Done when:** As described in the plan.

### 81. Review two unused audio files in The Marsmallow Valentines' folder
- **Area:** Music, Storage · **Type:** Chore · **Priority:** P3 · **Size:** S
- **Background:** Two audio files in the band's folder are used by no song. They date from the 1 November move.
- **Proposal:** Tim reviews them (listen, compare with the band's songs) before anything is deleted.
- **Done when:** Each file is either kept (and linked to a song) or deleted on purpose.

### 82. Compact song lists: play links expire after an hour
- **Area:** Music, Player · **Type:** Bug · **Priority:** P3 · **Size:** S
- **Problem:** Compact song lists (Discover, map popups) hold signed play links that expire after an hour, so a page left open stops playing.
- **Proposal:** Fetch a fresh play link when play is pressed, as the Playlist does.
- **Done when:** A song in a compact list plays after the page has been open for more than an hour.
- **Status:** ✓ Shipped (prod at `accb0fb4`): the Music tab, the About page, Discover (card and play button) and the map popup fetch a fresh link on Play (`getSongStreamUrlAction`, `useFreshSongPlay`).

### 84. Seek bar for the playing song in compact song lists
- **Area:** Music, Player · **Type:** UX · **Priority:** P3 · **Size:** S
- **Problem:** Compact song rows can't skip within a song. Since 14 December 2026 they are used everywhere a song plays on a profile: the Music tab, the About page and Discover.
- **Proposal:** Consider a seek bar on the song that's playing, as the Playlist has.
- **Done when:** Decided, and if yes: the playing song in a compact list can be skipped forward and back.
- **Status: ✓ Shipped (prod at `1bdec9b2`, 22 December 2026).** `SongSeekBar` (`song-seek-bar.tsx`) under the playing song in `TrackRow` (Music tab, About page) and `TrackPreviewRow` (Discover's expanded card, map popup), like the Playlist's: shown once the song starts, kept while paused part-way, gone when it ends.

### 85. Share a song
- **Area:** Music, Sharing · **Type:** Feature · **Priority:** P1 · **Size:** S–M
- **Proposal:** A simple way for anyone to share one song: a link that opens the artist's Music tab at that song, with a proper link preview.
- **Built (15 December 2026):**
  - A ⋯ menu on every song row (Music tab, About page, Discover's expanded card, the map popup, the Playlist). "Share song" is first; the artist's admins keep Edit and Delete under it on the Music tab.
  - The link: `https://peerify.one/circles/<handle>/music?track=<song id>`, nothing about who shared it. It scrolls to the song and highlights it until the visitor first taps, clicks or scrolls; comments open only with a `comment=` too. Works signed out.
  - Phones and tablets: the system share menu with "<song> · <artist>" and the link. Laptops and desktops always copy the link ("Link copied"), even where the browser has a share menu. Closing the share menu shows nothing.
  - Link previews (WhatsApp, Messages, social): "<song> · <artist>", "Listen on Peerify" and the artist's profile picture. Nothing else; drafts, made-up ids and other artists' songs get the page's usual preview.
  - Only for published artist profiles whose Music tab is open to everyone. Never on drafts.
- **Done when:** A fan can share a song from any song row, and the link opens that song and previews well in messaging apps.
- **Artist profile links too (built 19 December 2026; prod at `1bdec9b2`, 22 December 2026):** a link to a published artist profile (`/circles/<handle>`, `/home` and every other tab) used to unfurl with the name and the whole bio but no picture. It now previews like a shared song: the artist's name, profile picture (its own or the default for its type; never an SVG) and "Listen on Peerify" (`getArtistProfilePreview`, `lib/peerify/profile-preview.ts`, in the circle layout's `generateMetadata`). The page's own description for search engines stays the bio. Drafts (site name only), personal profiles (name only), venues and other circles unchanged.
- **Status:** ✓ Shipped (prod at `d12a3602`, 15 December 2026), after Tim's staging check (iPhone share sheet, WhatsApp preview, the link landing on the song); his tweaks (highlight until the first tap or scroll, share menu on touch devices only) went out in the same release; the artist profile previews shipped at `1bdec9b2`.

### 101. Music rights: superadmin takedown, Report song, rights agreement, new upload wording (planned 24 December 2026)
- **Area:** Music, Admin, Reports, Onboarding, Legal · **Type:** Feature · **Priority:** P1 · **Size:** L overall (1: L, 2: L, 4: S, 3: M) · **When:** after the holiday freeze (January 2027).
- **Problem:** Nobody but the artist's own admins can take one song down: superadmins have no bypass, and the only admin tool deletes the whole profile. Nobody can report a song. The upload tick ("I own or control the rights … and/or have permission") is vague about covers and samples, and artists never agree to rights rules for the profile as a whole.
- **Plan:** `REPORT.md` in `~/cc-reports/outbox/20261224-music-rights-plan.tar.gz` (files, leak tests, terms changes).
- **Release order (Tim, 24 December 2026):** first Parts 1 and 4, then Parts 2 and 3.
- **Part 1, superadmin takedown** (changes from Tim, 24 December 2026):
  - A superadmin hides a song with two texts: a **reason the artist sees** and an optional **private note** for superadmins only. The form warns not to name the reporter in the reason.
  - "Hide song" in the song's ⋯ menu wherever that menu shows, for superadmins (no role in the circle needed). Admin gets a simple **Hidden songs** list: artist, reason, note, date, log, Restore. No search tab.
  - The artist's admins get a bell notification and an email on hide and on restore. The hide email has the song title, the reason, that a person made the decision, and how to object: write to hello@peerify.net within 7 days.
  - The artist can't delete, edit or restore a hidden song (they can ask Tim).
  - A hidden song can't be played or found anywhere (Music tab, About, Discover, map popup, Playlist, share links and previews, direct audio links). The audio route looks the song up, so links already handed out stop.
  - Deleting a profile or account still deletes its hidden songs and their files, and any rows the emergency script held aside (`tracksTakenDown`).
  - Every hide and restore is logged (who, when, reason, note).
- **Part 4, new upload wording**, new `rightsAttestationVersion` (old songs unchanged): "I made this music, or I have permission from everyone who owns the rights to it." Help text: "Covers and samples need written permission, unless the original is out of copyright." Link: "What can I upload?" → new public page `/music-rights` (Tim supplies the text). Built 24 December 2026: `rightsAttestationVersion` `2026-12-24`, the link opens `/music-rights#what-you-can-upload` in a new tab, and `/music-rights` is linked from the site footers and under `/terms` and `/privacy`.
- **Part 2, Report song** in the ⋯ menu under "Share song", signed out too. Reasons: uses someone's music without permission (name, email, explanation, optional link, "accurate and complete" tick); pretends to be another artist; AI-generated; offensive; something else. Reuses `reports` (`targetType: "track"`) and Admin → Reports. Never hides a song by itself. Spam protection: Altcha, honeypot, rate limits. Email to Tim and a confirmation to the reporter (two new Postmark templates). Reporter details for superadmins only.
- **Part 3, rights agreement for artist profiles** (not fans): a short summary, a link to `/music-rights` and a required tick, at signup's artist phase and in Create artist identity. Existing artists get it the next time they open their Music tab; their songs stay up. Uploads are refused without it. Stored in `rightsAgreements` (who, which profile, when, text version). Ticks on unclaimed team-built accounts, or ticks by a superadmin, don't count, so handed-over profiles get the step too.
- **Tim's answers (24 December 2026):**
  - **Q1** The artist is told by bell **and** email (hide and restore).
  - **Q2** The artist can't delete a hidden song; they can ask Tim.
  - **Q3** Team uploads before handover stay allowed (option a), but only with the artist's **written OK first**. A team upload must not be stored as the artist's own rights tick: record that the team uploaded it and the date of the artist's OK. When the owner takes over, their profile agreement (Part 3) also covers the songs already uploaded.
  - **Q4** Keep reports and takedown logs for **12 months after the case closes**, then delete them automatically. Pending legal advice. (Not built yet: Part 1 keeps takedown logs, also when the artist's account is deleted; the automatic deletion comes with Part 2.)
  - **Q5** Signed-out reporters must give an email, except for "offensive", where it's optional.
  - **Q6** One agreement per profile, recording who agreed.
  - **Q7** Tim supplies the `/music-rights` page text.
- **Emergency script (before Part 1 shipped):** `circles/scripts/takedown-song.mongosh.js` (dry run, `APPLY=1`, `MODE=restore`). Tim tested it on staging (hide and restore); it was never used on prod, so prod needs no migration. It moves the song's row into `tracksTakenDown` and logs it; nothing is deleted. Its `TAKEDOWN_REASON` is a private note. If it's used, the release runs `scripts/migrate-emergency-takedowns.mongosh.js`, which turns each held song into a hidden one: `TAKEDOWN_REASON` into the private note, and an artist-facing reason written then.
- **Also needed:** terms §3/§4 updates (announced before they take effect, §9), privacy policy lines on reporter data and rights agreements. A draft of §3/§4 is `TERMS-DRAFT.md` in `~/cc-reports/outbox/20261224-music-rights-page.tar.gz` (not committed: it needs a lawyer and advance notice).
- **Promises on `/music-rights` that aren't fully true yet** (checked 24 December 2026; details in that report):
  - "Copies in our backups are deleted within 30 days": **the old Hetzner box has been wiped and is no longer in use (Tim, 25 December 2026).** Nightly backups keep 29 days only while the backup job runs: if it stops, nothing is pruned. The failure email reaches Tim: prod's alert addresses were set in November (`ALERT_TO` hello@peerify.net).
  - A song's files were deleted best-effort: if storage refused, the song was gone from Peerify but its audio stayed in storage, and so in every new backup. **Fixed on `staging`** (`2d6ca52c`, `16580ec0`, `bfed8692`): files are recorded before the song goes and retried hourly until gone (`audioDeletions`, `/api/cron/audio-cleanup`). Superadmins get an email after 3 days of failures. For one song, a profile and an account.
    - **Staging (Tim, 25 December 2026): deployed and tested.** Normal deletions work. `count-unused-audio`: 44 files, 0 unused, 24 songs, 2 with a missing file (staging only). Storage-off test passed: the song disappeared at once, and the retry gave removed 2, left 0. The `audio-cleanup` timer is on in staging.
    - **Not on prod yet; planned for January.** The prod release, in this order:
      1. the Postmark template `audio-deletion-stuck` on the prod server;
      2. backup, then the release;
      3. the updated `peerify-cron` script installed (`scripts/cron/INSTALL.md`, last section);
      4. a dry run with `PEERIFY_APP_PORT=3000`;
      5. the timer `peerify-cron@audio-cleanup.timer` enabled;
      6. `scripts/count-unused-audio.ts` with `EXPECT_DB=circles` (read-only);
      7. ~~set "Last updated" in the privacy policy~~ done: the policy went to prod on its own in `93c26809` (1 January 2027), so this release doesn't touch it.
  - After a restore from backup, songs deleted since that backup come back: `RESTORE-RUNBOOK.md` section 8 says how to find them (`[SONG DELETED]` log lines) and delete them again.
- **Done when:** a superadmin can hide and restore any song; a hidden song can't be played or found anywhere (leak tests pass); anyone can report a song and Tim gets the email; every artist profile has a recorded rights agreement before its next upload.
- **Status:** Part 1 **on prod** at `a4f087d7` (24 December 2026), after Tim's staging and prod checks. Both Postmark templates exist on prod. Two follow-up fixes on `staging` (24 December, not deployed): a hidden song leaves every list on the page at once (Discover's open card, the map popup, About, the Playlist), and songs that work no longer show "not available" while a slow page loads. Tim's staging checks of those two passed (24 December). **On prod at `9086b4b8` (25 December 2026), with Part 4** (the new upload wording and the public page `/music-rights`); prod checks passed. **Leftover audio fix:** tested on staging (25 December), prod release planned for January (steps above). Parts 2 and 3 not started.

---

## Payments and memberships

### 47. Payments integration (PayPal first)
- **Area:** Payments · **Type:** Feature · **Priority:** P2 · **Size:** L
- **Model:** Fans pay artists or organisers directly. Peerify records each payment to unlock downloads and tickets, then invoices its 10% commission afterwards (music, tickets, fan clubs; tips are commission-free). Trial prices in EUR.
- **Includes:**
  - **Artist membership:** €2.50/month, €6/quarter or €20/year, counted in full as commission credit. Unused credit lapses 12 months after membership ends. Perks: priority visibility in search and a tip jar. Crew stays free for all artists for now; later it becomes a paid perk for new artists only, and existing artists keep it.
  - **Fan membership:** €5/month with priority tickets, no ads and full playlists (item 62). Routing part of it to artists as tips, with Peerify handling payouts, is to be explored later.
  - **Fan clubs:** monthly or yearly, price set by the artist (suggested €5).
  - **Tip jar:** for paying artist members.
  - **On-platform ticketing:** including refund and relisting rules for home shows. The 6 Dec show showed that simple ticket purchase before the event matters, because no-shows hurt artists' income.
  - **Commission ledger and invoicing.**
- **Status:** A developer brief is to be written before any build.

### 48. Later money features
- **Priority:** P3
  - Ads for non-members only.
  - Business pins for music-aligned local businesses (€10/month).
  - Unlocking Independent circles for paying members.

---

## Platform

### 49. Thumbnail sizes and image formats
- **Area:** Performance · **Type:** Improvement · **Priority:** P2 (P1 if the mobile check shows slow pages) · **Size:** M
- **Problem:** Full-size images are loaded where thumbnails would do (heroes, avatars, event images, offer photos), which makes pages slow, especially on mobile.
- **Proposal:** Generate a few standard sizes on upload, in WebP or AVIF with a fallback, and use them across cards, lists, avatars and the map. Keep stripping image metadata on every derived image.
- **Done when:** Lists and cards load thumbnails, not originals, and page weight drops noticeably.

### 50. Branding leftovers
- **Area:** Branding · **Type:** Chore · **Priority:** P3 · **Size:** S each
  - An Open Graph image for social sharing.
  - An SVG version of the logo mark.
  - Branded email templates.
  - Landing page stats wired to real database counts, if still hardcoded.

### 80. Replace the remaining Kamooni-era illustrations
- **Area:** Branding · **Type:** Chore · **Priority:** P3 · **Size:** S
- **Problem:** Some empty states still use Kamooni-era pictures, such as `empty-feed.png` on the Following tab.
- **Proposal:** Use Peerify line drawings, like the one now on "No Messages Yet". Tim may draw his own empty-state illustrations.
- **Done when:** No Kamooni-era illustrations are left in the app.

### 86. Custom Announcements icon
- **Area:** Branding, Messages · **Type:** Chore · **Priority:** P3 · **Size:** S
- **Problem:** The Peerify Announcements conversation shows a placeholder megaphone (an orange circle with a stock icon) in the Messages list and the side panel.
- **Proposal:** Replace it with a custom icon in the style of the Welcome to Peerify logo. Tim may draw it.
- **Done when:** Peerify Announcements shows the custom icon in the Messages list and the side panel.

### 87. Catch failed sends across the app
- **Area:** Platform, Reliability · **Type:** Bug · **Priority:** P2 · **Size:** M
- **Problem:** About 110 of 133 background sends (`startTransition(async …)` calling a server action, in 72 files) don't catch a failed send. Offline, or when the server can't be reached, any of them crashes the page. Since 15 December the app-wide error page shows instead of a white page, but the person still loses where they were.
- **Proposal:** Go through them, starting with the ones that send something typed or uploaded (comments, messages, forms), and show a message instead; small actions (like, follow) quietly undo. A shared helper and a check like the Noticeboard's (`post-send-offline.test.tsx`) keep new ones guarded.
- **Done when:** No background send can crash a page; a failed one says so or undoes itself.

### 88. Follower count out of date
- **Area:** Circles, Followers · **Type:** Bug · **Priority:** P2 · **Size:** S
- **Problem:** tim-solo's header said "6 Followers" on staging while the list showed 4. The header reads a stored counter (`circles.members`); the list counts the real memberships. On staging the counter was 2 too high; it's the only one of 43 circles that's off, and there are no deleted-account or duplicate memberships. The two missing follows were probably lost before July 2026's fix (deleted accounts didn't lower the counter); the data can't say which. Prod can show the same mismatch.
- **Proposal:** See `20261215-offline-fix.tar.gz`: a one-off recount (staging, then prod, with Tim's OK), follow and unfollow setting the counter from the real rows instead of adding and subtracting, and a unique index on memberships.
- **Done when:** The header count matches the list on every circle, and stays that way.
- **Status:** ✓ Shipped (prod at `4a8d17f0`; pushed to staging 16 December, `accb0fb4..eb7be5ca`; `20261215-follower-count.tar.gz`): follow/unfollow sync, the unique rule, and `scripts/repair-follower-counts.mongosh.js`. Tim ran the repair on staging on 16 December (fixed 1; tim-solo 4 of 4). Prod dry run by Tim when `4a8d17f0` was released: 135 circles, 0 off, nothing to apply. Done.

### 89. Noticeboard shows only the 20 newest posts: add Load more
- **Area:** Noticeboard · **Type:** Feature · **Priority:** P2 · **Size:** S–M
- **Problem:** A profile's Noticeboard asks the server for 20 posts (`getPostsAction(…, 20, 0, sort)` in `feeds.tsx`) and has no way to see more. A band with more than 20 posts loses the older ones from view; only a direct link reaches them.
- **Proposal:** A "Load more" button under the grid that fetches the next 20 (skip = posts shown) in the same order and adds them, hidden when fewer than 20 come back. Infinite scroll can come later if wanted.
- **Done when:** Every post on a Noticeboard can be reached by scrolling and tapping Load more, in the same order, with no repeats.

### 90. Pinned posts aren't kept at the top of the Noticeboard
- **Area:** Noticeboard · **Type:** Bug · **Priority:** P2 · **Size:** S
- **Problem:** Admins can pin a post (⋯ → Pin), but the Noticeboard's order ignores `pinned`: a pinned post sits wherever its date (or latest comment) puts it, and drops out of the 20 newest like any other.
- **Proposal:** Fetch pinned posts first, then the rest in the usual "New" order, so pinned posts stay at the top whatever their age (and aren't repeated by Load more, item 89). Mark them with a small pin.
- **Done when:** A pinned post is always first on its Noticeboard, phone and laptop, until it is unpinned.

### 91. Selectable Noticeboard order later, e.g. Latest activity
- **Area:** Noticeboard · **Type:** Feature · **Priority:** P3 · **Size:** S–M
- **Problem:** Since 16 December 2026 the Noticeboard has no sort tabs and is strictly newest by date posted. Some bands may later want a post with fresh comments to come back up.
- **Proposal:** One simple choice, not the old five tabs: "Newest" (default) or "Latest activity" (by latest comment; the posts query would need to load and sort by `lastActivityAt`, which it doesn't today). Possibly a setting per Noticeboard rather than per viewer. Bring back `SHOW_NOTICEBOARD_SORT_TABS` only if the old tabs are wanted.
- **Done when:** A viewer (or the band) can pick "Latest activity" and the Noticeboard orders by latest comment, with "Newest" still the default.

### 92. Band posts refused on their own page ("Access denied … feed")
- **Area:** Noticeboard, Community, Crew · **Type:** Bug · **Priority:** P1 · **Size:** S
- **Problem:** Posts made while acting as a band show on the Noticeboard and in the laptop popup, but their own page (`/circles/<handle>/post/<id>`, what a phone tap and shared links open) says "Access denied", even to the band's admins. `canUserViewPost` accepts an author only if verified, a member or the viewer; band identities are none of these. The July 2026 fix (`b5b108d1`) added bands to the lists but not to this check. Same check: discussion pages, shared-post and link previews, and @mention bells in band posts and their comments (none sent). Not a leak: the lists show band posts on purpose, and only a verified admin can post as a band. Staging: 21 of 115 posts (Noticeboard 6, Community 10, Crew 5), 5 of them on tim-solo.
- **Proposal:** See `20261216-old-posts.tar.gz`: one shared author rule (verified, member, band, or the viewer) used by the lists and `canUserViewPost`, with tests.
- **Done when:** Every post shown on a Noticeboard, Community or Crew opens on its own page for the same viewers, and nothing else does.
- **Status:** Built 16 December 2026 after Tim's go-ahead (`20261216-band-author-fix.tar.gz`): `post-author-rule.ts`, one rule for both list queries and `canUserViewPost`; no data change. Pushed to `staging` (`243afa13..c93d3189`). 16 December (item 94): signed out, the list rule no longer carries a `createdBy` clause (it would have matched posts with no author field).

### 93. Access denied page says "feed" for unrelated refusals
- **Area:** Noticeboard, Posts · **Type:** UX · **Priority:** P3 · **Size:** S
- **Problem:** The post page sends every refusal to `/circles/<handle>/access-denied?…&module=feed`, so the page says "You don't have permission to view "feed" … Your current role in this circle does not include access to this module", even when the reason is the post's own audience (e.g. admins only) or its author. Found with item 92, where it pointed at the wrong cause.
- **Proposal:** `canUserViewPost` returns a reason (module, audience, author); the post page passes it on, and the Access denied page words it plainly ("This post is only for the band's admins", "This post isn't available"). Check the discussion page too.
- **Done when:** A refused post's message names the real reason, and a module message appears only when the module is the reason.

### 94. Signed out, a profile's Noticeboard never loads
- **Area:** Noticeboard, Community · **Type:** Bug · **Priority:** P1 · **Size:** S
- **Problem:** Found on staging 16 December 2026 (`c93d3189`): signed out, `/circles/<handle>/feed` stays on "Feed loading…". `getFeedByHandleAction` returned nothing to anyone signed out (since March 2025, `be843c75`), so the page never got its feed; the server logs show no error because nothing fails. Not caused by this week's commits. The posts action (`getPostsAction`) already let visitors in by the feed's access rule. Community had the same wait ("Community loading…"). Crew wasn't affected (signed-out visitors get the Join Crew page).
- **Fix:** The feed's own access rule decides for visitors too (Noticeboard and Community are open to "everyone" by default; Crew isn't). A refused or missing feed shows "Nothing to show here." instead of loading for ever.
- **Done when:** Signed out, a public Noticeboard and Community show their posts; one closed by its rules says "Nothing to show here."; Crew still shows the Join Crew page.
- **Status:** Pushed to `staging` 17 December 2026 (`c93d3189..ad72a965`).
- **Follow-up (Tim, 17 December 2026): Community needs sign-in.** Visitors see "Sign in to see the community" with a Sign in button that comes back to the Community; the server refuses them the Community feed, its posts and a Community post's own page, whatever a circle's rules say (`needsSignIn` on `features.community.view`, applied in `isAuthorized`, server and browser). Signed in, unchanged. The Noticeboard stays open to visitors. Built locally, not pushed yet.

### 69. Reporting and account pausing
- **Area:** Trust, Moderation · **Type:** Feature · **Priority:** P3 · **Size:** L
- **Background:** Item 21 ships a first reports collection and superadmin queue, for reviews only.
- **Proposal:** Extend reporting to posts, comments, users and circles. Pause an account automatically after 3 independent flags from verified accounts, or 1 superadmin flag. Pausing hides the account's content; it doesn't delete anything. The owner unpauses by proving control of the account (for example a login link to the account's email).
- **Done when:** To be defined: report reasons per content type, what counts as "independent", what a paused account can still do, and how a superadmin overrides a pause.

### 78. Name and identity claims
- **Area:** Trust, Moderation · **Type:** Feature · **Priority:** P3 · **Size:** M
- **Proposal:**
  - A "This profile is impersonating me" report.
  - A policy on names and impersonation in the terms.
- **Note:** Plan together with items 59 and 69.
- **Done when:** A person can report impersonation, and the terms say how such claims are handled.

---

## Developer housekeeping

### 51. Fix known test failures
- **Area:** Tests · **Type:** Chore · **Priority:** P3 · **Size:** S–M
- **Problem:** `participation-readiness.test.ts` fails on its own; `altcha.test.ts` fails now and then because of timing.
- **Done when:** The full test sweep passes reliably several times in a row.

### 52. Missing postType in multi-feed posts
- **Area:** Feeds · **Type:** Bug · **Priority:** P3 · **Size:** S
- **Problem:** `getPostsFromMultipleFeeds` returns posts without the `postType` field (the same issue was fixed in Community's own fetch path).
- **Done when:** All returned posts include `postType`.

### 53. Reusable "refresh the list after a preview updates" hook
- **Area:** Refactor · **Type:** Chore · **Priority:** P3 · **Size:** S
- **Background:** The same fix has been made three times (ContentPreview, MobileEventsPanel, EventsPanel).
- **Done when:** One shared hook replaces the three copies.

### 54. @mentions: where they work, and what's next
- **Area:** Posts, Comments, Chat · **Type:** Investigation done → Feature · **Priority:** P3 · **Size:** M
- **Findings (code check, 13 December 2026):**

  | Place | Type @ and pick someone? | Becomes a profile link? | Bell for the person? |
  |---|---|---|---|
  | Chat messages | Yes, from the people in that chat | Yes | No mention bell, only the usual new-message notice |
  | Noticeboard, Community and Crew posts | No, picker switched off for launch | Only hand-typed link code | Only hand-typed |
  | Comments on those posts | No, switched off for launch | Only hand-typed | Only hand-typed |
  | Song comments | Yes | Yes | Yes, opens the comment; only if they can see the song |
  | Comments under events (and tasks, goals, proposals) | Yes (older comment box) | Yes | Yes, if they can see the post |
  | Event descriptions | No | A hand-typed link is a plain link | No |

  - Outside chat you can only mention personal profiles you're linked to (followed, following, or a DM); the server refuses anyone else.
  - A stranger reading the mention sees only name, handle and picture (the limited profile).
  - **A public @mention reveals a connection:** since you can only mention people you're linked to, every "@Name" in a song or event comment tells readers those two people know each other. Consider this together with Contacts-only profiles (item 63).
  - **Deleted people:** their name stays in other people's posts and comments (the link leads to "not found"). Chat mentions now link by id (13 December 2026); older chat mentions still link by handle.
- **Checked on staging 16 December 2026:** typing @ in the Noticeboard post box shows no names, with any account. That's this switch-off (`post-form.tsx`: "Mentions intentionally disabled for launch"), not a new bug. Comments on posts are switched off the same way (`post-list.tsx`). Nothing built.
- **Next:** bring the picker back to posts and post comments, rebuilt on the working chat and song comment path. Decide whether public mentions need the person's consent. Show "Deleted account" for mentions of deleted people (as item 26 does for authors). Possibly a chat mention bell.
- **Done when:** Mentions work the same way in posts, post comments, song comments and chat, with the privacy decisions above made.

### 66. Admin dashboard messages never appear
- **Area:** Admin · **Type:** Bug · **Priority:** P3 · **Size:** S
- **Problem:** The admin dashboard and the system messages tab use a second toast library whose display isn't mounted anywhere, so their 38 messages never show.
- **Done when:** Those screens use the platform's main toasts, and their messages appear.

### 68. Leading "@" in search not ignored in the browser
- **Area:** Search · **Type:** Bug · **Priority:** P3 · **Size:** S
- **Problem:** Commit `60e829bf` should make "@handle" search like "handle", and its tests pass, but on staging typing "@" plus a handle didn't find the person.
- **Done when:** We know why the browser differs from the tests, and either it works or the change is removed. Keep "@" free for mentions (see item 54).

### 95. Use a separate secret for pin offsets instead of CIRCLES_JWT_SECRET
- **Area:** Map, Security · **Type:** Housekeeping · **Priority:** P3 · **Size:** S
- **Problem:** A venue's "Approximate" pin (since 17 December 2026, `getVenueApproximatePinOffset` in `lib/utils.ts`) takes its fixed direction and distance from a key derived from `CIRCLES_JWT_SECRET`, as do the Offers pin ids (`lib/offer-pin-id.ts`). So the login secret can't be changed without moving every Approximate pin once, and someone who saw a pin before and after could narrow down the spot.
- **Proposal:** A separate secret for pin offsets (for example `PEERIFY_PIN_OFFSET_SECRET`) in the staging and prod env files, set by Tim. Switch once, and as early as possible: the switch itself moves every Approximate pin once. Without the secret, no Approximate pin (as today without the JWT secret).
- **Done when:** The login secret can be changed without moving any map pin, and a test checks that pins depend on the new secret, not the login secret.
- **Note (18 December 2026):** item 96 retires the venue "Approximate" pin, so this then concerns only the Offers pin ids.

### 98. mongosh scripts: `{ projection: … }` as the second argument returns only the id
- **Area:** Scripts, Data checks · **Type:** Bug · **Priority:** P1 · **Size:** S · **When:** before any further prod check
- **Problem:** In mongosh, `find(query, x)` and `findOne(query, x)` take `x` as the projection itself (mongosh 2.8.3 sets `options.projection = x`). `{ projection: { … } }` therefore asks for a field called "projection", and each document comes back with only `_id`. The node driver's `{ projection }` habit doesn't carry over. `find-erasure-orphans.mongosh.js` already warns about this; the scripts below don't follow it. The fake mongosh used to test them treated the second argument as options, so the tests didn't catch it.
- **Affected (the second argument is wrapped):**
  - `check-profile-type.mongosh.js` (report 20261217-secret-lounge): every field of the-secret-lounge read as "unset", so it was reported as a plain circle. **Wrong: it is a working venue identity.** Its "other secret profiles … not a venue" line was wrong the same way.
  - `check-map-rules.mongosh.js` (report 20261217-host-contact-plan): R3 "venue identity FAIL" and R4 "map point FAIL" were wrong for the same reason.
  - **`scripts/count-personal-location-exposure.mongosh.js` (in the repo; the F28 breach record of 5 December):** it asks for `{ _id, did }` and gets no `did`, so each "path" test (`set.has(p.did)`) was always false. **The breach record's "0 on any of the six paths" is not supported by that run.** The 71 and 30 totals (from `countDocuments`) stand.
  - `count-bare-circles.mongosh.js` (report 20261217-secret-lounge-fix, not run): the field breakdown would read as all missing.
  - `count-tasks-in-review.mongosh.js` (crew-polish, not run): the type, age, circle and organiser splits would read as 0.
  - Harmless (asks only for `_id`): `backfill-offer-pin-offsets.mongosh.js`, `count-email-duplicates.mongosh.js`.
- **Proposal:**
  1. Fix `count-personal-location-exposure.mongosh.js` (pass the projection directly). Tim re-runs it read-only on prod, and the breach record is corrected with the new counts and a note on why the first count was wrong. If any path count is above 0, the IMY assessment is revisited.
  2. Fix the other affected scripts, or mark them as withdrawn.
  3. A test that scans every `*.mongosh.js` under `scripts/` and refuses `find(`/`findOne(` with a `{ projection:` second argument. The fake mongosh should treat the second argument as the projection, as mongosh does.
- **Done when:** no repo script wraps the projection, the scan test is in the suite, and the F28 breach record carries the corrected counts.
- **Status (18 December 2026; prod at `3ff5b8f1`):**
  - **Fixed:** `count-personal-location-exposure` (counts only now, no account ids, with a warning if any profile comes back without its did, and a line per category for profiles created before the fix went live), `backfill-offer-pin-offsets` and `count-email-duplicates`.
  - **In the repo now, fixed:** `check-profile-type` and `check-map-rules`.
  - **Tests:**
    - `scripts/mongosh-projection.test.ts` refuses the wrapped form in every `*.mongosh.js`, and checks that the installed mongosh still reads the second argument as the projection.
    - `lib/testing/fake-mongosh.ts` runs a script the way mongosh 2.8.3 reads it. The fixed scripts are tested with it, including that the old form gives exactly the prod misreads.
  - **Prod run done (Tim, 18 December 2026, 06:41Z):** 77 personal profiles.
    - A (ticked): 4, 3 on a path, 2 created before the fix.
    - B: 0.
    - C (not ticked): 27, 25 on a path, 25 before the fix.
    - Offers map: 0.
  - **Corrected draft:** in the report `20261218-f28-record`, with what users were told in each period. The record itself waits for Tim, and so does the IMY decision.
  - **Count for the period before the 2026-10-19 fixes reached prod:** `scripts/count-personal-location-before-oct19.mongosh.js` (read-only, counts only, tested in the fake mongosh). Waits for Tim's prod run.
    - The fixes: `57a82f66` (picker name search) and `b2473dd4` (paths 1–4), on main as `76d5a9c9` and `d21e4a83`.
    - Prod: between 2026-10-19 and 2026-11-02, most likely the ~10-23 cutover.
    - Before the fix, name search returned any personal profile's whole stored location to anyone signed in.
  - **Notification status:** the 9 and 21 October IMY supplements aren't in the repo. Nothing here shows the pre-10-19 exposure was notified. Report `20261218-f28-period`.
  - **The one Offers-map personal profile is Tim's own** (founder and controller), not a third party.
  - **Final (2026-12-18):**
    - **Pre-19-October count (Tim, prod 14:22Z, upper bounds):** 36 profiles with a stored point and street (28 exact, 0 street, 8 city or coarser), 33 on paths 1–4, all 36 reachable by name search. 27 exact and 5 city or coarser were created before 2026-10-19.
    - **Decision:** **not reported to IMY**, recorded internally under Art. 33(5).
    - **The record:** `~/cc-reports/outbox/20261205-f28-location-exposure/RECORD-FINAL-20261218.md`, next to the original.
    - **Remedial step:** item 99, in January.
  - `count-bare-circles` and `count-tasks-in-review` (report folders only, never run) are withdrawn.

---

## Larger initiatives (to plan separately)

### 55. Secret Soirées
- Private events where the host's name stays hidden until a ticket is sold, with identity-safe messaging (item 24).
- Includes visible events with the artist on the bill and an anonymous host, so touring artists don't have to host private shows themselves.
- Decide with this whether pop-ups and private spaces become full venues or use stand-alone events (item 27).
- **Size:** L.

### 56. Asks
- Artist requests to their crew (help with sound check, tickets to sell, borrowing a PA, a spare bed).
- Posted by the circle's admins and moderators only. Every Ask has a "needed by" date; event-linked Asks expire on the event date.
- Others see only "Filled". Comments are off; questions go in the "I can help" note. Details sit in a field only the accepted person sees.
- Later: event tasks mirrored to the crew, and location matching so local crew see local Asks. Location-matched Asks are how a "tour team" along a route forms.
- **Size:** L.

### 57. Past contributions on profiles
- Performed crew tasks appear on the personal profile, with the contributor's consent: who helped at whose event, the contribution and the artist's comments. Never addresses or other personal details.
- **Size:** M.

### 58. New artist roles
- **Music Teachers:** a full role, with booking (and a paywall later).
- **Songwriters:** a discovery layer; royalties and licensing deferred.
- Once these exist, Crew defaults by role (on for solo artists and bands, off for teachers and band members).
- **Size:** L.

### 59. Artist and venue authenticity verification
- Separate from personal proof-of-humanity. Network attestation (a minimum number of verifications), likely gating pledges and payouts against impersonation.
- **Size:** L.

### 60. Help-offer question at signup
- An optional Yes / No / Maybe later question at signup ("Would you help visiting artists?"), leading to Offers.
- Aggregated support figures on the map (x beds, y meals, z lifts) as encouragement for touring artists.
- **Size:** M.

### 61. Draft artist profiles for outreach
- **Status:** On hold pending the open questions below.
- **Idea:** The team pre-makes draft public artist profiles from web research, shares a private preview with each artist, and hands the profile over if they want it.
- **Parts:** an import script (dry run first, no notifications, no search indexing until published); private preview links that expire and can be revoked; handover through creatorship transfer (item 65).
- **Open questions:** Is there a legal basis for storing an artist's details before they agree? Real pictures or default avatars? Preview link expiry, and who can create links?
- **Size:** L (about 6–9 days).

### 62. Playlists, owned music and listening feedback
- **Goal:** Fans buy songs to download and listen to locally, with a limited number of streamed songs mixed in. Artists are paid far better than on streaming platforms.
- **Phases:**
  - **Now:** the Playlist module on the fan's page (item 73) and Now listening (item 74).
  - **With paid fan membership (item 47):** members build playlists and play them through with one command. These plays partly decide how members' monthly dividends and tips are shared between artists.
  - **Later:** user categories; drag-and-drop only if needed.
- Explore how listening data, including Now listening picks (item 74), could give artists useful, privacy-respecting feedback, as an early step towards the Peerify Player.
- **Size:** the first phase is items 73 and 74; the rest needs design.
- **Notes (December 2026):**
  - **Playlist sharing with comments,** built together with Now listening (item 74). The owner chooses who sees it: their connections and crews, or anyone with the link.
  - Public "on N playlists" counts, hidden below 5.
  - Trending songs, worked out from the dates songs were favourited.

### 63. Social features (later)
- A follower map with generic icons.
- "Find your friends" by email.
- Couch-surfing between crew members.
- Contacts-only private profiles.
- Per-circle guidelines in the circle wizard.

---

## Long-term roadmap

### Peerify Player (Phase 2, needs its own funding)
- Ownership-based playback that persists without membership.
- Sharing only between two Players in physical proximity, with the artist's consent.
- Transparent listening tracking that feeds artist dividends (recorded plays only).
- Gentle, dismissible nudges to support artists you listen to often.

### Phase 1 MVP
- Full multi-role accounts (artist, fan, venue), calendar discovery, digital flyers, a reputation and trust layer, booking and pledge flows, and a direct sales marketplace.

### Deliberately postponed past the MVP
- Advertising engine and sponsor branding on flyers.
- Native mobile app.
- Tour-routing optimisation.
- Merch logistics and complex fan-club billing.
- Royalty and licensing engine, and collecting-society integration.

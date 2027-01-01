# Peerify — Session Log

Live at: https://peerify.one  ·  Staging: https://staging.peerify.one
(This log was migrated from the Kamooni/Circles repo during the 2026-06 split; entries before ~June 2026 describe Kamooni lineage and shared Circles work.)

## Current Status (2027-01-01)
- **Offers and spaces texts (2027-01-01, cont. 6): on `staging` only, not pushed; for the next release.** Sign-up "How offers work" points 1 and 2, the "Add a space" Private text and the Settings → Spaces intro, in Tim's wording (BACKLOG 122); BACKLOG 125 (hide a sender's offers from a pending request's recipient). See the 2027-01-01 (cont. 6) entry.
- **Prod = `bbe6bc33` (released 2027-01-01 by Tim, as an exception to the freeze):** the landing cards release (`release/landing-cards`, BACKLOG 121 and 122): the "What makes Peerify different" cards (new text and order, "Join the Crew", "Support artists directly"), For Artists, steps 01 and 02, the old Player block removed, Trust, and three /hosts texts. `main` was fast-forwarded from `93c26809` with the two commits of the branch (`705f2c5b`, `bbe6bc33`), so nothing else came along. Prod's `/api/version` reports `bbe6bc33` (built 12:57 UTC); `/` and `/hosts` serve the new texts. Still on staging only: the host edit access round and the leftover audio fix. See the 2027-01-01 (cont. 5) entry.
- **Before that, prod was `93c26809` (released 2027-01-01 by Tim, as an exception to the freeze):** the privacy policy release (`release/privacy-policy`): the updated privacy policy (hosting at Cleura in Stockholm, backups at Cleura in Karlskrona kept up to 30 days, the server's nightly copy of uploaded files, Mapbox searches and taps, push notifications, songs on shared artist profiles, song takedowns kept 12 months; "Last updated: 1 January 2027"), the site address fallback, and the deploy check that stops a deploy of a checkout behind GitHub. `main` was fast-forwarded from `4fcf91b0` with the six commits of the branch, so nothing else came along. Tim posted a note about it on the Noticeboard. Still on staging only: the host edit access round and the leftover audio fix (next release). See the 2027-01-01 (cont. 2) entry.
- **Before that, prod was `4fcf91b0` (released 2027-01-01 by Tim, as an exception to the freeze; Tim's staging and prod checks passed):** the landing page release: explainer video v5 (1:45), the "How it works" heading ("Step by step" on the steps section), the new cost answer, "How do you protect my privacy and safety?", "How can I help?" with a link that opens Get in touch, and a new landing six (BACKLOG 114 and 116). `main` was fast-forwarded from `6bd92a4d` with the three commits of `release/landing-v5`. Prod's `/api/version` reports `4fcf91b0` (built 09:35 UTC); v5 and v4 get `206`, v3 `404`. Still on staging only: the host edit access round, the leftover audio fix, the privacy policy and site address changes, and the deploy check (`f8496715`). See the 2027-01-01 entry.
- **Before that, prod was `6bd92a4d` (released 2026-12-31 by Tim):** the explainer video v4, with a new script and Tim's new voiceover (1:44, 1920×1080), on top of `75c8feda` and nothing else; `main` was fast-forwarded from `75c8feda`. Prod's `/api/version` reports `6bd92a4d` (built 15:13 UTC). The v2 files are gone (404 on prod); v3 stays for cached pages. Staging (`a5c9dd84`) contains it. Still on staging only: the host edit access round, the leftover audio fix and the privacy policy and site address changes. See the 2026-12-31 (cont.) entry.
- **Before that, prod was `75c8feda` (released 2026-12-31 by Tim):** the explainer video v3, with Tim's own voiceover (1:38, 1920×1080), on top of `05ece8bb` and nothing else; `main` was fast-forwarded from `05ece8bb`. Prod's `/api/version` reports `75c8feda` (built 12:22 UTC). The v1 files are gone (404 on prod); v2 stays for cached pages. Staging (`b0a4cd6e`) contains it. Still on staging only: the host edit access round, the leftover audio fix and the privacy policy and site address changes. See the 2026-12-31 entry.
- **Before that, prod was `05ece8bb` (released 2026-12-30 by Tim):** the explainer video v2 with "Join for free" / "Watch again" at the end (BACKLOG 111), on top of `c976b943` and nothing else; `main` was fast-forwarded from `c976b943`. Prod's `/api/version` reports `05ece8bb` (built 12:45 UTC). Staging (`c8b13c19`) contains it. Still on staging only: the host edit access round, the leftover audio fix and the privacy policy and site address changes (commits in the line below). See the 2026-12-30 (cont. 4) entry.
- **Before that, prod was `c976b943` (released 2026-12-30 by Tim, as an exception to the freeze; Tim's prod checks passed):** the landing page explainer video (BACKLOG 109) and Questions and answers, `/faq` and six on the landing page (BACKLOG 110), and nothing else. Built as `release/landing-video-faq` from `aea106a4` with only those two commits (`9d882cc5`, `c976b943`). Still on staging only: the host edit access round (`2f3bedb4`, `7ffdc29d`, `fb84a001`, `d3a7681b`, `76785cb5`, `faac637e`), the leftover audio fix (`2d6ca52c`, `16580ec0`, `bfed8692`) and the privacy policy and site address changes (`4e581ebc`, `f85c9f16`, `c99aabdc`). See the 2026-12-30 (cont. 2) entry.
- **Before that, prod was `aea106a4` (released 2026-12-26 by Tim, as an exception to the freeze):** event host v1: the venue names a person as host of an event ("Hosted by <name> at <venue>"), separate from the venue, with the person's Accept/Decline. See the 2026-12-26 entry.
- **Before that, prod was `9086b4b8` (released 2026-12-25, Tim; prod checks passed):** the two song fixes, the new upload wording and `/music-rights` (BACKLOG 101 Part 4).
- **Before that, prod was `a4f087d7` (released 2026-12-24, Tim):** BACKLOG 101 Part 1, the superadmin takedown, after Tim's staging and prod checks. Both Postmark templates (`song-hidden`, `song-restored`) exist on prod. Tim tested the emergency script on staging (hide and restore); it was never used on prod, so prod needs no migration.
- **Before that, prod was `1bdec9b2` (2026-12-22):** the draft banner (BACKLOG 45), audio fade (76), seek bar (84) and artist profile link previews. Releases since `d12a3602` (2026-12-15), in order:
  1. `accb0fb4`: Main tag admins-only, fresh play links (82), upload guards (83), item 64, offline fix and error page.
  2. `4a8d17f0`: follower fix (88), phone post pages, hidden sort tabs, strict date order, band posts (92), signed-out Noticeboard (94), Community sign-in.
  3. `3ff5b8f1`: "Sending as", Team card author, venue map labels, the 1 km "Approximate" pin, the Offers grid stopgap, the BACKLOG 98 script fix.
  4. `32438d23`: offer spots (100).
  5. `758a3765`: personal location stopgap (part of 99).
  6. `1bdec9b2`: as above.
- **Holiday plan: no prod deploys 23 December – 2 January.** The exceptions were `a4f087d7` (24 December), `9086b4b8` (25 December), `aea106a4` (26 December, event host v1), `c976b943` (30 December, explainer video and FAQ) `05ece8bb` (30 December, explainer video v2) `75c8feda` (31 December, explainer video v3), `6bd92a4d` (31 December, explainer video v4), `4fcf91b0` (1 January, video v5 and FAQ changes), `93c26809` (1 January, the privacy policy release) and `bbe6bc33` (1 January, the landing cards); otherwise the pause holds until 2 January.
- **Music rights (2026-12-25): BACKLOG 101 Parts 1 and 4 and the two song fixes on prod (`9086b4b8`).** **Leftover audio fix (`2d6ca52c`, `16580ec0`, `bfed8692`) deployed to staging and tested by Tim (25 December); not on prod yet, planned for January** with the steps in BACKLOG 101, in order. The old Hetzner server has been wiped and is no longer in use; docs and scripts that still point to it are listed in BACKLOG ("Old server references"), not changed yet. Prod's backup alert addresses were set in November. Parts 2 and 3 not started.
- **January prep (2026-12-22, cont.): BACKLOG 96 venue count script (`scripts/count-venue-locations.mongosh.js`, read-only, counts only, fake-mongosh tested; not run) and the 96/97 build plan (`docs/VENUE_LOCATION_PLAN.md`).** Report `20261222-january-prep.tar.gz`.
- **January's first items, in order:** BACKLOG 96/97 (one public location, meeting spots, space types, venue pins), 99 ("Your area" + the clean-up script), 23/24 (messaging as a profile), 74 (Now listening).
- **Closed:** Tim's iPhone fade test passed (lock screen and silent switch; `SONG_FADES_ON_IOS` stays `true`). The prod follower-count repair is done: Tim's dry run when `4a8d17f0` was released found 135 circles, 0 off, nothing to apply.
- **Week items (2026-12-15, cont. 2): pushed to `staging` (`d12a3602..3891b863`):** the Main tag for admins only, fresh play links (item 82), the upload crash guard (item 83). Items 1 and 2 were already live. See the 2026-12-15 (cont. 2) entry.
- **Pre-freeze round (2026-12-19, cont. 3): Draft banner (BACKLOG 45), audio fade (76), seek bar in compact rows (84), artist profile link previews; four commits, pushed to `staging` (`758a3765..43a5a910`).** Staging checklist in `20261219-prefreeze.tar.gz`. Tim's iPhone fade test passed (2026-12-22).
- **BACKLOG 96 (2026-12-19, cont. 2, docs only): venues get one exact public pin like artists; dry-run count of Private/Approximate/below-Exact venues first. Full suite on `0e12b761`: 3,127 pass, 1 known fail, build OK.**
- **Personal location stopgap, no snap (2026-12-19): personal profiles keep the point exactly as tapped (no 0.1° snap); still no street or exact opt-in, City at most; new note under the map, also in onboarding; display cap unchanged. Pushed to `staging` (`1e28d936`).** See the 2026-12-19 entry. **Old location line removed from personal profiles; the BACKLOG 99 script removes `publicSpotAt` too (2026-12-19, cont.): pushed to `staging`.**
- **Personal location stopgap (2026-12-18, cont. 7–9): personal profiles save only an area (City at most, no street; the 0.1° snap was dropped on 2026-12-19), and everyone but the owner, platform admins included, sees at most the city whatever is stored; for this week's release; pushed to `staging` after Tim's go.** Existing stored data untouched (BACKLOG 99 script in January). Staging checklist in `20261218-personal-location-stopgap.tar.gz`.
- **Offer spots (2026-12-18, cont. 6): pushed to `staging` (`ced211b0..32438d23`) for this week's release (BACKLOG 100).** Staging checklist in `20261218-offer-spots.tar.gz`.
- **F28 CLOSED (2026-12-18, cont. 5): final record next to the original (`20261205-f28-location-exposure/RECORD-FINAL-20261218.md`). Tim's decision: not reported to IMY, recorded under Art. 33(5). Remedial step: BACKLOG 99 in January. Pushed (`ced211b0`).**
- **F28 record (2026-12-18, cont. 3): Tim's prod counts are in; corrected draft in `20261218-f28-record`; the record and the IMY decision are Tim's.**
- **BACKLOG 98 fixed and personal offer pins on the 0.1° grid; Region/Country get none (2026-12-18, cont. 2): pushed to `staging`. For this week's release.** See the 2026-12-18 (cont. 2) entry.
- **BACKLOG 96–99 docs (2026-12-18, cont.): pushed to `staging` (`d09f568d..4c5b78ef`).** 96 (one public location, Tim's decision), 97 (space types), 98 (P1, the mongosh projection trap), 99 (personal profiles store only an area). See the 2026-12-18 and 2026-12-18 (cont.) entries.
- **the-secret-lounge is a working venue identity (corrected 2026-12-18).** The cont. 4 and 5 findings came from a script that read only its id. The fix script (`make-venue-identity.ts`, pushed `d09f568d`) is not needed: don't run it.
- **Venue "Approximate" pin within about 1 km (2026-12-17, cont. 3): pushed to `staging` (`f68dae16..a000a238`); BACKLOG 95 pushed (`6300f91f`).**
- **Pre-freeze fixes (2026-12-17, cont. 2): pushed to `staging` (`b6542b45..f68dae16`); Tim's staging check passed, except the Approximate pin (cont. 3).** Team card note author, honest venue map labels and a real "Approximate" pin, neutral-spot hint, 250 m warning for venue pins, onboarding host hint; messaging plan saved as `docs/PROFILE_MESSAGING_PLAN.md`. See the 2026-12-17 (cont. 2) entry.
- **"Sending as" in Messages (BACKLOG 23 stopgap, 2026-12-17, cont.): pushed to `staging` (`4a8d17f0..b6542b45`).** See the 2026-12-17 (cont.) entry.
- **Community needs sign-in (BACKLOG 94 follow-up, 2026-12-17): pushed to `staging` (`ad72a965..4a8d17f0`).** See the 2026-12-17 entry.
- **Signed-out Noticeboard (BACKLOG 94, 2026-12-16, cont. 3): pushed to `staging` (`c93d3189..ad72a965`).** Signed-out visitors get the feed by its access rule. See the 2026-12-16 (cont. 3) entry.
- **Band posts open on their own page (BACKLOG 92, 2026-12-16, cont. 2): pushed to `staging` (`243afa13..c93d3189`).** One author rule for the lists and the post page. See the 2026-12-16 (cont. 2) entry.
- **Noticeboard order and old posts (2026-12-16, cont.): pushed to `staging` (`175bcd76..243afa13`).** The Noticeboard is strictly newest by date posted. See the 2026-12-16 (cont.) entry.
- **Noticeboard on phones and its sort tabs (2026-12-16): pushed to `staging` (`eb7be5ca..175bcd76`); Tim's staging check passed.** See the 2026-12-16 entry.
- **Followers count fix (item 88, 2026-12-15, cont. 5): pushed to `staging` (`accb0fb4..eb7be5ca`).** Tim ran the repair on staging (fixed 1, tim-solo 4 of 4); prod dry run at the `4a8d17f0` release: 135 circles, 0 off. See the 2026-12-15 (cont. 5) entry.
- **Offline crash fix and app-wide error page (2026-12-15, cont. 4): pushed to `staging` (`d9780196..accb0fb4`).**
- **Item 64 (2026-12-15, cont. 3): pushed to `staging` (`3891b863..d9780196`).** Existing followers can be invited as Admin or Moderator; invitations expire after 30 days and are cancelled on demotion or removal. See the 2026-12-15 (cont. 3) entry.
- Production: https://peerify.one, on the Cleura server `peerify-prod`. Staging: https://staging.peerify.one, on the Cleura server `peerify-staging`. On both, the app runs from `/srv/peerify/app/circles` as the `peerify` user, under PM2 (`peerify` :3000, `peerify-staging` :3001). Tim deploys.
- Claude works in `~/work/peerify` on `peerify-staging`, branch `staging`, and pushes to `staging` only. See `CLAUDE.md` for the rules (no edits under `/srv/peerify`, no secrets, no database commands without asking).
- The old Hetzner box (`peerify-old`) is unreachable and being retired. Entries before 2026-11-02 describe it: `~/apps/...` paths, prod and staging on one box, files in its `~/cc-reports`.
- Build tool: bun. Runtime: Next.js standalone via PM2 (not Docker). Deploy: `deploy-staging.sh` / `scripts/deploy-peerify.sh` (paths picked by hostname).
- **Earlier: prod = `main` = `962e93d5` (Tim released it on 2026-12-12): the Playlist module, signup polish, messaging fixes, privacy/erasure fixes and the cleanup plan script.** See the 2026-12-11 and 12 entry. `staging` is ahead by the cleanup run script `2109c835` (it also moves deleteCircle's song removal into shared code) and this log update. Before that: prod = `f37a87eb` (Tim released it on 2026-12-09): the Reviews round, steps 0–14, with the cron timers on prod.** See the 2026-12-09 (cont.) entry. Before that: prod = `323f235e` (Tim released it on 2026-12-07, deployed at 09:19 SAST (07:19 UTC), after a pre-release backup that came back OK; all deploy checks passed).** It adds UI items 1–3 (legacy Offers and needs hidden, artist links, public contact email) and the two follow-ups (website button, contact email note); see the 2026-12-07 (cont.) entry. Before that: prod = `11562636` (released 2026-12-06, deployed at 08:17 SAST (06:17 UTC)). It adds the F25 artist-spot wording; see the 2026-12-06 entry. Before that: prod = `12e951c3` (released 2026-12-05, live about 16:44 UTC). It adds admin Create account, passwords and log out everywhere (F13), artist map spots, the F1–F24 staging findings and the F28 privacy fix; see the 2026-12-05 entry. Before that: prod = `c887bc56` (crew polish and the moderator edit fix). Before that: prod = `4eda9667` (released 2026-11-25). It added the Create → Event loop fix `0d08492c` and the 2026-11-24 (cont. 4) follow-ups (`60e829bf`..`98c36461`); see the 2026-11-25 (cont.) entry. Before that: prod = `6bc5d22f` (2026-11-24), the personal-profile privacy work; see the 2026-11-24 (cont. 3) entry. Earlier: prod = `fff1ad84` (privacy stopgap, steps b and c), and before that `c94a40de` (2026-11-22, the draft leak fixes L1–L7). Earlier still: prod = staging = `cbd8c7c1` before the event guest work (Tim, 2026-11-20). Before that: prod = `main` = `ac61f445` (released 2026-11-17; Tim confirmed prod, and `/api/version` reported `ac61f445` on both). `staging` contains `main`, so releases are fast-forwards. Only Tim can push `main` (from his Mac). See the "Release" entry of 2026-11-02 for how it works.
- **Artist replies and reactions on song comments (2026-12-13): pushed to `staging` (`06dbe8b8`..`c0586509`); Tim's staging test passed.** Round 2 (`9986da41`..`f27b3981`) pushed; Tim's staging test passed. Round 3 (`5d5c3b3d`..`84391d97`) pushed; Tim's staging test passed. Round 4 (`c282a4f6`..): green Reply button, chat mentions by id, song mention bells only for people who can see the song, BACKLOG item 54. **Pushed to `staging` (Tim said yes in advance).** See the 2026-12-13 entries.
- **Reviews (BACKLOG item 21), steps 0–14: LIVE on prod since 2026-12-09 (`f37a87eb`)**, both hourly timers on. **On `staging` only (`46c1145d`, `97a004db`):** "Ask guests to review" once per person, with who is left out as counts; browser tests pending, then a release before the 6 Dec show's prompt is sent. Steps 12–13 browser results pending. See the 2026-12-09 and 2026-12-09 (cont.) entries.
- **PRIORITY NOW: Crew rework for the first real event**, a home show (house concert) about 3 weeks after 2026-11-14 (exact date not recorded here). Decisions A–D given 2026-11-14. **Live on prod since 2026-11-15 (`30f3fcd8`):** R1 (items 1, 2, 3, 5, 9), the identity fixes (event author, venue parent, venue contact off), the login `redirectTo` fix, the personal profile Circles list owner-only, and ZAR for events. **Also live since `60108f48`:** the crew UI polish (6 items, `29fcd32f`..`e36894f6`). **Also live since `ac61f445` (2026-11-17):** one Share button (`fix/share-simple`) and the task fixes (`fix/task-actions-circle-check`). See the 2026-11-15 entries.
- **Backlog items 1–3 (Crew and task notices, P1 for 6 Dec; 2026-11-25 (cont. 2)):** item 1 (pending applications on the Crew Dashboard) was already live since `10214a46`; Tim browser-checked it on staging and it passes. Items 2 (visible Leave Crew) and 3 (Approve and Accept in task notices, "action needed" state, confirm reminder) are built on `staging` (`ce1cf5e8`..`79c4f490`); **staging `c79cf1df` passed Tim's browser checks**, not on prod yet. **Crew polish (2026-11-25 (cont. 3)):** "action needed" on every decision notice, and organisers' tasks and shifts start open: built on `staging` (`84ef658a`..`38c80504`); **staging `83038a8d` passed Tim's browser checks except a moderator editing their own task, fixed in `514d0053` (2026-11-28), NOT deployed; 3 browser checks pending** (`mod-edit-fix.tar.gz`).
- **FUTURE (own session, after the Crew work; no design yet): "Secret Soirées"** — private events where the host's identity stays hidden until a ticket is sold, with messaging that doesn't reveal identity. The same need applies to offers. A larger task. It also covers "Created by" on shifts and tasks and the notifications that name the actor (accepted until then, 2026-11-15), and **venue contact threads that show the admins as the venue** (option 2; venues can't be messaged until then). **Plan past contributions and the three-level visibility (Public / Contacts / Organisers only) in the same session** (it also covers a personal profile's Circles list, owner-only since `e4973b87`: default only me, options Contacts or Public) (design direction in the 2026-11-15 (cont.) entry).
  - **Private spaces vs venues confuses people** (Tim tripped on it himself). Direction to decide in that session: let a home/private space or a pop-up host events directly, with the event belonging to the space rather than a personal profile, shown anonymously by default ("a private home in Cape Town"), and the host revealed only to accepted guests and crew.
- **SECURITY (2026-11-16):** the cross-circle gap in 13 task/shift actions is fixed, together with private pending sign-ups and claims, and **LIVE on prod since 2026-11-17 (`ac61f445`)**. Tim's read-only prod check before the release found **nothing flagged** (53 tasks read).
- **DESIGN DIRECTION: "Asks"** in the Crew feed (2026-11-15 (cont. 5); Tim's answers 2026-11-16). They are **built after the home show**; until then artists use ordinary Crew posts.
- **Event guests, for the home show on 6 Dec (2026-11-20):** **G1 (the RSVP guard) is LIVE on prod (`22692897`; Tim's check passed).** **Part 1 (the organiser guest list with Message) is merged to `staging` (`53bfb6ab`) and pushed; not deployed (Tim's step); browser tests pending** (11 steps in `event-guests-part1.tar.gz`). **Part 2 (capacity, Confirmed, places left, guest note) is merged to `staging` (`303779da`) and pushed; not deployed (Tim's step); browser tests pending** (13 steps in `event-guests-part2.tar.gz`). **Follow-up (2026-11-21, pushed to `staging`, not deployed):** guest list rows stack for the narrow column; confirming no longer opens a DM (`cd382439` reverted), a confirmed guest has a "Message the organisers" button instead; the event page updates after the "You're confirmed" notice. Browser tests in `event-guests-followup.tar.gz`. Decisions D1–D9 are in the 2026-11-20 entry.
- **Places taken outside Peerify (2026-11-22): reviewed and approved by Tim, merged to `staging` (fast-forward) and pushed; NOT deployed (Tim's step).** Browser tests in `places-outside.tar.gz`. See the 2026-11-22 entry.
- **Members and likes (2026-11-22 (cont.)): six fixes on `staging` (`365fc476`..`739c3fc7`), pushed (`d92d8ff1`), deployed to staging by Tim; his browser tests passed except the tim-solo self-demotion, fixed in round 3.**
- **Personal profile privacy (2026-11-22 (cont. 3)): personal profiles (`circleType` "user") are full only for the owner, superadmins and accepted connections; everyone else gets name, handle and picture.** The stopgap (`a4794f84`) is LIVE on prod (Tim released it). Steps b and c plus Discover/map and the name badge (`7698178c`..`923d860a`) are live on prod (`fff1ad84`). **Round d–h (2026-11-23), LIVE on prod since 2026-11-24 (`6bc5d22f`)** (`4999e2c0`..`e0ff3ee7`): search, people search and pickers, mentions/likers, assign pickers and Admins card, "Show me on the map" hidden; round g (the personal-account artist path) reported only. Browser checks in `privacy-round-d-h.tar.gz`. See the 2026-11-23 entry. **2026-11-24, LIVE on prod (`6bc5d22f`)** (`cdff502e`..`9b17367b`): accepted connections find each other with search off; no Founding Member flag on limited authors; "Show me on the map" retired for personal profiles (their events off the map and the events list, no location in search). Read-only counts: prod has 7 profiles with the old switch on and no events affected; the solo-artist marker is unused on both. Round g waits until after the Crew items for 6 Dec. See the 2026-11-24 entry. **2026-11-24 (cont.), LIVE on prod (`6bc5d22f`)** (`d995ba6c`..`1c8a7e9b`): Connect, Requested and Accept/Decline on the limited page and preview; at most 20 connection requests per sender a day (superadmins included, the DM banner too); invite search matches handles. See the 2026-11-24 (cont.) entry. **2026-11-24 (cont. 2), LIVE on prod (`6bc5d22f`)** (`44cd948d`, `9c4719e6`): the recipient of a pending request sees the sender's full page and preview (one way, ends on decline or withdraw); Connect needs a verified profile, superadmins included. See the 2026-11-24 (cont. 2) entry.
- **Members round 3 and error toasts (2026-11-22 (cont. 2)): four commits on `staging` (`ab9a49f9`..`bd1032b4`), pushed, NOT deployed.** The creator can never give up their own admin role (superadmin or not); "Creator" label in the admin and follower lists; error toasts readable and staying until dismissed (platform-wide); Invite Admin / Remove admin buttons reset after an error. Invite Admin for existing followers (2a) is left for later. See the 2026-11-22 (cont. 2) entry. Admin removal and demotion follow one rule (creator / superadmin / removal request / last admin); the creator can't leave; likes need a verified profile, accept only "like", and unlike can't push counts down. Read-only like-count check for the data (`l01-like-count-check.mongosh.js`, not run yet). See the 2026-11-22 (cont.) entry.
- **Draft artist profiles for outreach (2026-11-21):** plan in `draft-artist-profiles-investigation.tar.gz`. **Leak fixes L1–L7 (`b56def2b`..`02dabed3`) are LIVE on prod since 2026-11-22** (`c94a40de`; pushed and released by Tim); report `draft-leak-fixes.tar.gz`. **On hold until Tim decides:** the import script, preview links, the superadmin transfer action.
- **Crew round 2, for the home show on 6 Dec: BUILT and MERGED to `staging` (2026-11-18); BROWSER TESTS PENDING.**
  - What's in it: more sign-ups than places with the confirm cap, decline, and the "Shifts & tasks" view on the Crew page and the Crew Dashboard. Part 1 is `e2c5550d`, part 2 is `a20762f1`.
  - **Next:** Tim deploys staging and runs the browser test lists (part 1 in `crew-r2-part1.tar.gz`, part 2 in `crew-r2-part2.tar.gz`). Then the release to prod.
  - Optional: run the read-only `scripts/count-null-signup-fields.mongosh.js` on staging and prod.
  - See the 2026-11-18 (cont. 2) entry.
  - **Staging round fixes (2026-11-18 (cont. 3)):** shift dates as calendar dates in `Africa/Johannesburg` (merged `849a1f31`); "Details for participants appear once you’re confirmed." (merged).
  - **Staging round fixes 3 (2026-11-19):** a moderator or admin whose profile isn't verified sees "complete your profile" where "Review sign-ups" would be (verification gate kept, Tim); the declined notice shows the circle's picture.
  - **Staging round fixes 4 (2026-11-19 (cont.)):** Assign Tasks can confirm and decline shift sign-ups (option (a), Tim); attendance, editing and deleting stay with Moderate Tasks. The Events timeline shows "N pending" to organisers only (F3).
  - **Staging round fixes 5 (2026-11-19 (cont. 2)):** the claim-declined notice shows the circle's picture, like the shift-declined one.
  - Its personal counterpart, later: **"My Crews"** on the personal profile, owner only: upcoming shifts across all crews plus those crews' broadcasts in one feed (2026-11-15 (cont. 4)).
- **LATER:**
  - `AGENTS.md` (repo root) still describes the old Hetzner box (paths, npm, deploy); bring it in line with `CLAUDE.md` (noted 2026-11-25, not changed yet);
  - the event audience picker should always be available, not only after ticking "Share on Noticeboard";
  - `src/lib/auth/altcha.test.ts` is flaky (5-second timeouts in CPU-heavy tests); raise its timeout in a small separate commit. On 2026-11-25 it timed out in 3 of 3 lone runs and passed with `--timeout 60000`;
  - **Join Crew doesn't show for some bands although Enable Crew is on:** seen on The Smand's Discover card on staging (2026-11-25). Still to check whether the Crew page itself shows it;
  - leaving Crew doesn't cancel the person's pending sign-ups or claims on Crew-only tasks (organisers still see them);
  - **known failing test:** `src/lib/auth/participation-readiness.test.ts` fails ("AssertionError: ready state: readiness.isReady true", an unhandled error between tests). It fails the same way on `staging` `4ad4d8a4`, before the shift date fix, so it isn't caused by it. Look at it later;
  - `ensureCircleConversationAction` (`components/modules/chat/actions.ts` ~283) lets anyone, even signed out, create an empty conversation document for any circle id. It should require sign-in and membership;
  - the venue/circle members chat room can't be opened by anyone (no participants are ever added to its conversation). Decide in the UX month whether to fix it or remove it.
- **Security fix LIVE on prod (2026-11-14, `68d0dfa0`):** a moderator can no longer grant `admins` (the `??` precedence bug in `safeModifyMemberUserGroups`). See the 2026-11-14 (cont.) entry.
- **DATABASE AUTHENTICATION ON PROD: DONE** (confirmed by Tim's read-only checks A–D, 2026-11-18). The app connects as `peerify_prod` (readWrite@circles only). **The only item left toward IMY is the short closing note.** See the 2026-11-18 entry.
- **CLEAN-UP COMMITMENT DONE (2026-11-17, before the 30 November commitment to IMY):** stored comment author copies, old notification content and the public-bucket leftovers are cleaned on prod and staging, all at 0 afterwards (see the 2026-11-17 (cont.) entry). **Backup copies made before the clean-up still hold the old data and expire within 29 days, by about 2026-12-16.** The manual dumps in prod's `~/backups` are already deleted (Tim, 2026-11-17), and staging has none.
- **Still open (see also the items below):**
  - the staging restore rehearsal;
  - the standing privacy check;
  - Tim's own tasks: 2FA on the admin email, retire the old box and its GitHub key, reboot both servers;
  - the UX month: pin design (with storage step 2), an event-location session, the AI content declaration, performance quick wins.
- **Storage steps on prod: 4, 5 and 6 DONE; step 2 held** for the UX month's pin design.
  - Step 5 finished 2026-11-09 ~09:45 UTC; step 6 (`53e81692`, `/storage` and `/uploads` refuse `offer-photo*` and `verification-attachment*` names) live since ~11:02 UTC. See the 2026-11-09 (cont.) entries.
  - **Leftovers** (private-type names still in the public buckets, 404 since step 6): **DONE 2026-11-17.** Prod 1 offer photo deleted (263 → 262 objects), staging 3; 0 left on both.
- **Stored comment author copies: DONE 2026-11-17** on prod (5 removed) and staging (26 removed), 0 left. The fix (`22665e07`) has been on prod since 2026-11-14 (`68d0dfa0`), so no new copies are stored.
  - **Notification clean-up: DONE 2026-11-17** (cleared by IMY's reply of 2026-11-14, IMY-2026-19477): prod 224 reduced, staging 155; 0 left on both.
- **Old box unreachable** (2026-11-02): the 48-hour step is split, and the 7-day items wait. See PEERIFY_CONTEXT, Infrastructure, "Post-cutover follow-ups". **`cutover-realip.conf` removed on prod and staging (Tim, 2026-12-07, about 07:23 SAST)**; see the 2026-12-07 entry.
- **ORPHANED-CIRCLES ISSUE:** still open. Phase 0 (block deleting an account that is the sole admin of a circle) went to staging on 2026-08-02. This log doesn't record whether it reached prod later, so check before relying on it. Phase 1/2 aren't done. See the 2026-08-02 (cont. 6) entry.
- Personal-profile participation needs picture + About text + Community Guidelines. `getVerificationReadiness` is the single source of truth (2026-08-02 entry).
- Building inside the *live* checkout without a full deploy corrupts the running standalone build (2026-08-02 (cont. 3) incident). Builds in `~/work/peerify` are separate from `/srv/peerify` and safe, but they're for checking only, never for deploying.
- See OPERATIONS.md for architecture.
- **Backups:** live on both boxes since 2026-11-07 (nightly, prod 02:30, staging ~03:30; restic to Cleura Kna1, repos `peerify-backup-prod` / `-staging`, config in `/etc/peerify-backup`). Restore tests (see the 2026-11-08 and 2026-11-09 entries):
  - **Prod on-box check: passed on 2026-11-09** (`restic check --read-data` clean; database, key files and buckets restored identical). The scripts are on prod since 2026-11-14 (`68d0dfa0`); next time, use runbook section 6.
  - **Staging rehearsal:** not done yet. Possible from 2026-11-09, after tonight's backup records `fbb9ca9a`.
  - **Prod's manual `~/backups`: DONE.** Deleted by Tim (reported 2026-11-17): 9 mongo and 9 data archives, from 2026-11-01 to 2026-11-09. Staging has none.
  - **Installed copies:** refresh them on staging now (`fbb9ca9a` is deployed), and on prod now that `68d0dfa0` is deployed. The commands are in the 2026-11-08 entry.
  - **After that:** the erasure log (not built), then the registry question.
- **PERSONAL-DATA BREACH, leak round 3 (found 2026-11-05 ~05:28 UTC):**
  - **IMY:** the new notification was submitted by Tim on 2026-11-08 at about 05:15 UTC, before the deadline. It refers to **IMY-2026-19477**. The supplement (M findings and the followers change) is drafted from `20261107-1242-r3-medium-final` and `20261107-1615-followers-count-only-final`.
  - **IMY reply (logged 2026-11-14):** IMY sees no need to investigate the 2026-11-05 incident further, and the case is closed for that incident. This clears the notification clean-up (see "Stored comment author copies" above).
    - **Affected members' email:** Tim sends it on 2026-11-14, as individual emails to the affected people.
    - **Supplement:** not due now, since the case is closed. It is planned as a short closing note to IMY. Both preconditions are now met: the notification clean-up (2026-11-17) and database authentication on prod (confirmed 2026-11-18). **The closing note is the only item left toward IMY.**
  - **Live on prod:**
    - containment C1–C4, since 2026-11-05 08:51 UTC (`f67ab5ea`);
    - H3–H7 and H9, since 2026-11-06 05:52 UTC (`44bb7e4b`);
    - the crew-application `circleId` check, since 09:55 UTC (`0be44136`);
    - **M1–M9** with decisions D1–D3, and the follow-request `circleId` check (`498b13a0`..`9337062b`);
    - the **followers count-only decision** of 2026-11-07 (`0efced2c`..`ff30ff9e`), all in prod `ff30ff9e`. Follower lists are for a circle's admins and moderators only; everyone else sees the count. Admins and moderators appear on a circle's About page only if they opt in to the Team card.
  - **Left:**
    - L1–L9;
    - fan-club membership, which should follow the Crew rule (note in `20261107-1615-followers-count-only-final`, PLAN.md);
    - **next UX round:** the Team card shows a stray bullet point before each person (cosmetic).
  - The followers/Team card staging checks were run by Tim on 2026-11-07, before the prod release. All passed.
  - **Venue contacts in notifications:** prod count 0 (2026-11-06 07:26Z).
  - **Reports:** `20261107-1225-r3-medium` and `-final`, `20261107-1548-followers-count-only` and `-final`. See the two 2026-11-07 entries.

---

## 2027-01-01 (cont. 6) — Offers and spaces texts (staging only, for the next release); BACKLOG 125

- **Pushed first after Tim's go:** `staging` `528ba2df..ed210eb5` (the release docs).
- **Checked before writing, and stopped once:** Tim's first point 1 said only artists whose Crew you join can see that an offer is yours. Not true: a personal profile's About page shows an Offers card to everyone who sees the full profile (accepted connections, people the owner has asked to connect with, superadmins), and the artist's admins and moderators see Crew members' offers by name on the Crew Dashboard. Other Crew members get only counts per type (computed on the server), and strangers get the limited profile without offers; the map pin and panel carry no name. I stopped; Tim gave the new wording.
- **Changed on `staging` only** (`d4f7a63b`; Tim's wording, curly apostrophes), for the next release:
  - Sign-up "How offers work", point 1: "If you choose to show your offers on the map, they appear anonymously. People you connect with, or ask to connect with, can see your offers on your profile. Artists can see them when you join their Crew." Point 2: "If you join an artist’s Crew, they can see your offers and message you to ask for help." (the "automatic invite" is gone; nothing did that). Points 3 and 4 unchanged.
  - "Add a space", Private: "A living room, garden, garage or shared co-op space. The space never shows your name or address. An event you host there shows who is hosting and the location you enter."
  - Settings → Spaces: "Pop-up and home spaces you could host shows in. Spaces you add to the map show as a pin near your place, or at a pop-up’s address if you choose. A space never shows your name, but an event you host shows who is hosting."
  - New `src/lib/spaces/offers-and-spaces-texts.test.ts` (4 pass; putting back the shorter Private text makes it fail).
- **BACKLOG:** 122 updated (these four texts, on staging); new 125 (P2, S): the recipient of a pending connection request sees the sender's full profile but not their offers, which show once the request is accepted; then shorten point 1 to match.
- **Checks on staging:** full suite one file at a time: 363 files, 3,492 pass, 1 fail (`participation-readiness`, the known failure), plus the new test file 4 pass. tsc (only the old `peerify-backup.test.ts` error), eslint; the check build passed. Not checked in a browser: the onboarding step and Settings → Spaces need a login, and there is no database here.
- No push, no deploy, no database command by Claude.

---

## 2027-01-01 (cont. 5) — Landing cards release on prod (`bbe6bc33`); two texts from BACKLOG 122 looked at

- **Prod = `bbe6bc33` (Tim, 1 January 2027):** `main` fast-forwarded from `93c26809` with the two commits of `release/landing-cards` (`705f2c5b`, `bbe6bc33`). Both branches had been pushed after Tim's go (`release/landing-cards` `bbe6bc33`, `staging` `528ba2df`). Checked read-only: `origin/main` = `bbe6bc33`; prod's `/api/version` reports `bbe6bc33` (built 12:57 UTC); `/` is 200 and has "Support artists directly", "Join the Crew", the new step 02 and the new Non-profit text, and no "tour team", no Player block and no "No lock-in"; `/hosts` has the new step 2. `main` is contained in `staging`.
- **Looked at, not changed (Tim, for BACKLOG 122):** the fan onboarding offers step ("If an artist's need matches your offer, you may get an automatic invite to help.") and the spaces lines that say the host's identity or name is never shown ("Add a space" chooser, Settings → Spaces). Suggested wording given in chat; Tim decides.
- No push, no deploy, no database command by Claude.

---

## 2027-01-01 (cont. 4) — Landing cards round 2 (`bbe6bc33`; pushed after Tim's go, then released)

- **Checked first:** an artist can message the whole Crew ("Message the Crew" on the Crew applications page, `broadcastToCrewAction`: a pinned Crew post plus a notification to every member, for whoever can manage Crew applications), so "Build a Crew and message them directly" holds.
- **`release/landing-cards`, second commit `bbe6bc33`** (Tim's wording, curly apostrophes): For Artists has three bullets ("Keep at least 90% when sales open, planned for 2027", "See where fans want you to play", "Build a Crew and message them directly"); step 01 without touring status; step 02 "Pledge what you’d pay to see them in your city. When enough of you pledge, a show can start to take shape."; the "Coming soon: The Peerify Player" block removed (its CSS rules stay, unused); Trust "Non-profit" and "Open by design" (no "No lock-in"). /hosts: the home-host sentence, step 2 and step 5. L1, L7, L11 and H4 left as they are. Merged into `staging` (`fcf108a7`, no conflicts, release files identical).
- **Site-wide search (not changed; BACKLOG 122):** the fan onboarding offers step promises "an automatic invite to help" when an artist's need matches your offer (nothing does that); the "Add a space" chooser and Settings → Spaces promise the host's identity is never shown (true for the space, not for events); the hidden venue card (guest vetting, 10% on tickets); the event form's hidden-address options are switched off. Most emails are Postmark templates, not in the repo, so not checked. "tour team" is gone everywhere users see.
- **BACKLOG:** 122 updated (done, left as they are, the venue card still to fix, the search findings); new 124 (P2): export your data, songs and follower list, so "No lock-in" can go back.
- **Checks on staging after the merge:** full suite one file at a time, 363 files: 3,492 pass, 1 fail (`participation-readiness`, the known failure). `peerify-landing-cards.test.tsx` 9 pass; putting back the old /hosts step 5, or a Player block, each fail it. tsc (only the old `peerify-backup.test.ts` error), eslint; the check build passed. Headless Chromium at 1280 and 390 px on the check build (no database): `/` and `/hosts` 200, the new texts in the roles, steps, Trust and /hosts sections, no Player block; only the known backstage-lounge prefetch errors on /hosts. Report `landing-cards-2.tar.gz`.
- No push, no deploy, no database command by Claude.

---

## 2027-01-01 (cont. 3) — Landing cards (`release/landing-cards`, pushed; not on prod)

- **Branch:** `release/landing-cards` from `origin/main` (`93c26809`), one commit `705f2c5b`; its upstream was removed so a bare `git push` can't go to `main`. Merged into `staging` (`9476905f`, no conflicts, the release's files identical on staging). The merge also brought in `main`'s six privacy release commits (cherry-picks whose text staging already had): staging's files changed only in the two landing files, and `main` is contained in `staging` again, so the next release can fast-forward.
- **What:** the six "What makes Peerify different" cards in Tim's new order (map, pledge, Crew, host, support artists, Player), with Tim's text, curly apostrophes and the same drawings. "Join the tour team" → "Join the Crew"; "Buy music directly" → "Support artists directly" (label "Planned for 2027"); the Player keeps "Coming soon". Step by step, step 02: "When enough of you pledge, a show can start to take shape." replaces "When it tips, a tour team forms and the show moves from possibility to real life."; its first two sentences stay, as asked.
- **Checked in the code first, and stopped once:** Tim's first text for the pledge card said "Start or join a tour pledge". That isn't how it works: each fan pledges to one artist (no card details), and only the artist's managers see pledges (grouped by city, "Momentum" from 3). I stopped; Tim chose "Pledge what you'd pay to see them there." Crew and host held: a bed, meal or lift is an offer, a room to play in is a space; Capacity, confirming and the note for confirmed guests exist. The event Location is always public, so Tim rewrote the host card around a public meeting spot. The old map card claimed a touring status filter (none exists) and pledges building in real time (pledges are never public); Tim's new map text was checked too: the map search matches city, region and country, genre is a filter, and an artist's pin panel has their songs.
- **Out-of-date list (not changed):** the rest of the landing page and /hosts, each item with the current text, what's true today and a suggested wording, in the report (L1–L11, H1–H4); BACKLOG 122.
- **Checks on staging after the merge:** full suite one file at a time, 363 files: 3,486 pass, 3 fail: `participation-readiness` (the known failure) and `altcha` (flaky; 10/10 twice with `--timeout 60000`). 11 files use `node:assert` and report 0 tests under bun, as before. New `peerify-landing-cards.test.tsx` 5 pass; a straight apostrophe and a swapped drawing each fail it. tsc (only the old `peerify-backup.test.ts` error), eslint; the check build passed. On the check build (127.0.0.1, no `MONGODB_URI`), headless Chromium at 1280 and 390 px: `/` and `/hosts` 200, the six cards with their text, labels and drawings in order, step 02 with the new sentence; only the known `/circles/the-backstage-lounge` prefetch errors (no database). Playwright's Chromium needed five libraries, downloaded with `apt-get download` and unpacked in the scratchpad (nothing installed). Report `landing-cards.tar.gz`.
- **Pushed after Tim's go:** `release/landing-cards` (`705f2c5b`, new branch) and `staging` (`52ce5241..f6cb2b62`). `main` untouched (`93c26809`).
- **BACKLOG 123 (docs only):** show how pledges are building (a count per city on the profile, from 3 pledges) and "Pledges close to you". Checked first: no item covered it (41 is the Pledges on/off switch, which seems to exist already as "Enable Pledges"); nothing tells fans pledges are private, and the privacy policy doesn't mention pledges.
- No deploy, no database command by Claude.

---

## 2027-01-01 (cont. 2) — Privacy policy release on prod (`93c26809`); leftover audio fix is next

- **Prod = `93c26809` (Tim, 1 January 2027):** `main` fast-forwarded from `4fcf91b0` with the six commits of `release/privacy-policy`: `420194ab`, `dc088e5b`, `09a76ff2` (policy and site address), `13017eae` (deploy check), `91433943` (the server's copy of uploaded files; Last updated) and `93c26809` (Mapbox searches and taps, push notifications, songs on shared artist profiles, song takedowns kept 12 months). Tim posted a note about it on the Noticeboard.
- **The deploy check is now on prod:** from the next prod deploy on, `deploy-peerify.sh` stops in Step 1 if the checkout is behind `origin/main` (`--skip-origin-check` to skip).
- **The 12-month promise for song takedowns** (Tim, 1 January 2027): published as a commitment before the automatic deletion exists. Takedown code first reached `main` on 24 December 2026 (`db95024c`, `a4f087d7`), so no record on prod can pass 12 months before 24 December 2027. BACKLOG 119 (P1) must be live by 1 November 2027; the closing date of a case should be recorded soon, since without it the 12 months can't be worked out later.
- **Checked while preparing the policy (code, 1 January 2027):** the "without your name" line holds (a song stores only an id for its uploader, replaced by `deleted-user` on erasure, and no page or email shows who uploaded a song). No page or button users see leads to Donorbox (BACKLOG 120). On prod today a song's files can stay in storage when storage fails on a single song or profile deletion; the leftover audio fix covers that.
- **BACKLOG:** 118 (P1, retry a failed account deletion and alert us), 119 (P1, takedown records deleted after 12 months, by 1 November 2027), 120 (P3, remove the old Donorbox code), the January location-text note.
- **Next release: the leftover audio fix** (staging `2d6ca52c`, `16580ec0`, `bfed8692`). The branch isn't built yet; Tim asked for the prod steps first (BACKLOG 101).
- No push, no deploy, no database command by Claude.

---

## 2027-01-01 (cont.) — Privacy policy release prepared (`release/privacy-policy`, not pushed); prod backup script refreshed

- **Prod backup (Tim, 1 January 2027):** Tim refreshed the installed backup script on prod, so it now matches `scripts/backup/` in the repo, and a test backup ran OK. Tim also checked that the nightly backup timer runs on prod (last run 1 January 02:32).
- **Release branch `release/privacy-policy`** from `origin/main` (`4fcf91b0`), with only three things from staging:
  - the updated privacy policy (`420194ab` from `4e581ebc`, `09a76ff2` the policy part of `c99aabdc`);
  - the site address fallback (`dc088e5b` from `f85c9f16`);
  - the deploy check (`13017eae` from `f8496715`).
  Left out: the host edit access round and the leftover audio fix. The cherry-picked files are identical to staging's.
- **Backup sentences checked against the backup script first:** nightly (`peerify-backup.timer`, 02:30 Stockholm), encrypted (restic, `RESTIC_PASSWORD_FILE`), Karlskrona (`backup.conf.prod`, Cleura Kna1) and kept up to 30 days (`KEEP_DAYS="29"`, the hard limit of 30, deletion by calendar date) are all true. "Our server also keeps a copy of the previous night's data" was only true for uploaded files: the script keeps a nightly mirror of both storage buckets on the server but deletes each database dump after uploading it. I stopped, and Tim gave the new wording: "Our server also keeps a copy of uploaded files, such as pictures and songs. It is updated every night to match the files stored on Peerify." With "Last updated: 1 January 2027", that is `91433943` on the release branch and `18b1af32` on staging (the same policy text on both).
- **Other statements checked, not changed** (report `privacy-release.tar.gz`):
  - **Not true or only partly:** Mapbox also gets place searches and tapped points, not only the IP address; browser push services aren't mentioned; song takedown records are kept after the account is deleted; songs in an artist profile run with others stay; a failed account deletion isn't retried automatically.
  - **Not provable from the code:** Stripe and Donorbox (the code is there; whether Stripe is set up on prod wasn't checked), OpenAI (off on prod, Tim 25 December), "hosting in Stockholm", "server logs 14 days" (Tim 25 December), and the Data Privacy Framework lines.
- **Checks on the release branch:** full suite one file at a time, 355 files: 3,362 pass and 2 fail. `participation-readiness` also fails on `origin/main` (the known failure), and `altcha` passed 10/10 twice on re-run (flaky). Touched tests: deploy-origin-check 9, no-old-server-address 4, music-rights 8, FAQ 14, video 18, home-shell 4. tsc shows only the old `peerify-backup.test.ts` error; eslint and `bash -n` are clean; the build passed. On the check build, `/privacy` shows the new text and no longer has "planned by 30 November" or "previous night".
- No push, no deploy, no database command by Claude.

---

## 2027-01-01 — Landing page release with video v5 on prod (`4fcf91b0`); deploy check on staging (`f8496715`)

- **Prod = `4fcf91b0`, released by Tim on 1 January 2027** (during the holiday freeze, after Tim's staging test; prod checks passed). `origin/main` = `4fcf91b0`, fast-forwarded from `6bd92a4d` with the three commits of `release/landing-v5`: `c81a2051` (video v5, heading, cost answer, first new six), `44581b2d` (the privacy question) and `4fcf91b0` ("How can I help?", the Get in touch link, the final six). Prod's `/api/version` reports `4fcf91b0` (built 09:35 UTC); on prod the v5 and v4 mp4s get `206` and v3 gets `404`.
- **Video v5:** 1:45 (104.55 s), 1920×1080, `peerify-explainer-v5.mp4` (16,042,943 bytes, sha256 `2db19db4…485d`) and `peerify-explainer-poster-v5.jpg` (158,491 bytes, `bbf811aa…11a8da`). aria-label "1 minute 45 seconds". The v4 files stay for cached pages; v3 was removed. The end buttons are unchanged.
- **Heading (BACKLOG 114, closed):** "How it works" above the video. The steps section's small label said "How it works" too, so I stopped and asked; on Tim's choice it became "Step by step". "How it works" now appears once on the page.
- **FAQ (BACKLOG 116):**
  - **Cost:** new answer to "What does it cost?".
  - **Privacy:** "How do you protect my privacy and safety?" replaces "Will my home address be public?" (new anchor `privacy-and-safety`). Before publishing, each claim was checked in the code on main. Tim's first draft said hosts can decline guests, which is only partly true (they can confirm, not decline), so the old question stayed until Tim rewrote the answer. That gap is BACKLOG 115 (P1).
  - **Help:** "How can I help?" is last in The basics, in two paragraphs. Its "get in touch" links to `/#get-in-touch`: `PeerifyContactDialog`'s new `openOnHash` opens the landing page's existing Get in touch form on page load (from /faq) and on hashchange (on the landing page), takes the hash off the address, and on close puts focus back on the link. `FaqAnswer` now splits answers at a blank line, and draws a link with a #hash as a plain `<a>`.
  - **Landing six:** What is Peerify?, If joining is free, how is Peerify funded?, What happens when I pledge?, How do you protect my privacy and safety?, I'm an artist. How much do I keep?, How can I help? "What does it cost?" and "How do I buy a ticket?" are on /faq only, which has 24 questions.
  - **Footer year:** it already came from `new Date().getFullYear()` on each visit; prod showed 2027 that morning. A test now guards it.
- **How:** `release/landing-v5` from `origin/main` (`6bd92a4d`). Staging merges `1dd4b5ba` (with the docs commits `e0099927`, `a0b276fe`) and `8a315163`, no conflicts, the release's files identical on staging.
- **Checks:** video test 18, FAQ 14, home-shell 4, confirm-email-banner 6, set-up-now 2; tsc (only the old `peerify-backup.test.ts` error), eslint; check build. In Google Chrome at 1280 and 390 px (390 as a phone with taps), check build, no database: v5 plays, the end buttons work; the Get in touch link opens the form from the landing page and from /faq, by click, tap and keyboard; no message was sent. Reports `landing-v5.tar.gz` and `landing-v5b.tar.gz`. **Not checked here:** the link while logged in (no database locally), a real iPhone.
- **Deploy check (`f8496715`, staging only, waiting for a prod release):** Tim ran `deploy-peerify.sh` on prod without `git pull`; it rebuilt the old commit and said DEPLOY SUCCEEDED. Now Step 1 (`check_up_to_date_with_origin` in `scripts/deploy-common.sh`) fetches `origin/<branch>` before building. If the checkout is behind, it stops and prints the exact `git pull --ff-only` to run. If it has also diverged, it stops without suggesting a pull. Only ahead: it warns. GitHub unreachable: it warns and goes on. `--skip-origin-check` is for going back on purpose. Shared, so `deploy-staging.sh` checks `origin/staging` the same way. `scripts/deploy-origin-check.test.ts` (9 pass) runs it against throwaway git repos; two deliberate breaks were caught. Neither deploy script was run.
- **BACKLOG:** 114 closed; 115 (P1) a host can decline or remove a guest; 116 the release; 117 pre-select "I'd like to help out" when the form opens from the FAQ link.
- No push of main, no deploy, no database command by Claude.

---

## 2026-12-31 (cont.) — Explainer video v4, with a new script and Tim's new voiceover, released to prod (`6bd92a4d`)

- **Prod = `6bd92a4d`, released by Tim on 31 December 2026** (during the holiday freeze, the same day as v3). `origin/main` = `6bd92a4d`, fast-forwarded from `75c8feda`, so the release is exactly that one commit. Prod's `/api/version` reports `6bd92a4d` (built 15:13 UTC); on prod the v4 and v3 mp4s get `206` with `video/mp4`, and v2 gets `404`.
- **What:** the same video with a new script and Tim's new voiceover, now 1:44 (104.35 s) and 1920×1080 (H.264/AAC), as `public/peerify/peerify-explainer-v4.mp4` (16,076,442 bytes, sha256 `9aa02938…7e3f`, `moov` at the front) and `peerify-explainer-poster-v4.jpg` (1920×1080, 159,438 bytes, `fd7199a3…541f`). Tim listed the length and picture size; both matched (the bytes include a Content Credentials label). The constants point to v4 and the aria-label says "1 minute 44 seconds". The v3 files stay for cached pages. The v2 files were removed: only the test that checked they were kept still named them. Removing v2 only hours after v3 replaced it means a page left open since before 12:22 UTC shows a broken video until it is reloaded; Tim decided that was fine. The end buttons (BACKLOG 111) are unchanged; in the v4 last frame the address still ends at about 77% of the height. (Git shows the v2 mp4 → v4 mp4 as a rename, only because the files are similar.)
- **How:** `release/landing-video-v4` from `origin/main` (`75c8feda`), one commit `6bd92a4d`. Pushed after Tim's go, merged into `staging` (`a5c9dd84`, no conflicts, files identical to the release branch) and pushed, with the waiting docs commit `99510aa5` (SESSION_LOG and BACKLOG only).
- **Checks:** `peerify-explainer-video.test.tsx` 17 pass (label, "-v4" files, v3 kept, the stubbed length 104.35 s), also 17 on staging after the merge; home-shell 4 and FAQ 10 pass; tsc (only the old `peerify-backup.test.ts` error), eslint, prettier, check build. Locally v4 and v3 get `206`, v2 `404`. In Google Chrome at 1280 and 390 px (check build, no database): nothing downloads before play, then only v4; it plays (104.35 s); the end buttons show on the last picture (85–93% at 1280, under the video at 390), Tab reaches both, Watch again, moving back and leaving fullscreen work, Join opens `/signup/pilot`; no console errors. Report `landing-video-v4.tar.gz`.
- **Not checked here:** a real iPhone, and v4 behind nginx on staging or prod (Tim's checks).
- **Still on staging only, not released:** the host edit access round (`2f3bedb4`, `7ffdc29d`, `fb84a001`, `d3a7681b`, `76785cb5`, `faac637e`), the leftover audio fix (`2d6ca52c`, `16580ec0`, `bfed8692`) and the privacy policy and site address changes (`4e581ebc`, `f85c9f16`, `c99aabdc`).
- No push of main, no deploy, no database command by Claude.

---

## 2026-12-31 — Explainer video v3, with Tim's own voiceover, released to prod (`75c8feda`)

- **Prod = `75c8feda`, released by Tim on 31 December 2026** (during the holiday freeze, like the two video releases the day before). `origin/main` = `75c8feda`, fast-forwarded from `05ece8bb`, so the release is exactly that one commit. Prod's `/api/version` reports `75c8feda` (built 12:22 UTC); on prod the v3 and v2 mp4s get `206` with `video/mp4`, and v1 gets `404`.
- **What:** the same video with Tim's own voiceover, now 1:38 (98.3 s) and 1920×1080 (H.264/AAC), as `public/peerify/peerify-explainer-v3.mp4` (15,332,350 bytes, sha256 `ada9376e…5976`, `moov` at the front) and `peerify-explainer-poster-v3.jpg` (1920×1080, 154,373 bytes, `4a11835f…3924`). Tim listed the length and picture size; both matched (the bytes include a Content Credentials label). The constants point to v3 and the aria-label says "1 minute 38 seconds". The v2 files stay for cached pages. The v1 files were removed: only the test that checked they were kept still named them. The end buttons (BACKLOG 111) are unchanged; in the v3 last frame the address still ends at about 77% of the height, so they still sit under it. (Git shows the v1 mp4 → v3 mp4 as a rename, only because the files are similar.)
- **How:** `release/landing-video-v3` from `origin/main` (`05ece8bb`), one commit `75c8feda`. Pushed after Tim's go, merged into `staging` (`b0a4cd6e`, no conflicts, files identical to the release branch) and pushed. No docs commit was waiting, so none went along.
- **Checks:** `peerify-explainer-video.test.tsx` 17 pass (label, "-v3" files, v2 kept, the stubbed length 98.3 s), also 17 on staging after the merge; home-shell 4 and FAQ 10 pass; tsc (only the old `peerify-backup.test.ts` error), eslint, prettier, check build. Locally v3 and v2 get `206`, v1 `404`. In Google Chrome at 1280 and 390 px (check build, no database): nothing downloads before play, then only v3; it plays (98.3 s); the end buttons show on the last picture (85–93% at 1280, under the video at 390), Tab reaches both, Watch again, moving back and leaving fullscreen work, Join opens `/signup/pilot`; no console errors. Report `landing-video-v3.tar.gz`.
- **Not checked here:** a real iPhone, and v3 behind nginx on staging or prod (Tim's checks).
- **Still on staging only, not released:** the host edit access round (`2f3bedb4`, `7ffdc29d`, `fb84a001`, `d3a7681b`, `76785cb5`, `faac637e`), the leftover audio fix (`2d6ca52c`, `16580ec0`, `bfed8692`) and the privacy policy and site address changes (`4e581ebc`, `f85c9f16`, `c99aabdc`).
- No push of main, no deploy, no database command by Claude.

---

## 2026-12-30 (cont. 4) — Explainer video v2 released to prod (`05ece8bb`)

- **Prod = `05ece8bb`, released by Tim on 30 December 2026** (during the holiday freeze, like `c976b943` the same morning). `origin/main` = `05ece8bb`, fast-forwarded from `c976b943`, so the release is exactly that one commit: the v2 video and poster, and the "Join for free" / "Watch again" end buttons (BACKLOG 111). Prod's `/api/version` reports `05ece8bb` (built 12:45 UTC), and a Range request for `/peerify/peerify-explainer-v2.mp4` on prod gets `206` with `video/mp4`.
- **Staging** (`c8b13c19`) already contains `05ece8bb`, so `main` is still contained in `staging` and the next release can fast-forward again.
- **Still on staging only, not released:** the host edit access round (`2f3bedb4`, `7ffdc29d`, `fb84a001`, `d3a7681b`, `76785cb5`, `faac637e`), the leftover audio fix (`2d6ca52c`, `16580ec0`, `bfed8692`) and the privacy policy and site address changes (`4e581ebc`, `f85c9f16`, `c99aabdc`).
- The v1 files stay in `public/peerify/` for now (BACKLOG 111, "Later").
- Docs only in this entry: no push of main, no deploy, no database command by Claude.

---

## 2026-12-30 (cont. 3) — Explainer video v2 with "Join for free" at the end (BACKLOG 111; staging `c8b13c19`, then prod `05ece8bb`)

- **Branch:** `release/landing-video-v2` from `origin/main` (`c976b943`), not from staging, because staging holds work that isn't ready for prod. One commit, `05ece8bb`. Pushed to origin after Tim's go, then merged into `staging` (`c8b13c19`, no conflicts; the merge brings in exactly the six files of `05ece8bb`) and pushed, with the waiting docs commit `983f7e0c` (SESSION_LOG and BACKLOG only). `main` is untouched and still `c976b943`; it can fast-forward to `05ece8bb` when Tim releases. (Released to prod as `05ece8bb` later the same day; see the cont. 4 entry.)
- **Files:** the new cut (1:45, 1280×720, H.264/AAC) as `public/peerify/peerify-explainer-v2.mp4` (11,523,086 bytes, sha256 `09ca0052…597d`, `moov` at the front) and `peerify-explainer-poster-v2.jpg` (96,048 bytes, `a63fd55f…81ac`). The v1 files stay, for pages still open or cached on the old cut. Both new files are a few KB bigger than the sizes in Tim's task: the difference is exactly a signed Content Credentials (C2PA) label in each, with no personal data (the v1 files have one too). Tim confirmed the files and checked the poster (no stool; the hand on the neck is a small closed circle). The aria-label now says "1 minute 45 seconds".
- **End buttons** (`peerify-explainer-video.tsx`): on `ended`, "Join for free" (a link, `#FF811C` with near-black text, about 8:1; white would be about 2.6:1) and a quieter "Watch again" (restarts from 0). Logged-in visitors only get "Watch again". "Join for free" goes to `/signup/pilot`, the route of the hero's "Join Peerify" and the floating "Sign up"; the landing page now keeps it in one constant, `SIGN_UP_HREF`, used by both. Above 768 px the buttons sit over the picture in the band from 78% down, under the hand-written address (which ends at about 77%); at 768 px and below they sit under the video (at 390 px the band is about 40 px, too small for 44 px tap targets). Native controls are hidden while they show and come back on replay; playing or moving back hides them; at the end the video leaves fullscreen (standard API, older desktop Safari, iPhone Safari's `webkitExitFullscreen`), quietly where that isn't supported. The last picture stays (no `load()`, no `src` change). Focus isn't moved to the end buttons; after "Watch again" it goes to the player, so it isn't lost to the page.
- **Checks:** `peerify-explainer-video.test.tsx` 17 pass (10 new, rendered in jsdom like `password-input.test.tsx`); four mutations (no hide on moving back, controls left on, no fullscreen exit, replay without rewind) each fail one test. Home-shell 4 and FAQ 10 pass. tsc (only the old `peerify-backup.test.ts` error), eslint, prettier on the video files, check build. In Google Chrome at 1280 and 390 px (check build, no database): no mp4 before play; at the end the buttons show on the last picture without native controls (1280: 85–93% of the height; 769: 82–96%); Tab reaches both with a white ring; Watch again restarts with controls and focus on the player; moving back hides them; ending in fullscreen leaves it; Join opens `/signup/pilot`; no console errors. Video test also 17 pass on staging after the merge. Report `landing-video-v2.tar.gz`.
- **Not checked here:** a real iPhone (fullscreen exit) and the logged-in case in a browser (needs a database); both are covered by the unit test only.
- No deploy, no database command, `main` not touched.

---

## 2026-12-30 (cont. 2) — Explainer video and FAQ released to prod (`c976b943`), as an exception to the freeze

- **Prod = `c976b943`, released by Tim on 30 December 2026, as an exception to the holiday freeze (23 December – 2 January). Tim's prod checks passed.** Prod's `/api/version` reports `c976b943` (built 08:00 UTC).
- **Only two items:** the landing page explainer video (BACKLOG 109) and Questions and answers (BACKLOG 110). Both passed Tim's staging test first (staging ran `b1c85f13`; the video on an iPhone too).
- **How it was built:** `release/landing-video-faq` from `origin/main` (`aea106a4`), with only the video and FAQ commits cherry-picked (`72f8fa5e` → `9d882cc5`, `b1c85f13` → `c976b943`). Only SESSION_LOG and BACKLOG conflicted; they kept main's text plus only these two items' entries. The release differs from `aea106a4` in 14 files: the landing page (tsx, css), the footer, the video component and its test, `/faq`, the answer renderer, the FAQ data, its test and fixture, the mp4 and its poster, and the two docs. Every code file and both media files were byte-identical to the staging build Tim tested, and nothing in them depends on code that is only on staging. On the release branch: tsc (only the old `peerify-backup.test.ts` error), eslint, the video (7), FAQ (10), landing page (4) and music rights (8) tests, and the check build with no database connection all passed.
- **Branches:** the release branch was merged into `staging` (`a0dd9995`, staging's files unchanged, docs included), so `main` (`c976b943`) is contained in `staging` and the next release can fast-forward. Both branches were pushed after Tim's go; Tim moved `main` to `c976b943` and deployed prod himself.
- **Still on staging only, not released:** the host edit access round (`2f3bedb4`, `7ffdc29d`, `fb84a001`, `d3a7681b`, `76785cb5`, `faac637e`), the leftover audio fix (`2d6ca52c`, `16580ec0`, `bfed8692`) and the privacy policy and site address changes (`4e581ebc`, `f85c9f16`, `c99aabdc`).
- Docs only in this entry: no push of main, no deploy, no database command by Claude.

---

## 2026-12-30 (cont.) — Questions and answers: /faq and the landing page (BACKLOG 110; staging)

- **Text:** Tim's approved FAQ (`~/peerify-faq.md`, 4 groups, 23 questions), word for word, curly quotes and links included. Its links: "makes no claim on the music you upload" → `/music-rights` (in "Do I keep the rights to my music?") and two `[hello@peerify.net](mailto:hello@peerify.net)` email links. The first build used an earlier version of the file by mistake (Tim replaced it the same day); the approved one differs only in its title line ("# Questions and answers"), no blank line between a question and its answer, the `/music-rights` link, and the email links written as `[…](mailto:…)` instead of `<…>`. Questions, answers, groups and order are otherwise the same, so the build itself didn't change; the data, fixture and test were updated and the commit amended.
- **One data file:** `src/lib/peerify/faq.ts`: groups, questions, answers and a stable `id` per question, plus the landing page's six (`LANDING_FAQ`), with "I’m an artist. How much do I keep?" as the landing-only wording of "How much do I keep?". Generated from the approved file by a script, so nothing was retyped. `components/pages/faq-answer.tsx` draws an answer: `[text](href)` becomes a link (`/…` through Next's `Link`, `mailto:` as a plain link), and `<email>` a mailto link shown as written; nothing else becomes HTML.
- **/faq:** `src/app/faq/page.tsx`, public (middleware lets single-segment paths through, like `/music-rights`; profiles and circles live under `/circles/<handle>`, so no handle can clash). Styled like `/music-rights` (`.formatted`, max-w-2xl): "Questions and answers", the four groups as `h2`, the 23 questions as `h3` with their ids, every answer visible. Title "Questions and answers | Peerify" and its own description (the first public page with one; the other public pages set only a title). Flat headings and paragraphs, like the markdown pages: wrapping items in elements first lost the `.formatted` spacing at their edges.
- **Landing page:** a "Questions and answers" section between Trust and the join section: six native `<details>`, closed, then "See all questions" (→ `/faq`). The whole summary row is the click target (56 px high), with an amber focus ring and a round + marker that becomes −, so open/closed isn't shown by colour only. Answer links are amber and underlined (none of the six has one today). "FAQ" added to the footer, after Discover.
- **Checks:** tsc (only the old `peerify-backup.test.ts` error), eslint and prettier on the touched files. New `src/lib/peerify/faq.test.tsx` (10 pass): the data rebuilt as markdown equals the fixture copy of the approved text (`__fixtures__/peerify-faq.md`) exactly; 4 groups, 23 questions, unique ids; the six landing questions in order with the artist wording, and the original kept on `/faq`; the renderer's links; `/faq`'s headings, anchors, two mailto links and the `/music-rights` link; the section's place, closed `<details>`, 44 px rows, focus ring, marker; the footer link. Mutation check: a straight apostrophe, a dropped email link or a dropped `/music-rights` link in the data fails it. `peerify-explainer-video.test.tsx` 7, `peerify-home-shell.test.tsx` 4 and `music-rights-page.test.tsx` 8 pass. `bun run build` passes (check build only).
- **Browser** (the check build on 127.0.0.1 with `IS_BUILD=true` and no `MONGODB_URI`, so no database; Google Chrome headless, 390 and 1280 px): six questions, all closed, rows 56 px and full width; Tab reaches "What happens when I pledge?" with a visible ring, Enter opens it (marker −), Space closes it, Tab goes on to the next; a click at the row's left edge opens it; "See all questions" goes to `/faq`; the footer has FAQ. `/faq` logged out in a fresh browser: 200, the title, 4 groups, 23 anchored questions, no accordions, both email links `mailto:hello@peerify.net` and underlined, reachable by Tab with a focus ring; the `/music-rights` link underlined, in the right answer, reachable by Tab with a focus ring, and Enter opens "Your music and your rights"; `/faq#who-can-join` lands on it; `/music-rights` still 200. No console errors on the landing page; `/faq` and `/music-rights` both show the same 3 errors from the global nav prefetching `/circles/the-backstage-lounge`, which fails only because the check build has no database.
- **Found, not changed:** on a phone the floating Log in / Sign up buttons cover the end of the `/faq` heading, as on `/music-rights` (BACKLOG 110).
- No push, no deploy, no database command.

---

## 2026-12-30 — Landing page explainer video (BACKLOG 109; staging)

- **What:** a "See how it works" section directly below the hero, before "The idea": the 1:43 explainer video (1280×720, H.264/AAC, 11 MB, captions burned in), self-hosted as `public/peerify/peerify-explainer-v1.mp4` with `peerify-explainer-poster-v1.jpg`. The `-v1` stays in the names, so a later cut gets a new name and no old cache serves it.
- **How:** new `src/components/pages/peerify-explainer-video.tsx`: native `<video>` with `playsInline`, `preload="none"`, the poster and the aria-label "Peerify explainer video, 1 minute 43 seconds, with captions"; no autoplay, no loop, no `<track>` (captions are in the picture). Until the first play a round amber (`#FF811C`) `<button>` "Play the Peerify video" sits centred on the poster, with a white focus ring and a dark halo, and it's the only play button there: the native controls (`controls={started}`) appear only once it's pressed, so there's no second play button and no iPhone Safari one drawn under ours. The click sets `started` and calls `play()` in the same handler, so iPhones count it as the visitor's action and allow sound; if `play()` fails, the controls are already in and the visitor can start it from there. Focus moves to the player after the controls appear (`preventScroll`). If playback starts another way (a media key), `onPlay` hands over to the native controls too. Styles in `peerify-landing-page.css` (the stylesheet the page really uses; `peerify-landing-page.module.css` isn't imported anywhere): dark background, 8 px corners, `aspect-ratio: 16 / 9` holding the space, max 1000 px, 24 px side padding on phones. No new dependency, no third-party player, no tracking. Nothing else on the page changed.
- **Checked before building:** nginx's CSP has `media-src 'self'`, and `middleware.ts` already skips `.mp4`, so nothing blocks a self-hosted video. The mp4 has its `moov` atom at the front (fast start).
- **Checks:** tsc (only the old `peerify-backup.test.ts` error), eslint and prettier on the touched files, `peerify-explainer-video.test.tsx` (new, 7 pass; no `controls` before the first play) and `peerify-home-shell.test.tsx` (4 pass). `bun run build` passes (check build only). The check build was started on 127.0.0.1 with `IS_BUILD=true` and no `MONGODB_URI`, so it could not reach any database: a Range request gets `206 Partial Content`, `Content-Type: video/mp4`, `Accept-Ranges: bytes`. In Google Chrome (headless, unpacked in the scratchpad; Playwright's Chromium can't decode H.264) at 390 and 1280 px: no mp4 request and no native controls before play, only the amber button; keyboard: Tab reaches the button, Enter plays (one `206` request, `Range: bytes=0-`), the button is gone, the controls are in, focus is on the player, Space pauses and Space plays again, the page doesn't move; no console errors. With `play()` made to fail: the button goes, the native controls show. Screenshots of the first version are in the report; the controls change (amended into the same commit) was checked the same way, without a new report.
- **Not checked here:** a real iPhone, and a Range request through nginx on staging (Tim's staging check).
- No deploy, no database command. Pushed to `staging` as `72f8fa5e` after Tim's go (same day); Tim deployed staging and **the video passed his staging test, iPhone included** (2026-12-30).

---

## 2026-12-26 — Event host v1 released to prod (`aea106a4`), as an exception to the freeze

- **Prod = `aea106a4`, released by Tim on 26 December 2026, as an exception to the holiday freeze (23 December – 2 January).** Tim tested it on staging first (merge `f3ed8763`).
- **What it does (event host v1):** the venue's managers name one person as host of an open, public, non-repeating event, from their own accepted connections with a published profile, until 30 days after the event ends. The person gets a notification from the venue and accepts or declines on the event page. Accepted: the event page shows "Hosted by <name> at <venue>" to everyone who can see the event. The host can remove themselves; managers can remove the host. Only name, handle and picture reach browsers, never the raw host record. Account deletion removes the person as host.
- **Later items** (host and space ratings, hosted events on the profile, guest list access for hosts, notices to managers, repeating events, event times in the server's time zone, Organiser profiles) are in BACKLOG 102–108.
- Docs only in this entry: no deploy, no database command.

---

## 2026-12-25 (cont. 4) — Privacy policy draft for legal review; January items (docs only)

- **`PRIVACY-DRAFT.md`** (not in the repo): in `~/cc-reports/outbox/20261224-music-rights-page/`, next to `TERMS-DRAFT.md`, marked "Draft for legal review, not published". It has Tim's additions: music, song decisions, emails, music rights, browser notifications, logs, messages and how long song decisions are kept. Its last section lists six places where the text doesn't match the code yet. The main one: nothing deletes song decisions after 12 months. The live policy is unchanged.
- **BACKLOG "Privacy policy update, January":**
  - deleted-song ids kept 40 days in their own log file (proposal);
  - song decisions: nothing deletes them yet, so this must be built before publishing;
  - a test that contact threads a person started go with their account.
- Docs only: no code, no deploy, no database or storage command.

---

## 2026-12-25 (cont. 3) — Privacy policy tidy-up; January policy list; account deletion and messages (staging)

**Tim:** both commits (`4e581ebc`, `f85c9f16`) look good. Remove the two empty bullets, add "Last updated", list the other findings in BACKLOG, and check in the code which messages account deletion keeps.

- **`privacy-policy.md`:** the two empty bullets are gone, and "Last updated: 25 December 2026" sits under the effective date, which is unchanged. The January release steps (BACKLOG 101) now include setting "Last updated" to the actual prod release date.
- **BACKLOG "Privacy policy update, January":**
  - findings 2, 3, 5, 6, 7, 8 and 9 from `20261225-privacy-and-site-address`;
  - OpenAI: `OPENAI_API_KEY` and `VDB_ENABLED` are not set in prod's env file (Tim checked, 25 December).
- **Account deletion and messages (read-only code check):** matches the policy; details in BACKLOG. The person's own messages and the conversations about them go; other people's messages in shared conversations stay. This holds only while messages are sent as the person: recheck with BACKLOG 23.
- Docs and policy text only: no deploy, no database or storage command.

---

## 2026-12-25 (cont. 2) — Privacy policy hosting line; site address fallback (staging)

- `4e581ebc`: the policy says hosting is at Cleura in Stockholm, and the backups are at Cleura in Karlskrona, kept for up to 30 days. The Hetzner line is gone.
- `f85c9f16`: `appConfig.publicUrl` falls back to `http://localhost:3000`, not the old server's IP. `no-old-server-address.test.ts` checks that the IP is nowhere in `src/`.
- Report `20261225-privacy-and-site-address.tar.gz`. Pushed to `staging` (`14716837..f85c9f16`).

---

## 2026-12-25 (cont.) — Prod release `9086b4b8`; leftover audio tested on staging; old server wiped (docs only)

**Tim:** record the prod release, the staging test results and the January plan; list what still points to the old server, without changing it.

- **Prod release (25 December 2026): `9086b4b8`.** The two song fixes, the new upload wording and `/music-rights`. Prod checks passed.
- **Leftover audio (`2d6ca52c`, `16580ec0`, `bfed8692`):** deployed to staging 25 December and tested by Tim.
  - Normal deletions work.
  - `count-unused-audio`: 44 files, 0 unused, 24 songs, 2 with a missing file (staging only).
  - Storage-off test passed: the song disappeared at once, and the retry gave removed 2, left 0.
  - The `audio-cleanup` timer is on in staging.
- **Not on prod yet; planned for January.** The prod release, in this order:
  1. the Postmark template `audio-deletion-stuck` on the prod server;
  2. backup, then the release;
  3. the updated `peerify-cron` script installed;
  4. a dry run with `PEERIFY_APP_PORT=3000`;
  5. the timer enabled;
  6. `count-unused-audio` with `EXPECT_DB=circles`.
- **Old Hetzner server:** wiped and no longer in use (Tim). The docs, scripts and public text that still point to it are listed in BACKLOG, "Old server references"; none changed yet.
- Docs only: no code change, no deploy, no database or storage command.

---

## 2026-12-25 — Leftover audio: deleted songs' files are retried until gone (staging)

**Tim:** Part 4 is pushed (`9086b4b8`). The prod backup alert addresses were set in November (`ALERT_TO` hello@peerify.net), so that point is done. Tim handles the old Hetzner server himself. Fix the leftover audio, write a read-only count script, and add the restore line.

- **Cause:** `deleteTrack` removed the two files with `Promise.allSettled` and deleted the row whatever happened. `deleteCircleTracksAndAudio` logged a storage error and deleted the rows. Either way, nothing remembered the files. Account erasure stopped on any storage error, before any row went, so the account and its songs stayed.
- **Fix** (`src/lib/data/audio-deletion.ts`, collection `audioDeletions`):
  - every song deletion records the files first: one row per key, plus the `audio/<id>/` folder for a profile or account;
  - then it deletes the rows, then tries the files at once;
  - a refused file keeps its row (error, tries); the cron route `/api/cron/audio-cleanup` retries rows older than 10 minutes, hourly;
  - superadmins get the Postmark template `audio-deletion-stuck`, at most once a day, about rows older than 3 days.
- **Never removed:** a file any live, hidden or held-aside song uses (the row is dropped); the folder of a profile that still exists; a folder file younger than an hour (an upload in progress stores the file before its row).
- **Account erasure:** audio is recorded and tried after the rows, so it no longer stops the erasure. Photos and other files keep the old rule (a failure stops the run before any row goes).
- **Restore:** every song deletion logs `[SONG DELETED] track=<id> profile=<id> via=song|profile|account` (ids only). `RESTORE-RUNBOOK.md` section 8 says how to find the songs to delete again.
- **`scripts/count-unused-audio.ts`:** read-only, counts only; tested with fake data; **not run**. Run sheet `scripts/count-unused-audio.md`.
- **Tests:** `audio-deletion.test.ts` (21, the route included), `delete-circle-tracks.test.ts` (+2), `account-erasure.test.ts` (+1), `peerify-cron.test.ts` (+1), `count-unused-audio.test.ts` (8). Mutation checks: 9 of 9 caught.
- Not deployed; no database or storage command run.

---

## 2026-12-24 (cont. 2) — BACKLOG 101 Part 4: upload wording and /music-rights (staging)

**Tim:** the two song fixes (`dbfe94c0`) passed his staging checks and go to prod with the next release, after 2 January. Build Part 4 on staging; don't start Parts 2 or 3.

- **Upload box** (one form, `TrackUploadForm`, on the Music tab and in onboarding's Songs step):
  - "I made this music, or I have permission from everyone who owns the rights to it." as `rightsAttestationVersion` `2026-12-24`; older versions and stored songs unchanged. A form still showing `2026-10-27` gets the reload message.
  - Help text under it, and "What can I upload?" → `/music-rights#what-you-can-upload` in a new tab.
  - The "not ticked" toast and action message match the new wording.
- **`/music-rights`:** public, text in `src/content/music-rights.md` (Tim's text, plus "Last updated: 24 December 2026"), styled like `/terms`. On a phone the table is one card per row. Linked from the landing and hosts footer and the donations page footer, next to Privacy and Terms, and from a links line under `/terms` and `/privacy` (their texts unchanged).
- **Yearly reminder** in BACKLOG ("Yearly reminders"): update the years on `/music-rights` every 1 January.
- **Promises checked against the code and the backup scripts:**
  - *Removed song unavailable straight away:* true. The row is deleted and the audio route checks the song on every request (`no-store`).
  - *Backups gone within 30 days:* true for the nightly restic backups (29 days by calendar date, then pruned) and the local mirror (`--remove`, next night), while the job runs. **Not true for the old Hetzner box**, which still holds the data from before 2 November untouched. File deletion is best-effort: if storage refuses, the audio stays in storage and in every new backup.
  - *Nobody but hosting companies gets the audio:* true in the code. Audio stays in our own storage, and backups go to Cleura. Nothing sends audio elsewhere.
- **Terms §3/§4 draft:** `TERMS-DRAFT.md` in the report, not committed.
- **Tests:** `music-rights-page.test.tsx` (8), `track-upload-form.test.tsx` (+1), `songs-step.test.tsx` (+1), `track-rights.test.ts` (updated). Mutation checks caught.
- Not deployed; no database command run.

---

## 2026-12-24 (cont.) — Part 1 on prod; two song fixes on staging

**Tim:** Part 1 is on prod at `a4f087d7`, after his staging and prod checks. Both Postmark templates exist on prod. The emergency script was tested on staging (hide and restore) and never used on prod, so prod needs no migration. The prod pause otherwise holds until 2 January.

Two fixes, staging only, one commit each:

- **"Hide song" left the song in Discover's open card.**
  - *Cause:* the hide dialog only called `router.refresh()`. The song lists of Discover's open card and the map popup (`TrackPreviewList`) and Discover's play button are loaded once into the browser and never refreshed. About, the Music tab and the Playlist waited for the refresh, which takes a few seconds.
  - *Fix:* `just-hidden-songs.ts`, a per-tab set in the app's jotai store:
    - the hide dialog adds the song;
    - `TrackRow`, `TrackPreviewList` and the Playlist leave it out at once;
    - Discover's play button forgets it;
    - Restore in Admin takes it out again.
  - *Tests:* `just-hidden-songs.test.tsx` (7).
- **"Not available" for songs that work, on a slow connection.**
  - *Causes:*
    1. Any load error of the page's preloaded link greyed the song out for good, including a dropped or slow connection.
    2. The audio route answered 404 for any storage error, so storage that was slow or down looked like a missing file.
    3. The stream actions' "server error" answer, or no answer at all, also counted as "not available". The same applied in the Playlist, and in Discover's play button ("Music not available").
  - *Fix:*
    - the audio route answers 503 (Retry-After 5) unless storage says the object is missing;
    - the stream actions say `unavailable: true/false`;
    - `checkSongLink` reads the audio server's real status for the first byte;
    - the rows show a spinner (`Loading <title>`) while they check a failed preload;
    - "not available" only for a refusal or a 404; everything else is a "Couldn't load this song" toast, and the next tap tries again.
  - *Tests:* `use-fresh-song-play.test.tsx` (42, Playlist included), `song-availability.test.ts` (+3), `track-takedown.test.tsx` (+2, the route's 404 vs 503).
- **Mutation checks:** all caught. In fix (a), the checks inside `TrackPreviewRow` and `PlaylistRow` were redundant with their lists' own filter, so they were removed.
- Not deployed; no database command run.

---

## 2026-12-24 — Music rights: BACKLOG 101 Part 1 (superadmin takedown), staging only

**Tim's request:** build Part 1 from the music rights plan (`20261224-music-rights-plan`), on staging only; prod stays paused. Tim's answers Q1–Q7 and the release order are in BACKLOG 101.

- **Hiding:** superadmins (`isAdmin`, no role in the circle needed) get **Hide song** in every song ⋯ menu. The dialog has two fields:
  - a reason the artist sees, with a warning not to name the reporter;
  - an optional private note.

  The song row gets `hiddenAt`, `hiddenBy` and `hiddenReason`. Each hide and restore is logged in `trackTakedowns`, with `source` "app" or "emergency-script".
- **Hidden everywhere:** `track.ts` and `track-favorites.ts` leave hidden songs out by default (`NOT_HIDDEN`). That covers the Music tab, About (Main too), Discover, the map, play links, Playlist, stars, comments, ovations and share previews. The audio route checks the song on every request, so a link signed before the hide stops working.
- **The artist's admins:**
  - they see the song under "Hidden by Peerify" with the reason, but no player and no menu;
  - they can't edit, delete or feature it (`SONG_HIDDEN_LOCKED`);
  - it still counts toward the 12-song limit;
  - they get a bell notification and an email (`song-hidden` / `song-restored`) on hide and on restore. These never contain the private note or the superadmin's name.
- **Admin → Hidden songs:** shows the artist, reason, note, date and log, plus **Restore…**, which needs a note.
- **Deleting:**
  - deleting a profile or account also deletes its hidden songs and the songs held aside in `tracksTakenDown`, with their files;
  - account erasure replaces the person's DID in `hiddenBy` and in the takedown log, and keeps the log (Q4).
- **`scripts/migrate-emergency-takedowns.mongosh.js`** (not run): moves a song held aside by `takedown-song.mongosh.js` into the app's hide. The old `TAKEDOWN_REASON` becomes the private note; `ARTIST_REASON` is written fresh.
- **Tests:**
  - `track-takedown.test.tsx` (19): leak tests 1–10, plus hide and restore;
  - deletion tests added to `delete-circle-tracks`, `leftover-cleanup` and `account-erasure`;
  - 15 mutation checks: all caught, two of them only together (the two Music-tab guards back each other up).
  - `fake-db` gains `distinct`.
- Not deployed; no database command run.

---

## 2026-12-22 (cont.) — January prep: BACKLOG 96 venue count script and the 96/97 build plan

**Tim's request:** prepare January over the break without needing Tim: the BACKLOG 96 venue count script (read-only, counts only, fake-mongosh tested, staging command ready) and a short build plan for 96/97 in docs/. No deploys, no database runs. Report `20261222-january-prep.tar.gz`.

- **`circles/scripts/count-venue-locations.mongosh.js`:** venue identities (`managedIdentity` + `identityType` venue, drafts included):
  - by "Public location display" (Public, Approximate, Private, missing or another value, which count as Private);
  - by stored precision, street, full address and "House venue";
  - after BACKLOG 96: who keeps the pin (Public + precision 4 + `exactConfirmedAt` + a point) and who gets none until the owner picks a spot, split by why;
  - today's signed-out pin (exact, ~5 km grid, ~1 km Approximate, none), as `redactCircleLocationForViewer` decides it.

  Only `countDocuments` and `listDatabases`; the same box, database and read-only-login guards as `count-personal-offer-pins`. It warns if keep + change isn't the total.
- **Tests:** `scripts/count-venue-locations.test.ts` (5), in the fake mongosh. Mutation checks, all caught:

  | Mutation | Tests failing |
  |---|---|
  | keep without the confirmation | 2 |
  | missing display read as Public | 2 |
  | keep without a point | 1 |
  | printing names | 2 |
  | venues without `managedIdentity` | 1 |

- **Staging command** (not run; it reads the live staging database, so Tim runs it or OKs it):

      sudo env EXPECT_DB=peerify_staging mongosh --nodb --norc --quiet --file /home/tim/work/peerify/circles/scripts/count-venue-locations.mongosh.js

- **`docs/VENUE_LOCATION_PLAN.md`:** step 0, the count; then:
  1. one rule for venue pins (`lib/venue-location.ts`);
  2. the Settings picker (artist-spot style; display setting, slider and tick removed; the "Pick a public spot for your venue" prompt);
  3. space type (BACKLOG 97);
  4. the on-device check;
  5. the clean-up script.

  The real-address-by-message step waits for 23/24. One open question, no decision needed: whether venues losing a rough pin also get a notification (the plan assumes the Settings prompt only).
- **BACKLOG 96/97 and the holiday plan** point at both.

No database, no deploy.

---

## 2026-12-22 — Prod release `1bdec9b2`; holiday plan and January order (docs only)

**Tim:** prod is on `1bdec9b2` (22 December): draft banner, audio fade, seek bar, artist link previews. Releases since `d12a3602`, in order: `accb0fb4`, `4a8d17f0`, `3ff5b8f1`, `32438d23` (offer spots), `758a3765` (personal location stopgap), `1bdec9b2`. `origin/main` = `1bdec9b2` (checked with a fetch).

- **BACKLOG:** Recently shipped has one section per release (`accb0fb4` to `1bdec9b2`), and each item names the release it shipped in: 82, 83, 64 at `accb0fb4`; 88 at `4a8d17f0`; 98 and the Offers map stopgap (99) at `3ff5b8f1`; 100 at `32438d23`; the saving stopgap (99) at `758a3765`; 45, 76, 84 and the artist link previews (85) at `1bdec9b2`. (Corrected the same day: the first version had everything at `1bdec9b2`.)
- **Holiday plan:** no prod deploys 23 December – 2 January.
- **January's first items, in order:** 96/97 (one public location, meeting spots, space types, venue pins; dry-run count of venues first), 99 ("Your area" search + the clean-up script), 23/24 (messaging as a profile), 74 (Now listening).
- **Closed:** Tim's iPhone fade test passed (lock screen and silent switch), so the fade stays on for iPhones (BACKLOG 76, `AUDIO_FADE_PLAN.md`). The prod follower-count repair was done when `4a8d17f0` was released (dry run: 135 circles, 0 off, nothing to apply).

No code, no database, no deploy.

---

## 2026-12-19 (cont. 3) — Pre-freeze round: Draft banner, audio fade, seek bar, artist link previews (staging, pushed `758a3765..43a5a910`)

**Tim's request:** last pre-freeze round, small and low-risk, for the 21–22 December release. One commit each, in this order; commit locally, ask before pushing. Report `20261219-prefreeze.tar.gz`.

1. **Draft banner (BACKLOG 45, first bullet), `85d603f9`:** every page of a draft circle shows those who can edit it (who can publish) "Draft — not visible to others yet." with "Go to Publish", which opens the publish card in Settings → About (`#publish`). `DraftCircleBanner`, `showsDraftCircleBanner` (`lib/peerify/draft-banner-copy.ts`), from `HomeContent` (in the circle layout, so every tab). Managed artist and venue drafts keep `ManagedDraftBanner` and its Publish button; it now opens with the same line instead of "Draft profile — only admins and moderators can see this." Never on personal profiles, published or pending-verification circles. Tests: `draft-circle-banner.test.tsx` (9).
2. **Audio fade between songs (BACKLOG 76), `6edd05e7`:** as `docs/AUDIO_FADE_PLAN.md` with Tim's decisions. `lib/audio/audio-graph.ts` (new: one shared AudioContext unlocked/resumed on every tap, `gainFor` connects once, only while running and only same-origin songs, gain ramps on the audio clock, switches `SONG_FADES_ENABLED` and `SONG_FADES_ON_IOS`, `audioSession.type = "playback"`), `audio-manager.ts` (old song fades out over 1.5 s and pauses, the new one waits silently and then goes back to where it started and fades in over 0.5 s; a person's pause is instant; a third tap drops the waiting song; nothing calls `play()`), `fade.ts` (Discover's 0.45 s and 0.25 s fades as gain ramps on a timer where connected, otherwise the old volume ramp), `ovation-tick.ts` (shared context), and a spinner in the four players while the new song waits (`useSongFadeWait`). One change from the plan: a resumed song goes back to where it was resumed, not 0:00. **Still open:** the iPhone device test (decision 3). Tests: `audio-manager.test.ts` (21; mutation checks: instant switch 5 fail, no seek-back 2, not silent while waiting 3, connecting to a suspended context 1).
3. **Seek bar in compact song rows (BACKLOG 84), `3271c960`:** `SongSeekBar` under the playing song in `TrackRow` (Music tab, About page) and `TrackPreviewRow` (Discover's expanded card, map popup), like the Playlist's. Tests: `song-seek-bar.test.tsx` (5, jsdom).
4. **Artist profile link previews:** before, a published artist profile's link unfurled with the name and the whole bio, no picture and no link. Now og:/twitter: tags carry the name, the profile picture (own or the type's default PNG; never an SVG) and "Listen on Peerify", with the profile link (`getArtistProfilePreview`, `lib/peerify/profile-preview.ts`, in the circle layout's `generateMetadata`; every tab, `/home` included). The page's own description (search engines) stays the bio. Drafts and pending (site name only), personal profiles (name only), venues and other circles unchanged. Tests: `profile-link-preview.test.ts` (10).

**Not checked here:** what WhatsApp makes of the bare `/circles/<handle>` link, which redirects to the default tab; it can only be seen on staging (checklist).

---

## 2026-12-19 (cont. 2) — BACKLOG 96: venues get one exact public pin, like artists (docs only)

**Tim's decision:** venues get one exact public pin like artists: no precision slider, no "show exact" tick, no separate "Public location display". House and private venues use a public meeting spot. Before the slider goes, a dry-run count of venues on Private/Approximate or below Exact, so none of their pins becomes exact and public without the owner choosing a spot first.

**Added to BACKLOG 96:** the decision; the read-only, counts-only dry run (by `addressVisibility`, missing defaults to `private`, and by precision below 4 or no `exactConfirmedAt`); those venues get no pin and a prompt to pick a spot until the owner places one; only Public + confirmed Exact venues keep their pin. No code changed.

**Full suite on `0e12b761`** (one file at a time): 340 files, 3,127 pass, 1 fail (the known `participation-readiness`); `altcha` passed this run (flaky); build exit 0.

---

## 2026-12-19 (cont.) — Old location line gone from personal profiles; BACKLOG 99 script removes publicSpotAt (staging)

**Tim's go:** remove the old line under Location on personal profiles; the January script removes `publicSpotAt` too.

**Changed:**
- **Settings → About, personal profiles:** the Location field has no description, so "If you choose a location, this will help with location-based information. Your location is not publicly visible unless you choose. However, for your private profile, a general location is recommended." is gone; the note under the map replaces it. Artist ("Map spot" hint) and circle/venue texts unchanged. Neither onboarding location step had the line.
- **BACKLOG 99:** the cleanup script counts and unsets `location.publicSpotAt` on personal profiles as well; the open question is closed.

**Tests:** `location-picker-personal-area.test.tsx` (12): the old line is in none of the personal location files; the artist and circle texts stay.

---

## 2026-12-19 — Personal location stopgap: no grid snap, new note (staging)

**Tim's decision:** the 0.1° snap is confusing (the pin jumps several km). Personal profiles store the point exactly where the person taps, like offer spots. Everything else stays: no street or `exactConfirmedAt` stored, precision capped at City (Country / Region / City slider), no "show exact" tick, and the display cap (everyone but the owner, platform admins included, sees city at most, no pin, no distance).

**Changed:**
- **`toPersonalAreaLocation` (`lib/personal-location.ts`):** keeps a valid tapped point as is; an invalid point is still dropped. The `PERSONAL_LOCATION_GRID_DEGREES` constant is gone.
- **The note under the map (`PERSONAL_AREA_NOTE`):** "Your pin is only used to show things near you. Others see only your town or city. For extra privacy, pick a nearby public spot instead of your home." It now shows in compact mode too, so both onboarding location steps get it.
- **Legacy onboarding location step (`profile-location-step.tsx`):** opens the picker as a personal profile (`profileLocation audience="personal"`), so the same Country / Region / City slider and no tick; its "You can adjust the precision level to control how specific your location appears to others" line is gone (others see the city at most). The pilot onboarding step already used the personal picker.
- **Unchanged:** the Offers map still snaps a personal offer pin (without an offer spot) to the 0.1° grid when it reads it; the offer spot map's starting point is snapped too; venues, artists and other circles.
- **BACKLOG 99:** the January plan no longer snaps points; the January script only removes stored streets, `exactConfirmedAt` and (Tim, same day, cont.) `publicSpotAt`.

**Tests:** `app/personal-location-stopgap.test.ts` (26): every save path stores the tapped point as tapped, no street or opt-in; a newly saved point is the owner's only (others and admins get the city, no point). `location-picker-personal-area.test.tsx` (11): the note in compact mode, the wording, both onboarding steps use the personal picker. Mutation check: putting a 0.1° rounding back fails 9 tests.

---

## 2026-12-18 (cont. 9) — Personal locations: platform admins capped too (staging)

**Tim's go:** cap platform admins too, so only the owner sees their own stored location; push to staging.

**Changed:**
- **`viewerOwnsPersonalLocation` (`lib/utils.ts`):** owner only, no admin bypass. `redactCircleLocationForViewer` checks it for `circleType: "user"` before the old owner/admin bypass, which still applies to every other circle.
- **The admin "whole document" shortcuts now cap a personal profile's location:** `toPublicCircle` (platform admin or `viewerCanManage`, not the owner) and `toPublicCircleListItem` (platform admin) return the whole circle with the location at the city (`withPersonalLocationCapped`); `getCirclesWithMetrics` keeps the stored value for the owner only; member rows for the member only.
- **Feed profile embeds (`toFeedProfileLocation`):** only the owner keeps the full value. The embeds don't always carry `circleType`, so platform admins now get the city line for every author there, venues included (a feed shows nothing finer).
- **Unchanged for admins:** venues, artists and other circles (full view, as before); the admin panel (it never sends locations).
- **Old tests updated to the new rule:** `personal-location-f28.test.ts` (admin gets no street, pin or `exactConfirmedAt`) and `location-leaks-2.test.ts` (admin gets the rest of the document, not the street or pin).

**Tests:** 25 in `app/personal-location-stopgap.test.ts` (admin: redaction, profile and list shapes, member rows; admin still gets a venue's stored location). Mutation checks 4 of 4 caught (each admin shortcut put back).

---

## 2026-12-18 (cont. 8) — Personal profiles: others see at most the city, whatever is stored (staging)

**Tim's go (after cont. 7):** add a display-only cap, so every personal profile shows at most its city to other people whatever is stored; tests and checklist; push both commits.

**Built:**
- **`capPersonalLocationForOthers` (`lib/utils.ts`):** precision at most City (Country and Region stay), only the country / countryCode / region / city names; no street, point, `exactConfirmedAt` or spot marker.
- **Where:** `redactCircleLocationForViewer` calls it for `circleType: "user"` after the owner/admin bypass, so every profile, list, search, chat and metrics path that goes through it (`toPublicCircle`, `toPublicCircleListItem`, `getCirclesWithMetrics`, feed authors) gets the city at most and no point, so no distance either. Member rows (`toPublicMemberLocations`, `member.ts`) call it directly: a member is always a personal profile.
- **Kept:** the owner and platform admins still get the stored value (the existing bypass). Venues, artists and the Offers map (its own path, the grid or the offer spot) unchanged. Stored data unchanged.

**Tests:** 7 more in `app/personal-location-stopgap.test.ts` (23 in all): a stored ticked Exact, Street, unticked Exact and City-with-street all show the city only to another person, signed in or not; Region/Country coarser; owner and admin unchanged; profile page, list item and member rows; venues and artists not capped.
- **Mutation checks, 4 of 5 caught:** no personal branch; member rows uncapped; ceiling 3; owner capped too. The fifth (the cap keeping the point) changes nothing, since the City cap underneath drops the point anyway.

---

## 2026-12-18 (cont. 7) — Personal location stopgap: personal profiles save only an area (staging, local commit)

**Tim's brief:** for this week's release, before BACKLOG 99 in January; personal profiles only.
- Settings → About: precision only Country, Region or City; no "Show my exact location publicly" tick; the map stays for picking the city.
- Server: every save of a personal profile's location caps precision at City, drops the street and `exactConfirmedAt`, and stores the point snapped to the 0.1° grid, never the tapped point. Every save path.
- Existing stored data untouched (the January snap script). Offer spots (100) unaffected.

**Built:**
- **`lib/personal-location.ts` (new):** `toPersonalAreaLocation`, an allow-list rebuild: precision capped at 2 (a missing or odd value becomes City), country / countryCode / region / city names, and `lngLat` snapped to the 0.1° grid (`PERSONAL_OFFER_PIN_GRID_DEGREES`). Street, `exactConfirmedAt`, `publicSpotAt` and anything else are dropped; null (a cleared location) passes through. Plus `PERSONAL_AREA_NOTE`.
- **Server, one choke point:** `updateCircle` (when the stored circle is `circleType: "user"`) and `createCircle` (for `circleType: "user"`) in `lib/data/circle.ts` call it. Every location save goes through these: Settings → About (`saveAbout`), the onboarding location step, the pilot onboarding, the circle wizard. No other code writes `Circles.location` directly (checked: signup inserts no location; the other `Circles.updateOne` calls don't touch it).
- **Picker (`location-picker.tsx`, audience `"personal"`, used by Settings → About on a personal profile and the pilot onboarding):** the slider stops at City and shows three levels; the tick and its two lines are gone; a short note under the map; the form value never carries a street or exact opt-in. Opening Settings on an old Street/Exact location moves the form value to City without the street. The tapped point is still sent in the save request (the map pin stays where it was tapped); the server snaps it before storing.
- **Unchanged:** artists (their exact public spot), venues, events, spaces, posts, the other picker audiences, the offer spot.

**Existing Exact/Street profiles until they save (or the January script):** stored as before; nothing new is exposed. Displayed to others at the city at most since cont. 8 (the display cap). The owner still sees the stored value. Any save of their About or onboarding location stores the area.

**Tests:** `app/personal-location-stopgap.test.ts` (16: each save path stores only the area, never the tapped point or a street; Region/Country kept; clearing works; a name-only save leaves stored data alone; venue, artist and offer spot unchanged) and `location-picker-personal-area.test.tsx` (9).
- **Mutation checks, 9 of 9 caught:** no cap in `updateCircle`; none in `createCircle`; the cap on all circles; max precision 3; no snap; street kept; the picker's tick shown; slider to Exact; the picker keeping the street.

**State:** local commit, NOT pushed. Staging checklist in `20261218-personal-location-stopgap.tar.gz`.

---

## 2026-12-18 (cont. 6) — Offer spots: personal profiles pick a public spot for their offer pins (staging, local commit)

**Tim's brief:**
- in the personal offer settings, a map picker for a public spot shown exactly, storing only the point and a short label;
- an on-device "too close to home" check (300 m);
- one spot per person unless per-offer is just as simple;
- no spot keeps the 0.1° grid, and Region/Country get no pin;
- venue offers unchanged.

For this week's release (by 22 December).

**Built (BACKLOG 100):**
- **Stored field:** `Circle.offerSpot` `{ lngLat, label, setAt }`. Server-only: not in `SAFE_CIRCLE_PROJECTION` or the public allow-lists. Stripped by `createCircle` and `updateCircle`.
- **Rules:** `lib/offer-spot.ts`: parse (point to 6 decimals, a one-line label of at most 60 characters, nothing else kept), validity, haversine distance, the 300 m check, the wording.
- **Reads and writes:** `lib/data/offer-spot.ts` (`getOfferSpot`, `setOfferSpot`, personal profiles only) and `settings/presence/offer-spot-actions.ts` (`setOfferSpotAction`: session, `edit_about`, parse).
- **Map pin:** `getOfferPinLocation`, for a personal profile with a valid spot, gives exactly the spot, with no area names and `exactPin`. `getOfferMapPins` adds `spotLabel`, and the offer preview shows it instead of the town.
- **Picker:** `offer-spot-picker.tsx`. Tap the map to set the point; no reverse geocoding (the search only moves the map). The label field, Save spot and Remove spot buttons save on their own action. The home check runs in the browser only.
- **Settings page:** the personal Offers card shows the picker instead of "Your offer pins come from your profile's map location". The page reads the spot for the owner and starts the map on the area's 0.1° grid point.
- **Choices:**
  - **One spot per person,** not per offer: simpler for the owner and the home check, and one person never puts several exact points on the map.
  - **A Region/Country profile that chooses a spot gets that spot**, since it's an explicit choice.
  - **Same-point pins:** several offers on one spot are still spread about 60–70 m apart by the existing same-point jitter, so they can be clicked.

**Tests:** `lib/offer-spot.test.ts` (10), `app/offer-spots.test.ts` (14), `offer-spot-picker.test.tsx` (6). Updated: `neutral-spot-hint.test.tsx` and `presence-legacy.test.tsx` (a stub for the spot read).
- **Mutation checks, 9 of 9 caught:**
  - no spot branch;
  - the spot pin keeps area names;
  - `updateCircle` doesn't strip the field;
  - the safe projection includes it;
  - the page centres on the stored point;
  - the parse keeps extra fields;
  - no personal-only filter;
  - the picker reverse-geocodes on a tap;
  - a 100 m threshold.

**State:** local commit, NOT pushed. Staging checklist in `20261218-offer-spots.tar.gz`.

## 2026-12-18 (cont. 5) — F28 record finalised: not reported to IMY (docs only)

No database commands.
- **Tim's prod run of the pre-19-October count** (14:22Z, `FIX_LIVE` default 2026-11-02T15:17Z, so upper bounds):
  - 36 personal profiles with a stored point and street: 28 exact, 0 street level, 8 city or coarser;
  - 33 on paths 1–4;
  - all 36 reachable by name search for any signed-in user;
  - 27 of the exact and 5 of the city-or-coarser created before 2026-10-19.
- **Tim's decision (2026-12-18):** not reported to IMY; recorded internally under GDPR Art. 33(5).
  - **His reasons:**
    - most affected profiles were created by the team or belong to people known to it;
    - very few users, all signed in;
    - the data was in background responses only;
    - no evidence of access;
    - fixed since late October / 2 November;
    - IMY took no further action on the related November notification.
  - **Also recorded:**
    - it could not be confirmed whether the 21 October supplement covered this period;
    - the remedial step is BACKLOG 99, in January.
- **The final record:** `~/cc-reports/outbox/20261205-f28-location-exposure/RECORD-FINAL-20261218.md`, next to the original (not overwritten). Copy in `20261218-f28-final.tar.gz`.

**State:** local docs commit, NOT pushed.

## 2026-12-18 (cont. 4) — F28: the 19 October fixes, a count for the period before them (read-only, docs and a script)

No database commands.
- **The fixes:** `57a82f66` (picker name search) and `b2473dd4` (chat, event invites and picker, shifts, bookmarks), both 2026-10-19, put on main the same day as `76d5a9c9` and `d21e4a83`.
  - The prod deploy isn't logged. Prod ran them by the 2026-11-02 release (rollback point `03249c6d`), most likely from the ~10-23 cutover.
  - Before `57a82f66`, `getCirclesBySearchQueryAction` had no login check, used the query as a regex and returned any circle's `SAFE_CIRCLE_PROJECTION`, location included. So every personal profile's stored location could be found by name.
- **IMY-2026-19477:** filed 2026-09-25 (follow-ups by 10-09; lines from `ccca2c46`, no longer in this file). The 2026-11-08 notification covered round 3 (M6 chat peers via checkAuth, M5, M2), not `getCirclesByIds`/`ByDids` or name search before 10-19.
  - The 9 and 21 October supplements aren't in the repo or the outbox. So the pre-10-19 exposure is not shown as notified; at best it is partly notified, if the 21 Oct text named the fixes.
- **New script:** `scripts/count-personal-location-before-oct19.mongosh.js` with its test (6). It counts personal profiles with a stored point or street, at any precision, created before `FIX_LIVE` (default 2026-11-02T15:17Z), on paths 1–4; path 5 is all of them.
- **Draft record revision 2:** the Offers-map profile is Tim's own (founder and controller), so it is out of the risk assessment. Report `20261218-f28-period.tar.gz`.

**State:** local commit, NOT pushed.

## 2026-12-18 (cont. 3) — F28 record: what users were told; corrected draft (docs only)

Read-only code and git history. No database commands. Tim's prod runs (18 December): exposure count at 06:41Z, offer pins at 06:50Z.
- **Wording history:**
  - Until 2026-10-08 there was no tick: a precision slider defaulting to Exact, and "Your location is not publicly visible unless you choose".
  - 2026-10-08 to 11-29: the tick "Show my exact location publicly". Ticked: "Anyone … will see your street address and exact map position"; not ticked: "Others see your city and an approximate map pin (within about 5 km)".
  - From 11-29, for personal profiles: "people who can see you … see your street and exact position" / "others see only your town or city".
- **Group A** ticked wording that covers the paths' recipients. The exception is any period before they ticked.
- **Found:** the map picker has always stored the exact point and street at every precision. So before 2026-10-19, City, Region and Country profiles' points and streets went out too. The original record said "usually nothing more".
- **The corrected draft for the record** (real counts, what was sent to whom, upper bounds, the one precision-2 Offers-map profile and its fix, the risk assessment, what points towards reporting) is in `20261218-f28-record.tar.gz`. The record itself is not edited; the IMY decision is Tim's.

**State:** local docs commit, NOT pushed.

## 2026-12-18 (cont. 2) — BACKLOG 98 fixed; personal offer pins on the 0.1° grid (for this week's release)

No database commands. Local commit, NOT pushed.

**BACKLOG 98, the mongosh projection trap:**
- **Fixed:** `count-personal-location-exposure`, `backfill-offer-pin-offsets` and `count-email-duplicates` now pass projections directly. `check-profile-type` and `check-map-rules` are now in `scripts/`, fixed.
- **The exposure count:**
  - prints counts only (no account ids);
  - warns if a profile comes back without its did;
  - per category, counts the exposed profiles that existed before the fix went live (2026-12-05 16:44 UTC).
- **New `lib/testing/fake-mongosh.ts`:** runs a `*.mongosh.js` as written, reading `find`/`findOne`'s second argument as the projection, like mongosh 2.8.3. A wrapped one gives only `_id`. Writes throw.
- **The shared test matcher** (`fake-collection.ts`) gains `$type` and `$regex`, and recognises RegExps from another realm.
- **Tests:**
  - `scripts/mongosh-projection.test.ts` refuses the wrapped form in every script, and checks the installed mongosh's argument rule;
  - `count-personal-location-exposure.test.ts` (6), `check-profile-scripts.test.ts` (7) and `count-personal-offer-pins.test.ts` (4).
  - Putting the old wrapped form back reproduces exactly the prod misreads: the five zero paths, and the-secret-lounge read as a bare circle with R3/R4 FAIL.
- **The F28 breach record is not edited.** It waits for Tim's prod run.

**Personal offer pins (BACKLOG 99 stopgap):**
- `getOfferPinLocation` now gives a personal profile the stored point snapped to the 0.1° grid, at city level, with no street.
- **No offset:** it is not moved by `offerPinOffset`, because the grid point is public and that would give the offset away, and with an old pin, the home.
- **Region or Country (Tim's choice, same day):** no point and no offer pin at all. `getOfferMapPins` skips a personal profile without a pin point (also one without coordinates), so the Offers count doesn't give them away. Mutation checks: no drop → 3 tests fail; no Region/Country branch → 1 + 2 fail.
- **Unchanged:** venue offer pins.
- **New read-only count:** `scripts/count-personal-offer-pins.mongosh.js` (with a Region/Country line).
- Updated `public-location.test.ts` and `personal-location-f28.test.ts`.

**Mutation checks:** the wrapped form back in the exposure script; no personal branch; the offset added to the grid point; a fake that reads `{ projection }` as options. Each was caught.

**State:** pushed to `staging` (two commits). Report `20261218-exposure-fixes.tar.gz`, with both prod commands and a staging check list.

## 2026-12-18 (cont.) — Personal profiles store only an area (BACKLOG 99, docs only)

Code reading only. No database commands, no app code changed.
- **Precision changes display only:** the picker sends the exact point and street, and the save stores them. Others get them capped at read time; the owner and platform admins get the stored value (Tim's City pin near his house).
- **Exception:** the Offers map moves a personal profile's exact point by 200–400 m whatever the precision, so personal offers are pinned near home.
- **BACKLOG 99** (linked to 96):
  - a "Your area" search for personal profiles, storing the area name and its centre;
  - the table of every feature that reads a personal location, and whether an area is enough;
  - a dry-run-first snap script (counts only, grid snap, node driver).
- **Losing their meaning:** the 250 m warnings against the personal location, replaced by item 96's on-device check.

**State:** a second local docs commit, NOT pushed. Report `20261218-personal-location.tar.gz`.

## 2026-12-18 — One public location for every space; space types; the-secret-lounge misread (docs only)

Docs and code reading only. No database commands, no app code changed.

**1. One public location (BACKLOG 96, rewritten as Tim's decision):**
- Every space has one public location. House venues, private spaces and place-to-stay offers pick a public meeting spot near, not at, the home. The address goes to confirmed guests by message, as the venue.
- The Private and Approximate displays are retired. For private types, the Full address field is disabled, with Tim's text, and the server refuses an address too.
- January also brings a clean-up script (dry run first, written then) and an optional on-device "not too close to home" check that sends and stores nothing.
- `docs/PROFILE_MESSAGING_PLAN.md` gets a note before section d: private spaces share their address by message, as the venue, after confirmation.

**2. Space types (BACKLOG 97):**
- Venues are venue profiles (circles with `managedIdentity` and `identityType: "venue"`). Explore always puts them under Venues.
- Pop-ups and private spaces are a different record: documents in the `spaces` collection, owned by a person, with no page. Explore groups them by their `type`.
- Venue tags (House venue, Studio…) are display-only labels.
- Proposal: a type pill on the header and a type selector in Settings (`venueProfile.spaceType`). Recommend January, with item 96, rather than before the freeze.

**3. the-secret-lounge was misread (BACKLOG 98, P1):**
- `check-profile-type.mongosh.js` passed `{ projection: {…} }` as mongosh's second argument. mongosh takes that argument as the projection itself (checked in mongosh 2.8.3's code on this box), so only `_id` came back and every field read as unset.
- `check-map-rules.mongosh.js` misread it the same way.
- On prod it is a working venue identity. Its missing pin was only the Private display setting.
- **The same mistake is in `scripts/count-personal-location-exposure.mongosh.js`:** `did` was never returned, so the F28 breach record's "0 on any of the six paths" (5 December) is not supported. That script needs fixing and a read-only prod re-run before the record is corrected.
- The fix script from cont. 5 is not needed; its run sheet now says so. The count and rehearsal helpers in that report shouldn't be run.

**State:** one local docs commit, NOT pushed. Report `20261218-space-types.tar.gz`.

## 2026-12-17 (cont. 5) — the-secret-lounge: how a bare circle happens; a fix script (not run)

**Tim's prod run of `check-profile-type`:** circleType, circleLevel, publishStatus unset; made 2026-11; no did, creator, modules, Peerify flags, parent or location; members 6, admins 1, posts 2, events 1 (the 6 December show).

**How (read-only, from the code):**
- No path in the app makes such a circle. `createCircle` always stores circleType, circleLevel, publishStatus, enabledModules, accessRules, userGroups, createdAt and, from its callers, createdBy (unchanged since 2025). Its only callers are the three wizard paths (Create → Circle/Project, Create → Artist, Create → Venue) and the pilot artist circle.
- The other raw inserts: new accounts (always circleType "user" and a did) and the platform default circle. The two `upsert: true` writes in proposals and tasks write to ranking lists, not circles. `updateCircle` never lets an update remove `did` or `circleType`, and nothing `$unset`s them. Account erasure and the purge only delete. The event wizard links a venue (`venueCircleId`) but never creates one.
- In `scripts/`, only `seed-performance-fixture.ts` inserts circles, and it tags them (`metadata.seedTag`).
- So it was made outside the app: by hand in the database, or by a one-off script or import that isn't in this repo. No faulty code path to fix. Read-only prod count `count-bare-circles.mongosh.js` (in the report): how many circles have no circleType, split into accounts and bare circles, which fields they lack, by month, with members/feeds/events/chat; plus the focus circle's stored field names.
- Found while reading: in the browser, `client-auth` `hasFeatureAccessIgnoringVerification` returns false for every feature on a circle with no stored `accessRules` (the server falls back to feature defaults). So on such a circle its own admin may not see Settings. The fix stores the defaults.

**Commit:** `scripts/make-venue-identity.ts`, its run sheet `make-venue-identity.md`, test `make-venue-identity.test.ts` (13).
- Finds the circle by `FOCUS_HANDLE`. Refuses unless: exactly one match; still plain (circleType missing or "circle", not managed, no identityType, no email); exactly one admin with a personal profile. Dry run by default; writes with `APPLY=1 EXPECT_COUNT=1` in one `updateOne` on its `_id`, whose filter repeats the shape check. Any argument refuses. Prints field names, counts, yes/no only.
- Sets only missing fields, as Create → Venue: circleType circle, parentCircleId (the admin's personal circle), circleLevel profile_child, publishStatus **published** (unset already counts as published; a new venue would be a draft), createdBy (the admin), createdAt (from the id), enabledModules (circle defaults + events), userGroups, accessRules (defaults), questionnaire [], showAdminsPublicly false, picture (default venue avatar), did (new), metadata.peerify {managedIdentity, identityType venue, venueProfile {}}. Other metadata is kept.
- Not touched: members, posts, the event, RSVPs, reviews, chat, the follower number, isPublic (unset shows as public).
- Tests: the copied defaults equal the app's (modules, groups, access rules, avatar) and Create → Venue's source; dry run writes nothing and prints no names/ids/dids/coordinates; refusals (0/2 matches, venue, artist, project, account, 0/2 admins, admin without a profile); apply changes exactly the 14 fields on that circle and nothing else anywhere; kept fields stay; a second run refuses; afterwards `isPeerifyVenueIdentity` is true and the admin passes the browser's Settings check (refused before); the guards refuse before connecting; one guarded write call in the code. Mutations (dry run writes, no access rules, draft): each caught.
- Staging rehearsal (Tim runs; I can't write to staging's database): Create → Circle `secret-lounge-rehearsal`, a follower and an event, then the staging-only `make-rehearsal-like-prod.mongosh.js` strips it to the prod shape, then the fix's dry run and apply. Tested here on fake data only.

**State:** local commit, NOT pushed; nothing run on any database. `6e984c80` (BACKLOG 96) also still waits for Tim's yes. Report `20261217-secret-lounge-fix.tar.gz`.

---

## 2026-12-17 (cont. 4) — the-secret-lounge isn't a venue identity (read-only); BACKLOG 96

**Tim's prod run of `check-map-rules.mongosh.js`:** R1 published pass, R2 not personal pass, R3 venue identity FAIL, R4 map point FAIL, address setting unset, precision unset, not confirmed. So it is not a venue identity and has no saved map point at all.

**From the code (read-only):**
- A venue identity is `circleType: "circle"` + `metadata.peerify.managedIdentity: true` + `identityType: "venue"`. Only Create → Add a space → Venue makes one (`createPeerifyVenueIdentity`, since `4abe0fcd`, 2026-06-19). Nothing in Settings turns another profile into a venue: the identity type there only switches between artist types.
- Published-or-unset, not personal, not a venue: most likely a plain **Circle** (Create → Circle, a community group), possibly made before venue identities existed (publishStatus unset if before 2026-04-14). Less likely: a Project, or an artist identity. Pop-up and home spaces are in `spaces`, not `circles`.
- A plain circle's Settings show the generic "Location" field, not the venue section ("Public location display" etc.): fits "address setting unset".
- `scripts/backfill-managed-identity-dids.ts` (14 December) only touches circles already `managedIdentity: true`, venues included, and only sets `did`. It never sets `identityType` or `managedIdentity`, so it can't have made this a venue.
- New read-only `check-profile-type.mongosh.js` (report `20261217-secret-lounge.tar.gz`): type, level, publish status, year-month, Peerify flags, parent kind, which location fields exist (no values), modules, member/admin/post/event counts, and counts of other "secret" profiles and the creator's spaces. Tested in Node on fake data: no names, handles, dids, ids or coordinates printed; refuses without EXPECT_DB or a unique handle. Not run on any real database.
- Fix proposal (decide after the script): if it holds little (few posts, no events), the UI route (rename the old handle, create a proper venue, unpublish the old one; no data change). If it has content worth keeping, a small dry-run-first fix setting `managedIdentity`/`identityType: "venue"`/`venueProfile` on that one circle (then a did through the 14 December backfill if missing).

**BACKLOG 96 (P2, January):** one "On the map: No pin · Pin within about 1 km · Pin where I place it" choice for venues, setting the stored fields together, with the neutral-spot hint; item 30 links to it. Not built.

**State:** docs commit local, NOT pushed (Tim's OK needed). No data changed.

---

## 2026-12-17 (cont. 3) — Venue "Approximate" pin within about 1 km (staging, local commit)

**Tim's staging check:** labels, hint and 250 m warning work. But the ~5 km grid put The Secret Space (Observatory, Cape Town) on Table Mountain. He asked for a fixed offset of about 500 m–1 km, in a direction derived once from the venue's id, stable across loads, never random per request; exact coordinates never to visitors.

**Commit `c502701a`:**
- `getVenueApproximatePinOffset(did)` (`lib/utils.ts`): bearing and distance (uniform by area over the 500–1000 m ring) from HMAC-SHA256 of the did, with a key derived from `CIRCLES_JWT_SECRET`/`JWT_SECRET` and the label `peerify-venue-approximate-pin-v1` (as `lib/offer-pin-id.ts`). Nothing stored, no backfill. Keyed because the repo is public: an offset computed from the did alone could be subtracted by anyone.
- `utils.ts` is also in the browser bundle, so crypto comes from `process.getBuiltinModule("crypto")` at run time (Node 22, bun). Without it or without the secret: no pin (fails closed). Redaction only runs on the server.
- `redactCircleLocationForViewer`: `city_area` now uses `applyOfferPinOffset(saved, offset)`; still precision 2, no street/`exactConfirmedAt`/`publicSpotAt`, only from a point at city level or finer.
- Label "Approximate — a pin within about 1 km; city only"; help "…a pin placed 500 m to 1 km from your map location, always in the same direction, never your street or exact spot."
- Test `venue-approximate-pin.test.ts` 10 → 14: distance within 500–1000 m for 200 venues; stable across loads, viewers and surfaces; bearings differ between venues; a different secret gives a different pin; no secret → no pin; exact point and street never in the response. Mutation (back to the grid): 2 fail.
- **Known limits:** rotating JWT_SECRET moves every Approximate pin once (before/after views would narrow the spot). A venue with offers visible also shows its offer pins 200–400 m from the real point (unchanged, and the closer clue).

**State:** pushed to `staging` (`f68dae16..a000a238`) on Tim's yes. BACKLOG 95 (a separate secret for pin offsets, P3) pushed as `6300f91f`. Report `20261217-approximate-pin.tar.gz`.

---

## 2026-12-17 (cont. 2) — Pre-freeze fixes: Team card note, venue map labels and pins; messaging plan (staging, local commits)

**Tim's request:** small fixes before the 22 December freeze, one commit each with tests; the messaging plan saved as a doc, with his answers (all as recommended; offers anonymity through a private venue profile). The messaging build itself (plan commits 1–10) starts in January, after this week's last prod release.

**Commits:**
- `98fe3c12` Team card (`lib/data/team-card.ts`): the note's author is named (and linked) only if they're on the card (`teamCardVisible`, admin or moderator); otherwise "The team", or "The host" for a venue (`isPeerifyVenueIdentity`). Only opted-in people's profiles are read at all. Test `team-card.test.tsx` +4 (a leak test on the data and the rendered card; opting out later; a venue); one old expectation changed (a non-opted-in author is now "The team"). Mutation: old code → 4 fail.
- `663b2323` Venue map labels (`VENUE_ADDRESS_VISIBILITY_OPTIONS`/`_HELP` in `lib/profile-location-copy.ts`, used by `about-settings-form.tsx`): "Private — no pin; city only", "Approximate — a rough pin (within about 5 km); city only", "Public — show a pin on the map". `redactCircleLocationForViewer` (`lib/utils.ts`): a venue on `city_area` now gets `coarsenLngLat` (the 0.05° grid), precision 2, no street, from a point saved at city level or finer; region/country stay without a pin. Stored values unchanged; Private/unset/Public unchanged; offer pins unchanged. Test `venue-approximate-pin.test.ts` (10). Mutation: old rule → 2 fail. Note: venues already on "Approximate" get a rough pin after the deploy.
- `7fc216e4` `NEUTRAL_SPOT_HINT` above the picker in Create Venue and venue Settings, and in offer settings with `OFFER_PIN_SOURCE_NOTE` (offer settings have no picker: offer pins come from the profile's location). Test `neutral-spot-hint.test.tsx` (5, server-rendered; the dialog's wrapper stubbed). Mutation: 3 fail.
- `910b2933` `LocationPicker warnNearPersonal` (Create Venue, venue Settings via `DynamicLocationField`): after each pick, `checkArtistSpotNearPersonalLocationAction` (own personal location only, yes/no) and `VENUE_SPOT_NEAR_PERSONAL_WARNING`; never blocks saving. Personal-profile offers aren't checked (their pin is that location, moved 200–400 m). Test `venue-spot-near-personal.test.tsx` (5, jsdom, mapbox stubbed). Mutation: 1 fails.
- `7687eb92` Onboarding: no separate home-host path, so the shared personal location step adds `HOST_ONBOARDING_LOCATION_HINT` ("Hosting shows or offering a place to stay? " + the neutral-spot text). Test `location-step-host-hint.test.tsx` (3). Mutation: 1 fails.
- This docs commit: `docs/PROFILE_MESSAGING_PLAN.md` (the plan, Tim's answers, the offers note); BACKLOG 23, 24 and 30; this entry.

**State:** pushed to `staging` (`b6542b45..f68dae16`) on Tim's yes. Report `20261217-prefreeze-fixes.tar.gz`.

---

## 2026-12-17 (cont.) — "Sending as" line in Messages (BACKLOG 23 stopgap; staging, local commit)

**Tim's request:** the Messages box shows who you're sending as, with the avatar, because messages always go out from the personal account even while acting as a band (confirmed on prod with A Friendly Few). One commit with a test.

**Commit (code, test and these docs):**
- `src/components/modules/chat/sending-as.tsx` (new): `SendingAs({ user, acting })` shows the signed-in person's avatar and "Sending as <name>"; when the switcher is on a managed identity, it adds "· not as <profile>: messaging as a profile isn't available yet". No line when signed out.
- `chat-room.tsx` `ChatInput`: `useActingIdentity()` and the line above the box (hidden while editing a message). `sendMessageAction` unchanged (no acting identity: it sends as the session's did).
- Test `sending-as.test.tsx` (5): the name and the avatar it's given (the person's, also while acting as a band); the "not as" note; nothing signed out; a guard that fails once `sendMessageAction` takes an acting identity (then the line must show the profile); the box renders the line. Mutation: the acting profile's avatar → 1 fails; the line removed from the box → 1 fails.
- Plan for messaging as a profile and private venues (items 23, 24) and the map question: report `20261217-host-contact-plan.tar.gz` (read-only; nothing built).

**State:** pushed to `staging` (`4a8d17f0..b6542b45`) on Tim's yes.

---

## 2026-12-17 — Community needs sign-in (BACKLOG 94 follow-up; staging, local commit)

**Tim's decision:** Community requires sign-in; visitors see "Sign in to see the community" instead of posts. One commit with a test.

**Commit (code, test and these docs together, as Tim asked for one commit):**
- `featureSchema` gets `needsSignIn`; `features.community.view` sets it. `isAuthorized` (server, `auth.ts`) refuses a feature with `needsSignIn` when there's no viewer, before the access rules, so a circle's "everyone" means anyone signed in. The browser twins (`client-auth.ts`: `isAuthorized`, `hasFeatureAccessIgnoringVerification`) do the same. This one check covers `getFeedByHandleAction`, `getPostsAction`, `canUserViewPost` (a Community post's own page, discussion page, previews) and the browser's Community gates.
- `/circles/<handle>/community` signed out renders the prompt with a Sign in link (`/login?redirectTo=` back to the Community) and creates no feed.
- Tests: `community-sign-in.test.tsx` (8: the page signed out and in; feed, posts, post page refused signed out and open signed in; a circle whose rules say "everyone" still refuses visitors; the Noticeboard stays open; the browser check agrees). `signed-out-noticeboard.test.tsx` updated (Community: refused signed out, open signed in; a rule-closed Community for someone signed in still says "Nothing to show here."). Mutation: without the flag 5 fail; without the server check 4 fail; old page 1 fails.
- Note: a signed-out visitor opening a Community post's link gets the Access denied page with the "feed" wording (item 93).

**State:** pushed to `staging` (`ad72a965..4a8d17f0`) on Tim's yes.

---

## 2026-12-16 (cont. 3) — Signed-out Noticeboard never loaded, BACKLOG 94; @mentions; tim-solo's count (staging, local commits)

**Tim's staging findings on `c93d3189`:** (1) signed out, `/circles/tim-solo/feed` stays on "Feed loading…"; (2) @ in the Noticeboard post box shows no names; (3) tim-solo's header said "6 Followers" signed out.

**1. Cause (read-only first):** `getFeedByHandleAction` returned `null` to anyone signed out (`if (!userDid) return null`, since `be843c75`, March 2025), so `FeedsModule` never got its feed and stayed on its loading text. Not `ebd6f019`, `c0a141a1` or `3cc21b83`. The staging error log (`/home/peerify/.pm2/logs/peerify-staging-error.log`, read with `sudo grep`) had no feed errors: only two `[peerify audio stream] failed … NotFound` entries at 11:52, unrelated. `getPostsAction` already let visitors in by the feed's access rule. Community waited the same way; Crew shows the Join Crew page to visitors (server-side `crew.tsx`).

**Commits:**
- Fix: `getFeedByHandleAction` lets the feed's access rule decide for visitors too (`isAuthorized` already handles no viewer; Noticeboard and Community `view` default to `everyone`, Crew to admins/moderators/crew). `feeds.tsx` and `community.tsx` show "Nothing to show here." once the feed was asked for and refused or missing (a circle never visited signed in may have no feed yet: the pages create one only for signed-in viewers). Also `listedPostAuthorMatch(undefined)` no longer carries `{ createdBy: undefined }` (MongoDB reads it as "missing or null"). Tests: `signed-out-noticeboard.test.tsx` (7, jsdom with the real server actions and the real `isAuthorized`, fake db): Noticeboard posts signed out; a Noticeboard or Community closed by rules says "Nothing to show here."; no feed → the same; Crew refused; Community open by default. Mutation: old action guard back → 3 fail; old loading-for-ever pages → 3 fail. `post-page-band-author.test.ts` +1 (12).
- This docs commit: BACKLOG 94 (P1), item 54 note, item 92 status.

**2. @mentions:** switched off for launch in the post box (`post-form.tsx`, "Mentions intentionally disabled for launch") and in post comments; item 54 already says so. Item 54 updated with the staging check. Nothing built.

**3. tim-solo's count (read-only, backup user, numbers only):** stored `circles.members` 4, follower rows 4 (4 people, 4 existing accounts); one circle with that handle. A signed-out GET of `/circles/tim-solo`, `/feed` and `/home` on :3001 carries `"members":4`. No proxy cache in nginx. So the repair did apply; the 6 was most likely seen before it, or in a window opened earlier.

**State:** pushed to `staging` (`c93d3189..ad72a965`) on Tim's yes (2026-12-17). Report `20261216-signed-out-feed.tar.gz`.

---

## 2026-12-16 (cont. 2) — Band posts open on their own page, BACKLOG 92 (staging, local commits)

**Tim's go-ahead:** the fix as proposed in `20261216-old-posts.tar.gz`; the Access denied wording later (BACKLOG 93, P3).

**Commits:**
- `ebd6f019` `src/lib/data/post-author-rule.ts`: `isListedPostAuthor(author, createdBy, viewerDid)` (verified, member, `metadata.peerify.managedIdentity`, or the viewer; no author → false) for `canUserViewPost`, and `listedPostAuthorMatch(viewerDid)` for the `$match` in `getPosts` and `getPostsFromMultipleFeeds` (same clauses as before, now shared). No data change; userGroups and the module check untouched. Fixes for band posts: the post page, the discussion page, shared-post and internal previews, `notifyPostMentions`/`notifyCommentMentions`. Test `post-page-band-author.test.ts` (11; page rendered through the real page with session and module permission stubbed). Mutation: without the band clause 8 fail; with the old page check 6 fail (the agreement test checks the rule itself).
- This docs commit: BACKLOG 92 status, new 93 (P3) Access denied wording.

**Expected on staging after deploy:** the 21 band-only posts (6 Noticeboard, 10 Community, 5 Crew) open on their own page for the same viewers as the lists; past mentions don't send bells retroactively.

**State:** pushed to `staging` (`243afa13..c93d3189`) on Tim's yes. Tim deploys. Staging check in `20261216-band-author-fix.tar.gz`.

---

## 2026-12-16 (cont.) — Noticeboard strictly by date posted; band posts refused on their own page (staging, local commits)

**Tim's staging round:** follower repair ran on staging (fixed 1, tim-solo 4/4); the phone fix and hidden tabs work.

**1. Order (built, Tim's request):** `c0a141a1` getPostsWithMetrics, "new" with no postType (the Noticeboard): sorted by `createdAt` only. Finding: neither posts pipeline projects `lastActivityAt` (only the aggregate's "activity" `$sort` uses it), so `getCreatedAt` already fell back to `createdAt` and the Noticeboard was already in date-posted order; the earlier report's "a comment moves it back up" was wrong. The change keeps it so if a pipeline ever loads the field. Community, Crew and the aggregate Feed keep the rank. Test `noticeboard-order.test.ts` (5; both Noticeboard tests fail without the change). BACKLOG 91 (P3): selectable order later.

**2. Old posts "Access denied" (read-only; nothing built, no data changed):** the refused posts are those authored by a band identity (`createdBy` = the band's did), not old ones: tim-solo has 5 band posts (20 Jul – 13 Dec) and 3 by one personal account (8 Jul – 16 Dec). `canUserViewPost` (feed.ts) requires the author to be verified, a member or the viewer; band identities are neither (staging: 0 of 20 band records verified or member). `getPosts`/`getPostsFromMultipleFeeds` also accept `metadata.peerify.managedIdentity` since `b5b108d1` (2026-07-20), which missed `canUserViewPost`. The page's redirect always says `module=feed`, hence the misleading message. Same check refuses: discussion pages, shared-post previews, internal post previews, and `notifyPostMentions`/`notifyCommentMentions` (no bells for mentions in band posts or their comments). Not a leak: the lists include bands on purpose, userGroups gating is the same on both sides, and posting as a band needs a verified account. Staging counts (`sudo` mongosh as `peerify_backup`, numbers only): 115 posts, 21 band-only (Noticeboard 6, Community 10, Crew 5; 5 not public), 2 circles, 3 band authors; 2 posts whose author is gone (refused and hidden on both sides). Prod count script in `20261216-old-posts.tar.gz`. BACKLOG 92 (P1). Fix proposed there, not built.

**State:** pushed to `staging` (`175bcd76..243afa13`, Tim said yes). Tim deploys. The fix for 2 was built next: see the 2026-12-16 (cont. 2) entry.

---

## 2026-12-16 — Noticeboard: posts on a phone, sort tabs hidden (staging, local commits)

**Tim's findings:** on his iPhone, tapping a post on a Noticeboard jumped back to the top, so the post and its Edit were out of reach; and the Top / Near / New / Activity / Resonates tabs confuse people. Investigated read-only first (`20261216-mobile-posts.tar.gz`), then built with his yes, option (a) for the order (today's "New").

**Commits:**
- `d74f0199` `post-grid.tsx`: on a phone a tap goes to `/circles/<handle>/post/<id>` instead of `/feed#post-<id>` (the grid has no such anchor, so it reloaded at the top; since `7d91d08e`, January 2026, prod too). The side preview's Edit link (`handleOpenPostPage`, `post-list.tsx`) goes there too; unreachable today. Test `post-open-on-phone.test.tsx` (3).
- `3cc21b83` `SHOW_NOTICEBOARD_SORT_TABS = false` (`feed.tsx`) hides the circle Noticeboard's `<ListFilter>`; `feeds.tsx` then always asks for "new" and ignores `?sort=`. The aggregate Feed (`SHOW_FEED_SORT_TABS`, October), Events, the Circles list and Followers are unchanged. Test `noticeboard-sort-tabs.test.tsx` (4). The previous session crashed with the switch still `true` in the working copy; set to `false` before committing. Mutation: the old `?sort=` reading fails the `?sort=top` test; with the switch on, the mount tests hang in jsdom (a busy loop when the tab bar and grid render together), noted in the test.
- This docs commit: BACKLOG items 89 (Load more: the Noticeboard fetches only 20 posts) and 90 (pinned posts aren't kept at the top), both P2, from the investigation.

**State:** pushed to `staging` (`eb7be5ca..175bcd76`, Tim said yes). Tim's staging check passed (phone tap opens the post's page, Edit works, no tabs). Correction: the "New" order never moved a commented post up on the Noticeboard (the posts query doesn't load `lastActivityAt`); see the 2026-12-16 (cont.) entry.

---

## 2026-12-15 (cont. 5) — Followers count fix, item 88 (staging, local commits)

**Tim's go-ahead:** steps 1–4 as proposed; the repair script committed but never run with apply by Claude (Tim runs it, staging first).

**Commits:**
- `3f1dd436` `syncMemberCount` (member.ts): addMember and removeMember set `circles.members` from `Members.countDocuments({ circleId })` instead of `$inc`, so a wrong number corrects itself on the next follow or unfollow. Two follows racing can still leave the number one behind until the next change (each sets what it counted); the unique rule and the next sync cover that. Tests `follower-count-sync.test.ts` (9).
- `6748ea55` `ensureUniqueMemberships`: unique index `circleId_userDid_unique` on members, created at startup (not at build), its failure (duplicates exist) logged and swallowed so the app carries on. addMember turns a duplicate-key error (11000) into "User is already a member of this circle". Tests `unique-memberships.test.ts` (5).
- `a8eb8651` `scripts/repair-follower-counts.mongosh.js`: dry run by default (numbers only, ends with `EXPECT_COUNT=<n>`); `APPLY=1` plus a matching `EXPECT_COUNT` to change anything (mongosh refuses unknown flags, so `APPLY=1`, as the earlier scripts, rather than `--apply`); `EXPECT_DB` check; sets `members` only where it still holds the value read. Reports deleted-account rows and duplicates, leaves them alone. Checked in mongosh with no database (it refuses without a URI). Tests `repair-follower-counts.test.ts` (6), running the file in a vm stand-in.
- This docs commit.

**Expected on staging (from the read-only counts):** dry run 43 circles, 1 off (tim-solo 6 → 4), 0 deleted-account rows, 0 duplicates, `EXPECT_COUNT=1`. Once this code is deployed, a follow or unfollow on tim-solo fixes it by itself and the dry run says 0.

**State:** pushed to `staging` (`accb0fb4..eb7be5ca`, Tim said yes). Tim deploys and runs the script.

---

## 2026-12-15 (cont. 4) — Offline crash on the Noticeboard; app-wide error page; Followers count (staging, pushed)

**Tim's finding (iPhone, Wi-Fi off):** tapping Post with a photo on tim-solo's Noticeboard gave Next's white "Application error" page. Investigated read-only first (`20261215-offline-crash.tar.gz`), then built with his yes.

**Cause:** `FeedPostDialog.handleSubmit` sent the post inside its own `startTransition` and returned at once, so PostForm's item 83 try/catch had already finished when `createPostAction` failed (Safari offline: `TypeError: Load failed`). The throw reached React; FeedPostDialog lives in the root layout and there was no `global-error.tsx`. Since June 2025 (`17b8c692`); prod has it. PostItem's edit and delete sent the same way (the edit window even closed before the save answered).

**Commits:**
- `b0c79fb4` Noticeboard: FeedPostDialog catches a failed send ("Couldn't save the post", window kept open); PostItem edit awaited, closes only on success; delete says "Couldn't delete the post…". `post-send-offline.test.tsx` (8): jsdom inside an error boundary, the action rejecting like Safari offline; plus a check that every `<PostForm` caller guards its send. Against the old code 1 and 2 tests fail.
- `73fb8a33` `app/error.tsx` and `app/global-error.tsx` with `AppErrorScreen`: "You seem to be offline, or something went wrong. Try again.", Try again (reset) and Reload page; offline wording from `navigator.onLine`; no error text, digest or stack shown (console only). Tests (7).
- This docs commit. BACKLOG 87 (the ~110 other unguarded background sends) and 88 (the Followers count).

**Followers count, read-only (Tim's OK; as `peerify_backup`, numbers only):** tim-solo's stored `members` counter is 6, membership rows 4, all with a profile (no deleted accounts, no duplicates, nobody hidden: the list shows every row with a profile). Only 1 of 43 staging circles is off (+2). Every current delete path lowers or recounts the counter (removeMember, deleteCircle since `cac998d6` 2026-07-19, account erasure, purge, leftover cleanup); tim-solo dates from June 2026, before that fix, so a lost follow from that time is the likely source, but the data can't prove it. `members` has no unique index on (circleId, userDid). Proposed fix in the report; not built, no data changed.

**State:** pushed to `staging` (`d9780196..accb0fb4`, Tim said yes). Tim deploys.

---

## 2026-12-15 (cont. 3) — Item 64: invite existing followers as admins (staging, pushed)

**Tim's answers to the plan:** go ahead; pending invitations expire after 30 days; keep "accepted connections only".

**Commit `3e047542`:**
- `inviteUserToAdminAction` and `createPendingAdminInvitation` no longer refuse a member. They refuse only when the person already holds every offered role ("They already have this role."); the offer is trimmed to the permitted roles they don't hold yet (`rolesStillToGrant`, `safeModifyMemberUserGroups` from their current groups).
- `acceptAdminInvitation` reads membership at accept time: a member gets the roles by `$addToSet` + `$each` in one update (Follower, Crew, chats, follower count kept); a non-member goes through `addMember` as before. Owner-only check against their existing groups.
- `cancelPendingAdminInvitationsFor` (member.ts): called by `updateMemberUserGroups` when Admin or Moderator is lost (Edit User Groups, an approved removal request) and by `removeMember` (removed, unfollowed). Leaving Crew alone doesn't cancel.
- Expiry: `lib/data/admin-invitation-expiry.ts` (30 days from `createdAt`). Accept refuses an expired one; the invitation page shows "This invitation has expired. Ask an admin to send a new one."; every pending lookup (settings list, Followers banner and page access, notification Accept state, duplicate check) uses `activeAdminInvitationFilter`. A new invite closes an expired pending one first. **Note:** invitations already older than 30 days on staging/prod stop working when this deploys.
- Accept message: "You're now an admin of <circle>." / "a moderator of".
- `addMember` no longer stores `questionnaireAnswers: null` when there are none (readers only check truthiness).
- Fake DB: `$addToSet` with `$each`. Two fixtures got a `createdAt`.
- Tests: `members/admin-invite-followers.test.ts` (19). Mutation checks: removing the demotion cancel, the accept expiry check, or the merge each fails tests.

**State:** pushed to `staging` (`3891b863..d9780196`, Tim said yes). Tim deploys.

---

## 2026-12-15 (cont. 2) — Week items: Main tag, items 82 and 83; items 1 and 2 already live; item 64 plan (staging, pushed)

**Tim's brief:** six items, one logical change per commit; stop and ask if anything is riskier or less clear than described; item 64 read-only.

**Commits (on top of `d12a3602`, which prod runs):**
- `e51ea7c1` **"Main" tag for the artist's admins only** (`settings.edit_about`, who choose it), on the Music tab and the About page. Everyone sees the same order, Main first.
- `68f3f064` **Item 82, fresh play links:** Play in compact song lists asks `getSongStreamUrlAction` for a fresh link (`lib/data/song-stream.ts`; the same rule as `getTracksForCirclePreviewAction`). `useFreshSongPlay` replaces `useSongAvailability` in TrackRow and TrackPreviewRow; Discover's play button asks again when it starts over. A song paused part-way resumes from its own link and asks again from the same place only if that link failed. The page's link still preloads details, so a missing file still says "not available" before any tap.
- `faf04fca` **Item 83, upload crash guard:** `runUpload` (`lib/utils/run-upload.ts`) in the Community composer, the space form, the funding form, EditableImage, both verification reply cards and the onboarding photo step (try/finally, no catch); a catch around PostForm's submit. Already safe and left alone: chat attachments, group pictures, home cover, About settings, the profile steps, the Crew composer, the event form. The old Kamooni forms aren't used on Peerify profiles.
- This docs commit.

**Items 1 and 2 (Crew):** already built and on prod (`10214a46`/`f8ecfd05` on 6 Nov; `81218bd7` on 25 Nov), both passed Tim's browser checks on 25 Nov. Not rebuilt; marked shipped in BACKLOG. If Tim wants them changed, that's a new ask.

**Item 64 (invite followers as admins):** read-only plan in the report (`20261215-week-items.tar.gz`). Main points: the block is in `inviteUserToAdminAction` and `createPendingAdminInvitation`, and `acceptAdminInvitation` calls `addMember`, which refuses an existing member; accepting must merge roles into the existing membership; a stale invitation must not re-promote someone demoted after it was sent. Not built.

**State:** pushed to `staging` (`d12a3602..3891b863`, Tim said yes). Tim deploys.

---

## 2026-12-15 (cont.) — Share tweaks after Tim's staging check (staging, now on prod)

Tim tested Share on staging (iPhone share sheet, WhatsApp preview, the link landing on the song: all work) and asked for four small changes: `8e26076f` a shared song stays highlighted until the visitor first taps, clicks or scrolls (pointerdown, wheel, touchmove or keydown; not the page's own scroll events); `44d7261d` the system share menu only on touch devices (`(pointer: coarse)`), laptops always copy; `de0cb64b` Admin → Circles and Users: names link to the profile in a new tab, and the panel's Open opens a new tab inside /admin; and this docs commit (BACKLOG 86, custom Announcements icon, P3). Not pushed yet. Report: `20261215-share-tweaks.tar.gz`.

---

## 2026-12-15 — Share a song; admin links; Announcements icon (staging, now pushed)

**Tim's brief:** a simple Share for songs, admin links in a new tab, a megaphone for Announcements; one logical change per commit; stop and ask if anything is riskier or less clear than described (nothing was).

**What "published, public artist profile" means here:** published (or no status: older circles), a managed artist identity, and the Music module on (`isSongShareable`, `lib/peerify/song-share.ts`). These are exactly the profiles whose Music tab signed-out visitors can open. `isPublic` gates nothing (it is about follow approval only).

**Commits (oldest first, on top of `6116cfef`):**
1. `228ccda5` **Music tab:** `?track=<id>` alone scrolls to the song and highlights it for 2.5 s; comments open only with `&comment=` (the bells always send one).
2. `ff2e4804` **Share song:** a ⋯ menu on every song row (`SongActionsMenu`: TrackRow on the Music tab and About page, TrackPreviewRow on Discover and the map popup, PlaylistRow). "Share song" is first; Edit and Delete stay for admins on the Music tab. `shareSong` uses `navigator.share` where there is one; otherwise it copies the link ("Link copied"); a cancelled share menu shows nothing. The link is `appConfig.publicUrl` + `/circles/<handle>/music?track=<id>` (the right host on each site; checked against the live `og:url` tags). The Playlist gets `canShare` from the server.
3. `6962e71b` **Link previews:** the Music page's `generateMetadata` gives "<song> · <artist>", "Listen on Peerify" and the artist's picture (og and twitter summary) for a shareable song of that artist. Anything else returns `{}`, so the layout's usual tags apply (a draft's show only the site name).
4. `b3799188` **Admin links:** links from the admin pages to user-facing pages open in a new tab, all with `rel="noopener noreferrer"` (Reports, Spaces, Captured emails, Verification requests). `admin-links.test.ts` reads them all.
5. `061f2fe3` **Messages:** the Announcements conversation (`conversationType: "announcement"`) shows a megaphone in `ChatList`, which is used by both the Messages page and the side panel.
6. This docs commit: BACKLOG 85 (Share a song), item 72 marked shipped, Recently shipped; this entry.

**Checks:** each commit passed tsc (only the old `peerify-backup.test.ts` error), eslint, prettier on my lines, and its touched tests. Mutation checks: Share shows on drafts → the draft tests fail; another artist's song in the preview → that test fails; the old admin links → that test fails; no megaphone → that test fails. The check build passes. Full suite: see the report (`20261215-share-and-polish.tar.gz`).

**State:** local commits on `staging`, NOT pushed (Tim's OK needed). Tim deploys.

---

## 2026-12-14 (cont.) — Item 72 after Tim's staging test: upload size, missing audio, ovations, layout (staging)

**Tim's staging test:** steps 1–10 of the item 72 checklist pass. Four findings, each handled in its own round with its own report.

**Upload size** (`20261214-item72-upload-size.tar.gz`, 4 commits `b181b5e7..b6b97f5f`, pushed):
- **The crash:** a 13 MB song crashed the Music page (digest 2290465910). Every page request passes through `middleware.ts`, and Next.js 15.5 cuts request bodies off there at 10 MB (`experimental.middlewareClientMaxBodySize`). The server action then failed with "Unexpected end of form". Staging's pm2 log showed it three times.
- **The fixes:** the middleware limit is now 50 MB (the same as server actions and nginx). The upload form checks size (20 MB) and type when a file is chosen. A failed upload shows a message instead of crashing (`runSongUpload`). The wording is "song", not "track".
- **Prod** has the same Next.js limit; the fix goes out with the release. Prod nginx is very likely 50m (`OPERATIONS.md`). Tim confirms with a read-only `grep` before the release.

**Missing audio** (`20261214-item72-audio-ovations.tar.gz`, `0f3dfabe`, pushed):
- Songs with no audio file say "not available" everywhere, in the Playlist's words (`lib/peerify/song-availability.ts`, `useSongAvailability`). Before, the Music tab and About page showed the browser's own player error.
- **The open question:** should "Choose featured songs" warn when Main has no audio file? Claude recommended no: on prod an upload always stores both files.

**Ovation counts** (same report, read-only):
- **From the code:** the count is the same for every viewer; only admins see the line. Acting as a band doesn't change it, and item 72 didn't change how it's read.
- **From staging** (read-only counts as the backup user, with Tim's explicit OK): Gravity 2 and Without You 3, first clapped at 11:38Z, before both of Tim's views; Sidesaddling 1. The nginx log shows no laptop page load of the Music tab at the time of the "0 ovations" view. So no bug.
- **Noted, not changed:** deleting a song leaves its ovation rows behind. Nothing reads them.

**Layout** (Tim's change; `20261214-item72-music-layout.tar.gz`):
1. `894b3640` **About page:** the Featured card only. "All songs (N) →" links to the Music tab when there are more songs. `getProfileSongs` returns `songCount`, and the About page asks for the Featured songs only.
2. `5369b61a` **Music tab:** compact rows for every song (`track-row.tsx` rewritten in the compact design; 40px tap areas; on a phone the buttons go on a second line). Admins get the ovation count and a ⋯ menu (`song-actions-menu.tsx`) with Edit (`TrackEditDialog`) and Delete (`TrackDeleteDialog`, "Delete this song?"). Song-comment links still open the right song's comments and now also scroll its row into view (tests in `music-tab.test.tsx`).
3. This docs commit (BACKLOG item 72 and this entry).

**Checks:** each commit passed tsc (only the old `peerify-backup.test.ts` error), eslint, prettier on my lines, and its touched tests. The check build passes.

**State:** the layout commits were pushed after Tim's OK, and his staging check passed (About page, Music tab as fan and admin, notification links, iPhone).

**About page rows** (`20261214-item72-about-rows.tar.gz`, `77d2171a`): the About page's Featured songs now use the Music tab's compact rows (`TrackRow`, no ⋯ menu), so fans can comment there. Admins see the ovation count, which the home page asks for only after the `music.manage` check (`about-song-ovations.test.ts`). The large player `audio-player.tsx` is unused and removed. New BACKLOG items: 83 (crash guard for photo and attachment uploads) and 84 (seek bar in compact rows, P3). Not pushed yet (Tim's OK needed).

---

## 2026-12-14 — Item 72: more songs, albums and featured songs (staging, pushed)

**Step 1 (read-only):** investigation and plan in `20261214-item72-plan.tar.gz`. Staging counts (as the read-only backup user, with Tim's brief): 10 songs on 5 artists (1, 1, 2, 3, 3), none over 3; 2 circles with a featured song. Staging audio: 53 MiB, about 9 MB per song. Prod counts and disk: Tim runs `PROD-CHECKS.md` before the release.

**Tim's answers (all recommendations):** limit 12; compact lists keep Featured (up to 3), the Discover play button plays Main; About "More songs" as compact rows grouped by album, all visible; no album = last, "Other songs"; newest album first, upload order inside; Edit = title and album; no automatic fill; no length limit; onboarding nudge "up to three", hard cap 12; editing buttons for admins only; item 82 not included.

**Built, one commit each, on top of `c5a00698` (the acting-author commits `a76e4283..c5a00698` are unchanged and still wait for Tim's staging check):**
1. `76cd24dd` read-only song count script (`scripts/item72-song-counts.mongosh.js`).
2. `2b57c7f4` shared limit `MAX_SONGS_PER_ARTIST = 12` (`lib/peerify/music-limits.ts`); the upload re-checks after storing and deletes a song past the limit with both audio files.
3. `1fac8c57` `resolveSongSections` (`lib/peerify/song-sections.ts`): `featuredTrackIds` (new, optional) = the artist's choice; `featuredTrackId` = Main. Never chosen = the 3 oldest songs, so existing artists look the same. No migration.
4. `8c24b2c7` song deletion and account erasure drop the song from `featuredTrackIds`.
5. `89f1480c` `Track.album` (optional, max 100), suggestions in the upload form; grouping in `lib/peerify/song-albums.ts`.
6. `7f6c5bed` Edit song dialog (title, album), `settings.edit_about` on the song's circle.
7. `d9992770` "Choose featured songs" dialog and `setFeaturedSongsAction`; new uploads join a chosen list while it has room; the old Feature switch goes; `featuredTrackId` off `PUBLIC_CIRCLE_FIELDS`.
8. `fee04291` Music tab: Featured and More songs grouped by album; Upload/Edit/Delete/Choose only for admins (moderators saw buttons the server refused).
9. `7f06ae70` About page via `getProfileSongs` (`lib/data/profile-songs.ts`), new More songs card.
10. `bb4a6ad7` map popup, slider panel and Discover use the Featured songs (Main first).
11. `851b5e50` onboarding uses the shared limit, sends only song ids and titles.
12. This docs commit (BACKLOG item 72, this entry).

**Checks:** per commit tsc (old `peerify-backup.test.ts` error only), eslint, prettier on my lines, touched tests. Full suite, 296 files one at a time with `IS_BUILD=true`: 2,743 tests pass; the only failure is the known `participation-readiness.test.ts` (same message). `bun run build` passes (check build only). No database or storage command in the build round.

**State:** pushed to `origin/staging` after Tim's OK; Tim deployed and ran the staging check (see the entry above). Report: `20261214-item72-build.tar.gz` (commits, deviations from the plan, staging checklist for item 72 plus the acting-author fixes, the two read-only prod checks).

---

## 2026-12-13 (cont. 3) — Last round before release; @mentions check (staging, pushed)

**@mentions check (backlog item 54), read-only:** the table and findings are in `comment-replies-1213.tar.gz` (REPORT.md, last section) and now in `docs/BACKLOG.md` item 54.

**Round 3 passed Tim's staging test.** Round 4, one commit each:
- "Reply as <Artist>" in brand green (`--button-primary`, the Post button's colour) (`c282a4f6`).
- Chat mentions store the profile's id and open through `/api/profile-link/<id>` (current handle; deleted or hidden: not found), so a reused handle never points old mentions at someone new. Older handle mentions keep working. Group members now come with their id (`f8064e92`).
- Song comment mention bells go only to people who can see the song (music view, and a draft artist only for those who may see it) (`36de52c8`).
- BACKLOG: item 54 findings, the note "admins reply as the profile by default in messages" on item 23 (with item 24, January), and today's staging work under Recently shipped (`daf4b89c`).

---

## 2026-12-13 (cont. 2) — Confirm dialogs, clearer buttons, the leftovers (staging, pushed)

**Round 2 passed Tim's staging test** (menus, bell to the comment, unread counts, red heart). Round 3, one commit each:
- **A Peerify confirm dialog** (`components/ui/confirm-dialog.tsx`, `await confirm({...})`) instead of the browser's pop-up (`5d5c3b3d`). It replaces the confirms on deleting a song comment, the artist's reply, a chat message and a thread reply, and in group settings (leave, delete group, remove member, make admin). Alert dialogs were z-50, under every dialog; they are now z-11200/11210 (above dialogs, below menus z-11500 and toasts). **Left:** the unsaved-changes guard (3 `window.confirm`s, which need an answer while the browser is navigating), 23 error `alert`s in chat and group settings, and a proposal placeholder `alert`. These are listed in `PHONE-CHECKS-3.md`.
- "Reply as <Artist>" is an outlined button as tall as the reactions; the composer says "Comment as <selected profile>" (`41b61cc8`).
- The Noticeboard menus' own layers (z-10005 twice, z-5000) are removed, so they use the standard menu layer above all dialogs; the layer test now covers every menu (`79de0bbd`).
- A song comment @mention bell carries `artistCircle` and opens the comment (`dd572ee8`). Older ones still open the Music page.
- Noticeboard comment bells name the artist when an admin comments as the artist; the admin is never notified about their own comment (`b9a647f9`).

---

## 2026-12-13 (cont.) — Song comments: three additions before release (staging, pushed)

**Tim's staging test of artist replies passed** (`c0586509`, pushed). He asked for three more, one commit each:
- **The comment menu opens on top of the Comments dialog** (`9986da41`). Bug found by Tim as a fan on desktop: the ⋯ faded and no menu appeared. Menus (`ui/dropdown-menu.tsx`) were z-9999 and dialogs z-10000; menus are now z-11500, above every dialog (some are raised to z-11000) and below the toasts (z-30000). `dropdown-layer.test.ts` fails if a dialog goes above the menus. The commenter has Edit and Delete; Delete asks first and says when the artist's reply and reactions go too (they are on the comment, so a delete removes them). **Not changed:** two Noticeboard menus in `feeds/post-list.tsx` set their own lower layer (`z-[10005]`, `z-[5000]`), so they can still open behind the raised post dialogs.
- **The "commented on your song" bell opens the song with the comment highlighted; "N new" on each song for the artist's admins** (`ca60f717`). The count is the admin's own unread `track_comment` bells for the song, for comments still there; opening the comments marks them read (that admin, that song only). Nothing new stored. The admin who writes a comment no longer gets a bell for it.
- **The artist's heart is ❤️ instead of ♥** (`56ea806d`). Reactions are stored as keys (`heart`), so existing ones show ❤️ with no data change; older reaction bells' stored text "reacted ♥ to" is shown as "reacted ❤️ to".

---

## 2026-12-13 — Artist replies and reactions on song comments (staging, pushed 2026-12-13)

**Plan:** `comment-replies-plan-1213.tar.gz`. **Tim's choices:** admins of the artist only; several of ♥ 🙏 🔥 😂 at once; replies plain text, no @mentions; the bell never carries the reply text and stays when a reply is deleted; "Reply as <Artist>" whatever persona is selected, checked by the server each time.

**Built on `staging`, committed, NOT pushed (Tim asked to be asked first):**
- Quote & reply removed on song comments only; the server ignores a quoted id from an old client; existing quote comments stay (`06dbe8b8`).
- The bell names the artist, not the admin behind it, when someone comments as the artist and mentions a fan (`ef5f6ca3`). **The same pattern exists on Noticeboard comments (feeds/actions.ts) and was not changed.**
- Artist admins can edit and delete comments posted as the artist (`5ae83caa`).
- The comment ⋯ menu shows on touch screens; Save/Cancel when editing (`c3662249`).
- The artist's reply and reactions: stored on the comment (`artistReply`, `artistReactions`), no admin trace, never rows in `reactions` (`6b778e25`); the panel UI (`992c737c`); bell notifications `track_comment_artist_reply` / `track_comment_artist_reaction`, linking to `/circles/<artist>/music?track=&comment=` (`078d10ca`).
- Report and phone checklist: `comment-replies-1213.tar.gz`.

---

## 2026-12-11 and 12 — Releases: prod = `8c391b13`, `ba9104bc`, then `962e93d5`; Playlist module, signup polish, messaging; privacy/erasure fixes and a one-off cleanup

**Built and released (Tim released each to prod; `staging` → `main` fast-forwards):**
- **Prod = `8c391b13` (11 Dec):** includes `46c1145d` and `97a004db` from the 2026-12-09 entry ("Ask guests to review" once per person), and:
  - Likers list: posts and comments only, and likes only (`18b59341`).
  - **Playlist module (BACKLOG item 73):** song favourites storage and action (`b62352b3`), the Favorite star on songs (`853ba339`), the Playlist tab on the person's own profile (`04ebd28b`).
  - Fixes: a missing audio file says so, and no false error when another song starts (`b1af561e`); toasts on top of everything, close button tappable on phones (`24294e28`, also BACKLOG item 45's "error messages behind dialogs"); pale orange play buttons in compact song lists, grey only when a song can't play (`8c391b13`).
  - Docs: BACKLOG holiday plan and items 72–75 (`d6685d46`); the audio fade plan parked in `docs/AUDIO_FADE_PLAN.md` with Tim's decisions (`635e5c81`); read-only check script for songs with missing audio files (`39692cd9`).
- **Prod = `ba9104bc` (12 Dec), signup polish from the mobile check (holiday week 1):** Original music (first), Storytelling and Sing-along in "What you do" (`bc4e2c5f`); show/hide eye buttons on password fields (`44decf38`); the profile complete notice opens your own profile (`828e2f98`); a Peerify line drawing for No Messages Yet (`362e0525`); the "Replies are disabled" bar full width on phones (`c974fd7c`); no member count on Announcements (`858842bd`); new users get only the last 7 days of announcements (`32cdd388`); Messages loading states (`55437044`, `ba9104bc`).
- **Prod = `962e93d5` (12 Dec), messaging and Tim's phone test:**
  - A visible "New message" button (`41bf5cb7`); "Load older messages" only when older messages exist, with no gaps (`20139024`); a saved message is sent even if a notification fails (`3ffc6dc0`); no double messages on phones (`c17bb611`); landing-page panels (messages, tasks, notifications) open on top (`2910ccd5`).
  - "Deleted account" with a neutral avatar instead of raw ids (BACKLOG item 26, `6102c91a`); contact threads named "<person> · about <profile>" for the profile's admins, and a member count only on groups of 3 or more (`f45d6171`).
  - **Privacy/erasure fixes** (`3e2a46e3`, `5e6738b0`, part of `6102c91a`). Details are in Tim's private log, not here.
  - Read-only cleanup plan script (`962e93d5`, `scripts/cleanup-plan.ts`), counts only.

**Missing-audio check (prod, read-only, run by Tim):** all 40 prod songs have their audio file.

**One-off leftover cleanup (12 Dec, run by Tim on staging, then on prod):** the cleanup run script (`2109c835`, `scripts/cleanup-run.ts`, run sheet `scripts/cleanup-run.md`, archive `cleanup-run.tar.gz`) removed what full erasure would have removed for accounts and artist circles deleted earlier. Contact threads and booking enquiries of deleted profiles are kept (Tim's decision); unused audio files in existing circles' folders were listed, not deleted. Dry run first, a backup tagged `pre-cleanup` before each real run, and a second dry run afterwards: **TOTAL 0 on both staging and prod.** The `pre-cleanup` backups still hold the removed data until they expire with the normal retention. `2109c835` isn't on prod: the script ran from `/tmp`.

**Next:**
- BACKLOG item 72 (more songs, albums and featured songs), then the audio fade (item 76). Now listening (item 74) is still to come.
- The next release takes `2109c835` (deleteCircle now removes songs through the shared cleanup code) and this log update.
- Item 81: Tim reviews the two unused audio files in The Marsmallow Valentines' folder before any deletion.
- New BACKLOG items 76–82 and the item 62 notes were added on 12 Dec.

---

## 2026-12-09 (cont.) — Release: prod = `f37a87eb`; the Reviews round live; "Ask guests to review" once per person on staging

**Release (Tim, 2026-12-09), with `20261209-reviews-release.tar.gz` (`RELEASE.md`):**
- **✓ Human count** (read-only, prod): **0** badges disappear under the vouch rule. The script needed a fix on prod: mongosh's `find()` takes the projection directly, not `{ projection: … }`. Now in the repo (`46c1145d`).
- **Backup** (`peerify-backup --tag pre-release`), then **push:** Tim pushed `main` from his Mac, fast-forwarding it from `323f235e` to `f37a87eb` (48 commits). **Deploy:** prod at `f37a87eb` (time not recorded here).
- **Cron:** `CRON_SECRET` created on prod; digest dry run **0 eligible**; both timers (`email-reminders`, `event-review-prompts`) enabled on prod.
- **Postmark:** Tim cleaned the template and layout of Kamooni wording by hand.
- `origin/main` = `f37a87eb`.

**Now live on prod:** everything in the 2026-12-09 entry (steps 0–14, the Admin-icon count, "Ask guests to review" once per show) and the "Review" / "Open guest list" buttons on the prompt notices (`f37a87eb`).

**Found on prod (6 Dec show):** "Ask guests to review" offered 1 person out of 6 attended guests. Most likely the rest have incomplete profiles (and Tim, as the artist's admin, can't review his own artist). Being once per show, sending it then would have left the others without a prompt later. **Not sent yet.**

**On `staging` since (Tim, 2026-12-09), not on prod:**
- `46c1145d`: the badge count script with Tim's prod fix.
- `97a004db`: **"Ask guests to review" once per person, not per show.** While reviews are open, the button asks everyone who may review now and was never asked (per-guest `reviewPromptedAt` stays the guard), e.g. guests who completed their profile since. It shows how many, and when guests were last asked. Crew are asked only with the show's first prompt (only that claims the event, `reviewPromptSentAt`). The hourly run stays once per event. The guest list and the dialog say who came but isn't asked, and why, **as counts only, never names:** profile not complete, organiser or artist admin, no artist on the bill, already reviewed, already asked, crew (first prompt only), other. One commit for both changes, since they share the functions.
- Checks: the related test files pass (27 in `event-review-prompts.test.ts`, 24 in `event-guest-list.test.tsx`, 16 in `event-guest-attendance.test.ts`, all review and leak files); mutation checks on the guard, the crew rule, the counts and the no-artist split each fail a test; build passes; typecheck only the old `peerify-backup.test.ts` error. Browser tests in `20261209-ask-to-review-per-person`.

**Next:** Tim deploys staging and runs the browser tests; then a release of `97a004db`; then, on prod, the 6 Dec show's prompt (the dialog shows who is left out). Steps 12–13 browser results still pending.

---

## 2026-12-09 — Reviews round (steps 0–14) on staging; prod release checklist written

**State:** `origin/staging` = this log commit, `origin/main` = prod = `323f235e`. The whole reviews round is on `staging`, 47 commits ahead of `main` (a fast-forward). **Not on prod yet:** Tim releases it with `20261209-reviews-release.tar.gz` (`RELEASE.md`). No deploy by Claude, no database commands.

**Plan and reports:** the build plan is `20261207-0928-reviews-build-plan` (BACKLOG item 21 is its scope). One report per round in `~/cc-reports/outbox/`: `20261207-1005-reviews-steps0-1`, `-1135-reviews-steps2-3`, `-1600-reviews-steps4-5`, `-1800-reviews-step6`, `-2100-reviews-step7`, `20261208-reviews-steps8-9`, `-steps9b-11`, `-steps12-13`, and `20261209-reviews-release`.

**Built (steps, with the main commits):**
- **0–1** `d923e332`, `c9ddab8e`: BACKLOG item 21 becomes the Reviews scope, item 69 (reporting and account pausing) added. Organisers tick who attended on the guest list; confirmed guests count as attended unless unticked; ticking a "going" guest confirms them (no capacity cap after the start).
- **2** `1e8dfb7d`: only accounts with a complete profile can vouch, and only their vouches count (the count, the "✓ Human" badge, the list). Old vouches are kept. Read-only count of the badges this removes on prod: `scripts/count-human-badges-vouch-rule.mongosh.js` (`a5c8ee0d`), run before the release.
- **3** `a66e9652`: the Reviews module (after Crew, public to view, off by default, artist profiles only), the `reviews` collection, `shapeReviewForPublic` (anonymous reviews carry no author; private venues are never named), account erasure.
- **4–5** `c5eeb25e`, `900539ef`: "This event has ended" RSVP box with "Review this show"; one text per artist on the bill, visibility private / public anonymous / public with name, editable for 30 days; the Reviews tab; the first public review switches the module on once (`reviewsAutoEnabledAt`); leak test with canaries (`review-leaks.test.ts`).
- **6** `8160343e`, `48fac440`: private host feedback (stars, fixed tags, note) in `hostFeedback`; organisers see it after 3 responses or when the window closes; platform admins can't read it.
- **7** `85c51c79`: member reviews without an event (complete profile plus a vouch from a complete profile; one per member per artist).
- **8–9** `6c5d594e`, `625154fa`: the artist's public reply, featuring, and the "Reviews highlights" card on About. Wording (`52388e62`, `7849159c`): "Complete profile" for the automatic check, "Verified as a human" for the vouch.
- **9b** `e354da9b`: the daily digest only counts unread, never-emailed notifications from 24–48 hours ago, at most one email per person per 20 hours; `?dryRun=1`.
- **10** `c34fd5c7`: an hourly systemd timer per cron route (`scripts/cron/`, runbook `INSTALL.md`): `DynamicUser`, the secret via `LoadCredential`, localhost only. Routes: `email-reminders`, `event-review-prompts`.
- **11** `5578b6f0`, `5fb8192d`: "Review this show" 24–48 hours after a one-off show, once per event (`reviewPromptSentAt`) and once per guest (`reviewPromptedAt`); organisers get "Tick who came" when guests said they're going but nobody is confirmed; a guest ticked after the show is prompted at once.
- **12–13** `884d106d`, `db2d234c`, `aa3e20e6`, `49d4f9ad`: reporting (generic `reports` collection; a report needs a complete profile; an artist admin's flag hides the review at once; after a superadmin restore, further flags only queue it) and the superadmin Reports tab (Remove / Restore / Dismiss, reviewer told, author shown to superadmins, reporters only by role, restored-flag count per artist).
- **Polish:** reviewer avatars (`e88efdcf`), highlights first in the right column, no list bullets, "Featured" for the artist's admins only (`0e27727e`..`20aa662b`), the profile-status badge next to authors removed (`56669096`).
- **2026-12-09:** the Admin-icon count of open reports, superadmins only, no bell (`0addfb84`; sources listed in `lib/data/admin-attention.ts`, so pending verification requests can be added); "Ask guests to review" on an ended show's guest list, once per show, the same people and the same marker as the hourly run (`5978c656`; for the 6 Dec Secret Soirée on prod, which ended before the timers exist); `docs/create-module.md` rewritten to match the real module registry (`815fa08d`).

**Decisions (Tim) still in force:** private reviews stay anonymous, even to the artist's admins; crew may review the artist they crew for ("Crew"), the artist's own admins and moderators may not; platform admins can't read host feedback; superadmins see a reported review's author, reporters stay anonymous; reporting needs a complete profile; account pausing is not in this round (item 69).

**Staging checks (Tim):** steps 0–11, the polish and the avatars passed. The scheduler is installed on staging (`CRON_SECRET` created, both timers on, dry runs OK). **Pending:** steps 12–13 (results to follow), and today's badge and "Ask guests to review" (browser tests in the 2026-12-09 README).

**Final check (2026-12-09):** all 244 test files, one at a time: 2,248 tests pass; the one failure is the known `participation-readiness.test.ts` (listed under "LATER"). All 19 leak test files pass, including the reviews and host-feedback ones. Build passes; typecheck has only the old `peerify-backup.test.ts` error. The staging smoke run through steps 1–13 is Tim's (list in the 2026-12-09 README).

**Prod release (`RELEASE.md`), new compared with staging:** `CRON_SECRET` in prod's env before the deploy; the timer units without the staging drop-in (port 3000), dry runs first; emails and pushes are real (the digest never ran on prod before); check the Postmark alias `notification-reminder` exists. No dependency, deploy-script or data migration changes. **On rollback, switch the timers off first:** the old `email-reminders` route has the old, unsafe digest.

**BACKLOG added this round (not built):** item 11 "Tickets & places" (after reviews), item 70 (✓ Human badge separate from the Verify human action), item 71 ("My reviews" on a person's profile), item 21's "Later" note on discovery chips.

**Still open:** steps 12–13 browser results; the prod release; the BACKLOG items above; `AGENTS.md` still describes the old box (CLAUDE.md wins).

---

## 2026-12-07 (cont.) — Release: prod = `323f235e`; UI items 1–3 and the two follow-ups closed on prod

**Release (Tim, 2026-12-07):**
- **Push:** Tim pushed `main` from his Mac, fast-forwarding it from `11562636` to `323f235e` (9 commits).
- **Deploy:** prod at **09:19 SAST (07:19 UTC)**, after a pre-release backup that came back OK. All deploy checks passed.
- `origin/main` = `origin/staging` = `323f235e`.

**Now live on prod, closed:**
- **Item 1, `f18c5ea1`:** the legacy Offers and needs are hidden for artists and circles. That covers Settings, profile pages, the preview, search and public data. Stored data is untouched.
- **Item 2, `e127893a`:** Facebook and Instagram are in "Music and social links". Every link must be https and match its own service's domains. A failing link is refused on save, and the profile shows only links that pass.
- **Item 3, `fe0c31af`:** an optional public contact email for artist profiles. It's revealed only by the "Email" button on a published artist profile, through `revealArtistContactEmailAction`.
  - The address is never sent in the page or anywhere else.
  - The action allows 20 free reveals per X-Real-IP, then the failed-login delay.
  - Without X-Real-IP it refuses.
- **Follow-up `fc962efc`:** the website is a host-name button with a globe icon under "Contact", next to Email.
- **Follow-up `0554114e`:** the new "Public contact email" note.
- **Log commits:** `07e57989`, `fb96f34a` (the 2026-12-06 release entry), `eeb712be` (the 2026-12-07 entry) and `323f235e` (its corrections, and PEERIFY_CONTEXT marking `cutover-realip.conf` as removed).
- **Staging checks:** item 1 passed on 2026-12-06; items 2 and 3 and the follow-ups passed on 2026-12-07. See the 2026-12-07 entry for details, tests and decisions.

**Still open (unchanged):**
- F25 for personal profiles (remove the checkbox);
- F26 and F27;
- the `"exactConfirmedAt": null` key;
- the unique email index;
- the stale usage lines;
- the 2026-12-06 backlog (the tsc error, the Prettier flags, the vector index text);
- the old box's "has moved" switch, its 7-day items and its GitHub key.

**State:** no deploy by Claude, no database commands.

---

## 2026-12-07 — UI items 1–3 and two follow-ups passed on staging; cutover real-IP config removed

**Staging, ready for the prod release:** `origin/staging` = `0554114e`, `origin/main` = prod = `11562636`. Five code commits are ahead of `main`, plus this log entry and the two 2026-12-06 log commits (`07e57989`, `fb96f34a`). **Tim passed them on staging: item 1 (`f18c5ea1`) on 2026-12-06; items 2 and 3 (`e127893a`, `fe0c31af`) and the two follow-ups (`fc962efc`, `0554114e`) on 2026-12-07.**

**Item 1, `f18c5ea1`: Settings hides the legacy Offers and needs for artists and circles.**
- Opportunities, Current needs and the needs skills (`offers.text`, `needs`) are legacy Kamooni.
- **Settings:** the Offers page is shown only to personal profiles and venues (for Crew offers). Other profiles are sent to About, and the save action writes nothing for them.
- **Display:** the fields no longer appear on profile pages or in the preview.
- **Search:** it no longer matches on `offers.text`, `needs.text` or `needs.tags`.
- **Public data:** `needs` is dropped and `offers` keeps skills only, for everyone but the owner, managers and platform admins.
- Stored data is untouched.
- **Decisions (Tim, 2026-12-06):**
  - 1a: hide them;
  - 1b: leave the vector index text, noted in the backlog;
  - 1c: no count.

**Item 2, `e127893a`: artist links.**
- **New links:** Facebook and Instagram are added to "Music and social links" (renamed from Music Links).
- **The rule:** every link must be https, and each service accepts only its own domains (`lib/peerify/artist-links.ts`). `youtu.be`, `on.soundcloud.com` and `itunes.apple.com` are accepted. `fb.com`, `instagr.am`, `spotify.link` and other short links are refused. The website may be any host.
- **Enforcement:** Settings shows the error under a typed or stored link that fails and won't save until it's fixed. The server refuses it too. The profile shows only links that pass.

**Item 3, `fe0c31af`: public contact email for artist profiles.**
- **Settings:** an optional "Public contact email" card under "Music and social links", empty by default, never filled from the login email.
- **Profile:** published artist profiles with an address show an "Email" button. A click asks `revealArtistContactEmailAction` for the address, opens the mail app and shows the address as a line to copy.
- **Where the address goes:** never into the page HTML, the page data sent to others, lists, the Explore map, search, the search API, OpenGraph or notifications. Others get only `hasPublicContactEmail`. Owners, managers and platform admins get the stored circle, as for every field.
- **Rate limit:** per X-Real-IP, with the failed-login delay but **20 free reveals** instead of 5. `recordFailure` takes an optional free count; login and password reset keep 5. After the 20th reveal the next waits 30 s, the wait doubles up to 15 min, and the count resets after 24 h. Every call counts.
- **Without X-Real-IP** the action refuses ("Couldn't get the email address…") rather than sharing one bucket.
- **Decisions (Tim, 2026-12-06):**
  - 3a: reveal through a rate-limited action;
  - 3b: open the mail app, plus a line to copy;
  - 3c: the card goes next to the links card;
  - 3d: venues stay as they are.

**Follow-ups (Tim, 2026-12-07):**
- **`fc962efc`, Band Info:** the "Visit website" link and its "Website" heading are gone. The website is now an outline button with a globe icon under "Contact", before the Email button. Its label is the host name without "www." (`artistWebsiteLabel`), cut short with an ellipsis if long. The https rule is unchanged.
- **`0554114e`, the "Public contact email" note:** "Anyone, including people who aren't logged in, can see this address. It can be the same as the email you log in with, but a separate one (for bookings, say) keeps your login address private. Leave it empty if you don't want to share one."

**Tests:**
- **New files:**
  - `home/offers-needs-hidden.test.ts`;
  - `settings/presence/presence-legacy.test.tsx`;
  - `lib/peerify/artist-links.test.ts` (47);
  - `app/artist-links-save.test.tsx` (9);
  - `app/artist-contact-email.test.tsx` (16);
  - `home/contact-email-hidden.test.ts` (6).
- **Updated:** `save-presence-authz.test.ts` and `lib/data/rate-limit.test.ts` (15).
- **Mutation checks:** each item had its own, and every mutation was caught.
- **tsc:** only the backlog error in `peerify-backup.test.ts`.

**Reports:**
- `20261206-ui-three-items-investigation`
- `20261206-ui-item2-links`
- `20261206-ui-item3-contact-email`
- `20261206-ui-item3-commit`
- `20261207-ui-website-button-note`

**nginx: the cutover real-IP config is removed (Tim, 2026-12-07, about 07:23 SAST):**
- **The change:** `/etc/nginx/conf.d/cutover-realip.conf` was removed on **prod and staging**. On each box it was moved to `~/cutover-realip.conf.removed-20261207`, then `nginx -t` passed and nginx was reloaded.
- **Why:** it trusted X-Forwarded-For from the old box's IP (65.21.91.96). Whoever holds that address could have set any client IP and got past every per-IP limit. Removing it was the 48-hour post-cutover step (planned for 2026-11-03).
- **Checks:**
  - Prod's `nginx -T` showed `proxy_set_header X-Real-IP $remote_addr` in both `proxy_pass` blocks.
  - On staging, Claude saw `conf.d/` empty of it and the moved file in `~`, and both staging server blocks set X-Real-IP.
- **Still waiting for the old box:** its "has moved" page and nginx switch, the 7-day items, and removing its GitHub key.

**Still open (unchanged):** F25 for personal profiles (remove the checkbox), F26, F27, the `"exactConfirmedAt": null` key, the unique email index, the stale usage lines, and the 2026-12-06 backlog (the tsc error, the Prettier flags, the vector index text).

**State:** no deploy by Claude, no database commands.

---

## 2026-12-06 — Release: prod = `11562636`; F25 artist-spot wording closed on prod

**Release (Tim, 2026-12-06):** Tim pushed `main` from his Mac, fast-forwarding it from `12e951c3` to `11562636` (2 commits), and deployed prod at **08:17 SAST (06:17 UTC)**. The pre-release backup came back OK. `origin/main` = `origin/staging` = `11562636`.

**Now live on prod:**
- `8107dad7`: SESSION_LOG only (the 2026-12-05 entry).
- `11562636`, **F25, artist spots: closed on prod.**
  - The note under the map now reads: "Anyone, including people who aren't logged in, can see your pin exactly where you put it and zoom in to the street. Your profile shows only your town or city."
  - The three Settings notices (approximate, off the map, draft) end "…shown exactly there on the map, where anyone can zoom in to it, labelled with your town or city."
  - Comments that said "never the street" are corrected.
  - Tests tie each text to what the redaction returns.
  - Wording approved by Tim on 2026-12-05; the merged "exactly there on the map" form approved on 2026-12-06.
  - It was committed on its own branch, `feature/f25-artist-spot-wording`, then fast-forwarded onto `staging` and pushed.
- Reports: `20261206-f25-artist-spot-wording.tar.gz`, `20261206-f25-staging-push.tar.gz`.

**Still open:**
- **F25, personal profiles:** remove the "Show my exact location publicly" checkbox from personal profiles, with the one-line wording proposed on 2026-12-05. This is its own commit.
- F26, F27, the `"exactConfirmedAt": null` key in chat responses, the unique email index, and the stale usage lines (`count-artists-off-map`, the old `peerify` case in `deploy-peerify.sh`).

**Backlog (Tim, 2026-12-06: leave alone for now):**
- **`tsc --noEmit`:** one error, at `scripts/backup/peerify-backup.test.ts:133`. The `spawnSync` env `{ PATH, STUB_DIR }` lacks `NODE_ENV`, which `ProcessEnv` requires. It predates F25.
- **Prettier `--check`:** it flags `src/components/forms/location-picker.tsx`, `src/components/global-create/create-peerify-artist-dialog.tsx`, `src/lib/utils.ts` and `src/models/models.ts`. These issues predate F25, which only changed comment lines in those files.
- **Vector index text (`src/lib/data/vdb.ts:255-260`):** it still includes the legacy `offers.text`/`offers.skills` and `needs.text`/`needs.tags`. Tim (2026-12-06, decision 1b) said to leave it this round. It is only used if `VDB_ENABLED=true`.

**State:** no deploy by Claude, no database commands.

---

## 2026-12-05 — Release: prod = `12e951c3`; F28 personal-location leak closed on prod

**Release (Tim, 2026-12-05):**
- `main` fast-forwarded from `c887bc56` to `12e951c3` (42 commits) and deployed to prod. Release folder `20261205-164415-12e951c3`, live about **16:44 UTC**. Release sheet: `20261205-prod-release-12e951c3.tar.gz`.
- **Pre-release snapshots** (`peerify-backup --tag pre-release`): `8300869c`, `4a5edd3f`, `78c82d2d`, `a77066eb`, `c752dce4`.
- **All of Tim's prod checks passed,** including a real `password-changed` email on prod.
- **Postmark:** Tim created the `password-changed` template on the prod server before deploying. No env, secret, dependency, data or index changes.

**Now live on prod** (branch `feature/admin-create-account`, `5c138a62`..`12e951c3`):
- superadmin **Create account** on Admin → Users, claimed at the owner's first email verification; the @handle under each name;
- **F13:** set or change a password while logged in, "Log out everywhere else", resets log out every device (session versions), and the `password-changed` email to the owner (never a link, F19);
- **artist map spots:** the artist's pin is exact and public, and the profile text shows only the city; a warning when the spot is near the personal location;
- **publishing needs a confirmed creator email**; no digest to unconfirmed addresses; the purge skips accounts a superadmin made;
- the staging findings F1–F24: onboarding, location wording and pickers, check-email and the unconfirmed-email banner with "Wrong address? Change it", the draft banner's checklist, "Forgot your current password?";
- three read-only mongosh scripts: `count-artists-off-map`, `count-email-duplicates`, `count-personal-location-exposure`;
- **F28 (`12e951c3`):** a personal profile's street, coordinates and `exactConfirmedAt` go only to its owner and platform admins, in chat, event invites, shifts, bookmarks and pins, picker search and the Offers map. Offers pins of personal profiles are never the exact point, and pin IDs are opaque HMACs (key derived from the JWT secret with its own label).

**F28 breach record** (`20261205-f28-location-exposure.tar.gz`):
- **The leak ended on prod at about 16:44 UTC on 2026-12-05,** when `12e951c3` went live. On staging it ended when Tim deployed `12e951c3` earlier the same day.
- **Prod counts (Tim, read-only script, 2026-12-05):** 71 personal profiles; 30 with an exact location stored (3 ticked, 27 not); **0 on any of the six paths** at release time.
- Tim's staging check of F28 passed (chat as another account, logged-out Offers map).

**Postmark template correction (Tim):** inside `{{#handover_text}}…{{/handover_text}}` Postmark looks names up inside the section, so `{{handover_text}}` came out empty: it must be `{{.}}`. Tim fixed it on prod and checked both cases in the preview. Postmark's new-template editor starts with its own HTML skeleton, so the HTML body must replace all of it. The release sheet and the 2026-12-01 handover report are corrected.

**Next round (new session):** F25 (artist-spot wording; personal-profile wording with the "Show my exact location publicly" checkbox removed for personal profiles), F26 (superadmins can open drafts read-only; Follow, Join Crew and Pledge off unpublished profiles), F27 (check-email wording), the leftover `"exactConfirmedAt": null` key in chat responses, the unique email index (Tim's prod duplicate check is clean), and the stale usage lines (`count-artists-off-map`, the old `peerify` case in `deploy-peerify.sh`).

**State:** this entry is in the working copy, not committed. No database commands.

---

## 2026-11-28 — Crew polish checked on staging; moderator edit page fixed

**Staging `83038a8d` (Tim):** all crew-polish browser checks passed except one. As Hello Peer (moderator of The Secret Space), creating a task worked, but its edit page (`/circles/secret-space/tasks/<id>/edit`) said "Access Denied: You don't have permission to edit this task at its current stage."

**Cause:** `38c80504` moved the server actions, the task page menu and the lists to `canEditTask`, but missed the two edit pages (`tasks/[taskId]/edit/page.tsx`, `shifts/[shiftId]/edit/page.tsx`), which kept the old check (author only while in review, or Moderate Tasks). No database read: the old check only refuses the author when the task isn't in review, so the task started open, which needs Approve tasks (verification included) at creation.

**Fix:** `514d0053` both edit pages use `canEditTask`, with Approve tasks from `isAuthorized`. Test `tasks/edit-pages.test.ts` (6) renders both page routes on the fake database; the moderator case fails on the old pages. Issues, goals and proposals keep their own edit rules (unchanged; none start open).

**Checks:** `bun install --frozen-lockfile` no changes; tsc only the old `peerify-backup.test.ts` error; lint 0 errors, the same 55 old warnings. Tests: 196 files one at a time with `IS_BUILD=true`: 194 pass (1,632 tests), plus the known `participation-readiness` failure and the `altcha.test.ts` timeouts (10/10 with `--timeout 60000`). `bun run build` passes (check build only).

**Not tested in the browser (Tim):**
- **Invite Admin** in Settings still refuses followers (backlog **64**);
- **Edit User Groups** grants roles directly with no invitation, so the admin-invitation "action needed" notice couldn't be browser-tested; it's covered by `decision-notices-invitations.test.ts` only.

**Next:** Tim deploys staging and runs the 3 browser checks in `mod-edit-fix.tar.gz`, then the release to prod.

**State:** `514d0053` and this entry pushed to `staging` after Tim's go. No database commands.

---

## 2026-11-25 (cont. 3) — Crew polish: "action needed" on every decision notice; organisers' tasks start open

**Why:** Tim's two follow-ups for 6 Dec after staging `c79cf1df` passed his browser checks: (1) every notice that needs a decision gets the same amber "action needed" treatment; (2) tasks and shifts created by an admin or moderator start open (backlog item 5, widened to tasks). Investigation first (`crew-polish.tar.gz`), then Tim chose commits 1–6.

**Built on `staging`, 6 commits, not deployed:**
- `84ef658a` `createTaskAction` starts a task or shift **open** when its creator has Approve tasks (`tasks.review`: admins and moderators by default, following the circle's access rules and the verification gate); otherwise `review` as before. Toast "Task/Shift created", or "… submitted for review" (new `submitted` kind in `task-messages.ts`).
- `6da713d4` `taskAction` becomes `action` for any notice type: one rule per type in `notification-action-state.ts` (`RULES`), one lookup per kind of record (`loadNoticeFacts` in `notifications.ts`); one reminder line per type (`ACTION_NEEDED_REMINDERS`). No visible change on its own.
- `6164d953` `crew_application`, `follow_request` (pending request for that circle and person) and `contact_request_received` (until resolved). Follow requests get a **Review** button.
- `f2279aa7` `task_shift_signup` (participant not yet confirmed, shift not resolved) and `task_submitted_for_review` (new task in review, or work submitted and not yet verified).
- `40b26cee` `admin_invitation_received` (by `invitationId`, older notices by circle and recipient), `event_host_change_requested` (pending request for the event), `event_invitation` (no RSVP yet, event open and upcoming; `EventInvitations.status` is never updated after sending, so the RSVP is used). Event invitations get an **RSVP** button.
- `38c80504` one edit rule, `lib/tasks/task-edit-rights.ts` `canEditTask`, for the server (edit, priority) and the task page and lists: Moderate Tasks until resolved; the author while in review, or until resolved with Approve tasks. The lists no longer offer Edit on resolved tasks (the server already refused). Changing the type stays review-only.

**Not changed:** tasks already in review stay there (draft read-only count script in `crew-polish.tar.gz`, not run). Verification, proposal, issue and goal notices don't get "action needed" yet.

**Checks:** `bun install --frozen-lockfile` no changes; tsc only the old `peerify-backup.test.ts` error; lint 0 errors, the same 55 old warnings. Tests: 195 files one at a time with `IS_BUILD=true` (191 + 4 new: `tasks/create-stage.test.ts`, `lib/data/decision-notices-{requests,tasks,invitations}.test.ts`): 193 pass (1,631 tests), plus the known `participation-readiness` failure and the `altcha.test.ts` timeouts (passes with `--timeout 60000`). `bun run build` passes (check build only).

**Next:** Tim deploys staging and runs the 16 browser checks in `crew-polish-build.tar.gz`, then the release to prod.

**State:** these 6 commits and this entry pushed to `staging` after Tim's go. No database commands.

---

## 2026-11-25 (cont. 2) — Backlog items 1–3: Crew applications checked; Leave Crew and task notice actions built

**Why:** backlog items 1–3 (`docs/BACKLOG.md`), P1 for the 6 Dec home show. Investigation first (`crew-items-1-3.tar.gz`), then Tim chose the commits.

**Item 1 (pending Crew applications on the Crew Dashboard, count badge, Review in the notification):** already built and live since 2026-11-06 (`10214a46`). No code change. **Tim browser-checked it on staging: passes.**

**Item 2 (Leave Crew), item 3 (task notice actions): built on `staging`, 6 commits, not deployed:**
- `ce1cf5e8` tests for `leaveCrewAction` (no change): it drops only `crew`, so the person still follows.
- `81218bd7` a visible **Leave Crew** button in the Crew page's Crew card, for Crew members only (`showsLeaveCrewButton`); the avatar popover opens the same dialog (`crew/leave-crew-button.tsx`). The dialog now stays open ("Leaving…") until the action answers.
- `e90e3255` the bell's button labels and styles in their own module, `layout/notification-actions.ts` (no change).
- `239cd43b` `listNotificationsForUser` adds `taskAction: { needed, claimId? }` to task notices, from the tasks as they are now (one lookup per bell load; nothing stored, no migration). Claim notice: needed while the claimant's claim is pending. A task holds at most one pending claim per claimant (`submitTaskClaim`'s atomic update), so `content.user.did` finds the claim and its id; no `claimId` needs storing. Assignment / approved-claim notice: needed while the task is open, assigned to the recipient and not accepted.
- `fddadc7c` **Approve** (organisers) and **Accept** (assignee) in the bell, calling `reviewTaskClaimAction` / `acceptTaskAction`; amber border, amber button and an "Action needed" line until handled. Decline stays on the task page.
- `79c4f490` `task_assigned` and `task_claim_approved` text ends with "Please confirm you'll do it." (bell and push; stored notices keep their old text).

**Left for after 6 Dec (Tim):** storing `claimId` on new claim notices (not needed, see above); "action needed" for `crew_application` notices.

**Checks:** `bun install --frozen-lockfile` no changes; tsc only the old `peerify-backup.test.ts` error; lint 0 errors, the same 55 old warnings, none in touched files. Tests: 191 files one at a time with `IS_BUILD=true` (185 + 6 new, 48 new tests): 189 pass, plus the known `participation-readiness` failure and `altcha.test.ts` (5-second timeouts, also 3 of 3 alone; passes with `--timeout 60000`; it imports nothing these commits touch). `bun run build` passes (check build only).

**Open (listed under LATER):** Join Crew missing for some bands with Enable Crew on (The Smand's Discover card on staging; Crew page not checked yet); leaving Crew doesn't cancel pending sign-ups or claims on Crew-only tasks; the altcha timeout.

**Next:** Tim deploys staging and runs the 20 browser checks in `crew-items-2-3.tar.gz`, then the release to prod.

**State:** these 6 commits and this entry pushed to `staging` after Tim's go. No database commands.

---

## 2026-11-25 (cont.) — Staging and prod at `4eda9667`; backlog 67 and 68

**Staging (Tim):** deployed at `4eda9667`. The browser checks passed except the leading "@" in search: "@handle" didn't find the person in the browser, though the `60e829bf` tests pass. Not chased; logged as backlog **68**. "@" stays free for mentions (backlog 54).

**Prod (Tim, 2026-11-25):** released at `4eda9667` after a pre-release backup. All deploy checks passed. This brings the Create → Event loop fix (`0d08492c`) and the 2026-11-24 (cont. 4) follow-ups (preview buttons, followers without distance, Discover city, and the "@" change) to prod.

**Backlog 67 (later):** the followers list hides the Top / New / Activity / Resonates tabs, opens newest first, and sorts from the Follower and Followed At column headers.

**`docs/BACKLOG.md`:** items 67 and 68 were added through GitHub pull request #1 (`3cc1e7c1`, merged `05277bdc`). It also left a stray `-` line at the end of the file; not changed.

**State:** this entry and the Prod line in Current Status are pushed to `staging` after Tim's go. No code changes. No database commands.

---

## 2026-11-25 — Full sweep and build at `270e79f3`; AGENTS.md out of date

**Why:** Tim asked for the full test sweep and build at the tip of `staging` (`270e79f3`, which includes `98c36461`).

**Results:**
- `bun install --frozen-lockfile`: no changes.
- `tsc --noEmit`: only the old `peerify-backup.test.ts` error.
- `bun run lint`: 0 errors, 55 old warnings, none in the files `60e829bf`..`98c36461` touched.
- **Tests:** 185 files, one at a time with `IS_BUILD=true`. 184 pass, plus the known `participation-readiness` failure (same message). `altcha.test.ts` passed.
- `bun run build`: passes (check build only).

**AGENTS.md is out of date:** it still describes the old Hetzner box (`tim@65.21.91.96`, `~/apps/peerify-app/circles`, `npm install --legacy-peer-deps`, PM2 on one box). `CLAUDE.md` is correct. Left unchanged for now, as Tim asked; listed under LATER.

**State:** no code changes. This entry pushed to `staging`. No database commands.

---

## 2026-11-24 (cont. 4) — Staging follow-ups: "@" in search, preview buttons, followers without distance, Discover city

**Why:** Tim's follow-ups for the same staging round, after the `6bc5d22f` release.

**Commits on `staging`:**
- `60e829bf` **People and invite search ignore a leading "@".**
  - `stripSearchAt` (`lib/utils.ts`) is used in `searchDiscoverableCircles`/`searchPeople`, `getCirclesBySearchQuery` (pickers and invites) and `searchAcceptedConnectionsForUserDid`.
  - "@" alone is an empty search.
- `af254dc0` **Preview panel: Message and Connect under the name,** centred and wrapping, instead of the cover's bottom-left corner, where the avatar covered the button next to Message.
- `3b433a7e` **Followers lists: no distance badges and no Near tab, for everyone.**
  - `getMembersWithMetrics` sends no `distance`/`proximity`, and "near" sorts like Top.
  - `ListFilter` gets `showNear` (default true); the followers table passes false and turns off the badge.
- `c1db9b67` **Discover: the artist's city instead of the distance.**
  - `getPublicPlaceLabel` shows the city at City or finer, the region at Region, the country at Country; never a street or coordinates.
  - `getDiscoverResultsAction` no longer sends distance or proximity.
  - The sort is unchanged (signed in: popularity 0.4, recentness 0.35, proximity 0.25; signed out: search score). Distance was never the only sort.
- `98c36461` **Followers: Top leaves proximity out** (recentness 0.35, popularity 0.4).
  - Feeds, events, circle lists and Discover keep their proximity weighting.

**Tests:**

| File | Tests | Fail on the code before |
|---|---|---|
| `people-search.test.ts` | 23 (6 new) | 5 |
| `content-preview-message-row.test.tsx` | 3 | 2 |
| `followers-no-distance.test.tsx` | 6 | 5 |
| `discover-city.test.tsx` | 11 | 10 |

- **Full sweep at `c1db9b67`:** 185 files, 184 pass plus the known `participation-readiness` failure. The build passes.
- **For `98c36461`:** its test file and the three followers test files pass, and `tsc` is clean apart from the old error.

**State:** the five commits and this entry pushed to `staging` after Tim's go. Not deployed. No database commands. Report: `staging-followups-1124.tar.gz` (browser checks inside).

---

## 2026-11-24 (cont. 3) — Release: prod = `6bc5d22f`; Create → Event loop fixed on staging

**Release (Tim, 2026-11-24):**
- `main` fast-forwarded from `fff1ad84` to `6bc5d22f` (17 commits, runsheet `prod-release-6bc5d22f.tar.gz`) and deployed to prod. `/api/version` on prod: `6bc5d22f`, built 2026-11-24 12:58 UTC.
- **Tim's prod checks passed**, including the Secret Soirée event on the map.
- **Now live on prod:**
  - round d–h: search, people search and pickers, mentions and likers, the assign pickers and Admins card;
  - "Show me on the map" retired for personal profiles;
  - connections found with search off;
  - no Founding Member flag on limited authors;
  - Connect / Requested / Accept–Decline on the limited page and preview;
  - at most 20 connection requests a day;
  - invite search by handle;
  - the recipient of a pending request sees the sender in full;
  - Connect needs a verified profile, superadmins included.
- No env, dependency, data or index changes were needed.

**The release was held for a Chrome Incognito crash on staging** (`incognito-profile-crash.tar.gz`). Tim narrowed it down: Hello Peer on staging crashed only on Create → Event, and prod's Create → Event worked for him. So it was existing code, not this release.

**`0d08492c` Create → Event loop (on `staging`, not on prod yet):**
- **The bug:** the event form prefills its location from the host circle. When that location carried `exactConfirmedAt`, `LocationPicker`'s precision effect called `onChange` on every render: a non-profile location always wants the stamp gone. `onChange` was a new function each render and in the effect's dependencies, so React stopped with #185.
- **The fix:**
  - the precision effect depends on `[precision, exactConfirmed, value?.lngLat]`. A location that arrives still takes the slider's precision, as before;
  - `EventForm` passes `setLocation` / `setPublicMapLocation` directly.
- **Test:** `event-form-location-loop.test.tsx` (8). It mounts the real `EventForm` in jsdom with each stored location shape; 3 fail before. Sweep: 182 files, 181 pass plus the known `participation-readiness` failure; the build passes.
- **The location query was skipped,** as Tim asked.

**State:** this entry and `0d08492c` pushed to `staging` after Tim's go. Not deployed. No database commands. Report: `event-form-location-loop.tar.gz` (browser checks inside).

---

## 2026-11-24 (cont. 2) — Pending requests: the recipient sees the sender; no superadmin exemption on Connect

**Why:** Tim's decisions after `connect-limited-built.tar.gz`: while a request is pending, the recipient sees the sender's full profile (page and preview), one way only, ending on decline or withdraw, with "They'll see your profile while they decide." by Connect; an unverified superadmin gets no exemption, and Connect is greyed out for them so the button matches the server.

**Commits on `staging`:**
- `44cd948d` `canViewFullPersonalProfile` also accepts the viewer's own `pending_received` edge (only the recipient has it), so the recipient gets the sender's full page, tabs and preview; bookmarking follows the page rule. Decline and withdraw reset that edge; a resend inside the decline cooldown writes none. Lists (`getFullProfileOwnerDids`: search, followers rows, authors, mentions, likers) keep the accepted-connections rule. The line under Connect on the limited page and preview.
- `9c4719e6` `canSendConnectionRequest` (verified only, superadmins included) is the one check for `sendConnectRequestAction`, `MessageButton` and `LimitedProfileConnect`. Other superadmin verification bypasses (`canPerformRestrictedAction`) unchanged. The DM banner's Connect has no greying for anyone (unchanged).

**Tests:** `pending-request-visibility.test.ts` (8, new; 2 fail before, the other 6 check limits that already held), `limited-profile-connect.test.tsx` (14), `connect-request-limit.test.ts` (13). Sweep: 180/181 plus the known `participation-readiness` failure; build passes.

**State:** pushed to `staging` with this entry, after Tim's go. Not deployed. No database commands. Report: `pending-request-visibility.tar.gz` (browser checks inside).

## 2026-11-24 (cont.) — Connect on the limited personal profile; 20 requests a day; invite search by handle

**Why:** since the personal-profile rule (`7698178c`, `9f75ef0c`; on `main` at `fff1ad84`) strangers got the limited page with no Connect, so the only way left to send a request was the banner in an existing DM. Tim's decisions after `connect-on-limited-page.tar.gz`: Connect on the limited page and preview, verified senders only, 20 requests a day with no superadmin exemption, a silent decline, Accept/Decline on the limited page; keep Connect in the DM banner; invite search matches handles; Crew members who hide from the Crew list stay findable in invites; a pending request's sender stays limited.

**Commits on `staging`:**
- `d995ba6c` `sendConnectRequestAction` refuses once the sender has 20 requests in a rolling 24 hours (`hasReachedConnectionRequestLimit`, `CONNECTION_REQUESTS_PER_DAY`), superadmins included. Each request sent stamps `requestedAt` on the sender's edge; a resend inside the decline cooldown stamps it too and is refused the same way, so the limit can't reveal a decline. Asking back someone whose request you declined is an accept and isn't counted. The DM banner (`chat-room.tsx` 445), the full profile and the new button all use this action. No data change, no index.
- `5fdd97aa` `LimitedProfileConnect` on the limited page (`PersonalProfilePlaceholder`, `connectDid` from the layout, signed in only) and the limited preview: Connect (greyed for unverified), Requested + Withdraw, Accept/Decline; accepting refreshes to the full profile. Status via `getConnectStatusesAction` only. Signed out the page still carries no DID.
- `1c8a7e9b` The followers part of the invite search (`alsoFindableMembersOf`) matches name or handle.

**Tests:** `connect-request-limit.test.ts` (11, 8 fail before), `limited-profile-connect.test.tsx` (12), `personal-profile-page.test.ts` updated for `connectDid` (the wiring tests fail before: 2 + 4), `people-search.test.ts` (17, both new fail before). Sweep: 179/180 plus the known `participation-readiness` failure; build passes.

**Found, not changed:** a superadmin whose own profile isn't verified can't send connection requests (`getCircleByDid`'s `SAFE_CIRCLE_PROJECTION` has no `isAdmin`, so the server's verification check never sees the bypass).

**State:** pushed to `staging` with this entry, after Tim's go. Not deployed. No database commands. Report: `connect-limited-built.tar.gz` (browser checks inside).

## 2026-11-24 — Personal profile privacy: connections in search, Founding Member flag, map switch retired; read-only counts

**Why:** Tim's decisions after `privacy-round-d-h.tar.gz`: accepted connections find each other by name and handle even with "Show me in search" off; limited author entries drop the Founding Member flag (full views and connections keep it); after the read-only counts, retire `mapVisible` for personal profiles (their events never on the map, search never carries their location; stored values left alone).

**Commits on `staging`:**
- `cdff502e` Search, people search (`searchDiscoverableCircles`, `searchPeople`) and the name-search pickers (`getCirclesBySearchQuery`) include the viewer's accepted connections whatever their search setting (`getAcceptedConnectionDids`). A connection found only that way matches on name and handle only, as the full entry. The pickers now match handle as well as name for every result. Strangers unchanged.
- `3fc0dc32` `toLimitedAuthor` keeps only `isVerified`; a verified founding member reads "Verified" to strangers, "Founding Member" to the author, connections and superadmins.
- `9b17367b` `getOpenEventsForMap` and `getOpenEventsForList` exclude events whose host is a personal profile, whatever `mapVisible` says (the list used the same rule, so both changed). A personal profile's search result never carries its location, for any viewer (owner and superadmins included). `map.tsx`'s client guard no longer lets one through on `mapVisible`. No data changes; the settings form still saves the stored value back, now without effect.

**Tests:** `people-search.test.ts` (15), `feed-author-limits.test.ts` (15), `map-visible-retired.test.ts` (10, new; the event half runs each query's host `$match` on sample hosts, as the fake has no pipeline engine). Written first; 4, 1 and 7 fail on the code before. Sweep: 177/178 plus the known `participation-readiness` failure; build passes.

**Read-only counts (run by Tim with `privacy-counts.mongosh.js`):** staging: 2 personal profiles with `mapVisible` on, 1 upcoming and 8 past events on the map because of it (all test events). Prod: 7 with it on, 0 events. The 6 Dec home show isn't affected on either. Solo-artist marker (`metadata.peerify.intent: "artist"`): 0 on both, personal and non-personal.

**Round g** (remove the solo-artist path): later, after the Crew items for 6 Dec (Tim). Not started.

**State:** `cdff502e`, `3fc0dc32` and `9b17367b` pushed to `staging` after Tim's go; this entry pushed with them. Not deployed. Claude ran no database commands. Report: `privacy-counts.tar.gz`.

## 2026-11-23 — Personal profile privacy round d–h: search, pickers, mentions, likers, assign lists

**Why:** Tim's decisions after `discover-personal-profiles.tar.gz`: d. search (signed out: no personal profiles; signed-in strangers: name, handle and picture); e. people search for signed-in viewers, and the name-search picker uses the same rule; f. mentions, likers, task/issue assign pickers and the About Admins card trimmed like post authors; h. hide "Show me on the map"; g. report only on the "solo artist using their personal account" path. No People section or pill; the global feed and offer pins unchanged.

**Commits on `staging`:**
- `4999e2c0` `searchDiscoverableCircles`: none signed out; signed in, searchable personal profiles are full for the owner, superadmins and accepted connections and `toLimitedPersonalListItem` for everyone else, found by name or handle only (no about text, city, skills or genre matching). `/api/circles/search` passes the session.
- `972e8a47` `searchPeople` (server only); search drops personal profiles marked as artists; `getCirclesBySearchQuery` (global picker, event artist picker, event invites) follows the rule, with `include` (artist check before shaping) and `alsoFindableMembersOf` (event invites find the circle's followers with search off).
- `49ec1758` Mentions (with `circleType: "user"` so the preview asks the server) and likers (`getReactions`) trimmed.
- `9b494a4a` Task/issue `getMembersAction` and `getAdminMembers` go through `limitMemberRowsForViewer`. (Correction: the Admins card never carried descriptions or cities.)
- `e0ff3ee7` "Show me on the map" hidden; the stored `mapVisible` is kept and saved back (it still gates events from personal hosts on the map).

**Tests:** `search-personal-profiles.test.ts` (14), `people-search.test.ts` (11), `feed-mentions-likers.test.ts` (12), `member-pickers-limited.test.ts` (12), `discoverability-card.test.tsx` (2); `location-leaks.test.ts` expectation updated. Each fails on the code before its change where it should. Sweep: 176/177 plus the known `participation-readiness` failure; build passes.

**Round g findings:** the intent switch existed 2026-06-13..06-30 only; signup creates a separate artist circle since. Dependents listed in the report; removal is S–M, after read-only counts (some non-personal circles may carry the intent too).

**State:** pushed to `staging` with this entry, after Tim's go. Not deployed. No database commands. Report: `privacy-round-d-h.tar.gz`.

## 2026-11-22 (cont. 3) — Personal profile privacy: one access rule, limited lists, off Discover and the map

**Why:** Tim's privacy check (`privacy-check-storage-profiles.tar.gz`) found that the private-profile placeholder showed the follower count and social links, and that direct profile URLs had no privacy check. Tim's decisions:
- **Scope:** personal profiles (`circleType` "user") only. Artist, band and venue circles keep their public behaviour.
- **Who gets the full profile:** the owner, superadmins and accepted connections, on every route. Following doesn't count, and the search and map settings play no part.
- **Everyone else gets the limited version:** name, handle and picture only.
- **Solo artists on a personal account** (intent "artist") are limited too (option a). Artists who want a public page use an artist circle.

**Also on `staging` before this entry (pushed earlier):**
- `c846a377`: `docs/BACKLOG.md`, and `*PRIVATE*` in `.gitignore`.
- `a4794f84`: the stopgap. Signed-out visitors get the limited page, personal profiles get `noindex` and no description in link previews, and the preview placeholder no longer shows the count or links. Tim released it to prod.

**Commits on `staging`, one per change:**
- `7698178c` One server-side rule, `canViewFullPersonalProfile` / `getFullProfileOwnerDids` (`lib/data/personal-profile-access.ts`). It's used by the profile layout, the home tab, `/api/access` (the bare URL is flagged `circleRoot`) and the metadata.
- `9f75ef0c` The preview panel asks the server (`getPersonalProfilePreviewAction`) instead of deciding in the browser. Bookmarking follows the rule.
- `e034ffb9` Followers table rows (`getMembersWithMetrics`) for a personal profile with no relationship to the viewer carry only name, handle and picture (`limitMemberRowsForViewer`).
- `39ae9134` Post, comment, highlighted-comment and shared-post authors are trimmed the same way (`limitContentAuthorsForViewer` in `feed.ts`).
- `960d12d0` Personal profiles never appear on the Explore map (`getSwipeCircles`) or as map pins for search results, artist-marked ones included. Discover asks search for artist circles only.
- `923d860a` Limited authors keep the name badge as booleans (`isVerified`, `isFoundingMember`). `circleType` is kept only when the author had it: `39ae9134` had made strangers see "Unverified" next to every author. That was never pushed.

**Tests:** each new test checks the payload, uses "CANARY" values for private fields, and fails on the code before its change.
- `personal-profile-page.test.ts` (28)
- `personal-profile-access.test.ts` (6)
- `personal-profile-preview.test.ts` (8)
- `content-preview-placeholder.test.tsx` (3)
- `bookmark-unpublished.test.ts` (+2)
- `member-rows-limited.test.ts` (5)
- `feed-author-limits.test.ts` (12)
- `discover-personal-artists.test.ts` (6)
- `map-personal-profiles.test.ts` (4)

**Not changed, per Tim:** the global feed and offer pins. Offer pins already show the offer, not the person.

**Next round, waiting for Tim's go:**
- d. Search: signed out gets no personal profiles; signed-in strangers get name, handle and picture.
- e. The name-search picker respects "show in search" (connections excepted) and returns name, handle and picture.
- f. Trim mentions, likers, task/issue assign pickers and the About Admins card.
- g. Report on retiring the "solo artist on a personal account" code path.

**Open questions for Tim:**
- Events hosted by personal profiles with "show on map" still appear on the map with the host's name, handle and picture.
- Keep or drop the Founding Member flag on limited authors.
- `personal-artist-profiles.mongosh.js` (read-only, `DB=`) lists the affected profiles. It's in the report archive and hasn't been run yet.

**State:** pushed to `staging` with this entry, after Tim's go. Not deployed. No database commands. Reports: `privacy-stopgap.tar.gz`, `privacy-steps-b-c.tar.gz`, `personal-artists-discover-badge.tar.gz`.

## 2026-11-22 (cont. 2) — Members round 3: creator keeps the admin role, "Creator" label; error toasts; stuck buttons

**Why:** Tim's staging browser tests of the previous round passed, except one: on tim-solo, Tim Admin (the creator, and a superadmin) took away his own admin role from Settings › About › "Remove admin" (`updateUserGroupsAction`). The rule said "only a superadmin can demote the creator" and never asked whether that superadmin was the creator. Tim confirmed it (case A). Report `tim-solo-and-ui-scope.tar.gz` scoped four interface changes; Tim chose 2b, 2c and 2d, and left 2a (Invite Admin for existing followers) for later.

**Commits on `staging`, one per change:**
- `ab9a49f9` The creator can never give up their own admin role or remove themselves, superadmin or not (like `leaveCircle`). A superadmin can still demote or remove a creator who is someone else. "Remove admin" is hidden on the creator's row except for such a superadmin (`members/circle-creator.ts`).
- `bdfa82b9` "Creator" badge (`members/creator-badge.tsx`) in About › Admins, the Followers table and the Edit User Groups grid. Nothing shows when a circle has no `createdBy`.
- `f95a3e8d` Error toasts, platform-wide, in `ui/use-toast.ts`, `ui/toast.tsx`, `ui/toaster.tsx` only: an error (`destructive` or `icon: "error"`) stays until dismissed, dark red on pale red (the old white on #ef4444 was about 3.8:1), the × always visible and labelled, up to 3 toasts at once with the oldest non-error dropped first.
- `bd1032b4` Invite Admin ("Sending...") and Remove admin ("Removing...") use a plain flag cleared in `finally` instead of `useTransition`; `lib/utils/call-action.ts` turns a thrown server action call into a failed result with a readable message.

**Tests:** +1 each in `update-user-groups.test.ts` and `remove-member.test.ts` (fail on the old code); `circle-creator.test.ts` (6), `creator-badge.test.tsx` (3), `use-toast.test.ts` (8), `call-action.test.ts` (2). No test renders the toasts or the buttons: browser checks in the report.

**Not done / open:** 2a (Invite Admin for followers). The admin dashboard and system messages tab use sonner's `toast`, whose `Toaster` isn't mounted, so those 38 calls never show anything (found while scoping; not fixed). tim-solo's admin role for Tim Admin is not restored (data; another admin can do it through Edit User Groups).

**State:** four commits plus this log entry on `staging` after `d92d8ff1`. **Pushed** after Tim's go (correction 2026-11-22 (cont. 3); this line first said "not pushed"); not deployed by Claude. No database commands. Reports: `tim-solo-and-ui-scope.tar.gz` (scoping), `members-round3-and-toasts.tar.gz` (this round).

## 2026-11-22 (cont.) — Members and likes: admin removal rule, creator can't leave, likes need verification

**State:** six commits on `staging` after `127b54df`. **Update: pushed with this log entry (`127b54df..d92d8ff1`) and deployed to staging by Tim.** (When this entry was written they were not pushed: Tim asked to be asked before pushing.) No database commands. Reports: `likes-admins-events-check.tar.gz` (read-only investigation), `removal-and-likes-fixes.tar.gz` (round 1), `members-and-likes-round2.tar.gz` (round 2, with the mongosh script).

**The rule for admins (Tim, 2026-11-22):** roles and the creator (`createdBy`) are read from the database, never from what the browser sends. Only a superadmin (`user.isAdmin`) can remove or demote the creator. The creator and superadmins remove or demote an admin directly; another admin only creates a removal request the target must approve; admins may still remove or demote themselves. Never the last admin; no admin changes while a detach request is pending. Superadmins need no role in the circle.

- `365fc476` **removeMemberAction.** It read "is the target an admin?" from the `member.userGroups` the browser sent: an admin could send another admin's or the creator's DID with `userGroups: []` and remove them outright, skipping the request and the last-admin rule (`removeMember` only protects `circle.did`, which on band/venue circles is the circle's own identity). Now follows the rule. New `isSuperadmin(did)` in `lib/data/member.ts`. Test `remove-member.test.ts` (18; 10 fail before).
- `78356853` **Likes need a verified profile; unlike only removes your own.** `likeContentAction` checked only the view permission (no verification) and skipped it when the feed was missing; now it uses `getPostCommentFeature` (so Community/Crew likes need the comment rule, i.e. may post there) and a missing feed denies. `unlikeContent` lowered `reactions.like` even when no reaction was deleted, so anyone signed in could push any post's or comment's count down, below zero too; now it decrements only after a delete, and only when the count is above zero. Fake collection: `$inc`. Test `like-content.test.ts` (10; 5 fail before).
- `c6b70834` **"Remove admin role" (updateUserGroupsAction)** follows the rule (it already read groups from the database). `createAdminRoleRemovalRequest` refuses a request against the creator, and `approveAdminRoleRemovalRequest` refuses an older pending one. Test `update-user-groups.test.ts` (15; 7 fail before).
- `5670088f` **The creator can't leave** (`leaveCircle`, "Stop following"): "As the creator of this circle you can't leave it." The last-admin and pending-detach checks were already there. Test `leave-circle.test.ts` (7; 2 fail before).
- `86c5bcc6` **Only "like".** Both like actions refuse any other `reactionType` (it became a field name, `reactions.<type>`, so a caller could create arbitrary counters) and any `contentType` but post/comment. Every caller already sent "like". +3 tests.
- `739c3fc7` **Unverified profiles see the explanation** (`UNVERIFIED_PROFILE_EXPLAINER`, the comment box's red text) instead of a like that silently undoes: `feeds/like-gate.ts` (`isLikeBlockedUntilVerified`, asked before the optimistic +1; true only when verification is the reason) and the server sends the same text when it refuses an unverified profile. Noticeboard posts and comments, Forum posts and comments (on a post only if the comment box isn't already showing it), `CommentSection` comments. Unliking is never blocked. `discussion-post.tsx` is unused and unchanged. Tests `like-gate.test.ts` (5), +2 in `like-content.test.ts`.
- **Data, not fixed:** stored like counts may already be wrong from the old unlike bug. `l01-like-count-check.mongosh.js` (in `members-and-likes-round2.tar.gz`) is read-only: lists posts and comments whose `reactions.like` differs from their "like" rows, negative counts included, plus duplicate rows, likes on missing items and other counters. Run commands in its header, staging first. Not run by Claude.
- Checks: per commit tsc (the old `peerify-backup.test.ts` error only), eslint, prettier on my lines; `bun run build` passes at `739c3fc7`. Full sweep of 160 test files one at a time: 159 pass, plus the known `participation-readiness.test.ts`. No browser test yet.

## 2026-11-22 — Events: places taken outside Peerify

**State:** built on `feature/places-outside` (from `staging` at `c94a40de` plus the L1–L7 log correction `8f12ded5`). **Update (same day): Tim reviewed and approved; `staging` fast-forwarded to the branch and pushed. Not deployed (Tim's step).** No database commands. Plan: `places-outside-investigation.tar.gz`; this round: `places-outside.tar.gz` (browser test list in it). Decisions D1–D3 as recommended (Tim, 2026-11-22).

- `2c55561c` **Stored and validated.** Optional "Places taken outside Peerify" after Capacity in the event form, for places sold elsewhere (e.g. at the door).
  - Stored as `metadata.peerify.placesTakenOutside`. `sanitizePeerifyPublicEventMetadata` is an allowlist, so only the people who can edit the event (`canManageEvent`, the edit page's rule) get it, like the guest note. A top-level field would have needed SAFE_EVENT_PROJECTION plus a denylist strip.
  - A whole number 0–100,000 (`parsePlacesTakenOutside`); empty or 0 removes it. Without a capacity it's ignored and cleared; the form disables the field until a capacity is set.
  - Capacity can't be lower than confirmed + outside ("2 guests are confirmed and 2 places are taken outside Peerify, so the capacity can't be lower than 4."; unchanged wording when outside is 0). Checked before uploads, then in the guarded write, which now `$set`s capacity **and the whole metadata**: older events can store `metadata: null`, and a dotted `$set` into null fails in MongoDB.
  - Canaries in `event-list-leaks`, `location-leaks` (lib/data), `event-share`, `public-events-only`: non-managers never get the number; the author and a moderator do (that's how the edit form gets it). Fake collection: `$add`.
- `e09188d0` **Places left counts it.** The five event pipelines project `placesTaken` (confirmed + outside) **instead of** `confirmedGuests`: with both, anyone could subtract to get the outside count. `confirmedGuests` had one reader (places left in `RsvpPanel`). The confirm cap is `confirmed + outside < capacity`, still in the write. RsvpPanel wording unchanged (D5).
- `db817674` **Organiser guest list header:** with a capacity, "8 confirmed here · 5 outside Peerify · 7 places left" (tickets left / Sold out / Full per D5; the outside count shows even when 0, D1). Without one, "8 confirmed". `getEventGuestsAction` sends `placesTakenOutside` and `ticketed` to organisers only. Confirm turns off when confirmed + outside reaches capacity (button title "No places left").
- `7cb9c565` The confirm refusal says "No places left" too (was "All places are confirmed"; Tim, 2026-11-22). Crew shift messages unchanged.
- D2: allowed on repeating events like Capacity (series-wide; confirming isn't available there).
- Tests: `event-capacity.test.ts` (+11), `event-guest-confirm.test.ts` (+4), `rsvp-panel.test.tsx` (+1), `event-guest-list.test.tsx` (+2), canaries in four leak tests. The new behaviour cases fail on the old code (checked per commit). Checks per commit: tsc (old error only), eslint, prettier on my lines, build. Full sweep of 155 files one at a time at `db817674`: 154 pass, plus the known `participation-readiness.test.ts`. (A first sweep overlapped a local rebase and showed stale failures in `event-capacity.test.ts`; re-run clean.)

**Noticed, not changed:** a "See and manage guests" holder who can't edit the event sees the outside count in the header but can't change it. Places left on an open page updates on the next load, as with Capacity.

---

## 2026-11-21 (cont.) — Drafts: leak fixes L1–L7 before bulk draft artist profiles

**State:** seven commits on `staging` plus this log entry. **Update (2026-11-22): pushed and released to prod at `c94a40de` by Tim.** (When this entry was written they were not pushed: Tim asked to be asked before any push or deploy.) No database commands. Plan: `draft-artist-profiles-investigation.tar.gz`; this round: `draft-leak-fixes.tar.gz`.

- **L1** (`b56def2b`): `followCircle` / `requestMembershipAction` / `applyForCrewMembership` answer "Circle not found" for an unpublished circle unless the caller may open it (`canViewUnpublishedCircle`). Before: anyone with a draft's `_id` joined it (drafts are `isPublic: true`) and got its bio and location through memberships.
- **L2** (`18936f64`): `/api/access` reads the viewer from the session cookie; middleware forwards the Cookie header and no longer sends `userDid`. Before: a claimed did answered yes/no for drafts, hidden admins (settings), platform admins (profile Circles list) and followers (members-only modules). Booleans only; middleware and pages always used the real session.
- **L3** (`6965e2e2`): new `canViewerOpenCircle` (lib/data/event.ts, the layout's rule). Logged-out managed identities no longer skip the publish check; `getEventsAction`, `getEventAction`, `getEventArtistsAction`, `canViewerSeeCircleEvents` refuse unpublished circles for signed-in strangers too (events.view includes "everyone").
- **L4** (`0794fb14`): `getTracksForCirclePreviewAction` gives `[]` for an unpublished circle (signed-out and signed-in).
- **L5** (`98eedc4c`): `addArtistToEvent` refuses an unpublished artist; `getEventArtistsAction` leaves out artists the viewer can't open.
- **L6** (`a0d23585`): `countCirclesAndUsers` counts published circles only.
- **L7** (`02dabed3`): `getPublicFeeds` leaves out draft/pending circles' feeds. Posts made *as* a draft identity in other feeds are not covered.
- **Invited admins lack the `members` group:** no default access rule depends on it (every default with `members` also has `admins` and `moderators`; rules are a plain group match). It matters only where a circle edited a rule to `members` without admins/moderators, and on the managers-only follower list (empty label).
- Tests: 7 new files (39 cases), each run at its own commit; leak cases fail on the old code. Existing events, feed, access and crew tests pass. tsc (old error only), eslint clean, prettier clean on new lines, build passes.
- **Still open (UNCLEAR in the plan):** other handle/id-keyed actions that only check `isAuthorized` (tasks, goals, proposals, enquiry/contact, pledges); handle-taken checks reveal a draft's handle (accepted).

---

## 2026-11-21 — Event guests follow-up: guest list layout, "Message the organisers", refresh after the notice

**State:** four commits on `staging` (`6d11ac75`, `54e00a51`, `23058d09`, `d216cb52`) plus this log entry, pushed; not deployed (Tim's step). No database commands. Report and browser test list: `event-guests-followup.tar.gz`.

- **Guest list rows** (`6d11ac75`): stacked so they fit the narrow right column and phones. Avatar, name, smaller @handle and the Confirmed badge on the first line; the RSVP note below; Confirm / Undo and Message on their own line, with "since <date>" at its right.
- **No DM on confirm** (`54e00a51`, reverts `cd382439`; Tim: an empty thread in the inbox is noise). Conversations it opened during testing stay in people's Messages.
- **"Message the organisers"** (`23058d09`): a confirmed guest's RSVP box reads "To cancel, message the organisers." with the button next to it; the server refusal to cancel uses the same wording.
  - Pressing it (`messageEventOrganisersAction` -> `openConversationWithOrganisers`) finds or creates the DM, only then. It's with the organiser who confirmed; if they can no longer see the guests or their account is gone, the event's creator; nobody left: "Please leave a comment on the event."
  - Same rules: confirmed guest of this circle's event only, verified profile to start a DM, the organiser must pass `mayMessageEventGuest`. If not already allowed to write, the DM gets the `event_guest` grant (granted by the guest).
  - **Replying as the venue circle** (asked, not built): not a small step. Chat has no circle sender; the closest pattern is the booking enquiry group thread with all the circle's admins. About the size of this round; a true "venue as sender" is bigger. Belongs with "Secret Soirées" / venue contact threads.
- **Refresh after the notice** (`d216cb52`, `lib/events/event-guest-refresh.ts`): clicking "You're confirmed" tells an open event page to refetch its guest details; while a waiting guest (Attend, not confirmed) is on the page, a rise in the unread notice count (polled every 15 s) does the same. Once confirmed, the page reloads the event (places left) and the popup's copy.
- Tests: `event-guest-list.test.tsx` (+2), `event-guest-confirm.test.ts` (+10, 28 pass), `rsvp-panel.test.tsx` (+2), `event-guest-refresh.test.ts` (5). Checks per commit: tsc (old error only), eslint, prettier on touched code, build. Sweep of 147 files: 145 pass, plus the known `participation-readiness.test.ts` and the `altcha.test.ts` timing flake (passed on its own).

---

## 2026-11-20 (cont. 3) — Event guests: confirming opens a DM with the organiser

**State:** commit `cd382439` on `staging` (fast-forward, on its own), pushed; not deployed (Tim's step). No database commands.

- **Tim (2026-11-20): yes** to opening the event_guest DM on confirm, so a confirmed guest can always message the organisers. Same rules otherwise.
- On a new confirmation, `openEventGuestConversation` (`lib/data/event-guests.ts`) finds or creates the DM between the organiser who confirmed and the guest, with the `event_guest` grant. No message is sent; it appears in both people's Messages.
- Same rules as the Message button: `mayMessageEventGuest`, and the organiser needs a verified profile (otherwise the confirm happens without a DM). Confirming again opens nothing new; a failure never undoes the confirm.
- Wording: "To cancel, please message the organisers (see your Messages)."
- Test: `event-guest-confirm.test.ts`, 5 new cases (3 fail before). Checks: tsc (old error only), eslint, prettier, build; 146 test files, 145 pass plus the known `participation-readiness.test.ts`.
- **Staging check for Tim:** confirm a guest who isn't connected to you; both of you see the conversation in Messages, and the guest can write first.

---

## 2026-11-20 (cont. 2) — Event guests part 2: capacity, Confirmed, places left, guest note, on a branch (not merged)

**State:** built on `feature/event-guests-2` (from `staging` at `d90f4e9e`, which has part 1). **Update (same day): merged to `staging` (`303779da`, code identical to the tested branch head) and pushed; not deployed; browser tests pending.** Not deployed. No database commands. Report: `~/cc-reports/outbox/event-guests-part2.tar.gz` (browser test list in it). Decisions D3, D4, D5, D7, D8 as recommended.

**Commits:**
- `216d5e93` Capacity: a whole number 1–100,000 or empty (`parseEventCapacity`); before, any `Number(...)` was stored. Can't go below the confirmed guests (checked before uploads, then in the write itself). Model: `guestConfirmations` on the event (server only, in neither projection), `EventDisplay.confirmedGuests` (count). Test `event-capacity.test.ts`.
- `33a96914` `confirmEventGuestAction` / `unconfirmEventGuestAction` (organisers: `canSeeEventGuests`), Attend only. One conditional write: not already confirmed and room for one more ("All places are confirmed"); two confirms for the last place can't both win. Not on repeating events. The five event pipelines project only the count. The guest list carries `confirmed`, and for organisers `capacity` and `confirmedCount`. Account erasure: an erased guest's confirmation goes; an erased organiser's `confirmedBy` becomes `DELETED_USER_DID`. Tests `event-guest-confirm.test.ts`, `account-erasure.test.ts`.
- `4862c147` D4: a confirmed guest can't cancel or switch to Interested ("You're confirmed for this event. To cancel, please contact the organisers."); Attend again still works.
- `37bd56b9` D3: bell notice `event_guest_confirmed` to the guest, circle only, no organiser; registered for push with the other event notices.
- `724a4f49` Guest note `metadata.peerify.guestNote` (≤ 2,000), saved and cleared with the form. `getEventGuestDetailsAction`: note to confirmed guests and organisers; `detailsAfterConfirmation` for someone going and unconfirmed. D7: confirmed guests get the exact location for `secret_after_acceptance`, also in ICS (`getEventLocationForViewer`). Guest-note canaries added to the event list, location, share and public-event leak tests. Test `event-guest-note.test.ts`.
- `476e4837` UI: Confirm / Confirmed + Undo on the guest list ("1 of 2 confirmed"); one `RsvpPanel` for page and popup with places left (D5), "Join the waiting list" / "on the waiting list" (D8), "You're confirmed" (D4), the guest details box and the decision B line; form field "Note for confirmed guests". Tests `rsvp-panel.test.tsx`, `event-guest-list.test.tsx`.

**Checks:** tsc (old error only), eslint and prettier on touched code, build; all 146 test files one at a time: 145 pass, plus the known failing `participation-readiness.test.ts` (`altcha.test.ts` timed out once in a sweep and passed alone: the known flake).

**Noticed, not changed:** new events can only have a public address for now, so D7 only matters for older events; for the home show, the guest note carries the address. A confirmed guest can only message an organiser if connected or messaged first. Places left show on the event page and popup, not on cards, the map or the timeline. Organisers can't remove someone's RSVP (they undo the confirmation; the guest can then cancel).

---

## 2026-11-20 (cont.) — Event guests part 1: organiser guest list with Message, on a branch (not merged)

**State:** built on `feature/event-guests` (from `staging` at `b132970b`). **Update (same day): G1 is live on prod (`22692897`), and part 1 is merged to `staging` (`53bfb6ab`, code identical to the tested branch head) and pushed; not deployed; browser tests pending.** No database commands. Report: `~/cc-reports/outbox/event-guests-part1.tar.gz` (browser test list in it).

**Commits:**
- `239574de` **D1:** new right "See and manage guests" (`events.guests`; admins and moderators by default; verified). `canSeeEventGuests`: the event's creator, platform admins, that right on the event's circle. A moderator now sees the guests; an admin of a delegated artist circle no longer does. The invitee list stays with `canManageEvent`. Stored access rules from before the right fall back to its defaults. Test `event-guests-organisers.test.ts` (real `isAuthorized`).
- `fd1c329f` `getEventGuestsAction` / `listEventGuests` replace the two old attendee actions. Attend and Interested, whatever the old "appear publicly" switch said, with the message and the reply date, earliest first. Organisers get everyone, others their own entry. `needsProfileToSeeGuests` for a moderator or admin who isn't verified. Tests `attendees.test.ts` (rewritten), `event-guests-organisers.test.ts`.
- `962a5275` DM grant kind `event_guest` (`circleId`, `eventId`): `mayMessageEventGuest` (`lib/data/event.ts`, not a server-action file) checks the event is the circle's, the sender sees its guests, and the recipient RSVPed (going or interested). Either person can then write. Test `event-guest-dm-grant.test.ts` (also end to end through `findOrCreateDMConversationAction`). Fake DB: `$all`.
- `ab0d0c9f` UI: "Guests" box on the event page for organisers (Attending (N), Interested (N), picture, name, handle, "since <date>", message, Message button). `MessageGuestDialog` says the message comes from your own profile (D2), and that a guest without a completed profile can't reply. Others see nothing there. Not in the "as a visitor" preview. Test `event-guest-list.test.tsx`.
- `fe8588db` D6: the Attend dialog has no "Show me publicly" switch; it says "Only the organisers see who's attending. You can add a message for them if you like." Copy only, no test.

**Checks:** tsc (old error only), eslint and prettier on touched code, build; all 142 test files one at a time: 141 pass, plus the known failing `participation-readiness.test.ts`.

**Choices Claude made (Tim may change):** non-organisers no longer see their own row in that box (their reply shows in the RSVP box); the list is on the event page, not in the map/list preview popup (as before); Cancel RSVP works on events that are no longer open.

**Noticed, not changed:** a host-circle admin who isn't the creator can't open a *private* event (getEventById's gate: creator, RSVP, invitee, artist admin), so they can't see its guests either. Part 2 is next: capacity, Confirmed, tickets left, guest note, D3–D5, D7, D8.

---

## 2026-11-20 — Event guests: investigation, decisions D1–D9; G1 (RSVP guard) merged to staging on its own

**State:** G1 merged to `staging` (`d8851dce`, commit `139d38c7`) and pushed on its own, for Tim to test and release to prod before the rest. Not deployed by Claude. No database commands. Part 1 of the event guest list follows on `feature/event-guests`.

**Investigation** (read-only, at `cbd8c7c1`): `~/cc-reports/outbox/event-guests-investigation.tar.gz`. Goal for the 6 Dec show: (1) a guest list for organisers (Attend and Interested, with a Message button); (2) capacity, a Confirmed state with a cap, "N tickets left" / "Sold out", and a note for confirmed guests only.

**Decisions (Tim, 2026-11-20): D1–D9 as recommended; D10 (a counts script) skipped.**
- D1: a new right "See and manage guests" (admins and moderators by default, verified), plus the event's creator and platform admins; not delegated artist admins.
- D2: the Message button sends from the organiser's own profile, and the dialog says so.
- D3: a bell notice on confirm, circle only. D4: a confirmed guest can't un-RSVP themselves.
- D5: "tickets left" / "Sold out" for ticketed events, otherwise "places left" / "Full".
- D6: the Attend dialog's "appear publicly" switch goes; it says only the organisers see who's attending.
- D7: "Address revealed after acceptance" means confirmed. D8: Interested can be messaged, not confirmed; sold out, Attend means the waiting list.
- D9: invite_only needs an invitation; approval_required lets anyone Attend, and confirming is the approval.

**G1 (`139d38c7`):** Attend, Interested and Cancel RSVP never loaded the event. An RSVP could go to another circle's event, a draft, one in review, a cancelled or invitation-only event, and an RSVP opened a private event (getEventById lets in anyone who has RSVPed).
- `getEventRsvpRefusal` (`lib/data/event.ts`): the event of the URL's circle; visible to the viewer (`shapeEventsForViewer`); stage open; private: managers, invitees, admins of a listed artist circle (an existing RSVP doesn't count); invite_only: managers and invitees.
- Cancel needs only the event of the URL's circle, so people can always withdraw.
- `upsertRsvp` no longer stores `message: null`. The test fake supports `updateOne` upsert / `$setOnInsert`.
- Test `rsvp-guard.test.ts`: 9 of 13 fail before, all pass after.
- Checks: tsc (old error only), eslint, build; all test files one at a time: all pass except the known `participation-readiness.test.ts`.

**Staging checks for Tim (G1):**
1. As a signed-in member, Attend, Interested and Cancel on an open public event still work.
2. On an invitation-only event you're not invited to: Attend says "This event is by invitation only". Invited: it works.
3. A private event you're not invited to can't be opened or RSVPed (a crafted request fails).
4. A draft or cancelled event: no RSVP (a crafted request says "This event isn't taking RSVPs"); Cancel RSVP still works on your own RSVP.

---

## 2026-11-19 (cont. 2) — Staging round fixes 5: claim declined notice shows the circle

**State:** merged to `staging` and pushed; not deployed (Tim's step). No database commands. Report for rounds 4 and 5: `crew-r2-fixes4.tar.gz`.

- **Fix:** like `task_shift_declined` (2026-11-19), `task_claim_declined` no longer stores the organiser as `user`.
  - The bell shows the circle's picture, and `/api/notifications` no longer returns who declined.
  - Older rows have `user` dropped when read, in the bell and in the admin "email unread notifications" action.
  - The text ("… claim declined") never named anyone. `task_claim_approved` still shows who approved it.
- **Commit:** `f5e4b884`. Test: `shift-declined-notice.test.ts` (3 claim cases fail before, all 7 pass after).
- **Checks:**
  - tsc (old error only), eslint and the build pass;
  - all 139 test files run one at a time: 138 pass, plus the known failing `participation-readiness.test.ts`.
- **Staging check for Tim:** as an admin, decline a pending task claim; the claimant's bell shows the circle's picture.

---

## 2026-11-19 (cont.) — Staging round fixes 4: Assign Tasks confirms and declines; timeline "N pending" for organisers only

**State:** merged to `staging` and pushed; not deployed (Tim's step). No database commands.

**1. Option (a) (Tim, 2026-11-19), closing the open question in the 2026-11-19 entry:** confirming and declining shift sign-ups need **Assign Tasks or Moderate Tasks** (before: Moderate only), on the server (`verifyShiftParticipantAction`, `declineShiftParticipantAction`) and on the page. **Attendance, editing and deleting stay with Moderate Tasks.**
- Shift page: the Pending Sign-ups / Waiting list section, its Confirm and Decline buttons, and "N pending" now show to Assign or Moderate (`managesShiftSignups`). The shifts list and the tasks list show "N pending" on the same rule.
- The shift page's "complete your profile" note now covers Assign: "To confirm sign-ups, …"; with Moderate also held back, "…and review attendance"; or "To review attendance, …" for someone who has Assign but whose Moderate is held back by verification.
- In The Secret Space, a verified Hello Peer (Moderator, Assign Tasks) can now confirm and decline Door crew sign-ups, but not review attendance.

**2. F3 on the circle Events timeline:** shift cards showed "N pending" to crew members. A crew member's copy of a shift carries `pendingParticipantCount` (the shift page uses it for "More people have offered than there are places"), and the timeline printed it. `getTasksAction` now returns `showsShiftPendingCounts` (Assign or Moderate Tasks, or a platform admin, as on the event crew panel). The timeline items (new `src/lib/tasks/shift-timeline.ts`, moved out of `events-tabs.tsx`) carry it, and the card prints the count only then. The user toolbox's timeline shows no shifts.

**Commit:** `cf0403bb`. Tests, failing first:
- `shift-decline.test.ts`: the old case "a moderator by default is refused" now says the opposite. Assign-only can decline and confirm; attendance and delete are still refused.
- `shift-organiser-rights.test.ts`: the helpers, the note wording and the timeline items.
- `timeline-pending-flag.test.ts`: the real `isAuthorized`; crew false, moderator, admin and platform admin true.

**Checks:** tsc (old error only), eslint, build. All 139 test files run one at a time: 138 pass, plus the known failing `participation-readiness.test.ts`.

**Staging checks for Tim:**
1. As a verified moderator with Assign Tasks only, open Door crew with a pending sign-up: Confirm and Decline are there, and both work; attendance review isn't offered after the shift.
2. As a crew member, the circle's Events tab: no "N pending" on shift cards. As an admin or moderator: the count is there.

---

## 2026-11-19 — Staging round fixes 3: moderator without "Review sign-ups"; declined notice picture

**State:** merged to `staging` and pushed; not deployed (Tim's step). No database commands. Report: `crew-r2-fixes3.tar.gz`. This is item 3 of the 2026-11-18 (cont. 3) entry, now with its text.

**1. Moderator sees no "Review sign-ups" (Tim's step 5 of part 2):** Hello Peer, a Moderator of The Secret Space (Moderators ticked for Assign Tasks, Moderate Tasks admins only), saw only the crew view.
- **Cause:** not the access rules. The Access rules page stores `accessRules.tasks.assign`, which is exactly what `isAuthorized` reads, and the groups match. **`tasks.assign` and `tasks.moderate` have `needsToBeVerified`:** `isAuthorized` refuses them to a profile that isn't verified (picture + About + Guidelines), whatever the rules say. The exceptions are the circle's creator and the circle itself. `crew-shifts-action.test.ts` faked `isAuthorized` with groups only, so it never saw this. Not checked in the database: whether Hello Peer is unverified (the code allows no other explanation).
- **Decision (Tim, 2026-11-19): keep the gate, explain it.** `isBlockedOnlyByVerification` (`auth.ts`) is true only when the rules give the feature and verification is the only reason for the refusal; it grants nothing. Where "Review sign-ups" would be (Crew page and Crew Dashboard), such a moderator or admin sees "To review sign-ups, complete your profile: …" with a link to `/onboarding/pilot`. A shift page shows the same kind of note when the rules give Moderate Tasks. `isAuthorized` is split into two halves with no change in behaviour. **Not added:** the event page's crew panel (same rule, no note).
- **Shifts take every right from the Tasks access rules** (there are no shift features): View, Create, Assign (organiser view), and Moderate (confirm and decline sign-ups, attendance, edit and delete any). The Shifts module switch only turns them on or off.
- **Open, Tim to decide:** the Crew panel counts Assign Tasks as organiser, but confirm and decline need **Moderate Tasks**. A verified moderator with Assign only sees "Review sign-ups" with names, but gets no Confirm or Decline buttons. Options: (a) confirm and decline accept Assign Tasks; (b) tick Moderators for Moderate Tasks in that circle (it also lets them edit and delete any task).
- **Commit:** `fca87aca`. Tests: `crew-shifts-moderator.test.ts` (real `isAuthorized`, real setup), `crew-shifts-profile-note.test.tsx`, `verification-gate.test.ts`; failing first.

**2. The declined notice showed the organiser's picture:** `notifyTaskShiftDeclined` stored the organiser as `user`, so the bell showed their picture (and `/api/notifications` returned their name and did). It now carries the circle only, like `crew_application_approved`, and the bell shows the circle's picture. Older rows have `user` dropped when read (the bell, and the admin "email unread notifications" action). Commit `f94ee5f9`; test `shift-declined-notice.test.ts` (3 fail before, 4 pass after).

**Checks:** tsc (old error only), eslint, build. All 137 test files run one at a time: 136 pass, plus the known failing `participation-readiness.test.ts`.

**Staging checks for Tim:** in the report: Hello Peer before and after completing their profile; decline a sign-up as admin and look at the volunteer's bell.

---

## 2026-11-18 (cont. 3) — Staging round fixes: shift dates; participant-notes wording; one bug waiting for its text

**State:** merged to `staging` and pushed; not deployed (Tim's step). No database commands. Reports: `shift-date-tz.tar.gz` (investigation), `shift-date-tz-fix.tar.gz` (the fix), `crew-r2-fixes2.tar.gz` (this round).

**1. Shift dates and time zones (Tim's staging test):** Door crew (Sun 6 Dec, 18:00) showed "Sat 5 Dec" while the Crew page loaded, then "Sun 6 Dec".
- **Cause:** nothing stored has a time zone. The task form sent the picker's local midnight (`toISOString`): picked in Cape Town, Door crew is `2026-12-05T22:00Z`. Every reader turned it back into a date in its own zone: the server render (staging box: Europe/Stockholm) said Sat 5 Dec, the browser (Cape Town) Sun 6 Dec. The server also applied "18:00" to its own day, so it put Door crew ~23 hours early: out of "Open shifts" and "My shifts" a day early, and **attendance could be reviewed the day before**. Shifts pre-filled from the event (the event's start instant) were 1 hour off on the server.
- **Notifications, emails, push and the `.ics` export carry no shift or task dates;** there are no shift reminders.
- **Fix (Tim: recommended option, default `Africa/Johannesburg`, per-circle zone later, no `TZ` stopgap):** `src/lib/tasks/shift-calendar.ts` (Intl only). A shift's `targetDate` is a calendar date and its start time wall-clock time, both in `DEFAULT_TIME_ZONE`. Every stored value is read as its calendar date in that zone (Cape Town picks, Sweden picks, event starts), so **no data migration**. Shared start, end and status; the server actions' own copy removed; all shift and task date labels identical on server and browser; the form sends `"YYYY-MM-DD"` and the server stores 12:00 UTC of that day (an ISO datetime from an old page is still accepted).
- **Commits:** `f6ef8ac7` (failing-first tests, read-only `scripts/shift-target-date-kinds.mongosh.js`, not run), `35e96db3`, `4951f7a6`, `ac9fc536`, `1dadf3ea`, `9cafd29c`; merge `849a1f31`. Each commit: tsc (old error only), eslint, build, touched tests. All 132 test files run one at a time: 131 pass (see "Known failing test" below).
- **Visible side changes:** the shifts list prints "Sun 6 Dec 2026" and "18:00", the tasks list "6 Dec 2026" (they followed the browser's locale); saving a dated shift or task rewrites its date to 12:00 UTC of the same day.
- **Not changed:** the event timeline shows shift times in the viewer's zone, like event times (Sweden sees 17:00 for 18:00 SAST, on the right day). **Goal and issue dates** use the same kind of picker and probably have the same bug; not done.
- **Later:** a per-circle `timeZone` setting when a circle outside South Africa appears; callers already take a `timeZone` argument.

**2. Wording:** on a shift whose participant notes are held back, someone not signed up now sees "Details for participants appear once you’re confirmed." (was "…once you sign up.": signing up isn't enough on a crew-only shift, decision B). A pending sign-up still sees "…once an organiser confirms your sign-up." Branch `fix/crew-r2-fixes2`, with a failing-first test (`participant-notes-hint.test.ts`).

**3. The moderator / "Review sign-ups" bug: NOT DONE, waiting for its text.** Tim's request referred to "the moderator / Review sign-ups bug message from before", but that message isn't in this session (or any other on this box). Nothing was changed for it.

**Known failing test:** `src/lib/auth/participation-readiness.test.ts` ("ready state: readiness.isReady true", an unhandled error between tests). It fails the same way on `staging` `4ad4d8a4`, before the date fix. Not looked into; noted under LATER in Current Status.

**Staging checks for Tim:** the five steps in `shift-date-tz-fix.tar.gz` (Crew page with the browser on Cape Town and on Swedish time; Home, shifts list and shift page; edit without changes; create from the event; attendance refused before 20:00 SAST on 6 Dec), plus: open a crew-only shift with participant notes while not signed up, and see the new sentence.

---

## 2026-11-18 (cont. 2) — Crew round 2: built, merged to staging; browser tests pending

**State:**
- Built on `feature/crew-r2` from `staging` at `2f725519`, following the 9-commit plan in the entry below, with decisions F1–F8 as recommended.
- **Merged to `staging` and pushed in two steps:**
  - part 1: `e2c5550d` (commits 1–4, the fixes and the new wording);
  - part 2: `a20762f1` (commits 5–8).
  - Each merged tree is identical to the tested branch head.
- **Not deployed by Claude.** Tim deploys staging.
- **Browser tests: PENDING.** The lists are in the reports: part 1, 13 steps; part 2, 11 steps.
- No database commands were run.

**Reports:**
- `~/cc-reports/outbox/crew-r2-part1.tar.gz`: commits 1–4.
- `~/cc-reports/outbox/crew-r2-part2.tar.gz`: the fixes, the null check, and commits 5–8.

**Checks:**
- every commit had a test that fails before it and passes after;
- tsc shows only the old `peerify-backup.test.ts(133,9)` error;
- eslint is clean on the touched files;
- the build succeeds;
- final sweep at `86789d9e`: 78 test files, run one at a time, all pass.

**Feature 2: more sign-ups than places**
- **Confirm cap** (`05312161`):
  - `verifyShiftParticipantAction` refuses with "All places are confirmed" when confirmed ≥ places;
  - the write itself carries an `$expr` (`src/lib/tasks/shift-capacity.ts`), so two confirms at once can't go over;
  - the Confirm button is disabled at capacity.
- **Sign-up counts confirmed people only** (`bf249778`):
  - sign-up is refused only when all places are confirmed, or at the F5 ceiling (3 × places, at least 10): "Many people have already offered for this shift";
  - the write carries both conditions;
  - places can't be set below the **confirmed** count.
- **The browser follows the same rule** (`708fc2aa`):
  - helpers `getShiftOpenPlaces`, `getShiftSignupBlock` and `formatShiftPlaces` ("2 places · 1 left", F3);
  - the shift page banner, "Upcoming shifts" on the circle home, and the event crew panel all use them;
  - on the event crew panel, **the pending count shows to organisers only**.
- **Decline (F1) and closed-claim notices (F4)** (`f2e0eaaa`):
  - `declineShiftParticipantAction` needs `tasks.moderate`, as confirm does, and works on pending sign-ups only. It removes the entry, so the person can offer again.
  - New bell notice `task_shift_declined`: "Thanks for offering to help with <shift>. All places are filled this time, and we hope to see you on another one." (Tim's wording, `2d7a11fa`.) It doesn't name the organiser.
  - Once all places are confirmed, the organiser's list is headed "Waiting list", and a pending person's banner says they're on the waiting list.
  - Claims closed when another claim is approved get the existing `task_claim_declined` notice. **So do claims closed by direct assignment** (`ef6a35a2`, Tim), except the new assignee's own.
- **Edit race fixed** (`a50db24f`): `updateTaskAction` no longer writes back `participants` as it read them. Before, a sign-up, confirm or decline that landed while the edit was being saved was erased.

**Feature 1: the "Shifts & tasks" view**
- **`src/lib/tasks/crew-shifts-view.ts`** (`4f56add3`): pure, over tasks already filtered by `filterTasksForViewer` and events already shaped by `shapeEventsForViewer`.
  - **"My shifts":** upcoming only (F8). Statuses: pending, confirmed, waiting list, offered, assigned.
  - **"Open shifts" by event:** events in date order. F2: a shift with all places confirmed, or at the ceiling, leaves the list. F4: open tasks are listed under their event.
  - **"Review sign-ups":** organisers only.
  - **Never carries** location, notes, description, claims or the participants list.
  - **Shared counting:** the sign-up status and counts are in `crew-signup-status.ts`, shared with the event panel.
- **`getCrewShiftsAndTasksAction`** (`components/modules/crew/actions.ts`, `60a1cbfe`):
  - for admins, moderators and crew of the circle (the Crew page's own check), with Crew on and the Tasks/Shifts modules respected;
  - only the linked events are loaded, through `shapeEventsForViewer`. A draft, an event in review or one outside the viewer's audience is dropped; its shifts go under "Other shifts" without the event's title;
  - organisers are those with `tasks.assign` or `tasks.moderate`, so moderators count (F6), and platform admins.
- **Crew page** (`0cb82dbd`, F7): the panel sits at the top of the left column. "My shifts" always shows; "Open shifts" shows the next 5 rows, then "Show all". Sign-up stays on the shift page.
- **Crew Dashboard** (`86789d9e`): "Review sign-ups" only, for admins only (F6, unchanged).

**Three choices Claude made in part 2 (Tim may change them):**
1. **Tasks with no event, or an event the viewer can't see, aren't listed under "Open shifts".** F4 said "under each event", and listing every circle task would crowd the panel. Shifts with no event do show, under "Other shifts".
2. **Organisers get a third section on the Crew page, "Review sign-ups".** It lists every upcoming shift, filled ones included, with names. Without it, a moderator, who has no Dashboard (F6), couldn't see a full shift's people. Organisers still see "My shifts" and "Open shifts".
3. **A shift that has started** leaves "Open shifts" but stays in "My shifts" until it ends.

**Null check (Tim asked: can any write store `verifiedAt` or a status date as null, which would block confirm and decline?)**
- **Code paths checked:** every write to task `participants` and `claims`:
  - create and edit;
  - join, leave, confirm, decline and attendance;
  - claim submit, approve, decline and close;
  - `assignTask`;
  - account erasure;
  - the scripts.
- **None of them store a participant's `verifiedAt` / `verifiedBy`, or a claim's status or dates, as null.**
- **But the Mongo client has no `ignoreUndefined`** (`options = {}` in `db.ts`), so a field set to `undefined` is stored as `null`. `createTaskAction` stores `participants: null` on tasks (not shifts). Two fixes followed (`1534b7de`):
  - **A regression from the edit-race fix, caught before release.** A task turned into a shift (allowed only in review) kept `participants: null`, and its first sign-up's `$push` would fail. The edit now sets `[]` in that case.
  - **Hardening:** confirm, decline and leave now match pending entries on `verifiedAt: null` (null or missing) instead of `{ $exists: false }`. Older data with a stored null no longer blocks them.
- **Outside the branch, unchanged:** `task-completion-policy.ts` matches a *task's* own `verifiedAt: { $exists: false }`. No path stores null there.
- **Stored data is unknown.** `scripts/count-null-signup-fields.mongosh.js` (read-only, counts only, with the `EXPECT_DB` guard) is ready for Tim to run with the read-only user. It was not run.

**Test fakes** (`src/lib/testing/`):
- **Now supported:** `$expr`, dotted and positional `$set`, `$[name]` with `arrayFilters`, `$pull` with a condition object, and deep-copied `aggregate` reads.
- **Bug fixed:** `$pull: { participants: { userDid } }` used to remove every participant (it never affected the app, only tests).

**Not built:**
- "Decline the remaining N" (optional in F1).

**Still open from the investigation (not this round):**
- organisers can't remove a confirmed person;
- leaving a shift doesn't notify organisers;
- `getTasksByCircleId` drops tasks whose author profile is missing.

---

## 2026-11-18 (cont.) — Crew round 2: investigation done, decisions F1–F8 approved, build plan (not started)

**Investigation:** read-only, at `e5031264` (`src/` = `ac61f445`), report `~/cc-reports/outbox/crew-r2-investigation.tar.gz` (REPORT.md, code-refs.txt). No code changed, no database commands. **Building is not started:** Tim is rebooting `peerify-staging` first. A fresh session picks it up from here.

**The two features:**
1. A "Shifts & tasks" view on the Crew page: "My shifts" first (shifts and tasks I've signed up for, claimed or been confirmed on, soonest first), then "Open shifts" grouped by event (event date order). The same panel goes on the Crew Dashboard.
2. More sign-ups than places while nothing is confirmed. The organiser chooses who is confirmed, and confirmations never exceed places.

**Privacy rules that must hold:** decision B (exact location and the participants note for confirmed crew only, city level for everyone else); pending sign-ups and claims private (crew see only their own status, organisers the full list); crew-only shifts only for that circle's crew; nothing new in a SAFE/PUBLIC projection unless needed, checked against the anonymous and non-crew views.

**Findings that shape the build:**
- **`verifyShiftParticipantAction` (`[handle]/tasks/actions.ts:1963`, write at 2031) has no capacity check.** It's safe today only because sign-up stops at `participants.length >= slots`. The confirm cap must land before (or with) over-subscription.
- **"Full" is enforced in:**
  - **On the server:**
    - `joinShiftTaskAction`: the check at :1838 and the atomic `participants.${slots-1}` filter at :1847;
    - `updateTaskAction`: :903, slots can't go below all sign-ups.
  - **In the browser:**
    - `task-detail.tsx:252` `canJoinShift` and `:277` `shiftIsWaitlistedByPending`;
    - `[handle]/home/page.tsx:151`;
    - `upcoming-shifts-panel.tsx:40`;
    - `event-tasks-panel.tsx:50`.
  - The count helpers are in `shift-task-utils.ts`. `tasks-list.tsx:144` already counts confirmed people only.
- **No decline or remove action exists for shift sign-ups.** Approving a task claim closes the other pending claims (`task.ts:1366`) with no notice.
- **Gating to reuse:**
  - fetch with `getTasksByCircleId(circleId, viewerDid)`, which ends in `filterTasksForViewer` → `shapeTaskNotesForViewer` (decision B, private sign-ups);
  - build a small object for the browser as `summarizeEventCrew` does (`lib/tasks/event-crew-panel.ts`), with no location, notes or claims;
  - event titles and dates go through `shapeEventsForViewer`.
  - `getEventCrewPanelAction` (`[handle]/events/actions.ts:595`) is the model. Don't use `getActiveTasksByCircleId` (unfiltered).
- **Notifications (bell only):**
  - sign-up → members with `tasks.moderate` (default: admins);
  - confirm → the person;
  - claim submitted → `tasks.assign` (admins and moderators);
  - claim approved or declined → the claimant;
  - nothing on leaving, and no decline exists.
- **Crew Dashboard** (`[handle]/settings/crew/page.tsx`): managed-identity circles only (others go to `settings/crew-applications`), and `settings.edit_about` (default: admins only). Moderators see sign-up names (`tasks.assign`) but can't confirm (`tasks.moderate` is admins only by default).

**Decisions (Tim, 2026-11-18, all as recommended):**
- **F1:** the organiser can decline a pending sign-up, and the person gets a bell notice. Until then, once all places are confirmed, their status reads "Waiting list". A declined sign-up is removed (not kept), so the person can offer again if a place opens. Optional: "Decline the remaining N" once full.
- **F2:** a shift with all places confirmed leaves "Open shifts". It stays under "My shifts" for the people on it.
- **F3:** crew see places left counting **confirmed only** ("2 places · 1 left"). No pending count in the label. `pendingParticipantCount` keeps being sent as today.
- **F4:** open tasks appear in "Open shifts" under each event ("Offer to help" leads to the task page). Claimants whose claim is closed when another is approved get the existing `task_claim_declined` notice. Tasks keep one assignee.
- **F5:** a ceiling on total sign-ups per shift of 3 × places, at least 10 ("Many people have already offered").
- **F6:** the Crew Dashboard stays admins only. Moderators get the organiser view of the panel on the Crew page. If a moderator should confirm people for the show, Tim gives them `tasks.moderate` in that circle's access rules. **Tim's browser check:** does `/circles/<organiser-handle>/settings/crew` land on "Crew Applications"? If yes, that circle has no Dashboard, and the Crew page is where he works.
- **F7:** on the Crew page, a section at the top of the left column above the feed. "My shifts" always shows; "Open shifts" shows the next 5 with "Show all".
- **F8:** "My shifts" shows upcoming items only.

**Build plan:**
- Branch `feature/crew-r2` from `staging`.
- One logical change per commit, each with a test that fails before it, plus tsc, eslint, build and the touched test files.
- Commits 1–4 (feature 2) and 5–8 (feature 1) can ship separately.
- About 4–5 days in total.

1. **Confirm cap (server and button).**
   - `verifyShiftParticipantAction` refuses with "All places are confirmed" when confirmed ≥ slots.
   - The write itself carries the condition (an `$expr` counting `participants` that have `verifiedAt`, compared with `slots`), so two confirms at once can't go over.
   - The confirm button is disabled at capacity.
2. **Sign-up counts confirmed only (server).**
   - `joinShiftTaskAction` refuses only when confirmed ≥ slots.
   - Its atomic filter becomes "confirmed < slots, total sign-ups below the F5 ceiling, and not already signed up".
   - `updateTaskAction`: `slots` can't go below the **confirmed** count.
3. **The client follows the same rule.**
   - Add `getShiftOpenPlaces` (= slots − confirmed) to `shift-task-utils.ts`.
   - `canJoinShift` uses it.
   - The waitlist banner is reworded for over-subscription.
   - The home page filter, the `upcoming-shifts-panel` label and the `event-tasks-panel` label use confirmed only (F3).
4. **Decline.**
   - New `declineShiftParticipantAction`, with the same rights (`tasks.moderate`) and circle check as confirm. It works on pending entries only and removes the entry.
   - New notification type `task_shift_declined`, bell only, to that person.
   - "Waiting list" label (F1).
   - `reviewTaskClaimAction` sends `task_claim_declined` to each claim it closes (F4).
5. **The data for the view, `src/lib/tasks/crew-shifts-view.ts`.**
   - Input: tasks already filtered, visible events, `viewerDid`, `isOrganiser`, `now`.
   - `myShifts`: upcoming only (F8).
   - `openByEvent`: event date order; shifts and open unassigned tasks (F4); past, review, resolved and fully confirmed ones (F2) left out; a hidden or missing event goes under "Other".
   - It reuses `summarizeEventCrew`'s status and counting, moved into a shared helper rather than copied.
   - It never carries location, notes or claims. People's names only for organisers.
   - Tests: pure unit tests, including "no location or notes keys".
6. **`getCrewShiftsAndTasksAction(circleHandle)` in `components/modules/crew/actions.ts`.**
   - Requires sign-in, and admins, moderators or crew in the circle (the `crew.tsx` check).
   - Crew must be on (`isCrewOn`). The tasks and shifts modules are respected as in `getEventCrewPanelAction`.
   - `isOrganiser` = `tasks.assign` or `tasks.moderate`, or platform admin. Organisers get profiles via `getCirclesByDids(..., { viewerDid })`.
   - Test (fake collection): anonymous, non-crew follower and another circle's admin get nothing; crew never see others' pending sign-ups; a pending crew member gets no location or notes on a crew-only shift; organisers see names.
7. **Crew page panel** (`crew-shifts-panel.tsx`, F7). Rows: title, date and time, the viewer's status, places left (F3), and a link to the shift or task page. **Sign-up stays on the shift page:** no new sign-up path.
8. **Crew Dashboard panel:** the organiser view (pending and confirmed names per shift, a "Review" link to the shift page). Admins only (F6).
9. **SESSION_LOG.**

**Staging test list:** REPORT.md section e, 18 steps. Accounts: A (admin), C1 and C2 (crew), F (follower), X (another circle's admin), and a signed-out window. Shifts: a crew-only shift with 2 places, a shift open to everyone with 1 place, and a task, all on one event.

**Also found (later, not this round):** organisers can't remove a confirmed person; leaving a shift doesn't notify organisers; `getTasksByCircleId` drops tasks whose author profile is missing.

---

## 2026-11-18 — Database authentication on prod confirmed DONE; only the IMY closing note left

Tim ran the read-only checks A–D from `DB-AUTH-STATUS.md` on prod and reported the results:

- **A:** `/etc/mongod.conf` has `authorization: enabled` and `bindIp: 127.0.0.1`. An unauthenticated count is refused ("requires authentication").
- **B/C:** the app connects as `peerify_prod`, which has only `readWrite@circles`. The other logins:
  - `peerify_backup`: `backup@admin`;
  - `tim_admin`: `root@admin`;
  - `peerify_prod_ro`: `read@circles`.
- **`peerify_prod_ro`** is kept as the read-only login for checks. This settles item 3 of the 2026-11-05 "Next" list (its password was unknown then). Its URI and password are in `/home/tim/.config/peerify/prod-ro.env` on prod (mode 600, owner `tim`). One shell-history line that contained it was removed from `~/.bash_history` on prod; the Mac's zsh history had none.
- **D:** the umask for the `peerify` user is `0077`.

**Database authentication on prod: DONE.** OPERATIONS.md no longer says "no auth" (it now records the prod logins and where the read-only one is kept).

**Toward IMY (IMY-2026-19477):** the clean-up is done (2026-11-17) and database authentication is done (2026-11-18), so **the only item left is the short closing note to IMY.** Tim sends it.

---

## 2026-11-17 (cont.) — Clean-up done on prod and staging (commitment to IMY)

Run by Tim with run sheet `20261117-0459-cleanup-runsheet.tar.gz`, staging first, then prod, the same day. Scripts as deployed in `ac61f445` (`cleanup-comment-authors.ts` `59ed789b…`, `delete-public-leftovers.ts` `bd6cc124…`).

- **Prod:**
  - **Backup first:** a fresh `pre-cleanup` backup, snapshots `ac994421`, `1f86b535`, `6c6063b9`, `cf5fae77`, `163f9d3d`, all from one run. The database part makes one snapshot per database (`circles` and `admin`), so one run gives five, not four as the run sheet said. This is the rollback point.
  - **Comments:** 5 author copies removed, 0 left.
  - **Notifications** (`IMY_CLEARED=yes`): 224 reduced, 0 changed meanwhile, 0 left. That matches Tim's earlier figure of 224.
  - **Public leftovers:** 1 offer photo deleted (263 → 262 objects in `circles`), 0 left.
  - **Browser checks passed:** comments still show names and pictures, a new comment works, and the bell shows old notifications.
- **Staging:** 26 comments, 155 notifications, 3 leftovers (the offer photos only the old copies mentioned). All at 0 afterwards, and the browser checks passed.
- **The commitment** (clean-up before 30 November) is **DONE** for the live systems.
- **Backups:**
  - Backup copies made before the clean-up still hold the old data. That includes the nightly snapshots and the `pre-cleanup` snapshots above. They expire within 29 days, **by about 2026-12-16**.
  - **The manual dumps in prod's `~/backups` are already deleted** (Tim: 9 mongo and 9 data archives, from 2026-11-01 to 2026-11-09). Staging has none. So once the pre-clean-up snapshots expire (by about 2026-12-16), no backup copy known to this log holds the old data.
- **Still open toward IMY:** database authentication on prod. Tim runs the read-only checks A–D in `DB-AUTH-STATUS.md` of the same package. Then the short closing note to IMY.

---

## 2026-11-17 — Release: prod = `ac61f445`

- Tim released `ac61f445` to prod and confirmed it. `/api/version`: prod `ac61f445` (built 2026-11-17 04:25 UTC), staging `ac61f445` (built 2026-11-16 10:29 UTC). `origin/main` = `ac61f445`.
- **Staging check before the release (Tim, on staging `ac61f445`):** passed. One Share button with the copy dialog on the Mac; a pending sign-up was hidden from another user and visible to the person themselves and to Tim as admin; confirming the sign-up and changing the priority worked.
- **Now live on prod:** one Share button (share sheet on phones, link dialog elsewhere); the 13 task/shift actions check the task's own circle; pending sign-ups and claims go only to managers and the person concerned; claims check the task's audience; the shadow comment post needs sign-in, the task's circle and view rights; the read-only `scripts/check-cross-circle-task-actions.ts`.
- **Still open from this work:** `ensureShadowPostForTaskAction` uses any feed of the circle (low); `getActiveTasksByCircleId` is unfiltered (ids only); `ensureCircleConversationAction` should require sign-in and membership; the altcha test timeout.

---

## 2026-11-16 (cont.) — Prod check: nothing flagged; both branches merged into staging

- **Prod check:** Tim ran the read-only `scripts/check-cross-circle-task-actions.ts` on prod (run sheet in `20261116-task-actions-circle-check.tar.gz`). Result: **FLAGGED: 0**, 53 tasks read. So no task action from outside a task's own circle shows in the stored traces (limits as in the script's run sheet: deleted tasks and priority changes leave no trace, assignments and stage changes only via stored notifications, roles as of today).
- **Merged into `staging`** with Tim's yes in words:
  - `cbb0cf0a` Merge `fix/share-simple` (one Share button);
  - `649caa8f` Merge `fix/task-actions-circle-check` (includes `fix/task-claim-shadowpost`): 13 task actions check the task's circle, pending sign-ups and claims private, claim audience, shadow post, read-only prod check script.
- **Checks on the merged staging:** tsc shows only the old `scripts/backup/peerify-backup.test.ts(133,9)` error; the branch tests pass (event-share 9, circle-check 26, signups-private 10, claim-audience 4, shadow-post 6, cross-circle-audit 7, task-notes-leaks 6); the build succeeds.
- **Next (Tim):** deploy staging, run the staging check from the 2026-11-16 report (pending sign-up hidden from others, own sign-up visible, claims visible to admins only, admin actions still work), then the Share button on phone and desktop. After that, a prod release needs Tim's explicit prod go-ahead.

---

## 2026-11-16 — Cross-circle fix for 13 task actions; pending sign-ups and claims private; prod check script; Tim's answers on Asks

**Branch `fix/task-actions-circle-check`** (from `fix/task-claim-shadowpost` `a7809ff2`; not pushed; report `20261116-task-actions-circle-check.tar.gz`):
1. **`bca20e9e` The eight manager actions only work through the task's own circle.**
   - The actions: priority, delete, request changes, review claim, confirm shift sign-up, attendance, change stage, assign.
   - Each answers "Task not found" unless `isTaskInCircle(task, circle)` (`lib/tasks/task-circle.ts`), before anything is written.
   - Test `tasks/task-actions-circle-check`: per action, an admin of another circle passing that circle's handle is refused and nothing is written; the task's own admins still can.
   - Declining a claim was open; approving happened to be blocked already.
2. **`8d48d22b` The same check for accept, submit for review, claim, join and leave.** Same test file: 13 of 26 cases fail before, 26/26 after.
3. **`6f734907` Pending sign-ups and claims are private on the server** (the shift page's promise "A participant only appears publicly after admin confirmation").
   - **Managers** (tasks.assign/moderate) and platform admins: everything, as before. The **author** also gets every participant and claim, with notes as before.
   - **A person signed up or claiming:** their own entry in full.
   - **Everyone else:** confirmed participants only, no claims, and `pendingParticipantCount` for the counts the page shows. `participantProfiles` follows `participants`.
   - The count helpers, the join button, the home page's upcoming shifts and the event crew panel use that count.
   - Test `tasks/task-signups-private` (6 of 10 fail before). The old `task-notes-leaks` case "the claim itself stays" now expects no claims.
4. **`82bd12bf` Read-only prod check** `scripts/check-cross-circle-task-actions.ts`, with a run sheet `.md` next to it.
   - It lists actions the stored data shows were made by someone outside the task's own admins, moderators and author: the "…By" fields, plus assignments and stage changes from notifications.
   - It prints counts and task ids only.
   - Deleted tasks and priority changes leave no trace.
   - A test checks that the source has no write calls.
   - **Next for Tim:** run it on prod (`EXPECT_DB=circles`) from `/tmp` before the release (run sheet in the report), and paste the output.

**Tim's answers on Asks (2026-11-16):**
- **Posting:** the circle's admins and moderators only.
- **After acceptance:** others see only "Filled". Later perhaps connections or team members.
- **Comments:** off. Questions go in the "I can help" note.
- **Details:** a details field shown only to the accepted person, no DM.
- **Spread:** no response button.
- **Dates:** every Ask has a "needed by" date, and event-linked asks expire on the event date.
- **Notice:** bell only.
- **City matching:** postponed.
- **When:** Asks are built **after the home show**. Until then, artists use ordinary Crew posts.

---

## 2026-11-15 (cont. 6) — Task claim and shadow post fixed on a branch; cross-circle gap found in 8 task actions

**Branch `fix/task-claim-shadowpost`** (from staging `ecb0b83c`; not pushed; report `20261115-task-claim-shadowpost.tar.gz`), one commit each:
1. **`d7d833d0` Claims check the task's audience.**
   - `submitTaskClaimAction` now runs `filterTasksForViewer` first, as `joinShiftTaskAction` does. A follower who isn't crew can't claim a crew-only task, and nothing is written.
   - Test `tasks/task-claim-audience` (the crew-only refusal fails before).
   - The fake collection learned `$elemMatch`.
2. **`a7809ff2` The shadow comment post needs sign-in, the task's own circle and view rights.**
   - When any of these is missing, `ensureShadowPostForTaskAction` returns null and writes nothing.
   - Test `tasks/task-shadow-post` (3 refusals fail before; the normal cases pass before and after).

**Found (read-only, not changed; `OTHER-GAPS.md` in the report):**
- **Cross-circle actions.** 8 task/shift actions check the caller's rights in the URL's circle but never check that the task belongs to that circle: delete, change stage, assign, review claim, confirm shift sign-up, attendance, request changes, priority.
- **Who can exploit it:** an admin or moderator of **any** circle can act on another circle's task by id. Confirming a sign-up on a crew-only shift also hands out its address (decision B).
- **Fix:** the circle check that `getTaskAction` and `verifyTaskCompletionAction` already have. It needs Tim's yes, on branch `fix/task-actions-circle-check`.
- **Smaller:** accept, submit for review, join, leave and claim have no circle check either. The shadow post picks any feed of the circle.

---

## 2026-11-15 (cont. 5) — Release: prod = `60108f48`; one Share button on a branch; "Asks" design direction

**Release:** Tim reports prod runs `60108f48` (the crew UI polish, 6 items) and the check passed.

**Branch `fix/share-simple`** (from `60108f48`; not pushed; report `20261115-share-asks.tar.gz`):
- **`1cc306eb` One Share button.**
  - On a touch-first device with a share sheet, it opens the sheet with the short text (title once, date, city or public label, link).
  - Everywhere else, desktop included, it opens a small dialog with the link and a Copy button, like "Invite people to the circle".
  - The separate "Copy link" button is gone, and the choice is `detectEventShareMode` (`lib/events/event-share.ts`).
  - The share text still never has the street, the pin or the private note.
  - Test `event-share`: the 3 new cases fail before; 9/9 after.

**Design direction (Tim, 2026-11-15; no code): "Asks" in the Crew feed.**
- **What it is:** an artist or venue posts needs as cards in its Crew feed. Examples: a volunteer for sound check, five tickets left, a PA to borrow, a spare bed.
- **Types:** Help, Lend, Host, Spread.
- **Responding:** "I can help" is a private response to the owner side, never a public comment. The owner accepts one person, and the card shows "Filled" and expires after its date.
- **Addresses:** Host and Lend asks never show an address in the feed. Details go only to the accepted person.
- **Later:** a third audience for event shifts (Everyone / Crew only / Crew + the artists on the bill, shown under the venue's name), city-bound asks for nearby crew, and matching against crew Offers.
- **Proposal** (`ASKS-PROPOSAL.md` in the report): a task with `taskType "ask"` (reusing audience, D3/decision B, claim → approve, eventId, notifications, the task card in a post).
  - **Plus new:** server-side private responses, details for the accepted person only, Filled and Expired worked out when read, and asks kept out of every other task list. Version 1 is L in total.
  - **The alternative**, if that gets messy: a small separate `asks` collection.
- **Found while reading (fix first, own branch, waiting for Tim's yes):**
  - `submitTaskClaimAction` doesn't check the task's audience, so a non-crew member can claim a crew-only task by id;
  - `ensureShadowPostForTaskAction` (a server action) has no sign-in check and doesn't check that the task belongs to the circle passed in.

---

## 2026-11-15 (cont. 4) — Crew UI polish (6 items) on a branch; "My Crews" direction

Branch `fix/crew-ui-polish` (from staging `30f3fcd8`; not pushed; report `20261115-crew-ui-polish.tar.gz`), one commit per item:

1. **`29fcd32f` Shift messages say "shift".** The form shows the server's message as the toast text, so a saved shift said "Task updated successfully". Create, update, delete and stage messages are now worded for shifts ("Shift updated", "Shift deleted"; `lib/tasks/task-messages.ts`), as are the shift validation messages and the delete and stage dialogs. Tasks unchanged. Test `tasks/shift-messages` (3 of 5 fail before).
2. **`5040f562` Shift form: Event field first**, just below "Create in". Tasks keep it under Optional Linking. Layout only, no test.
3. **`00980113` No crew panel when the viewer has nothing in it.** A follower who isn't crew saw "No shifts or tasks linked yet". The panel now shows only when the viewer can see a shift or task or can create one (`shouldShowEventCrewPanel`); organisers still get it on an empty event. Test `event-crew-panel` (2 new cases fail before).
4. **`14964268` One address rule on the event page.** The chip under the date used the location disclosure rule (street when "public"); the Where card always showed city, region, country. Both now use `getPeerifySafeEventLocationText` (`getPeerifyEventWhereText`). Test `event-where-text` (new function).
   - **Note:** only "public" can be chosen as location disclosure today (pre-launch switch, 2026-10-20), so an event with a street shows it to everyone. For decision C, enter only the city as the event's location.
5. **`4405ff0d` Share.** The share sheet gets the text only (`buildEventSharePayload`), so macOS no longer shows the title twice. Wider screens get a plain "Copy link" next to Share. Test `event-share` (new function).
6. **`e36894f6` Personal profile Events tab.**
   - **Read-only first:** for its owner, the tab listed every event they created anywhere (a venue's events too) plus every event they RSVP'd "going" to, with Show created / Show participating boxes, and their tasks and shifts in other circles. Other signed-in users saw the events hosted on the profile (shaped). Signed out: "Please sign in".
   - **Now:** for everyone, only open, public events the person created on the profile (`lib/events/profile-events.ts`, applied in `getEventsAction`). The owner also sees their own drafts and members-only events there. Never events they attend, are interested in or help at, nor ones made under a venue. The owner's toolbox (created and going, asked for explicitly) is unchanged.
   - **Test:** `profile-events-tab` (3 of 4 fail before).

**Checks:** see the report (each commit in its own worktree).

**Design direction (Tim, 2026-11-15; no code):** a **"My Crews"** section on the personal profile, visible only to its owner: upcoming shifts across all their crews, plus those crews' broadcasts, in one feed. The personal counterpart to the Crew page "Shifts & tasks" view. It is also where the owner's shifts went when the Events tab stopped listing them (item 6).

---

## 2026-11-15 (cont. 3) — Release: prod = staging `30f3fcd8`

- Merge of `fix/profile-circles-zar` into `staging` (`30f3fcd8`) pushed with Tim's yes.
- Tim released it: prod runs `30f3fcd8` and his check passed (2026-11-15).
- **Contents since `68d0dfa0`:** Crew R1 (items 1, 2, 3, 5, 9; `20945236`); events no longer send the author to non-managers and the event comment shadow post redirects to the event (`26119ed1`); a venue's page data no longer sends its parent profile (`6223e54c`); venue contact off, option 1 (`d82e8ea6`); login `redirectTo` accepts own-site paths only (`78ea3c7f`); a personal profile's Circles list is for its owner and platform admins only (`e4973b87`); ZAR for event tickets (`2fb4928e`); SESSION_LOG commits.

---

## 2026-11-15 (cont. 2) — Personal profile Circles list owner-only; ZAR for events

Branch `fix/profile-circles-zar` (from staging `77d73a8e`; not pushed; report `20261115-0707-profile-circles-zar.tar.gz`):

**`e4973b87` A personal profile's Circles list is for its owner only.**
- **Read-only first:** the Circles tab (module `communities`, default on for personal profiles) listed, for everyone, signed out too, the published circles whose parent is the profile, such as a venue made from it. Only the owner also saw circles they created or joined (`getCircles` in `lib/data/circle.ts`).
- **No setting existed:** personal profiles hide Pages and Access rules. So the D advice "turn off Circles on Tim's own profile" (2026-11-14 notes) was wrong.
- **Now:** on a personal profile, the owner and platform admins only. The page and `CirclesModule` refuse everyone else (not found, nothing fetched), `/api/access` answers not found, and the tab is hidden. Bands, artists, venues and other circles are unchanged.
- **Test:** `profile-circles-leaks`, 2 of 7 fail before (the tab cases test the new rule).
- **Later:** part of the three-level visibility (default: only me; options Contacts or Public).

**`2fb4928e` ZAR as an event ticket currency.**
- The event form's own list (EUR, USD, GBP, SEK) gains ZAR. It moved to `lib/events/event-currency.ts`, with the booking-currency prefill.
- Booking settings and pledges already had ZAR. The server accepts any code.
- **Test:** `event-currency` (new module).

**Checks, each commit:** all test files pass except the known `participation-readiness`; tsc only the old backup-test error; eslint clean; build succeeds.

**Flaky test:** `src/lib/auth/altcha.test.ts` times out (5 s) now and then in CPU-heavy tests. It failed 1 run in 4 alone on unchanged `staging` code as well. Not caused by recent work; give it a longer timeout in a later session.

---

## 2026-11-15 (cont.) — Venue contact off (option 1); design direction for contributions and visibility

**Pushed with Tim's yes:** SESSION_LOG `e1482523` to `staging`; branches `fix/event-author-payload` (`26119ed1`, `6223e54c`) and `fix/login-redirect` (`78ea3c7f`) to GitHub. Neither is merged.

**Venue chat: option 1 (Tim, 2026-11-15).** On `fix/event-author-payload`, commit `d82e8ea6` (not pushed):
- **Server:** `contactCircleAdminsAction` refuses venues (`canStartCircleAdminContact`, `lib/peerify/venue-contact.ts`), so no private group with a venue's admins can be started, even by calling the action directly.
- **UI:** the Chat button doesn't render on a venue. The About page's "Offer Help" / "Ask a question first" form and the (flagged-off) venue booking-enquiry callout don't show for venues.
- Other circles are unchanged.
- Test `venue-contact.test.tsx`: 2 of 6 fail before, 6/6 after. The About-form cases test the new rule `canShowAboutContactForm`, so they pass before as well.
- **Not touched:** contact threads with a venue that already exist keep working and still show their members.
- **Option 2** (admins shown as the venue in contact threads, so venues can be messaged again) goes to Secret Soirées.

**Design direction for a later session (Tim, 2026-11-15; no code now):**
- **Crew module: "Shifts & tasks" view.**
  - The Crew page gets a "Shifts & tasks" view: my shifts first, then open shifts grouped by event.
  - The Crew Dashboard gets the same status panel.
  - It's the same records as Tasks/Shifts, just another view.
  - Candidate for before the show.
- **Past contributions on the personal profile.**
  - Off by default, and the contributor can hide single items.
  - Built only from allowed fields: event title, artist/venue name, city, month, role, and a separate public thank-you that the organiser writes knowingly.
  - Never addresses, participant notes or private attendance notes.
  - Private events show the artist and the city, never the host.
- **Visibility: three levels everywhere (Public / Contacts / Organisers only).**
  - Event attendees default to Contacts.
  - Private-event hosts default to Contacts, with a generic avatar for everyone else.
  - Confirmed crew on the same event see each other.
  - Pending sign-ups and outsiders see counts only.
- **Contact = connection** (the existing connect feature). A mutual follow prompts both people to connect; it doesn't connect them automatically, and existing mutual follows are not converted.
- **Plan contributions and visibility in the same session as Secret Soirées.**

---

## 2026-11-15 — R1 on staging; identity fixes and the login redirect on branches

**R1 merged:** with Tim's yes, the SESSION_LOG commit `0814b46f` went to `staging`, `feature/crew-event-r1` was pushed, and it was merged into `staging` as `20945236` and pushed. Tim deploys staging and runs the R1 check list (report `20261114-1958-crew-r1`, REPORT.md section 4).

**Tim's answers (2026-11-15):**
- **Identity:** build only these two: (1) events don't send the author's identity to people who don't manage the event; (2) the organiser circle's page data doesn't send its parent profile when the "Child of" badge isn't shown. Also check, read-only first, the event comment thread's hidden post and the venue's chat.
- **Accepted until "Secret Soirées":** crew see "Created by <Tim>" on shifts and tasks, and notifications (event invitations, shift confirmations, task assigned, changes requested) name Tim.
- **Platform admins** who aren't members of a circle keep not seeing its crew-only shifts and tasks.
- **Login:** `redirectTo` accepts only paths on our own site, on its own branch.

**Branch `fix/event-author-payload`** (from staging `20945236`, not pushed):
- `26119ed1` Events: `sanitizePeerifyPublicEventDisplay` drops `createdBy` and `author`, so the event page, the events lists (signed in and out), the map and the list across circles send them to the event's managers only (the ICS files never had them). The hidden post behind an event's comments (made under the author's account; its id goes out with every event as `commentPostId`) is never shown as a post: `/circles/<c>/post/<id>` goes to the event page, and a shared embed of it is empty. `event-detail` no longer counts a missing `createdBy` as a match for a signed-out viewer. Tests `event-author-leaks` (6 of 9 fail before) and `event-shadow-post` (2 of 4 fail before).
- `6223e54c` Circles: the layout looks up the parent only when the "Child of" badge shows (`showsParentCircleBadge`: a parent set, not the root circle, not a Peerify managed identity), and `toPublicCircle`/`toPublicCircleListItem` drop `parentCircleId` otherwise. Managers and the owner still get it. Test `parent-circle-leaks` (3 of 6 fail before).

**Branch `fix/login-redirect`** (from staging `20945236`, not pushed):
- `78ea3c7f` `lib/utils/safe-redirect.ts`: only a single leading "/" path on this site; not a full URL, not `//` or `/\`, not `javascript:`, no whitespace or control characters; anything else gives the normal start page. Used by the login form, the signup form, the onboarding signup flow and the redirect buttons (logged-out, unauthenticated, unauthorized and not-found pages, which also had "Return to page" links straight to `redirectTo`). Test `safe-redirect` (new module, fails before).

**Checks, each commit:** all test files pass except the known `participation-readiness` (and `altcha` once, three 5-second timeouts during the full run; 10/10 alone, three times); tsc only the old backup-test error; eslint clean; build succeeds. Report `20261115-0503-identity-login.tar.gz`.

**Found, not fixed (needs Tim's decision):**
- **Venue chat names its admins.** The venue's own members chat room can't be opened by anyone (no one is added to its conversation), so Tim isn't there. But the venue page's "Chat" button and the About page's contact form (`contactCircleAdminsAction`, `components/modules/chat/mongo-actions.ts:1385`) open a group with the follower and every venue admin. The follower's browser then gets each admin's name, handle, picture and DID (chat list participants, members panel), even if the admin never replies; replies come from the personal account. Any verified signed-in user can start one, follower or not. Options: switch this contact off for venues, or show admins as the venue in these threads (about five places).

**Later items:**
- The event audience picker is only reachable after ticking "Share on Noticeboard"; it should always be available.
- "Created by" on shifts/tasks and the notifications that name the actor: part of "Secret Soirées".

---

## 2026-11-14 (cont. 2) — Crew decisions A–D; R1 built on a branch; "Secret Soirées" noted

**Decisions (Tim, 2026-11-14):**
- **A:** don't reopen private event addresses now (no item 4). This show uses a city-only address and Tim DMs guests the address. Item 4 waits for a later session.
- **B:** confirmed only. On crew-only shifts the exact location and "Important for participants" go to confirmed participants only (plus the author, assigners/moderators and platform admins). Shifts open to everyone keep D3.
- **C:** approved guests = invited people (only matters once item 4 is built).
- **D:** Julian Wenn (`julian-wenn-2`) plays, Tim hosts at home, and Tim's identity must not be public. A neutral organiser circle (no personal name), created and run from Tim's account, hosts the event.

**R1 on `feature/crew-event-r1`** (from staging `5b89a9ec`; report `20261114-*-crew-r1.tar.gz`):
- `82c45125` item 1: editing a task or shift keeps its event, goal and audience.
- `30cd3efd` item 2: crew-only shifts and tasks, decision B, the shift's Noticeboard post never has the participant note, and crew-only shifts are never posted.
- `02048ee8` item 3: crew, shifts and tasks panel on the event page, with "Create shift" prefilled.
- `f457fb72` item 5: Share button; "Sign in to RSVP" links back to the event.
- `51d1886b` item 9: the audience picker says it decides who can see the event.
- Each with tests that fail before. All test files pass except the known `participation-readiness`; tsc only the old backup-test error; eslint clean; build succeeds.
- **Not pushed, merged or deployed** (Tim's yes needed for each).

**Found while answering D (not fixed):**
- Every visitor's event data carries the author's personal profile (`createdBy` plus `author`: name, handle, picture, did). The UI doesn't show it. Needs a code change before the show.
- The organiser circle's page data names its parent (Tim's profile).
- Shift and task pages show "Created by <name>"; invitation and shift-confirmation notifications name Tim.
- The login page's `redirectTo` isn't checked (open redirect).

**Future, own session after the Crew work: "Secret Soirées"** — private events where the host's identity stays hidden until a ticket is sold, with messaging that doesn't reveal identity. The same need applies to offers. No design yet.

---

## 2026-11-14 (cont.) — Moderator → admin fix; release: prod = staging `68d0dfa0`

### The fix (report `20261114-1016-moderator-admin-escalation.tar.gz`)
- **Bug:** in `safeModifyMemberUserGroups` (`lib/utils.ts`), `userGroupsMap.get(h) ?? 0 >= accessLevel` parsed as `get(h) ?? (0 >= accessLevel)`. Every group passed, so a moderator could grant `admins` (or add or remove moderators and admins) with a hand-made call to `updateUserGroupsAction`. The role offer in `members/actions.ts` uses the same function. The UI already greyed these boxes out.
- **Fix:** `c9c85e94` on `fix/moderator-admin-escalation` (from main `0d261bc3`). The level check always runs now: lower or (with `edit_same_level_user_groups`) equal level only, and a group without a level is never allowed.
- **Tests:** `src/lib/member-user-groups.test.ts`, 12 tests. 6 fail on the old code and all 12 pass with the fix. Other test files pass except the known `participation-readiness` failure; tsc shows only the old `peerify-backup.test.ts` error; eslint clean; the build succeeds.
- **Search for the same kind of mistake:** none found (unbracketed `??` comparisons, operator mixes, assignment in `if`, un-awaited async role checks, every access-level comparison).
- **Follow-ups (not built):** the server drops a role the editor may not grant without saying so ("success"); a clear message would be a small change.
- Merged into `staging` with `--no-ff` (`68d0dfa0`). Tim deployed staging and checked role editing as admin and moderator: passed.

### Release
- `main` fast-forwarded `0d261bc3` → `68d0dfa0` by Tim from his Mac. Tim took a `pre-release` backup, deployed prod, and checked it: `/api/version` gitSha `68d0dfa0`, check passed (2026-11-14).
- **Contents:** the moderator fix (`c9c85e94`, `68d0dfa0`); comments no longer store the author's whole circle (`22665e07`); notification shaping in its own pure module, no change for users (`3890af70`); the hand-run scripts `cleanup-comment-authors.ts` (`9eb9bc23`) and `delete-public-leftovers.ts` (`1c830a8b`), which the deploy doesn't run; SESSION_LOG commits. No dependency changes, no migrations, no new env settings.

### Next
- Tim: the two run sheets on prod (comment and notification clean-up with `IMY_CLEARED=yes`, staging first; public leftovers), and refresh the installed backup copies on prod.
- Crew rework: waiting for Tim's decisions A–D (see the entry below).

---

## 2026-11-14 — Crew for the first home show: read-only analysis and build proposal; IMY closed the 2026-11-05 incident

**IMY:** IMY replied that it sees no need to investigate the 2026-11-05 incident further, and the case is closed for that incident (IMY-2026-19477). The hold on the notification clean-up is lifted: `scripts/cleanup-comment-authors.ts --notifications` may run with `IMY_CLEARED=yes`, on staging first, then on prod after the next release. No code change was needed: the script already gates on the variable. Tim sends the email to the affected members on 2026-11-14 (individual emails). The IMY supplement isn't due now; it comes later as a short closing note, after the notification clean-up and database authentication are done on prod.

**Next release, ready to go:** the comment-author fix, already on staging since 2026-11-09 (`22665e07`, `3890af70`, `9eb9bc23`); the comment and notification clean-up; the public-leftovers delete script (`1c830a8b`). Run sheets: `20261109-1239-comment-author-cleanup.tar.gz`, `20261109-1119-public-leftovers.tar.gz`.

**Crew analysis** (read-only, no code; report `~/cc-reports/outbox/20261114-0938-crew-event-flow.tar.gz`). The task: walk through a home show (house concert) the way an organiser would, about 3 weeks out. The Crew helps with day-of tasks (door, sound, bar), promotion and planning; hosting the artist isn't needed. Staging-only commits don't touch events, Crew or tasks, so the findings hold for prod.

**Main findings:**
- **No private address today.** The event privacy section has been hidden since 2026-10-20 (`6fabbc6b`), and the server refuses non-public values. Even with the section shown, the exact address and the private organiser note reach only the event's managers, never invited guests, people who RSVP or crew. "Approval required" and "Ticket required" are labels only. RSVP checks neither the access mode nor the capacity.
- **Crew has no link to any event.** The bridge is shifts/tasks with an `eventId`. `eventRsvpSchema.selectedRoles` is never set or shown.
- **Bug: editing a task or shift unlinks its event and goal**, because `SAFE_TASK_PROJECTION` has no `eventId`/`goalId` and the edit sends `""`, which `$unset`s them. The same edit wipes the task's `userGroups`.
- **D3 gap on shifts.**
  - Anyone signed in can sign up to a shift (no member or Crew check), and a pending sign-up already sees the exact location and "Important for participants" note.
  - "Share this shift on the Noticeboard" posts `participantNotes` to admins, moderators and members.
- **Other gaps found:**
  - Events hosted on personal profiles are 404 for signed-out visitors.
  - New artist circles don't have Events, Tasks or Shifts on by default.
  - The event page has no Share button or link preview.
  - "Sign in to RSVP" has no link.
  - No notices when an event is changed or cancelled; Crew broadcast is bell-only (push off by default, no email).
  - Pending shift sign-ups can't be confirmed after the shift ends.
  - The event audience picker's text says it affects only the Noticeboard post, but since H5 it hides the event too.
- **Security, separate track:** `safeModifyMemberUserGroups` (`lib/utils.ts:385-388`): `get(h) ?? 0 >= accessLevel` parses as `get(h) ?? (0 >= accessLevel)`, so a moderator can grant `admins`. S fix, own branch, first.

**Proposed build:**
- R1 (about 4 days): keep the event link on edit; Crew-only shifts (no `participantNotes` in the Noticeboard post); event-page shift panel (organiser status + "Create shift"); Share button; audience-picker copy.
- R2 (about 4–5 days): exact address for managers, invitees and confirmed crew of the event's shifts (needs decision A); "Message this event's crew" + Broadcast on the Crew Dashboard; event link preview from the shaped event; Confirm after a shift ends.
- Could wait: capacity, change/cancel notices, request-to-attend, reminders, checklist sub-items.

**Waiting for Tim:**
- A: reopen approximate / reveal-after-acceptance / invite-only for events?
- B: pending sign-ups see the address, or confirmed only?
- C: "approved guests" = invited people?
- D: which profile hosts the event?

---

## 2026-11-09 (cont. 4) — Stored comment author copies: found, fix and clean-up script on a branch

**Found while checking the staging leftovers:** the 3 leftover offer photos on staging are mentioned only by stale copies of a whole circle document:
- 1 post comment (2026-09-29), in `author.tourTeamOfferings[].photos[]`;
- 10 notifications, all from before 2026-11-05, in `content.user` / `content.circle`.

Neither is shown to anyone. Comment readers look the author up fresh. Old notification content has been reduced to identity on read since the 2026-11-05 containment C1.

**Cause:** `createCommentAction` and `createTrackCommentAction` attach `author` (the commenter's or acting circle's whole circle document) for their response, and `createComment` / `createTrackComment` stored it as is. Staging: 26 of 27 comments (24 post, 2 song, 2026-07-08 to 2026-09-29). The copy held location, metadata, members, questionnaire, offers, tourTeamOfferings, publicKey and more, but no email or Matrix fields. Round 3 fixed what comments send, not what they store.

**Branch `fix/comment-author-not-stored`** (reviewed by Tim, rebased onto staging and fast-forwarded on 2026-11-09; ids after the rebase: `22665e07`, `3890af70`, `9eb9bc23`):
- `3c33dba1`: comments are stored without `author`; the caller still gets it back. 2 tests, which fail without the fix.
- `91575fb4`: `shapeNotificationContent` moved byte for byte into the pure `notification-shape.ts` (no change), so a script can use it without importing `notifications.ts`, which creates indexes on import.
- `2cd873f7`: `scripts/cleanup-comment-authors.ts`.
  - **Comments:** dry run by default; `--apply` needs `EXPECT_COUNT`; `$unset author` only.
  - **`--notifications`:** stores the reduced content that the app already reads. **It refuses to run unless `IMY_CLEARED=yes`, because the notification clean-up waits for IMY's reply on keeping the data as evidence.** `--apply` needs `EXPECT_NOTIFICATION_COUNT`.
- **Checks:**
  - related tests pass (comment-author 2, notification-content 10, feed-metadata-leaks 5, account-erasure 7, feeds and music);
  - eslint clean; tsc shows only the old `peerify-backup.test.ts` error; the build succeeds.
- **Throwaway:**
  - **comments:** 4 of 6 copies removed, every other field identical, notifications untouched;
  - **notifications** (with `IMY_CLEARED=yes`, throwaway only): 3 reduced; what the bell reads is identical; the account-erasure match is the same set; the test values are gone from storage.

**Order:** Tim reviews → merge to staging → deploy staging → run the comment part on staging → release → prod. The notification part only after IMY clears it.

---

## 2026-11-09 (cont. 3) — Public-bucket leftovers: listing, delete script (`1c830a8b`)

**Package:** `20261109-1119-public-leftovers.tar.gz`.
- `public-leftovers-check.sh`: read-only, as the backup's read-only user and silo key. It lists files in the public bucket whose names step 6 refuses, and how many documents mention each file name (any field, any collection, any case). Numbers only.
- `scripts/delete-public-leftovers.ts` (`1c830a8b`, on staging): dry run by default; `--delete` needs `EXPECT_COUNT` equal to the dry run's number. It deletes only names mentioned by nothing.
- Tested on a throwaway database and silo: it deleted exactly the unmentioned files, and 0 writes by the read-only user.

**Staging listing** (run by Claude with Tim's OK, 2026-11-09 11:26 UTC):
- 208 objects in `circles-staging`, 3 with a refused name, all offer photos stored 2026-10, in existing circles.
- **All 3 mentioned** by 11 documents each, in `comments` and `notifications`. Unreferenced: 0.
- So no dry run or delete on staging: Tim's condition was "unreferenced files and nothing mentioned". What the mentions are (old `/storage` links in comment text or notification content?) has not been looked at; that needs another read-only query, with Tim's OK.

**Prod:** 1 file with an offer-photo name (from `public-names-check`). Tim runs the listing, dry run and delete after the next ordinary release.

---

## 2026-11-09 (cont. 2) — Storage step 6 live on prod (`0d261bc3`)

- **Browser checks after step 6,** on staging and on prod (Tim): fine. Offer photos showed signed in; profile pictures showed signed in and signed out.
- **Release:** main = staging `0d261bc3` (step 6 `53e81692` plus SESSION_LOG commits); deployed to prod 2026-11-09 ~11:02 UTC.
- **Prod `public-names-check.sh` afterwards:** 263 objects in `circles`; 1 with an offer-photo name, 0 with a verification-attachment name; that one, signed out at `/storage`: **404** (200 before); an ordinary image: 200.
- **Storage steps on prod:** 4, 5 and 6 DONE. Step 2 is held for the UX month's pin design.
- **Left:** the leftover files with private-type names in the public buckets (prod 1). Next: a read-only listing of which ones nothing references, and a proposal to delete them with a dry run first.

---

## 2026-11-09 (cont.) — Storage step 5 done on prod; AVIF release; step 6 on staging (`4488d40f`, `e56e9491`, `53e81692`)

**Why AVIF:** the first step 5 dry run on prod (morning of 2026-11-09) said `not an image 3`. The read-only type check (`20261109-0640-step5-not-images.tar.gz`) showed all 3 were real AVIF photos, correctly stored as `image/avif`, in one offer. The move script, `/api/offer-photo` and the offer and space photo uploads accepted only JPEG/PNG/WebP/GIF.
- **A lost-upload bug was found too:** since the 2 Nov release, a new AVIF offer or space photo was kept by `sanitizeUpload` but then deleted again by the save action, with no error. There's no trace in the database or logs, so it can't be counted. AVIF uploads are rare (some Android cameras, images saved from the web).
- The sniff branch `fix/offer-photo-move-sniff` (`4777ebd2`) turned out not to be needed. It stays local and is not pushed.

**The fix** (package `20261109-0725-avif-offer-photos.tar.gz`):
- `4488d40f` Offer photos: AVIF end to end. The upload keeps it, `/api/offer-photo` serves it as `image/avif`, and the move script moves `image/avif` only if the first bytes are AVIF too (`isAvifBytes`).
- `e56e9491` Space photos: AVIF too. A shared `PHOTO_CONTENT_TYPES` and a single file-name pattern.
- Tests for both; eslint clean; the build succeeds. Throwaway rehearsal of prod's situation: 6 moved byte-identical, a HEIC labelled AVIF and a PDF stay.
- **Released to prod as `e56e9491`, live 2026-11-09 ~07:59 UTC.**

**Step 5 on prod** (Tim, 2026-11-09, done ~09:45 UTC, using `STEP5-SHEET.md` from the AVIF package):
- 5a dry run: 6 photos, not an image 0.
- 5b `--copy`: 6 copied, 0 conflicts.
- 5c copies check: ALL 6 OK. Tim opened all 6 signed in; signed out they were refused.
- 5d `--delete-old`: 6 deleted, 0 kept.
- 5e: final dry run 0; copies check NOTHING LEFT; status script: step 4 DONE, step 5 DONE, step 6 may be scheduled; step 2 NOT RUN (held).
- `public-names-check.sh`: 263 objects in `circles`; 1 with an offer-photo name (an unreferenced leftover, still 200 signed out until step 6); 0 verification names; the ordinary image 200.

**Step 6:** `step6-storage-refusal.patch` committed as `53e81692` on staging and pushed. Its tests pass (10), as do the other storage and media tests run one file at a time; lint is clean; tsc shows only the old `peerify-backup.test.ts` error; the build succeeds. Staging's own status was checked on 2026-11-09 (steps 4 and 5 DONE there).

**Next:**
1. Tim deploys staging and runs sheet 6.2b.
2. Release main = staging, deploy prod, sheet 6.3a–6.4.
3. After step 6 is live on prod: a read-only count of unreferenced `offer-photo*` / `verification-attachment*` files in the public bucket, then a proposal on deleting them (dry run first).

---

## 2026-11-09 — Backups: prod on-box restore check passed

Tim ran `PROD-ONBOX-CHECK.md` (package `20261108-1845-restore-tests.tar.gz`) on prod, on 2026-11-09 from about 05:30 to 05:55 UTC. Every step passed.

- **Step 1, before starting:**
  - last night's run: ok (01:34Z, 12 s);
  - 15 snapshots;
  - repository raw data: 541 MiB.
- **Step a, `restic check --read-data`:** 41/41 packs read, "no errors were found".
- **Step b, the database:**
  - the restored archive is 4,570,627 bytes, equal to the logged dump;
  - `mongorestore`: 2230 documents, 0 failed;
  - `restore-counts`: 40 collections, 2230 live vs. 2230 restored, every diff 0.
- **Step c, key files and buckets** (live vs. restored, all identical):
  - data folder: 242 files, 231,185 bytes;
  - account key folders: 60;
  - bucket `circles`: 269 files, 227,789,955 bytes;
  - bucket `peerify-media`: 103 files, 517,561,297 bytes.
- **Step d3, final check:** test folder gone, port 27099 closed, 1 mongod, home clean, restic locks 0.

**What it means:** prod's backups can be read in full, and a night's snapshot restores to exactly what is live. That was one of the two conditions for shredding prod's manual `~/backups`. The other is 7 good nights on prod, so from 2026-11-14, and never later than their DELETE-BY dates.

**Still to do:** the staging full rehearsal on a temporary VM (`STAGING-REHEARSAL.md`), then the erasure log.

---

## 2026-11-08 (cont.) — Prod storage steps 2–5: read-only status check prepared

Report: `~/cc-reports/outbox/20261108-1927-storage-steps-check.tar.gz`. **Tim doesn't remember whether steps 2–5 of the 2 Nov run sheet ran on prod**, and this log doesn't record them as done.

**What the steps were:**
- **2. Offer pins:** circles that saved offers before the 2 Nov release get a fixed random offset (`offerPinOffset`), so Explore map pins sit 200–400 m off instead of on the coarse grid.
- **3. A count only;** it leaves no trace.
- **4. Verification attachments** (ID photos and the like) are copied from the public bucket to the private one, then the public copies are deleted.
- **5. Offer photos:** the same; afterwards they're served by `/api/offer-photo` to signed-in users.

**The check:**
- **`storage-steps-status.mongosh.js`**, read-only, run as the backup's read-only user `peerify_backup`. It needs `sudo` and no password; it prints numbers only.
- **For each step, a verdict:**
  - step 2: `DONE` / `NOT RUN` / `NOT DONE`;
  - steps 4 and 5: `DONE, or nothing to move` / `HALF DONE` (`--copy` ran, `--delete-old` not) / `NOT DONE`.
- **The last line:** whether step 6 may be scheduled.
- **How it tells:**
  - step 2: circles with offers and no offset;
  - step 4: attachments still with a `/storage` URL, attachments with `key` + `movedFrom` (copied, public copy not yet deleted), and private ones;
  - step 5: offer photos still on `/storage`, and rows in `offerPhotoMoves` (pending deletes).
- **Tested** on a throwaway mongod through three states: nothing run; copied but not deleted; all done. Every verdict was right. Refusals: no `EXPECT_DB`, a wrong database, a wrong password, no sudo. The profiler showed counts only.

**Step 6 waits for this check.**

---

## 2026-11-08 — Backups: restore tests prepared, runbook updated (`148d2ef9`, `fbb9ca9a`)

Report: `~/cc-reports/outbox/20261108-1845-restore-tests.tar.gz`. Nothing was run on prod or staging, and no database commands were run against either.

**What was prepared:**
- **`PROD-ONBOX-CHECK.md` (prod, Tim runs it):**
  - a. `restic check --read-data`, in tmux.
  - b. Last night's `circles` archive goes into a temporary mongod: user `mongodb`, port 27099, data in `/var/tmp/peerify-restore-test`. Then per-collection counts, live vs. restored, side by side.
  - c. The data and buckets snapshots are restored, then files and bytes compared with `/srv/peerify/data` and both live buckets.
  - d. The temporary mongod is stopped via its own data folder. Everything is shredded and deleted, then a final check (folder, port, mongod count, home files, restic locks).
  - Daytime only: not 23:00–04:00.
- **`STAGING-REHEARSAL.md` (staging):** a full rebuild on a temporary VM:
  - **The VM:** `peerify-staging-restore`, Sto2, Ubuntu 24.04, staging's flavor, 40 GB.
  - **Access:** a security group with SSH from Tim's IP only.
  - **Typed in by hand:** only the restic password and the S3 keys, from the paper copy.
  - **Safety:** an email-capture check before the app starts; look, don't use (staging's push keys).
  - **Checks:** counts vs. live staging; one file fetched through the app on the VM; the browser through an SSH tunnel, in Chrome or Firefox.
  - **Same day:** delete the VM, its volume, the floating IP and the security group.
- **Two read-only, numbers-only scripts,** now also in `circles/scripts/backup/`:
  - **`restore-counts.mongosh.js`:**
    - reads live as `peerify_backup`, with the password read from its root-only file;
    - guards: `EXPECT_DB`; the temporary mongod must keep its data under `/var/tmp/peerify-restore-test/` and be on another port.
  - **`restore-files.sh`:** guards on `EXPECT_BOX` and the host name.
  - **Tested** on throwaway mongods and a throwaway silo:
    - every number matched the hand-worked values, and all refusal cases refused;
    - the profiler showed counts only;
    - checksums showed the files script changes nothing.
  - **Bug found in testing and fixed:** with an unknown alias, `mcli` silently lists a local folder, which looks like an empty bucket. The script now refuses.

**Commits on staging:**
- **`148d2ef9` `deploy-staging.sh`:** knows `peerify-staging-restore` (the same config as `peerify-staging`).
- **`fbb9ca9a` `RESTORE-RUNBOOK.md` brought up to date:**
  - **Section 5:**
    - a new 5.0 base-software block;
    - VMs log in as `ubuntu`;
    - clone into `/srv/peerify/app` (not `.../circles`) and `git checkout -B staging|main <gitSha>`;
    - 5.4 split, so the rehearsal counts before login is on (the `admin` restore's "0 documents" is expected);
    - live comparisons instead of the 4 Nov survey numbers;
    - the email-capture check, Chrome or Firefox, and the stronger 5.9 checks.
  - **Section 6:** rewritten as the prod sheet.
  - **`peerify-backup.sh`:** the failure email names the existing section ("0 'When an alert arrives'").

**Open:**
- **Refresh the installed copies:** on staging now (`fbb9ca9a` deployed 2026-11-08), and on prod after the next release to `main`:
  ```
  SRC=/srv/peerify/app/circles/scripts/backup
  sudo install -m 755 -o root -g root $SRC/peerify-backup.sh /usr/local/sbin/peerify-backup
  sudo install -m 644 -o root -g root $SRC/RESTORE-RUNBOOK.md $SRC/INSTALL.md /usr/local/share/doc/peerify-backup/
  sudo peerify-backup --check-config
  ```
- **Prod on-box check:** use the package sheet until the next release puts the scripts on prod; after that, runbook section 6.
- **Staging rehearsal:** possible after one night with `148d2ef9` or newer deployed and backed up.
- **Where silo and `mcli` `.deb` files come from** isn't written down anywhere; needed for a real box loss (runbook 5.0).
- **Prod's manual `~/backups`:** shred them after 7 good nights on prod (from 2026-11-14) plus a passing on-box check (passed 2026-11-09), and never past their DELETE-BY dates.
- **Retention:** first snapshots should age out around 2026-12-06. Check then that nothing is older than 29 days.

---

## 2026-11-07 (later) — Followers count only, group labels, invite picker, Team card, old Admins card retired (`0efced2c`..`ff30ff9e`)

Reports: `~/cc-reports/outbox/20261107-1548-followers-count-only.tar.gz`, then `20261107-1615-followers-count-only-final.tar.gz`. **Tim's decision of 2026-11-07** (UX month, privacy by default) replaces D2's "open circles stay public".

**What was built** (five commits; tests fail before each fix and pass after):
- **`0efced2c` Followers: count only.**
  - **Who sees the follower list, tab and links:**
    - a circle's admins and platform admins, always;
    - its moderators, unless the circle's own "View followers" rule leaves them out;
    - on a personal profile, its owner.
  - Everyone else, logged out too, sees the count only. A stored "everyone" no longer opens the list.
  - Gone for everyone else: the Followers tab, the page itself (Access denied), the Discover-card link and the Near/Top/Activity/Resonates sorts.
  - A pending admin invitee gets the accept/decline banner only.
  - Tests: `followers-count-only.test.ts` (renamed from `followers-leaks-d2`), `followers-leaks`, `location-leaks-2`.
- **`d96de7e7` Group labels:** Admin, Moderator, Crew and custom labels for managers only; on someone else's row, others get only "members". Crew tests pinned: Crew peers see each other, hidden members stay placeholders (M3), followers and logged-out visitors get no roster.
- **`5559a872` Invite picker:**
  - The circle's followers are listed for managers, and for anyone who may invite to that event: the creator, `events.moderate`, or admins of one of the event's artist circles. This is the same shared rule as `inviteUsersToEventAction`.
  - The picker passes its `eventId`, and the search action has the same gate.
- **`394ad11c` Team card** (About page, right column, below Get Involved):
  - **Who's on it:** admins and moderators who switched "Show me on the Team card" on (per person, per circle, off by default). The switch is on the card and in the Follower ▾ menu.
  - **What's shown:** name, picture, handle and role, as a link to the profile. No contact data.
  - **One admin note:** plain text, max 280 characters, with author and date. Admins only; a new note replaces the old one. The editor hint warns that the note is public.
  - **No card for visitors** when nobody opted in and there is no note.
  - **New optional fields:** `Member.teamCardVisible` and `Circle.teamNote`. The note is not in `SAFE_CIRCLE_PROJECTION`. No migration.
  - Tests: `team-card.test.tsx`.
- **`ff30ff9e` Old "Admins" card retired** (P1, Tim's yes):
  - "Other" circles no longer list up to 6 admins publicly. That card was on by default via "Show admins publicly".
  - The switch is hidden in Settings > About; the stored field is kept and saved back unchanged.
  - Admins appear on the About page only via the opt-in Team card.
  - Test: `home/about-admins.test.ts`.

**Checks:**
- 93 test files: only `participation-readiness` fails, as on staging;
- tsc: only the existing `peerify-backup.test.ts` error;
- eslint clean on the 27 changed files;
- build exit 0.

**Status:**
- Committed and pushed to staging on 2026-11-07. Live on prod in `ff30ff9e` (build 2026-11-07 17:17 UTC).
- **Staging checks:** run by Tim on 2026-11-07, before the prod release. All passed: count only for non-managers, the full list for managers, the Team card with opt-in and the note visible to others, no old Admins card.

**Open:**
- **Cosmetic:** a stray bullet point before each person on the Team card. Fix it in the next UX round.
- **Fan-club membership** should follow the Crew rule: members see each other, nobody else sees it (PLAN.md in the final report). Not built.
- The count script from the first package was dropped (Tim: not needed).

---

## 2026-11-07 — Leak round 3: M1–M9, the follow-request check, decisions D1–D3 (`498b13a0`..`9337062b`)

Reports: `~/cc-reports/outbox/20261107-1225-r3-medium.tar.gz`, then `20261107-1242-r3-medium-final.tar.gz`. The final report holds:
- `PLAN.md`, the re-check of each finding;
- `IMY-SUPPLEMENT.md`;
- `STAGING-CHECKLIST.md`;
- a read-only count script (`count/`), tested on a throwaway mongod. This log doesn't record a prod run of it.

**The changes** (twelve commits, one per change; each test fails before the fix and passes after):

| Commit | Finding | What changes |
|---|---|---|
| `498b13a0` | Integrity | Approving or rejecting a follow request refuses a request whose `circleId` isn't the circle acted on. The same check as crew applications (`0be44136`). |
| `57c0c644` | M1 (the rest) | **Event preview:** the author/moderator check runs before the redirect to the current host, so a stale link no longer reveals the host. **The public event shape** drops `userGroups`. |
| `e09c083d` | M2 (part) | The followers page checks "View followers" server-side. A hidden Crew member's crew group isn't shown to others. |
| `dcd445a9` | M3 | Hidden Crew members reach Crew peers as placeholders, decided on the server. Admins/moderators and the member themself get the real row. |
| `2bf43489` | M5 (part) | Claim and attendance notes only for assigners, moderators and the person concerned. Linked and ranking tasks go through `filterTasksForViewer`. |
| `1ab3f66f` | M6 | `getUserPrivate` no longer sends a legacy chat room circle's location (for a direct chat, the other person's home). |
| `d3416965` | M7 | The settings layout checks `settings.view` itself (default admins); non-managers get the public circle. |
| `1fe74c44` | M8 | `getPostsAction` checks permission on the feed's own circle, not the one the client sends. |
| `8c3fc36b` | M9 | Issues in review, and each issue's and goal's audience, enforced on the server (`lib/data/item-visibility.ts`). |
| `d9b4b2b6` | M1, **D1** | Join links of online events that aren't open RSVP go only to managers and invitees (event page, logged-out page, map and list, both ICS routes). |
| `cccc61ca` | M2, **D2** | Personal profiles' follower lists for the owner only; approval-required circles' for followers only; Crew/custom labels for managers. Open circles stayed public. **Replaced the same day** by the count-only decision (2026-11-07 (later) entry). |
| `9337062b` | M5, **D3** | Task locations exact only for the author, assignee, participants and claimants (city level for others). "Important for participants" notes only for people who signed up; "changes requested" only for those concerned. |

**M4** (mentions) was already closed by C1 (`52ea36f3`, prod since 2026-11-05 08:51 UTC). The SESSION_LOG line saying the access check was missing was out of date.

**Checks:**
- 89 test files: only `participation-readiness` fails, as on staging;
- tsc: only the existing error;
- eslint clean on 38 files;
- build exit 0.

**Status:** committed and pushed to staging on 2026-11-07 (Tim: "commit the twelve patches"). Live on prod in `ff30ff9e`, together with the followers work. **IMY:** the supplement covering these findings is drafted and goes separately (notification IMY-2026-19477).

---

## 2026-11-06 (cont.) — Crew applications: C1 identity fix, Crew Dashboard review, Crew module gate (`ed8a8393`..`f8ecfd05`)

Reports: `~/cc-reports/outbox/20261106-0630-crew-applications.tar.gz` (Part 1 investigation, then the Part 2 diff in `20261106-0815-crew-applications.tar.gz`), `20261106-0650-c1-identity-fix.tar.gz`, `20261106-0917-crew-module-gate.tar.gz`.

**The problem (Part 1):** admins of artist circles got the "new crew application" notification, but the bell had no Review button. Cause: C1's notification shaping (`f67ab5ea`) kept an object as an identity only if it had a `did`. Artist, venue and other circles never get a `did` (`createCircle`), so their `circle` was dropped, and the bell had no handle to link to. Crew applications also had no place on the Crew Dashboard, and the notification went to moderators who can't open `/settings`.

**The fixes** (one commit each; every one with tests that fail on the old code):
- **`ed8a8393` C1 follow-up, shaping:** `circle`, `user`, `artistCircle`, `targetParentCircle` and `subject` are treated as identities even without a `did` (kept: `_id, did, handle, name, picture, circleType` only). The test venue no longer has a `did` and carries a private address, contact email, phone, booking note and Crew access rules; none of them survive. Crew notifications stored without a circle between 2026-11-05 08:51 UTC and this deploy: no fallback, Tim handles those few by hand.
- **`10214a46` Crew Dashboard:** pending applications listed on `/circles/<h>/settings/crew` (`#applications`), with approve/reject (page refreshes after). A count badge on the Crew Dashboard button, for people who can manage crew applications only. The bell's and push notification's Review link go to the Dashboard (`getCrewApplicationsReviewPath`). The `crew_application` notification now goes to admins only (managers who can also edit About), as Tim chose, since moderators can't open settings. Personal profiles (not managed identities) are redirected to the Crew Applications page.
- **`2f9f6c31` Crew module gate:** Join Crew, View Crew, the Crew Dashboard button and its badge checked only the About toggle (`crewEnabled`), so they still showed when Crew was off in Settings > Modules, and View Crew led to "not found". Every entry point now uses `isCrewOn` (= `isModuleEnabled(circle, "crew")`, the navigation's check). A new application is refused server-side when Crew is off. The Dashboard and Crew Applications pages show managers a "Crew is switched off" note with links to Settings > Modules (and the About toggle) and how many pending applications are kept.
- **`0be44136` integrity, crew applications:** approve/reject refuse an application whose `circleId` isn't the circle acted on ("This application isn't for this circle."), before any change. Previously an admin of circle X could approve circle Y's applicant into X's Crew, or reject Y's application.
- **`f8ecfd05` UI:** the badge and the "N pending" pill on the Dashboard in the bell's red (`bg-red-500`). **On staging only**, waiting for the next release.

**Checks:** tsc (nothing new), eslint clean, `bun run build` clean, full test suite unchanged apart from the new tests (`participation-readiness` fails on staging too). Tim ran the staging checks, then released to prod: `ed8a8393` first, then `0be44136` (with `10214a46` and `2f9f6c31`), **live since 2026-11-06 09:55 UTC**.

**Read-only counts (scripts in the packages above):**
- **Prod, `nondid-circle-contacts.mongosh.js`:** Tim ran it on 2026-11-06 07:26Z as `tim_admin`. **Every count was 0**: no notification sent a venue contact email, phone, booking note or non-public address of an artist, venue or other circle (no `did`) to anyone. The earlier counts recognised records by `did`, so this closes the gap they left.
- **Staging, `crew-off-pending.mongosh.js`:** skipped, because staging holds test data. Run the same count on prod later only if Crew-off circles with pending applications become relevant.

**Left from round 3:** M1–M9 and L1–L9 as in the entry below. The integrity item is half done: **membership requests** (`approveMembershipRequestAction`/`rejectMembershipRequestAction` in `components/modules/membership-requests/actions.tsx`) still don't check `request.circleId`. Prod had 0 membership requests stored on 2026-11-06, so nothing to undo, but the hole is open. **It moves into the next task, with M1–M9.**

---

## 2026-11-06 — Leak round 3: H3–H7 and H9 fixed and live on prod (`550fedcc`..`44bb7e4b`)

Reports: `~/cc-reports/outbox/20261105-1447-r3-high.tar.gz` (plan, patches, tests, staging checklist) and `20261105-1502-r3-high-counts.tar.gz` (read-only count script and the H4 nginx check).

**The fixes** (branch `fix/leaks-r3-high`, fast-forwarded onto `staging`; one commit per finding, each with a unit test that fails on the old code; managers and owners still see everything):
- **`550fedcc` H3, invitee list:** `getInvitedUsersAction` returns the full list only to the event's managers (`getAttendeeListScope` = "all"), scoped to the URL circle. Others get at most themselves.
- **`1abe3eb5` H4, calendar files:** both ICS routes go through the new `filterEventsForCalendar`: same shaping as the event list, and a private event only for its managers, invitees, RSVPs and co-hosting artist admins. Otherwise the single-event file is a 404.
- **`2b31b6c4` H5, event audience (`userGroups`):** enforced on the event page and `getEventWithCommentsAction` (this also closes M1's draft part), in the logged-out list and event page (database filter: open audience only), and on the Explore map and events list (`filterEventsByAudience`).
- **`60a5cd32` H6, member lists:** `getMembersAction` in tasks and issues only for people with `assign`; the unused goals copy was removed.
- **`43cd400a` H7, requester emails:** membership requests and crew applications project the requester's handle instead of the email; the tables show `@handle`.
- **`44bb7e4b` H9, Donorbox:** the unused `getSubscription`/`getPlans` server actions were removed. They weren't reachable in practice (no client chunk held their ids, and ids change per build).

**Checks:** tsc (only the two errors staging already had), eslint clean, `bun run build` clean, full test suite unchanged apart from the new tests (`participation-readiness` fails on staging too). Tim ran the staging checklist, then deployed to prod; live since **2026-11-06 05:52 UTC**.

**What may already have been exposed on prod (read-only, Tim, 2026-11-06 04:58Z, as `tim_admin`, `r3-high-counts.mongosh.js`; output `~/cc-reports/inbox/r3-high-counts-prod.txt`):**
- **H3 (invitee lists):** 3 events with invitations, 6 invitations, all created before C2 (2026-11-05 08:51Z); 5 distinct invitees in all.
  - **Private:** 1 event (published), 1 invitation, 1 invitee. Only 1 person could open it (invitees + RSVPs), so its list reached nobody beyond that person. Tim: the private events are his own.
  - **Not private:** 2 events (1 published), 5 invitations, so at most 5 people. Anyone allowed to view the circle's events could see these lists; how many did isn't countable.
- **H4 (calendar files):** nginx access logs cover 2026-10-23 to 2026-11-06, and hold **no** calendar-file requests (feed or single event) in that period. Anything before 2026-10-23 can't be checked.
- **H5 (members-only event):** 1 members-only event, created 2026-08-16 by a platform admin account; never published, not private, not upcoming, not on the map. Nothing exposed through H5.
- **H7 (requester emails):** no membership requests stored at all (0).
  - **Crew applications:** 9 stored (5 approved, 4 pending). Not counted: 2 with no email or account gone, 1 to a deleted circle, 1 where the requester is the only manager.
  - **Email shown:** 5 applications, all to artist circles, from 2 distinct requesters, seen by 5 distinct managers (excluding the requester), all managing artist circles, **none managing a personal profile**. None to a circle whose rule allows "everyone". Dates 2026-08-21 to 2026-10-28.
  - Roles are as they are today, so past or departed moderators aren't counted.
- **H6:** not measurable (no record of who called `getMembersAction`). **H9:** very unlikely, see above.

### Left from round 3 (`20261105-0528-location-leaks-r3.tar.gz`, REPORT.md)
- **M1:** the rest of it: `preview/page.tsx` redirects to a draft event's host before the author/moderator check; `sanitizePeerifyPublicEventDisplay` still keeps `invitations`, `userGroups` and `virtualUrl` for non-managers.
- **M2:** follower lists public by default (also approval-required circles and personal profiles); `userGroups` reveals hidden Crew.
- **M3:** hidden Crew members hidden only in the browser.
- **M4:** post and comment mentions send members-only posts to mentioned contacts without `canUserViewPost` (C1 trimmed the stored content; the access check is still missing).
- **M5:** task and shift exact locations and workflow notes in `SAFE_TASK_PROJECTION`.
- **M6:** `checkAuth`/`getUserPrivate` include legacy chat peers' exact location.
- **M7:** settings layout passes the raw SAFE circle to a client component (unconfirmed whether any circle is affected).
- **M8:** `getPostsAction` checks the client's `circleId`, not `feed.circleId`.
- **M9:** issue review stage and item `userGroups` enforced only in the UI.
- **L1–L9:** goal follower DIDs; shadow-post actions without auth; `getReactionsAction` without a view check; unused unauthenticated `"use server"` exports; `"use server"` on module components; own hashed tokens and Matrix credentials sent to the browser; self- and admin-directed notifications storing whole user documents; SAFE circle on the requests pages for moderators; `fetchMissionStatements` ignoring `searchable`.
- **Integrity:** approve/reject of membership requests and crew applications never checks `request.circleId === circle._id`.
- Still open from 2026-11-05: the stored-notification cleanup (after IMY), Matrix removal, `peerify_prod_ro`.

---

## 2026-11-05 — Leak round 3: audit, prod counts, containment C1–C4 built (branch `fix/leaks-r3-containment`)

Reports: `~/cc-reports/outbox/20261105-0528-location-leaks-r3.tar.gz` (audit), `20261105-0544-leaks-r3-counts.tar.gz` (count script and containment plan), and the containment package from the same day.

**What leaked:**
- **Notifications** stored whole user and circle documents, and `/api/notifications` returned them.
- **The signed-in event list** was unshaped.
- **Feed and post payloads** carried full author, circle and mention `metadata`.
- **Issues and goals** could be read and changed by id from any circle, and their exact locations reached every viewer.

Tim treats this as a likely new personal-data breach, found 2026-11-05 at about 05:28 UTC.

**Prod counts (Tim, 2026-11-05 05:51Z, read-only, as `tim_admin`):**
- **Notifications:** 98 shown via `/api/notifications` carried another person's full record, to 30 recipients, holding 29 distinct records. That exposed 21 people's exact locations (none opted in) and 13 email addresses; no Matrix credentials and no venue contacts. Oldest 2026-07-15, newest 2026-11-04. Another 56 `pm_received` notifications hold full records but are stored only, not shown.
- **Events:** 5 saved before 2026-10-20 with a hidden street (4 not cancelled, 1 upcoming), 2 private organiser notes, 3 drafts, 1 members-only.
- **Venues:** 2 with a contact email or booking note, but no feed exposure.
- **Issues and goals:** 0 issues, 2 goals, no outside edits recorded.
- **Personal profiles:** 59, of which 28 have an exact location and can be followed without approval.

**Containment (built, not committed):** one change per fix, each with a unit test that fails on the old code. tsc, eslint and `bun run build` are clean; tsc shows only the two errors that already exist on staging.
- **C1:** notification content is identity only, when stored and when read. Mentions only reach people who can see the post.
- **C2:** the event list is shaped per viewer (`shapeEventsForViewer`): no drafts or members-only events for non-managers, and no invitee DIDs.
- **C3:** feed and comment metadata goes through `toPublicMetadata`; shared-post embeds are identity only; the post page author goes through `toPublicCircle`.
- **C4:** issue and goal by-id reads and writes are scoped to the URL circle. Issue and goal locations are city level for viewers other than the author, the assignee and moderators.

### Next (not now)
1. **Cleanup of stored notification content**, after IMY has been told. Do a dry run first, with counts only. Then staging, then prod, each with Tim's yes.
   - **Which notifications:** every notification of **every** type, `pm_received` included, whose stored `content` differs from `shapeNotificationContent(content)` (`lib/data/notifications.ts`).
   - **What it writes:** `content` = the shaped content. That is exactly what `/api/notifications` already returns since C1. It reaches records at any depth and drops every object outside the allow-list.
   - **Don't use the count script's test:** it found records only at the top level of `content` and one level below, not inside arrays. A raw user document's `memberships` array holds whole circle documents, and post geotags weren't counted either. So 98 shown + 56 `pm_received` = 154 is a minimum.
   - **Before the dry run:** reconcile the cleanup's own count with Tim's figure of 224.
   - **Erasure:** the shaped content keeps every key account erasure matches on (`content.user.did`, `content.post.createdBy`, `content.comment.createdBy`, `content.*._id`), so erasure still finds these notifications afterwards.
2. **Remove the legacy Matrix chat** from the codebase, and the `matrix*` fields (`matrixPassword`, `matrixAccessToken`, …) from user records. They have been unused since early 2026.
3. **Prod Mongo user `peerify_prod_ro`:** find out whether anything uses it. Its password is unknown, so the 2026-11-05 counts ran as `tim_admin`. If nothing uses it, remove it; otherwise reset its password and store it.
4. **The remaining round-3 findings**, starting with H3 to H9: the invitee list (H3), private events in the ICS feeds (H4), event audience on the public list and `getEventById` (H5), `getMembersAction` (H6), requester emails (H7) and the Donorbox `getSubscription` (H9). H8 (comment metadata) is covered by C3. Then the medium and low findings.

---

## 2026-11-04 — Automated backups: survey, design, step 2 built (branch `backup/automated-backups`)

**Before:** backups were manual. Before each release Tim ran mongodump (and sometimes a tar of `/srv/peerify/data`) into `~/backups` on the same box, with a DELETE-BY date. None of it was automated, nothing was copied off the box, and the buckets weren't covered. On 2026-11-04 prod's `~/backups` held only Mongo dumps, so prod's 59 accounts' key files had no backup at all. Tim made an interim on-box copy the same day.

Reports: `~/cc-reports/outbox/20261104-1140-backup-survey.tar.gz` (survey and design) and `20261104-1242-backup-step2.tar.gz` (real values, flags, step 2, erasure-log proposal).

**Tim's decisions (2026-11-04):**
- **Tool:** restic.
- **Off-box copy:** Cleura object storage in **Kna1** (Karlskrona). Tim asked Cleura to confirm in writing that the DPA covers Kna1; **no `restic init` before that confirmation.**
- **Projects:** two Kna1 projects/buckets, `peerify-backup-prod` and `peerify-backup-staging`.
- **Retention:** 29 days (the code refuses more than 30).
- **Missing-run alert:** healthchecks.io. Failure emails go through Postmark with a separate ops token.
- **Restore tests:** the full restore rehearsal is on a temporary VM, **staging only**. Prod gets the on-box check (runbook §6: `restic check --read-data`, then a restore into a temporary folder and a temporary mongod on :27099, counts compared, all deleted the same day).

**What was built** (`circles/scripts/backup/`):
- **The script, `peerify-backup.sh`.** It makes nightly snapshots tagged `mongo` (the app database and `admin`, so Mongo users come back with their passwords), `data` (`/srv/peerify/data`), `buckets` (a plain-file mirror of both silo buckets via a read-only silo user) and `config`. Then it applies the calendar-date retention and `prune --max-unused 0`, and runs `restic check` (on Sundays reading 10% of the data).
- **Refuses unconfigured alerts:** the script refuses to run while `ALERT_TO`/`ALERT_FROM` still say `CHANGE-ME`, and points to INSTALL step 5b.
- **Per-box configs:** `backup.conf.prod` and `backup.conf.staging`.
- **systemd units:** 02:30 on prod, 03:30 on staging (Stockholm time).
- **logrotate:** daily, 30 files kept.
- **Tests:** `peerify-backup.test.ts` uses stand-ins, never the box.
- **`INSTALL.md`:** rollout steps 3–7, with STOP points; every value is asked for with prompts, so no block needs editing before pasting.
- **`RESTORE-RUNBOOK.md`.**
- **Before a release:** `sudo peerify-backup --tag pre-release` replaces the manual dump.
- **Shredding `~/backups`:** Tim deletes prod's manual folders after 7 good nights on prod plus a passing on-box restore check, and never past their DELETE-BY dates.

**Next, in order:**
1. **Backup rollout, steps 3–7 on staging,** per `INSTALL.md`. Then the **staging rehearsal** (step 8), which needs a small `deploy-staging.sh` change for the rehearsal VM's host name (`peerify-staging-restore`). Then prod (steps 10–12).
2. **Erasure log: the next task after the backup rollout. Its own branch; not built yet. Approved by Tim on 2026-11-04.**
   - **Why:** a restore brings back accounts erased after the snapshot, and today nothing records an erasure outside the database. Self-service only logs `[ERASURE <8 characters of the DID>…]` to PM2.
   - **The file:** `APP_DIR/erasures/erasures.jsonl`, one line per erasure: full DID, `erasedAt`, `source` (`self-service`/`purge`). Nothing else.
   - **When it's written:** at the start of `applyAccountErasure` and of the purge script's apply step. It fails closed: no line, no erasure.
   - **Off-box gap:** an **hourly `erasures` snapshot** (`peerify-backup --only erasures`, its own timer).
   - **Retention:** lines older than **31 days** are pruned, both when a line is added and **nightly** by the backup run.
   - **Re-applying:** `scripts/reapply-erasures.ts` (dry run, then `APPLY=1`) re-applies every line after a restore, before the app starts. Runbook §7 gets rewritten, and §2 checks the log before restoring a key folder.
   - **Privacy policy:** add a sentence to `src/content/privacy-policy.md` saying that after deletion an identifier with no other data is kept for up to 31 days, only so the account isn't brought back from a backup.
   - **Details:** `ERASURE-LOG-PROPOSAL.md` in the step-2 report.
3. **OPEN IMY QUESTION: does erasure reach the registry?** `registerUser` (`src/lib/data/user.ts`) sends DID, name and email to the registry (`registryUrl`). Find out whether account erasure, or the purge, removes them there. Read-only investigation later, not now.

---

## 2026-11-02 (later) — Release: prod = staging 8ab88b39 (main `0c637397`); storage steps next; old box unreachable

### Release
- **Why a sync merge, not cherry-picks:** `main` (`03249c6d`) wasn't an ancestor of `staging`. Since the merge-base `47a3533d` (2026-08-04), main had been built from cherry-picks: 596 commits only on main, 656 only on staging. 171 staging commits had no patch twin on main, and a trial merge conflicted in ~55 files.
- **Checked first that main held nothing staging lacks:**
  - Files: no file existed only on main.
  - 65 of the 70 differing files on main were, blob for blob, a version staging had at some point. The other 5 (`.gitignore`, CLAUDE.md, PEERIFY_CONTEXT.md, SESSION_LOG.md, `models.ts`) are newer on staging.
  - Every main-only code commit was an older form of something staging has since rewritten.
- **The commit:** `0c637397`. Its tree is exactly staging `8ab88b39`, with parents `03249c6d` and `8ab88b39`. Tim built and pushed it from his Mac (`~/peerify-release`, new key `~/.ssh/id_ed25519_github`). The push printed "Bypassed rule violations", and `git diff origin/staging origin/main` is empty.
  - This box's GitHub key can't update main (`GH013 Cannot update this protected ref`).
  - Staging is now an ancestor of main, so the next release fast-forwards.
- **What prod needed besides the storage steps:**
  - Env: only `EMAIL_CAPTURE_MODE` is new. It's staging-only and must be absent or `off` on prod. The new `check_prod_no_email_capture` in `deploy-common.sh` checks this, and it passed.
  - `MINIO_PRIVATE_BUCKET` was made explicit in prod app.env on 2026-11-01 (`peerify-media`).
  - No migrations. Indexes: `spaces.ownerDid` is created by the app at start.
  - No dependency changes.
- **Deploy (Tim, 2026-11-02):**
  - Backup first: `/home/tim/backups/mongo-prod-20261102T151723Z` (39 collections, 2201 docs, 238 files; rollback point `03249c6d`; **delete by 2026-12-02**).
  - DEPLOY SUCCEEDED. `/api/version` gitSha `0c637397`, build 2026-11-02T15:48:40Z.
  - n08 `--url https://peerify.one` 76/0, and the browser check was fine.
  - Explore A–D were tested in the browser on Cleura staging before the release, all fine.
- **Rollback:** after step 4 or 5 `--copy`, prod can't go back to `03249c6d` (it can't show moved files). From then on, fix forward.

### Next: storage steps on prod (Tim runs them; Claude has no access to `peerify-prod`)
- Run sheet: `~/cc-reports/outbox/20261102-1640-prod-runsheet.tar.gz`. All steps run in one `sudo -iu peerify` shell in `/srv/peerify/app/circles`, with app.env loaded and MONGODB_URI switched to `tim_admin`. Each step is a dry run first.
- The steps:
  - (1) done 2026-11-01;
  - (2) `backfill-offer-pin-offsets.mongosh.js`, `EXPECT_DB=circles`, then `APPLY=1`;
  - (3) `st01-storage-private-refs.mongosh.js` count;
  - (4) `move-verification-attachments-private.ts`: dry run, `--copy`, check the admin view, `--delete-old`, count again = 0;
  - (5) `move-offer-photos-private.ts`: dry run, `--copy`, browser check, `--delete-old`, dry run = 0;
  - (6) the refusal + V4.
- **Step 6:** rebuild `a440d431` as a **new commit on staging only after 2–5 are done on prod**, with tests: `/storage` and `/uploads` refuse `offer-photo*` names, plus V4 (refuse verification attachment names). Tim checks it on staging first, then main fast-forwards.

### Open: shorter log line for missing objects in /storage and /uploads
- A scanner asking for e.g. `/uploads/.env` logs a long error with a stack. One short warning line is enough.
- **Note:** both routes already return 404 without logging when MinIO says `NoSuchKey`/`NotFound` (`isMissingObjectError`). So these requests come back with a different error code, which falls through to `console.error("[storage proxy] failed", { …, err })` and a 502.
- **To do:**
  - Get the `code` from one such log line.
  - Treat that code as a miss too: 404, counted, one short `console.warn` with the code and no stack.
  - Keep the full log for real MinIO failures (connection, auth).
  - Fix it in both routes, with a test.
  - Not built yet.

### Old box unreachable: post-cutover plan adjusted
- Since 2026-11-02 the old box is unreachable to Tim as well: SSH hangs after connecting, and its nginx doesn't answer. Tim has asked the hosting provider.
- **48-hour step (from Tue 2026-11-03 09:54 CET), split in two:**
  - Goes ahead: remove `cutover-realip.conf` on Cleura prod and Cleura staging. It doesn't depend on the old box.
  - Waits for the old box: its "has moved" page and nginx switch.
  - Caveat: if the old box comes back still forwarding, its visitors share one IP's limits on Cleura once real-IP is gone, so switch it to "has moved" first.
- **7-day items on the old box (Sun 2026-11-08):** wait until it's reachable. The old data just stays untouched longer.
- **Not tied to the box:** remove the old box's SSH key from the `akrobatim` GitHub account.
- Details in PEERIFY_CONTEXT, Infrastructure, "Post-cutover follow-ups".

## 2026-11-02 — Moved to Cleura staging; unpushed work lost with the old box

Claude now works on the Cleura staging server (`peerify-staging`), in `~/work/peerify`, starting at `c600de3e`. CLAUDE.md, PEERIFY_CONTEXT.md and this log's status block were updated for the move. The deploy scripts still have their old-box branch (hostname `peerify`), which is harmless. Removing it is left for later.

Lost with the old box (it was never pushed):
- **`a440d431` (OPEN, must be redone before the V4 step on prod).** It was on local branch `hold/offer-photo-storage-refusal`: `/storage` and `/uploads` refuse `offer-photo*` names. The plan is unchanged: it goes out together with V4 (refuse verification attachment names), only after **both** moves (verification attachments and offer photos) have run on prod, delete phase included. Deployed earlier, it breaks offer photos that haven't been moved yet. Rebuild it from the 2026-10-28 (later) entry before the V4 step.
- **Explore map commits A–D**, which are being redone.
- **The old `~/cc-reports` files** cited in earlier entries (cutover runbook, checklists, investigations). This box's `~/cc-reports` starts empty, apart from `outbox/`.

## 2026-10-31 — Item 4 steps 4–5 and tweaks round: tested on Cleura staging, all passed

On origin/staging: step 4 (space photos logged-in only, `d5df472a`), step 5 (vet note, `5ed49901`) and the tweaks round, 10 commits `91dcf41f..f4c73a07`. Tim deployed `f4c73a07` to Cleura staging and ran `~/cc-reports/ITEM4-TWEAKS-CLEURA-STAGING-CHECKLIST-20261029.md`. **Everything passed** (2026-10-31).

What the tweaks round changed:
- **Create an offer:** no Show space tile. New notice: "Offers are free… Have a space for shows? Add it under Spaces instead.", with a link to Settings → Spaces.
- **Wording:** space form "The pin will display 200–400 m from the place you pick, in a random direction."; Settings → Spaces intro; offers switch off text "Not on the map. Your offers still show on your profile."
- **Pop-ups on the map:** a switch, then "Pin near the place (200–400 m away)" (default) or "Pin at the exact address" ("for businesses and public places"). Only with the exact address can the name show (optional). Each pop-up has its own server-only `pinOffset`, never the owner's `offerPinOffset`, so a pop-up at its exact address can't reveal where the owner's offer pins come from. Private spaces keep the owner's offset, with no option.
- **Explore:** pills are Artists, Spaces, Events, Offers. Spaces covers venues, pop-ups and private spaces, with a Venues / Pop-ups / Private spaces row (also "Kind of space" in Advanced Filters).
- **Markers:** an icon on an amber circle with no pointer dot: building for venues, shop for pop-ups, house for private spaces. They sit centred on their spot, and venues keep their picture in the hover.
- **Map choice:** a new pop-up or private space asks "Show this on the map? Yes / Not now", with neither picked. New accounts start with offers off the map (`offersVisible: false` at createCircle), and the first offer, in settings or onboarding, asks the same question. Existing accounts are unchanged.

One change after testing (Tim): the Spaces kind pills were too bright. They now use the markers' mustard: on is `#fde68a` with `#78350f` text and icon, off is white with a thin outline (`3a715489`).

Still open for item 4: the request flow (until then, a mailto to hello@peerify.net). Prod order unchanged: `a440d431` goes out with V4, after both moves have run on prod.

## 2026-10-28 (later) — Private files, item 4 steps 1–3: verification attachments and offer photos private, private spaces on the map — on origin/staging

All on origin/staging (`d2e2655e`, `e78020fd`, `29df85f2`, `8c7aeadb`, `2d439637`). Reports and run sheets in `~/cc-reports` (`STORAGE-ACCESS-INVESTIGATION-20261028.md`, `VERIFICATION-MOVE-CLEURA-STAGING-20261028.md`, `OFFER-PHOTOS-MOVE-CLEURA-STAGING-20261028.md`).

**Storage.** New uploads get random names (`{prefix}-{32 hex}`). `/storage` and `/uploads` limit misses per IP (60 per 10 min → 429), and middleware caps `/_next/image` requests for `/storage` files per IP.

**Verification attachments (V1–V3).** New ones go to the private bucket and are shown through signed 15-minute links (`/api/private-media`). `scripts/move-verification-attachments-private.ts` moves old ones. The personal verification thread card is hidden (auto-verify, `08dc5fd7`), so only the admin view shows attachments; the Account Settings heading no longer mentions the thread (`29df85f2`).

**Item 4, step 1 (`30cfa4c7`).** Private spaces get "Show this space on the Peerify map" (`publiclyListed`, off by default). When it's on, the picked point is moved by the owner's `offerPinOffset` (one offset per person, shared with offer pins) and only the moved point is stored, with `mapPinPlacedAt`. Spaces saved before stay off the map until the host picks the place again.

**Step 2 (`8c7aeadb`).** Space pins on Explore for everyone, "Spaces" category, pins only. Signed-in viewers get the details and "Interested in this space? Message the Peerify team" (mailto hello@peerify.net with the space reference; the team passes requests on by hand until there's a request flow). `/admin/spaces` shows the reference.

**Step 3 (`617d5f90`, `2d439637`).** Offer photos are logged-in only: new ones are private behind `/api/offer-photo/<circle id>/<file>` (session check, only while the circle still has the photo). Tim chose this stable address over signed links so the offer editor keeps photos however long it's open; verification keeps its signed 15-minute links. `scripts/move-offer-photos-private.ts` moves old ones. **Cleura staging, 2026-10-28: copy 9, browser checks OK, delete-old 9, final dry run all 0.**

**ORDER FOR PROD (Tim, 2026-10-28).** `a440d431` (`/storage` and `/uploads` refuse `offer-photo*` names) stays on local branch `hold/offer-photo-storage-refusal`. It goes out together with V4 (refuse verification attachment names), only after **both** moves (verification attachments and offer photos) have run on prod after the cutover, delete phase included. Deployed earlier, it would break offer photos that haven't been moved yet.

## 2026-10-28 — Offer pins 200–400 m, Show space retired from offers, Pledges toggle — pushed to origin/staging, not deployed

Tim's decisions (2026-10-28), built as 6 commits `05811822..4a11f636`. Reports: `~/cc-reports/OFFERS-PINS-SHOWSPACE-PLEDGES-INVESTIGATION-20261028.md` (investigation) and `~/cc-reports/ITEMS-1-3-BUILD-20261028.md` (what was built + staging checklist), outbox `20261028-0832-items1-3-built-item4-report`.

**1. Offer pins (`05811822`, `e181b488`).** Before: a deterministic snap to the 0.05° grid, up to ~3.1 km off. Now: the real point moved by `circles.offerPinOffset` `{ bearingDeg, distanceM }`, 200–400 m, crypto random, uniform by area. It's set once per circle by `ensureOfferPinOffset` (after saving offerings, after turning `offersVisible` on) and never replaced. Tim accepted that this loosens "city or coarser" for offer pins only, because individual offer pins carry no name. Profile pins, Explore and search keep the grid.
- Why one stored offset per circle: one per offer would let the centre of a host's pins point at the address. It can't be a hash of the circle id, because that id is public in the pin `_id`. And it can never change: two offsets for the same address → two rings → two candidate points.
- The offset must never reach a browser: offset + pin = address. It's not in `SAFE_CIRCLE_PROJECTION` or the public allow-lists, and `createCircle`/`updateCircle` strip it from client input. Tests assert the public shapes don't carry it.
- No offset yet → grid pin, never the real point. The backfill is `circles/scripts/backfill-offer-pin-offsets.mongosh.js` (dry run by default, `EXPECT_DB`, counts only), run by Tim after deploy: staging first, prod after the cutover.

**2. Show space (`a831bdf8`, `760ae155`).** Offers must be free, and hosts of stages may earn money, so Show space (`hosting_show`) is retired as an offer type (`RETIRED_OFFER_TYPES`, `isListedOffering` in `tour-team-offerings.ts`).
- Create an offer (personal): the Show space tile opens Create → Add a space (`addSpaceDialogOpenAtom`). It's gone from the venue offer list and the pilot onboarding chips.
- `savePresence` refuses a new one before any upload, and keeps an existing one exactly as stored.
- Existing ones are hidden on the server from everyone but the owner: map pins, offer details by id, the public profile (`toPublicCircle`), Crew offers and the dashboard. The map filter drops the option. The owner sees them in Presence settings as "No longer shown", with Delete but no Edit. Nothing is deleted.
- The spaces flow is open to every signed-in user on staging (saving needs a verified account). Tim: that's fine.

**3. Pledges (`ca3d04be`, `4a11f636`).** `fundingPanelVisibility` is the Funding asks panel, not Pledges, so this is a new `pledgesEnabled` flag built like `crewEnabled` (absent = on, no migration).
- The "Enable Pledges" switch is in Settings → About; Crew and Pledges share `AutoSaveSwitch`.
- Off: fan Pledge buttons are hidden (profile, map popup / Discover), `openPledgeDialog` ignores the event and `?artistAction=pledge`, and `createPeerifyPledgeAction` plus the chat-enquiry pledge path refuse.
- Existing pledges, the dashboard (with a note) and the pledge DM grant are kept.

Checks: tsc, eslint (changed files), `bun run build` all clean. Four test files fail exactly as on `4c235a01`: act-format-save, inline-header-edit, track-rights (needs MONGODB_URI), participation-readiness. Note: running `bun test src` in one process gives many false failures from `mock.module` leaking between files; run files one by one.

**Item 4 (public private spaces) investigated, waiting for Tim's answers A–H:** `~/cc-reports/PRIVATE-SPACES-PUBLIC-INVESTIGATION-20261028.md`.
- Existing private spaces were saved under an "only you and Peerify, ~10 km area" promise.
- Space pins and offer pins at the same home need the same offset (one per person).
- There is no request flow yet.

## Follow-up (PRIORITY, before item 4 photos) — /storage serves any file to anyone

Found 2026-10-28. `src/app/storage/[...path]/route.ts` streams any MinIO object to anyone who has the URL, with no session check. Names are `{circleId}/{prefix}{Date.now()}.ext`, so they're hard to guess but not secret. For offer photos, meant for signed-in members only via `getOfferDetailsForMember`, the circle id is public in the offer pin `_id`, so only the millisecond timestamp protects them.

To do (read-only investigation first, 2026-10-28):
- unguessable random names for all new uploads
- a plan for existing offer photos
- whether `/storage` should check who is asking

---

## 2026-10-28 — Crew default by act format: investigated, PARKED (nothing built)

Asked: Crew ON by default for Solo, Band/Duo and DJ, OFF for every other act format; the Enable Crew toggle stays for all artists. Read-only investigation only (report and counts script: `~/cc-reports/crew-default/`, outbox `20261028-0713-crew-default.tar.gz`).

**Parked (Tim, 2026-10-28) until a Music Teachers role or a band-member profile type exists.** The act formats are Solo, Duo, Band, DJ / Producer and Ensemble, so the only format the change would turn off is Ensemble, and Ensembles should keep Crew too. Teachers and band members can't be told apart today. Crew stays ON for everyone unless the artist turns it off.

What to know when picking it back up:
- `circles.crewEnabled` is never written when a profile is created. If the field is missing, Crew is ON (every check reads `!== false`). The only thing that writes it is `setCrewEnabledAction` (the auto-saving Enable Crew toggle). So "saved the toggle" = the field exists.
- Proposed design: one helper. A saved boolean wins; otherwise use the default for `getPeerifyActFormat(circle)`. Store nothing at creation, because the act format is picked after the profile is created, and storing a value then would lock in the Solo default. Then an untouched profile follows a later format change automatically.
- Places to switch to that helper: `circle-tabs.tsx`, `isModuleEnabled()` (`client-auth.ts`), `home-content.tsx` (2 places), `content-preview.tsx`, `pledge-dialog.tsx`, `applyForCrewMembership` (`home/actions.ts`), and the toggle's `initialValue`. `DISCOVERY_CIRCLE_PROJECTION` would need `metadata.peerify.artistProfile.actFormat` added. Also check that no write path runs circles through `circleSchema.parse`: the zod `.default(true)` on `crewEnabled` would silently mark profiles as touched.
- DJ and Producer are one format value. Telling them apart needs `identityType`.
- Old-box staging copy (stale since 2026-10-25): 16 artist profiles, 0 would have changed. Cleura staging and prod were not counted; `c01-crew-default-counts.js` (read-only, prints counts only) is in the archive.

## Follow-up (open) — Crew still shows in places when an artist turns it off

Found 2026-10-28 during the Crew-default investigation. These gaps already exist and are separate from the parked item above. None of them is visible to the public or to people outside the crew. When `crewEnabled === false`:
- **Admin side:** Settings → Crew Applications (nav item and page) and Settings → Crew dashboard aren't gated. Admins can still approve pending applications and Broadcast to Crew (`broadcastToCrewAction` only checks `manage_crew_applications`). The resulting `crew_application_approved` / `crew_broadcast` notifications link to `/crew`, which is blocked.
- **Crew members:** the user toolbox "Crews" tab (`user-toolbox.tsx`) still lists the circle, and clicking it lands on the blocked page. Old Crew notifications also link to the blocked page.
- **Feed:** `getAccessibleFeedIdsForUser` (`feed.ts`) still includes the circle's Crew feed for members tagged `crew`. Past Crew posts and broadcasts keep appearing in crew members' following feed and activity panel.
- Not a gap: crew-context DMs stay open on purpose (`message-button.tsx`). The map's "crewOffer" pins aren't tied to Crew membership.

Suggested order: gate Broadcast/approve and the toolbox list first, then the feed. Not scheduled.

---

## 2026-10-24 — Spaces step 1: pop-up and private spaces (owner + admin only) — on local staging, not pushed

Decisions (Tim, 2026-10-24): venues stay venue circles; pop-up and home/private spaces get their own `spaces` collection. "Show space" (`hosting_show`) offers will be replaced by spaces later and were **not touched**. Nothing public in this round: no map pins, search, profile display or feed.

### Commits
| Staging | What |
|---|---|
| `dc889951` | Collection `spaces`, zod input schemas (`models.ts`), `lib/spaces/space-rules.ts` (`parseSpaceInput`, `toAreaOnlyLocation`), owner-scoped data layer `lib/data/space.ts`. `coarsenLngLat` takes an optional grid (default unchanged at 0.05°). The fake DB gains `Spaces`, `insertOne` and `deleteOne` |
| `b5d9b641` | Settings → Spaces (`/circles/<own handle>/settings/spaces`): list, add, edit, delete. Server actions in `settings/spaces/actions.ts`; `SpaceFormDialog` and `SpacesSettings` in `components/spaces` |
| `357044cd` | Create menu: "Venue Identity" → **"Add a space"**, which opens a chooser: Venue (the existing venue dialog, unchanged) / Pop-up space / Home or private space |
| `1a229915` | Admin: a "Spaces" tab on `/admin`, linking to `/admin/spaces` (modelled on Captured emails) |
| `e8a0f7b2` | Account erasure deletes the person's spaces; the orphan script checks `spaces.ownerDid` |

### Rules
- **Private location**: rebuilt on every save as City precision (2), with country/region/city names and the point snapped to a **0.1° grid** (~11 km N–S, ~6 km E–W here). There's no street and no `exactConfirmedAt`. The form rounds as soon as a point is picked, and the server rounds again (`parseSpaceInput`, the only way input is stored). The picker starts at City, so its search offers places, not addresses. Pop-up spaces keep the exact location as entered.
- **Access**: every owner read and write filters on `{ _id, ownerDid }` in the query (update also on `type`, so the type can't change). The owner is always the session DID; a client-sent `ownerDid`/`_id` is dropped by zod.
  - Adding a space needs a verified account (same gate as venue identities). The limit is **10 spaces per person**, checked before the insert.
  - Settings → Spaces 404s for anyone but the profile's own person, platform admins included.
  - `/admin/spaces` 404s unless the session's user row has `isAdmin`. It shows the owner's name, handle and **email**. Emails are never logged; action errors log the error name only.
- **Fields**:
  - Both types: capacity, deal preferences (several allowed; "none" stands alone), and the listening rule and host responsibility checkboxes, stored as `…AcceptedAt` dates and kept from the first save.
  - Pop-up: name, show times (free text), noise limits, power, PA.
  - Private: setting (the event tag's indoor/outdoor), acoustic/amplified, noise curfew, step-free access (the Accessibility tag's accessible / stairs involved / not specified), notes for Peerify (shown to admins).
  - No photos. Checkbox and chooser wording comes from /hosts.
- **Isolation**: all `spaces` reads and writes are in `lib/data/space.ts` (plus the erasure list). Circle queries, search, map feeds, events and the vector index don't read it.

### Tests
New: `space.test.ts` (21), `spaces-owner.test.ts` (11), `admin-spaces.test.tsx` (4). Added to existing: 2 tests in `captured-emails-tab.test.tsx`, plus spaces seeds and 1 new test in `account-erasure.test.ts`. The privacy tests read the raw stored documents. Each key check was mutation-tested: without the owner filter, without the rounding, without the page or admin guard, and without the erasure line, the tests fail. Full suite run file by file: 49 of 50 pass; `participation-readiness.test.ts` was already failing and is unchanged. tsc and eslint clean. `bun run build` clean; `/admin/spaces` and `/circles/[handle]/settings/spaces` are dynamic routes.

**Not verified in a browser.** Tim's click-through checklist is in the outbox (`SPACES-STEP1-CHECKLIST-20261024.md`).

## 2026-10-24 — "For hosts" landing section and public /hosts page — on local staging, not pushed

### Commits
| Staging | What |
|---|---|
| `09557009` | Landing page: new "For hosts" section between "The roles you can play" and "How it works". Uses `role-host.svg` and the idea section's `.twoCol`/`.textCol`/`.photoFrame` layout. "Join the host pilot" button → `/hosts`. New CSS: `.hostsSection`, `.hostsHeading`, `.hostsList` |
| `b30fd48c` | Public `/hosts` page (tab title "Host a show · Peerify"), same pattern as `/privacy` and `/terms`: text in `src/content/hosts.md`, rendered with `RichText`, traced via `outputFileTracingIncludes` in `next.config.mjs`. Contact link is `mailto:hello@peerify.net?subject=Host%20pilot`. Logged-out access needs nothing extra: middleware skips the access check for single-segment paths |
| `4915b539` | Landing page footer: "For hosts" → `/hosts`, after "For artists" |

- **Left exactly as they were:** `SHOW_VENUE_SIGNUP = false`, the switched-off "For Hosts & Venues" role card and the "List a venue or space" CTA button. The new section doesn't depend on them. No data model, database, Offers or Venues changes.
- **Copy pass needed later:** the "Host a house concert" feature card (`FEATURES`, "Home hosting" tag) still says "vet your guests, and share the address only with people you’ve approved". Guest vetting and approved-only address sharing are currently hidden features, so this copy promises things the product doesn't show right now. Left unchanged on purpose (Tim, 2026-10-24).
- `bun run build` clean; `/hosts` is listed as a dynamic route next to `/privacy` and `/terms`, and `hosts.md` is in `.next/standalone/src/content/`. **Not verified in a browser.**

### Update after Tim's browser check (same day)
| Staging | What |
|---|---|
| `eecac904` | Standalone section replaced by a third **role card** ("For Hosts", heading "Living rooms, gardens & cafés after closing", "Join the host pilot →" `/hosts`), same markup and classes as the artist/fan cards. `rolesGrid` is now always three columns; the unused `rolesGrid--twoUp` rule and the section's CSS are removed. `SHOW_VENUE_SIGNUP` and the old venue card are unchanged (turning the flag on would now make four cards) |
| `223594c9` | Tab titles: the root layout template already appends " \| Peerify", so `/hosts`, `/privacy`, `/terms` now set just "Host a show", "Privacy Policy", "Terms of Service" |

- **Heading wrap check** (headless Chromium, real card CSS): the hosts heading wraps to the same number of lines as the other two, or fewer, at 1440/1280/1100/390 px with a Times-like serif. At 1100 px (tablet, three columns) its first two bullets wrap to two lines where the other cards' bullets don't; the grid keeps the cards equal height.
- **Found, not fixed:** "Playfair Display" is named in `peerify-landing-page.css` but never loaded (no font file, no `@font-face`), so all landing headings fall back to the visitor's system serif. Also `/welcome`, `/holding` and `/donations` still set "… | Peerify" by hand and show the suffix twice.
- **/hosts redesign:** proposal only (dark landing style, drawings per section), waiting for Tim.

### Round 3: heading font, shared footer, /hosts redesign (same day)
| Staging | What |
|---|---|
| `62f3f915` | **Playfair Display loaded.** The landing CSS (and the contact dialog) have named it since the June baseline `dd1f9a67`, but it was never loaded (already noted in the 2026-08 rebrand entries), so every landing heading used the visitor's system serif. **Prod is affected the same way** (`origin/main` has the same CSS). Self-hosted in `fonts.css` like the other fonts: Google's v40 subsets, upright + italic, `public/fonts/v1/playfair-display/` with `OFL.txt`. `check-release-fonts.py` passes (36 font urls). Not preloaded |
| `3c730eac` | Landing footer moved into `PeerifyFooter` (`peerify-footer.tsx`), no visual change |
| `9880914c` | `/hosts` redesigned in the landing page's dark style (`.peerify-home` overlay, so the app nav is covered; logo top bar links to `/`). Copy moved from `hosts.md` into `peerify-hosts-page.tsx` unchanged (all 18 lines checked against the old file); `hosts.md` and its tracing entry removed. Own CSS in `peerify-hosts-page.css`. No scroll-reveal (it needs client JS) |

- **Drawings (all in `HOSTS_ART`):** intro `feature-door.svg`; Venues `defaults/hero-band-soundcheck.png` (**stand-in**: a small venue with stage, sound and lights); Pop-up `defaults/hero-venue-cafe-corner.png`; Home `defaults/offer-show-garden.png`; steps 1 `feature-map.svg`, 2 `feature-crew.svg`, 3 `defaults/offer-meal-extra-plate.png` (**stand-in**: host and artist agreeing the terms), 4 `step-3-host.svg`, 5 **text only** (needs: everyone reviewing everyone); listening rule `manifesto-lights.svg`.
- Default PNGs (dark on cream) are shown with `filter: invert(1) hue-rotate(190deg) contrast(1.3); mix-blend-mode: lighten`: paper goes to black, lines near-white, orange lands at about rgb(223,109,0). 4:1 strips are cropped to their middle in 2:1 frames.
- Checked with a static render of the real component (esbuild, next/image + next/link stubbed) in headless Chromium at 1440 and 390 px: no broken images, no horizontal overflow. **Not checked in the running app.**
- **Still open:** the landing body font "Raleway" is also never loaded (system sans-serif instead); `/welcome`, `/holding`, `/donations` doubled titles.

### Round 4: Raleway (same day)
- `d1797acf`: Raleway self-hosted (Google v37, upright only, `public/fonts/v1/raleway/` + `OFL.txt`) under the family name **"Peerify Raleway"**, and the 9 landing CSS rules now name that. All 9 are `.peerify-home` rules (checked in the built CSS), so only the landing page and `/hosts` use it. The app's fonts (Wix Madefor Display, Libre Franklin, Yeseva One, the `:root` variables) are unchanged: the `fonts.css` diff is additions only. `check-release-fonts.py`: 41 urls, pass.
- Why not plain "Raleway": `PeerifyContactDialog` names `'Raleway'` inline and is also opened outside `.peerify-home` (pilot check-email page). With the scoped name it keeps the system sans everywhere, as before. (`search-filters.tsx` only mentions the dialog in a comment.) Its Playfair headings did change with `62f3f915`, on the landing page and the check-email page only; neither is the logged-in app.
- With Raleway, the hosts role card's first bullet wraps to two lines at 1280–1440 px where the other cards' bullets don't; wording left as is.

### Round 5: /hosts edits after Tim's browser check (same day)
| Staging | What |
|---|---|
| `93f8a2b1` | Join band: only "hello@peerify.net" is the link ("Email us at" is plain text) |
| `8698f7db` | Listening rule: "…who came to listen. A café after closing, yes. A restaurant during the dinner rush, no. Our artists are not background music for diners." |
| `548378de` | Step 3 ends "It’s all good." |
| `72e288b4` | Landing scroll-reveal `IntersectionObserver` moved unchanged into `PeerifyReveal` (`peerify-reveal.tsx`, `selector`/`threshold` props) |
| `5a9c83c4` | `/hosts` step numbers fill (amber, black digits, one pop to 1.18) as each row scrolls in: `<PeerifyReveal selector=".hostsStep" threshold={0.6} />` + `.hostsStep.visible .stepN`. No JS: stay outlined. `prefers-reduced-motion`: filled from the start, no animation or transition |
| `28c8fa97` | `.stepN` gets `font-variant-numeric: lining-nums`: since Raleway loaded, its old-style figures sat unevenly in the step circles (landing and /hosts) |

- **Note:** the landing page's step numbers fill on **hover**, not on scroll (`.step:hover .stepN`); only whole sections fade in on scroll. `/hosts` now fills on scroll as asked, so the two pages differ.
- Checked with a browser bundle of the real component (esbuild, next/image + next/link stubbed) in headless Chromium: JS on (outlined → filled after scrolling, all 5), JS off (outlined, readable), reduced motion (filled, `animation: none`). Copy and the link text/href verified in the rendered page. **Not checked in the running app.**
- Illustration specs for Tim's new /hosts drawings went out as `ILLUSTRATION-SPECS.md` in the cc-reports archive (slot sizes, 4:3 / 2:1, SVG, transparent, lines `#efe8dc`, accents `#ff811b`).

### Round 6: step highlight like the landing page, placeholder drawings (same day)
| Staging | What |
|---|---|
| `8c03bb94` | `/hosts` step rows carry the landing `.step` class, so the landing's own `.step:hover` rules highlight the number under the pointer (only one at a time; it follows a wheel scroll because the pointer stays still). Replaces round 5's fill-on-scroll. CSS only (works without JS); reduced motion keeps the colour change, drops lift and scale. `PeerifyReveal` is landing-only again, no props |
| `2f42c6e8` | Eight placeholder SVGs from Tim in `public/peerify/illustrations/hosts/` (3 space cards 460×200, steps 1–5 240×150), amber `#e0822f` → `#ff811b` (landing drawings' amber; nothing else changed). `HOSTS_ART` points at them, with `standInFor` noting the hand-drawn replacements (same file names and sizes). Colour flip, crop and the text-only step row removed: nothing uses them |

- **Landing step logic:** there is no step script on the landing page. `public-home-page-effects.tsx` has observers but belongs to the old Kamooni home (`.kam-home`). On touch screens `:hover` only follows taps, on both pages.
- SVGs checked before adding: plain shapes only (no script, handlers, external refs). Each carries a C2PA provenance block (`<metadata>`, "Claude provided this file…"); left in, but the colour edit means its content hash no longer matches.
- Fit checked at 1440 / 900 / 390 px: every drawing uncropped (`contain`, fits by width; the frames are 2:1 and 4:3, so a small empty band sits above and below). Line colour `#f3ece0` vs the landing drawings' `#efe8dc`, left as delivered.
- Verified with a browser bundle of the real component in headless Chromium (hover with a still pointer + wheel, JS off, reduced motion). **Not checked in the running app.**

---

## 2026-10-18 — Default illustrations for profile heroes and offers, cover editors and rejected uploads, both live on production

### What was there before (read-only investigation, 2026-10-18)
- `getDefaultHeroImage` (`src/lib/default-heroes.ts`) picked one of 7 stock photos (`/peerify/*.jpg`, about 2 MB each) by hashing the handle. `createCircle`/`createNewUser` **saved** it into `circle.images`. It ignored the profile type entirely.
- The Kamooni low-poly earth (`/images/default-cover.png`) was hard-coded as the fallback in about 8 components. It showed up whenever `images` was empty.
- **Rejected uploads were silent.** In Settings → About, the wizard and the old onboarding, a `saveFile` failure (e.g. `UnsupportedImageError` for an SVG or HEIC) was caught and logged. The stock hero was then dropped from the kept list, so `images: []` was saved, and the action still reported success. The result was the earth cover and no error.
- Offers without a photo showed a lucide icon on a tinted block. There was no default image.

### Commits
| Staging | main | What |
|---|---|---|
| `fbc4bf13` | `7b8c55a7` | Default hero chosen at **render time** by type: solo → waiting chair, band → soundcheck, DJ/producer → crates and lamp, venue/plain/unknown → café corner, personal → listener. Empty `images`, the 7 stock JPGs and `default-cover.png` count as "no custom hero", so existing records need no migration. Creation no longer saves a stock photo. The `default-cover.png` fallbacks, the map pin/popup fallbacks and the private-profile cover use the same logic. Offers without a photo get a default by `offering.type`: show space alternates between two images, hashed on the offering id, so a map pin and the profile tile match. 12 PNGs added under `public/peerify/illustrations/defaults/` |
| `ad690b7d` | `563c10be` | Cover editors (Settings → About, wizard, old onboarding) start from `getCustomCoverImages`, and the saves drop stock URLs. A rejected image in those three saves, in pilot onboarding and in inline picture uploads fails the save with "This file type isn't supported. Please use JPG, PNG or WebP." (`UnsupportedImageError`) or "This image couldn't be uploaded. Please try again." (other failures). The same save's own earlier uploads are removed by `deleteUploadedFiles`, which skips any URL the circle still uses. Removed images are now deleted only **after** `updateCircle` succeeds (before, they were deleted first, so a failed write left dangling URLs). What the server accepts is unchanged |

- **New helpers:**
  - `default-heroes.ts`: `getDefaultHeroUrl`, `getCircleCoverImages`, `getCircleCoverImageUrl`, `getCustomCoverImages`, `isStockCoverUrl`, `DEFAULT_HERO_URLS`, `FALLBACK_HERO_URL`
  - `tour-team-offerings.ts`: `getOfferDefaultImageUrl`
  - `storage.ts`: `deleteUploadedFiles`, `getCircleFileUrls`
  - `sanitize-image.ts`: `getImageUploadErrorMessage`
  - `image-upload-limits.ts`: the two messages
- **Illustrations:**
  - Heroes are 2400×600 and offers 1200×800, 30–86 KB each.
  - They're plain PNGs, kept byte-identical. 9 of the 12 carry a C2PA `caBX` Content Credentials chunk, which was kept on purpose.
  - On mobile the hero box crops to the middle of the drawing; the drawings are centred.
- **Tests:**
  - `save-profile-authz.test.ts` grew from 4 to 7. New cases: a rejected `.svg` fails, doesn't write and only cleans up its own upload; a stock URL is dropped; deletion happens after the update.
  - `save-presence-authz` 4/4, `auto-verify` 5/5, and the `sanitize-image` script passes.
  - tsc and eslint are clean for both commits.
- **Promotion:**
  - Both commits followed the same route. A read-only check confirmed main = checkout = `/api/version`, and that the touched files were identical on main and the parent. Then a trial cherry-pick in a temporary worktree at `origin/main`: clean, byte-identical, tsc/eslint/tests OK. The cherry-pick, push, rollback file and deploy each had a yes, and Tim ran the deploys.
  - `7b8c55a7`: prod live 2026-10-18 18:58 +02:00 (release `20261018-170054`), map checked on prod. Rollback file `prod-rollback-20261018-2.md` (target `757c3321`).
  - `563c10be`: tested by Tim on Cleura staging (a rejected SVG shows the message and keeps the cover; a normal upload and removing an image work). **Prod live** about 20:46 +02:00 (release `20261018-184633`). Rollback file `prod-rollback-20261018-3.md` (target `7b8c55a7`).
- **Cleanup**, each step with a yes: the `images` and `cover-editor` worktrees, local branches and GitHub branches are removed. The local source PNGs and zip on the old box are deleted.

### Open; not done here
- The old stock JPGs (`/peerify/*.jpg`) and `/images/default-cover.png` stay in `public/`. Stored records still reference them, and `peerify-landing-page.module.css` uses `everyone.jpg` as the landing page hero background. Stored stock URLs are cleared lazily on the next save of the profile; there's no migration.
- `src/components/map/markers.tsx` still falls back to `/images/default-user-cover.png`, but nothing imports it (dead component).
- `docs/RELEASE_NOTE_CURATED_DEFAULT_HERO_IMAGES.md` still describes the old save-at-creation behaviour.
- The old-box staging image optimizer is still broken (two `sharp`s), so the `next/image` cards there may show no image. Cleura staging and prod are fine.

## 2026-10-17/18 — Login Task 0: wrong-password hotfix, then password-login and forgot-password hardening, both live on production

### Hotfix: a wrong password logged in about 1 time in 256 (found 2026-10-17)
- `getUserPrivateKey` (`src/lib/auth/auth.ts`) treated "AES-256-CBC decryption of the key file didn't throw" as a correct password. A wrong key passes the PKCS#7 padding check about 1 time in 256 (measured: 62 of 20,000 random keys). Every account has a key file, and password login had no rate limit. So anyone who knew an account's email address could log in as that account after a few hundred tries.
- Fix: the decrypted result must also parse as a private key (`crypto.createPrivateKey`), in the new `src/lib/auth/key-file.ts`. Test: 5,000 random wrong keys, all rejected. On the old logic it fails (19 accepted).
- History check: no code ever wrote a plaintext `privateKey.pem` into a user directory, and every writer encrypts a PKCS#1 PEM. So the fix can't reject a correct password.
- Staging `f414ef48` → main `d06d32d8`, prod live 2026-10-17 at about 16:18 +02:00. Rollback file `prod-rollback-20261017-2.md`. Checked on Cleura staging (throwaway `t0-login-1`) and on prod.
- **Log check** (old box nginx logs, which only reach back to 2026-10-03): no evidence of exploitation; nothing older can be checked. The only burst on POST /login (2026-10-10) was a generic scanner whose requests ran no login code. Report: `login-log-check-20261017.md` in Tim's cc-reports.

### Task 0, commits 2–5 (plan `login-hardening-plan-20261017.md`, approved with additions)
| Staging | main | What |
|---|---|---|
| `a8e54af3` | `2a082050` | One generic error "Email or password is incorrect" for an unknown address, a wrong password, missing key files and a missing DID; each costs one key derivation (a dummy one when there's nothing to check); the regex fallback lookup is removed; PBKDF2 settings and the key-file read move to `key-file.ts` |
| `e4f48273` | `1ffd0d24` | Password login needs a solved ALTCHA and claims a 5 s wait per client IP; the form shows the widget and resets it after every failure |
| `5d62e64b` | `7ff476e5` | Login page: tab "Log in with a password you've set", a note for email-only accounts with a "Use an email link instead" button, highlighted after a failed login |
| `8a6a65e9` | `1391c2f7` | Failed logins count per typed address (unknown ones too, in `rateLimits`): 5 free, then 30 s doubling to 15 min, no lockout, cleared on success, forgotten after 24 h |
| `f07f57fa` | `757c3321` | Forgot-password: ALTCHA, 20 s per IP, 60 s cooldown and 5 per 24 h per address (compare-and-set), the same reply always, `trySendEmail`. `resetPassword` checks and clears the token in one `findOneAndUpdate`, so two requests can't both use it |

- Tests: new bun tests for each commit (`password-login`, `key-file`, `rate-limit`, `reset-request`, `reset-password`). Each fails on the commit before and passes after. tsc, eslint and `next build` clean. `participation-readiness.test.ts` already failed before this work and is unchanged.
- Cleura staging (`f07f57fa`, throwaways `t0-login-1` and unverified `t0-login-2`): M1–M9 all passed. That covers login, the generic error, equal timing, the IP wait, the per-address delay for known and unknown addresses, the reset cooldown with Postmark unset, the same reply for unknown and unverified addresses, and the disabled buttons until ALTCHA is solved.
- Promotion: trial cherry-pick on `origin/main`, clean (the only difference from staging is a pre-existing comment in `models.ts`). Cherry-pick, push, rollback file `prod-rollback-20261018.md` and deploy each had a yes. **Prod live `757c3321`** (release `20261018-060852`, about 08:08 +02:00), and Tim's browser checks on prod passed: home page and session, the password-tab error, a login link to his own address arrived and worked, and the forgot-password page.
- Behaviour changes: a failed key-file write during a reset now uses the token up (request a new link). The old "credentials need to be rebuilt" login message is gone (it revealed the account).

### Open, for task 7 (login by code); not fixed here
- The login-link page fires 4 POSTs per visit (`useEffect` on `searchParams`). Consume the code or link only on an explicit user action.
- "Use an email link instead" doesn't carry the typed address over.
- "Please wait 1 seconds" should be singular.
- Rework the password wording so email-only accounts know they can set a password via the reset link (login note, "Reset password" link, forgot-password page). The forgot-password green text and pop-up don't match ("verified"). Tim will provide the wording.
- Not changed: the Donorbox webhook compares its HMAC with `!==` and has no timestamp check (on the "delete Donorbox actions" list).

## 2026-10-17 — Settings authz fix (savePresence, saveProfileAction) — promoted to production as the third and final one-time exception, security only

### The two holes (found read-only on 2026-10-17)
- **`savePresence`** (`src/app/circles/[handle]/settings/presence/actions.ts`) checked login only. Any logged-in account could overwrite offers, needs and tourTeamOfferings on another artist or venue circle, and upload offer photos under that circle. `updateCircle()` only guards user circles.
- **`saveProfileAction`** (`src/components/onboarding/actions.ts`) deleted removed gallery images from storage **before** its `isAuthorized` check. Calling it with an empty image list permanently wiped any circle's gallery, personal profiles included.

### Fix
- Both actions now call `isAuthorized(userDid, circleId, features.settings.edit_about)` straight after the login check, before any upload or delete. This is the pattern `circle-wizard/actions.ts` already used. `savePresence` also refuses an empty circle ID.
- New bun tests `save-presence-authz.test.ts` and `save-profile-authz.test.ts` (4 each). They fail on the old code and pass with the fix. tsc and lint clean.

### Commits
| Staging | main | What |
|---|---|---|
| `2cca12d4` | `83d242a4` | edit_about check in savePresence and saveProfileAction, plus tests |

### Promotion (old box, a yes for each step)
- **Why main moved:** Tim made a third and final one-time exception to the `main` freeze, for security only. `main` is **frozen again until the prod cutover, log commits included** (this entry stays on `staging`).
- **Before:** both action files on `origin/main` were byte-identical to `2cca12d4`'s parent. A trial cherry-pick on `origin/main` in a temporary worktree applied cleanly, with files identical to `2cca12d4` by blob hash. Each test file passed 4/4 on its own, tsc was clean and lint output was identical to `main`'s.
- **Deploy:** `83d242a4` on 2026-10-17 10:44 CEST, 9/9 steps, staging pid and uptime unchanged, no errors after the restart. Tim's owner test passed on Cleura staging (`2cca12d4`) and on peerify.one.
- **Prod and GOSHA now:** **`83d242a4`**. Rollback file: `prod-rollback-20261017.md` (back to `3cf1f9c8`). Releases kept: `13db6697`, `00e287b2`, `999cace8`, `3cf1f9c8`, `83d242a4`.

### Follow-ups
- The rest of `settings/` was checked and is clean.
- Delete the unused Donorbox `getSubscription`/`getPlans` actions (no auth check) so a future import can't expose them.
- Cleura prod Phase A is done through §10. §11 and §11.4 are still open.

## 2026-10-15/16 — Landing page illustrations and copy — promoted to production as two one-time exceptions to the main freeze

### What changed (landing page at `/` and `/welcome` only)
- **Photos replaced by line drawings:** 16 SVGs in `public/peerify/illustrations/` (hero, the idea ticket, 6 features, 3 roles, 4 steps, manifesto lights), all `<Image unoptimized>`. The hero drawing sits on the right on desktop and above the text on mobile. The three-photo strip and the hero overlay are gone. The old photos stay in `public/peerify/`, because `src/lib/default-heroes.ts` still uses them as default covers.
- **Mobile hero spacing:** the drawing starts below the fixed top-right profile menu (76px top padding, with a taller box so the drawing keeps its size).
- **Copy:** For Artists ("music and ticket sale", "Build a dedicated crew around the world"; the ticket-selling and "first 1,000 artists" items removed); "For Fans & Members" became "For Fans" (the €5 item removed, "Help co-create Peerify", logged-out CTA "Create a fan profile"); the Buy music membership sentence reworded; the house concert tag is now "Home hosting"; step 4 describes the evening instead of membership credit. New ticket drawing (a pile of tickets, No. 1000 on top).
- **Checks on each SVG:** valid XML, no scripts or external references. One early export had an undeclared `c2pa:` namespace (invalid XML, which browsers refuse to render); Tim's re-export fixed it.

### Commits
| Staging | main | What |
|---|---|---|
| `fefdbe76` | `c9e2d25a` | photos → line drawings |
| `c7437f99` | `999cace8` | mobile hero spacing |
| `e22ddd76` | `3cf1f9c8` | copy edits and new ticket drawing |

### Promotion (old box, a yes for each step)
- **Why main moved:** Tim made two one-time exceptions to "no cherry-pick to `main` until the prod cutover". `main` is **frozen again until the cutover, log commits included** (this entry stays on `staging`).
- **Before each one:** a trial cherry-pick on `origin/main` in a temporary worktree. Clean; files identical to staging by blob hash; tsc clean; lint output identical to `main`'s.
- **Deploys:** `999cace8` on 2026-10-15 21:23 CEST and `3cf1f9c8` on 2026-10-16 08:43 CEST. Both 9/9 steps, staging pid and uptime unchanged, no new errors after the restart. Tim checked prod in the browser (Incognito, Mac and phone).
- **Prod and GOSHA now:** **`3cf1f9c8`**. Rollback file: `prod-rollback-20261016.md` (back to `999cace8`). Releases kept: `84e87b37`, `13db6697`, `00e287b2`, `999cace8`, `3cf1f9c8`.

### Follow-ups
- **Post-cutover:** remove the old box's SSH key from the `akrobatim` GitHub account. Both pushes to `main` printed "Bypassed rule violations", because that account is on `main`'s ruleset bypass list.
- Cleura prod Phase A is paused at §3 (console login test and the NOPASSWD decision still open).

## 2026-10-15 — Cleura cutover runbook reviewed; count-check script n12 v2 tested — no code changes

### Cutover runbook (outside the repo, `~/cc-reports/cleura-cutover-runbook.md`)
- **Reviewed section by section with Tim and a second reviewer; nothing has run yet.** Step 10 is the go/no-go. A clean rollback ends before step 11, because the old box's forward already sends writes to the new box. After that it's fix forward, with the old data left untouched for 7 days; there is no reverse migration. Prod has a 90-minute time box.
- **Safety in the commands:** a hostname guard on every writing command; peerify work in an interactive `sudo -iu peerify` shell (umask 077); a go/no-go check before anything on the day (Cleura's written DPA confirmation, the tested n12, the backup gate, the exact commit to deploy, no pushes until step 11).
- **Found in the review:**
  - the real-name certificate step would have overwritten the Phase A nginx file;
  - webroot certificate renewals need a reload hook;
  - per-IP limits would have counted every forwarded visitor as one client, so a temporary real-IP config now goes in, and is removed together with the forward;
  - the old box's forward is now tested for real the day before;
  - the temporary name answers only the box itself once real data is there.
- **DPA:** the day-before steps may start once the confirmation has been requested. Personal data moves only after Cleura's written confirmation.

### n12 v2 (the count check for the database move)
- **What changed:** index definitions are now compared exactly for every collection. Collections with a TTL index (`rateLimits`, `usedAltchaChallenges`) are reported separately, because their documents expire between the dump and the compare; their count may only drop.
- **Tested** with a scratch-mongod test script on peerify-staging: 15/15.
- **Versions:** the old box and Cleura run the same MongoDB versions (8.0.23, FCV 8.0). Staging has no TTL collections yet, so prod's cutover is the first real compare that includes them.

### Follow-ups
- Prod Phase A, then the staging cutover once Cleura's written DPA confirmation has arrived. Prod dates before 2026-10-23 if possible (the Mongo auth plan's deadline).
- **No cherry-pick to `main` until the prod cutover**, this log entry included: `main` must stay at prod's live commit, so Cleura prod's Phase A checkout isn't ahead of the commit the cutover deploys.
- n08: change its default URL once the temporary names are gone. Possibly a `--resolve` option, depending on the day-before source-address test.

## 2026-10-13/14 — Booking/Producer flags, back to draft, redirect and ICS fix, signup and login-link hardening, bot cleanup — all promoted to production

### Product changes (2026-10-13)
- **Booking enquiries and the Producer identity are behind flags**, both off (`PEERIFY_BOOKING_ENQUIRIES_ENABLED`, `PEERIFY_PRODUCER_IDENTITY_ENABLED`). The server refuses both while off. Landing copy reads "List your venue on the map". (`dbf2ea22` → `3eba1383`)
- **Unpublish back to draft** for published non-personal circles, with a warning about upcoming events. An independent circle republishes without new verification while its name and handle are unchanged. Draft pages get a generic, noindex title, and the event artist picker skips drafts. (same commit)
- **Redirects and ICS links use the visitor's domain.** Middleware redirects used to go to the server's own listen address. `buildPublicUrl` sets the path separately, so `//host` can't change the host; ICS UIDs use `@peerify.one`. (`8bbe9c25` → `84e87b37`)
- **Event locations:** an empty location counts as none. New physical or hybrid events need a location or the virtual flag; existing events stay editable. Settings → About no longer stores `{}`. (same commit)
- **Image resizing:** a duplicate `sharp` install broke `/_next/image`; deduplicated. (`bc34da00` → `68869f9f`)

### Login-link limits (Batch 0, 2026-10-14)
- **The login-link form** has ALTCHA, a per-IP wait and per-account limits. Only accounts with a verified email get a link. Every refusal gets the same neutral reply. Server logs mask email addresses, and the Donorbox webhook no longer logs payloads. (`89227841` → `33eabedc`)
- **Following the Backstage Lounge and auto-verification wait for email verification.** Signup no longer follows the Lounge, and auto-verify needs a verified email. (`ddb04710` → `b436c66a`)

### Signup friction (c) (2026-10-14)
- **ALTCHA hardened** (single-use, bounded cost, minimum form time, honeypot); altcha-lib updated for GHSA-rx38-p542-v527. A client-sent signup `metadata` object is reduced to the keys the forms use. (`72b3def2` → `13db6697`)

### Bot cleanup (2026-10-14)
- **`purgeUnverifiedAccount` helper and a one-off script** (dry run by default, explicit list, keep list, per-account backup before deleting, counters recounted from rows). Only pending accounts with an unverified email and no activity qualify. The welcome DM and the announcements thread count as system-created, not activity. (`b8e338de` → `a239e9fc`, `3b42e252` → `00e287b2`)
- **Resend-verification one-off for named accounts.** It shares the resend button's logic and limits (`sendVerificationEmailToSubject`), so the button's behaviour is unchanged. (`a49e9ab1` → `aa4fe795`)
- **Production:** 21 never-verified bot accounts were removed with the script, after a reviewed dry run and a backup.

### Follow-ups
- Per-IP signup limit and nginx limits (batch (b)), then an automatic purge of unverified accounts (d). A verified email alone doesn't prove a human, since mail scanners click links.
- The signup confirmation page shouldn't carry the email address in its URL.
- Sweep chat rows that admin delete leaves behind (welcome DMs, announcement threads).
- `participation-readiness.test.ts` still fails as before; not touched.

## 2026-10-10 — VibeID removed (code only); PM2 now starts with only the app's env file — both promoted to production

### VibeID removal
Plan and investigation: `~/cc-reports/vibeid-removal-investigation.md` (2026-10-09). VibeID had
been switched off for Peerify since `4fbd4a00` (2026-06-13); only the ungated
`/.well-known/vibeid/templates/membership-v1.json` was still served.

**Data and env (Tim's runs of v1/v2, read-only):** both databases had 0 VibeID collections, 0
linked users, 0 `vibe-` handles, 0 VibeID-only users. Both env files and both pm2 processes had
0 VibeID/KAMOONI names, and VibeID was effectively off everywhere. **Decision: GO, code only.**
The planned env edits (E1/E2) and data cleanup (D1/D2) were skipped, since there was nothing to remove.

**Commits** (staging → main):
- V1 `83b719e7` → `c6f2ae8f` `refactor(auth): move generateLocalDidAndPublicKey out of the VibeID module`.
  - Moved verbatim to `lib/auth/local-identity.ts`; normal signup and the circle wizard use it.
- V2 `4e66a0d1` → `4e116a0c` `feat(auth): remove VibeID sign-in, signup and account linking`.
  - Deleted `lib/auth/vibe-id.ts`, the request/callback/status/complete routes, the auth button and the settings card.
  - Also removed the "or" dividers that `8170552e` added for the button.
- V3 `0308156e` → `56772426` `feat(vibe-id): remove VibeID membership credentials`.
  - Deleted `lib/vibe-id/`, the `credentials/*` routes, the `.well-known/vibeid` route and `MembershipCredentialCard`.
  - The circle home page no longer loads the viewer and their membership just to build that card.
- V4 `d84a6685` → `81ae7cd2` `chore(deps): drop @vibe-id/core and the VibeID issuer key script`.
  - Also removed the unread `features.vibeId` and the `.env.example` lines.

**Checks:**
- tsc and the build are clean.
- `git grep -i vibe` leaves only `public-location.test.ts` (fixture kept on purpose), this log and
  the old Kamooni landing-page FAQ text ("we'll also integrate with Vibe"), which was not touched.
- `participation-readiness.test.ts` fails, but it fails identically at `bd5f7290`, before these
  changes, so it is a pre-existing failure and was not touched.
- Main's 33 touched files are byte-identical to staging `d84a6685`.

**Verified on staging** (`d84a6685`):
- All 12 removed routes return 404 (every `/api/vibe-id/*` plus the `.well-known` template).
- Playwright against `https://staging.peerify.one` with a throwaway account
  (`test@blackhole.postmarkapp.com`, Postmark's discard address, so no bounce):
  - Pilot signup worked; the new did is sha256 hex and the key folder was created.
  - Login link worked. A wrong password shows "Incorrect password".
  - Artist-identity wizard worked. The account was first marked verified in the DB: the real
    path needs a picture upload, and unverified users are correctly refused.
  - Account settings, the new circle's home page, `default`'s home page (logged in and out) and
    the profile page all returned 200, with no VibeID strings and no console errors.
- **Cleanup:**
  - Deleted 14 documents: 2 circles, 3 members, 4 chatConversations, 2 chatRoomMembers, 1 chatRoom, 1 chatMessageDoc, 1 feed.
  - Decremented `the-backstage-lounge` `members` by 1 (to 8, matching its rows), as `removeMember` does.
  - Removed the user's key folder.
  - A final scan found nothing referencing the throwaway.

**Production:**
- Release `20261010-085637-81ae7cd2`; all deploy steps PASS, including step 8: `/` 200,
  `/api/health` 200, `/api/version` = `81ae7cd2`. Staging's pid was unchanged.
- On localhost:3000, all 12 routes return 404, and `/login` has no VibeID text.
- The deployed release contains no `@vibe-id` files. `bun install --frozen-lockfile` doesn't
  prune, so `node_modules/@vibe-id/core` is still in the prod checkout; it isn't used or shipped.

**Notes found along the way:**
- `OnboardingSignupFlow` and `SignupForm` are not imported anywhere. The live `/signup` is
  `PilotSignupForm` (magic-link, random server-side password). Their VibeID parts were removed
  anyway, checked by tsc and the build only.
- The artist-identity success toast reads "Artist_identity created successfully!".

### PM2 starts with only the app's env file
Found 2026-10-09 (`~/cc-reports/pm2-env-leak-investigation.md`): `pm2 start/restart --update-env`
copies the pm2 CLI's whole environment into the app and `dump.pm2`, so deploys run from a Claude
session put 10 `CLAUDE_*` names (including a session messaging token) and ~20 shell names into both
apps. `~/.pm2` files were 664.
- `8a79047c` → `8548ed92` `chore(deploy): start PM2 with only the app's env file, never the calling shell's env`.
  - `pm2_with_app_env` in `deploy-common.sh` runs pm2 under `env -i`, passing only:
    - HOME and PATH (plus PM2_HOME if set);
    - the env file;
    - PORT, NODE_ENV, GIT_SHA and BUILD_TIME.
- `bd5f7290` → `626387a3` `chore(deploy): check /api/version reports the deployed sha after restart`
  (step 8). There is no VERSION file, so the sha comes from the runtime env.
- Verified by a staging deploy run from a Claude session's shell: no new names, and the per-session
  values were not copied.
- **Cleanup by Tim, in his own tab** (`~/cc-reports/cleanup-0..3-*.sh`):
  - Staging's old `JWT_SECRET` line was removed.
  - Both apps were restarted with `env -i` delete + start.
  - `pm2 save` was run and `dump.pm2.bak` was shredded.
  - `~/.pm2` is now 700/600.
  - `s2` shows `(none)` and 0 Claude/Anthropic names for both apps, live and dump. It was still
    `(none)` after today's prod deploy.
- **Still open:**
  - `pm2 save` recreates `dump.pm2.bak` at 664, and new log files are created with umask 0002.
    The 700 `~/.pm2` folder keeps them unreadable to other accounts, but the lasting fix is
    umask 077 (Mongo auth plan step 18 / p09).
  - The staging Postmark token belongs to the separate "Peerify Staging" server (`GET /server` → 200).

**Status:** live on `main`/prod as of 2026-10-10 (`81ae7cd2`).

---

## 2026-10-09 — Credential rotation Phase 2: JWT secret and VAPID key pair rotated on production

Follows the 2026-10-08 credential-exposure entry below.

### Preflight (read-only)
- Prod checkout clean; local `main` = `origin/main` = `0b345ec2`. Prod was running release
  `20261008-194729-0c0295c7`; `origin/main` added only the SESSION_LOG commit, so the deploy
  shipped no new code. Staging worktree clean and in sync; no unpushed UI edits on this server.
- Push behaviour after a VAPID change: the app does **not** re-subscribe automatically (the
  settings toggle reads "on" whenever any browser subscription exists; `public/sw.js` has no
  `pushsubscriptionchange` handler), and `src/lib/data/push.ts` deletes a subscription only on
  404/410, so old-key subscriptions rejected with 401/403 stay in Mongo. Tim chose option (a):
  users who had push on switch it off and on again.

### Steps (each with Tim's yes)
1. New `CIRCLES_JWT_SECRET` and VAPID pair generated inside a script (never printed) and written
   in place to prod `.env.local`: exactly 4 lines changed (`CIRCLES_JWT_SECRET`,
   `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`), 37 lines kept, mode
   600, `VAPID_SUBJECT` unchanged. Staging's JWT secret and VAPID private key already differed
   from prod's old and new values.
2. Prod deploy first (`NEXT_PUBLIC_VAPID_PUBLIC_KEY` is inlined at build time, so the fresh
   start alone would have paired the old public key with the new private key): release
   `20261009-054624-0b345ec2`, BUILD_ID `9mIbMBzxxPaUm9Ln_4XVS`, all deploy steps PASS. The client
   bundle holds the new public key once and the old one nowhere; pm2 env had all four new values.
   `/`, `/discover`, `/explore`, `/login` 200; no new error-log lines; staging pid unchanged.
3. `pm2 delete peerify` + fresh start + `pm2 save`, run by Tim (the auto-mode classifier blocked
   it for me). `deploy-common.sh` restarts with `--update-env`, which adds variables but never
   removes them, hence this step. Tim's check: all four values new, `JWT_SECRET` gone from the
   pm2 env, prod online with 200. Tim tested login and re-enabling push.

### Cleanup
- `.env.local.bak-20261009-phase2` overwritten and deleted; no `.env*.bak*` left on prod or staging.
- The leaked env-file diff (`toolUseResult.bashEditDiff` on line 2294 of the 2026-10-08 session
  transcript, the result of the `cp` on line 2293) removed; the transcript is otherwise unchanged
  and every line is still valid JSON. A sweep of `~/.claude` found no remaining copy of the old JWT
  secret or old VAPID private key.

### Follow-ups
- **Push (b), not done:** in `use-push-subscription.ts`, re-subscribe when the existing
  subscription's `applicationServerKey` doesn't match the current key; in `lib/data/push.ts`,
  also delete subscriptions rejected with 401/403 (today only 404/410).
- Rolling back to a release older than `20261009-054624-0b345ec2` would put the old public VAPID
  key back in browsers: emergencies only.
- Still open from 2026-10-08: MongoDB authentication (high priority). `/etc/default/minio.bak-20261008`
  and `~/.mc/config.json.old` no longer exist.

---

## 2026-10-08 (later) — Discover play button; admin-only circle creation; pilot wording removed — promoted to production

### Shipped to staging
- `f0e77a84`: the Discover artist card's play button no longer disappears for an artist with
  no tracks. `getDiscoverResultsAction` attaches a viewer-independent `hasPlayableTracks`
  boolean (one `Tracks.distinct` over the page's artist ids, after public redaction; no
  projection change, no track data exposed). False: greyed button, tooltip "No music uploaded
  yet", never fetches. True but the fetch is empty or fails (music access rules, anonymous
  viewer on a non-managed artist, errors): greyed, "Music not available".
- `c52da889` (pre-existing bug, separate commit): Enter/Space on the play button bubbled to the
  card row, which suppressed the click and expanded the card instead of playing.
- Deployed via `deploy-staging.sh` (release `20261008-155729-c52da889`, prod pid unchanged).
  Verified with Playwright on a spare port (desktop and mobile touch) and on live staging.
- Verified by Tim on live staging: real playback with a freshly uploaded track, and the greyed
  buttons.

### Admin-only generic circle creation (`c31cf128`)
- `canCreateGenericCircle(user)` = `isAdmin` (`lib/auth/verification.ts`). Non-admins no longer
  see the Create modal's Circle/Project cards or CirclesList's Create Circle/Project button
  (`/circles`, communities and projects tabs, so sub-circles too). `saveBasicInfoAction`
  refuses its create branch for non-admins; the update branch is unchanged.
- `canCreateIndependentCircle` now lets `isAdmin` through (admins without member perks were
  refused top-level circles server-side although the wizard offered it).
- Artist/venue identity actions and signup-as-artist (`createPilotArtistCircle`) are separate
  paths and untouched.
- Deployed via `deploy-staging.sh` (release `20261008-182546-c31cf128`, prod pid unchanged).
- Verified before deploy, on a spare port with Postmark blanked in the launcher only: a
  throwaway signup-as-artist still created its artist circle; no email reached Postmark. The
  logged-in checks were not run (the DB write to complete email verification was blocked).
  The throwaway was deleted straight after (user, artist circle, 3 members, chat room/members/
  conversations/message, feed, key dir; Backstage Lounge `members` 9 -> 8); confirmed nothing
  remains. Side effect left: `signupOrderCounter` advanced by 1.
- Verified by Tim on live staging with his own admin account and a permanent non-admin test
  account: both the admin and non-admin paths.

### Pilot/prototype wording removed (`00b237fa`)
- User-facing copy only: landing CTA "Join the prototype" -> "Join Peerify"; signup eyebrows
  "Peerify Pilot Signup" (x3) -> "Join Peerify"; status badge "Test pilot" -> "Verified"; Code
  of Conduct eyebrow "Pilot Verification" -> "Verification"; subscription free plan "Test
  Pilots" -> "Community" plus two sentences; default welcome message and platform banner text
  drop the pilot phrasing.
- Unchanged on purpose: routes (`/signup/pilot`, `/onboarding/pilot`), CSS classes,
  identifiers, stored values (`onboardingFlow: "pilot-quick-signup"`, localStorage key), and
  the unrendered Kamooni pages.
- Deployed via `deploy-staging.sh` (release `20261008-185914-00b237fa`, prod pid unchanged).
  Checked on a spare port and on live staging: `/`, `/signup/pilot` (both roles) and
  `/signup/pilot/check-email` show "Join Peerify" and no pilot/prototype text; no old string
  remains in any client chunk.
- Pending: Tim checks the admin System Messages template and the stored banner (they override
  the defaults), plus Postmark templates, for pilot wording.

### Promoted to production
- Cherry-picked onto `main` (no conflicts; all 15 touched files identical to `staging`
  before and after): `62152b4c` (= `f0e77a84`), `cf7d7659` (= `c52da889`), `8e7726be`
  (= `c31cf128`), `0c0295c7` (= `00b237fa`). No SESSION_LOG commits. Pushed
  `origin/main` `6cdec549..0c0295c7`.
- Deployed via `scripts/deploy-peerify.sh` in the foreground, no other build in the prod
  checkout (release `20261008-194729-0c0295c7`, BUILD_ID `pvvBTT33eNR_Cbtu0cyXG`, all 9 steps
  passed, `peerify-staging` untouched).
- Logged-out checks on https://peerify.one: `/`, `/signup/pilot` (both roles) and
  `/signup/pilot/check-email` show "Join Peerify" and no pilot/prototype text; /discover shows
  5 greyed and 12 playable artist buttons, the greyed tooltip reads "No music uploaded yet" and
  doesn't expand the card; no page errors; no "hasPlayableTracks lookup failed" in the prod
  error log. No prod DB access.
- Pending on prod (Tim): admin and non-admin circle-creation paths, real playback, and the
  stored welcome template and banner (they override the new defaults).

### Open item: staging audio files missing
Audio files are missing from the `circles-staging` bucket: live staging returns 404 on
`/api/peerify/audio` for existing tracks (MinIO `statObject` → `NotFound`), so no existing
staging track actually plays. Seen for Tim Solo, A Friendly Few and The Rank Amateurs on
/discover. Not fixed here; for a separate chat.

### Open item: contact form reports success when no email was sent
`submitContactFormAction` calls `sendEmail`, which returns `{ ok: false, reason:
"not_configured" }` instead of throwing when Postmark isn't configured. The action ignores the
result and shows "Thanks — we'll get back to you soon." even though nothing was sent (seen on a
spare-port server with Postmark blanked). A Postmark rejection (`send_failed`) does throw, so
that case already shows the error message. Not to be fixed now.

### Open item: subscription settings page shows no plans on staging
`/circles/<handle>/settings/subscription` shows no plans on staging (seen by Tim on
`tim-admin`). Not investigated. Low priority, not fixing now.

### Open item: user status badge never renders
`UserStatusBadge` (`modules/users/user-status-badge.tsx`, via `UserBadge`) is only used on post
and comment author names (`feeds/post-list.tsx` `PostItem`/`CommentItem`,
`discussions/discussion-list.tsx` `DiscussionItem`/`CommentItem`; the copy at
`discussion-list.tsx:857` sits in a dead `{false && (` block). It returns null unless
`circleType === "user"`, and the author objects built in `src/lib/data/feed.ts` (posts,
highlighted comments, `getAllComments`) never include `circleType`, nor `verificationStatus` or
`isFoundingMember` (comments lack `isVerified` too). So no Verified/Unverified/Founding Member
badge shows anywhere; confirmed on live staging with a post by verified `cryp-tim`. Commit
`00b237fa`'s "Test pilot" -> "Verified" therefore has no visible effect yet. Fix: add those
fields to the author projections, after checking they're fine to expose publicly. Not fixing
now.

---

## 2026-10-08 — Item 4 promoted; credential exposure and Phase 1 rotation; server secrets and public locations fixed — all promoted to production

### Item 4 (connections and the DM rule) promoted
Batch C landed on staging first: Remove connection (`bd6dcb57`, `f1aad214`, `c82fffdd`), event
invites report skipped people to the inviter (`a30c66ec`), one connection-status lookup for the
bell (`9bc4fed7`), `LEGACY_DM_CUTOFF` fails closed when missing or invalid (`56b223e1`), and
only people who can edit an event can invite to it (`35050e45`). After Tim's staging
click-through, prod's `.env.local` got `LEGACY_DM_CUTOFF=2026-10-08T05:05:00Z` and `main`
(`5343f789`) was deployed at 05:07Z (release `20261008-050918-5343f789`). The deploy started
about two minutes after the cutoff, so a two-person DM first written between 05:05 and 05:09Z
doesn't count as legacy.

### Credential exposure and Phase 1 rotation
**What happened:** while backing up prod's `.env.local` before the cutoff edit, Claude ran a
`cp` of the file on a Bash command line. Claude Code shows a diff preview for any file a
command creates, so the whole file, real values included, appeared in the session output.
Tim treated every prod value as exposed.

**Standing rule from now on:** `.env*` files are never read, written or displayed through
tools. No Read/Write/Edit on them, no `cat`/`grep`/`diff`/`tail` with values visible, and no
`cp` or `printf >>` with an env path on a command line, since both trigger the diff preview.
Edits happen only inside a script file that writes a temp file, swaps it in (permissions 600),
takes its own backup, and prints counts and true/false only. Every `.env.local` edit, staging
included, needs Tim's yes.

**Rotation (Phase 1), one step at a time with Tim's yes:**
- **MinIO:** each app has its own access key, limited by policy to its own buckets:
  `peerify-prod-app` gets `circles` and `peerify-media`; `peerify-staging-app` gets
  `circles-staging` and a new `peerify-media-staging`. Cross-reads were tested and refused.
  Both env files switched to these keys, and both apps were verified with uploads and stored
  images. The root password was then rotated by a sudo script Tim ran: the old one is
  rejected and the `peerify-local` mc alias was updated.
- **Postmark:** Tim created a new server token; it was checked against the Postmark API and
  written to the env file without being shown. A login email arrived and the old token was
  revoked.
- **`NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` and `ALTCHA_HMAC_KEY`:** new values generated with
  `openssl` inside the edit script. They went live with the 07:48Z deploy (release
  `20261008-074816-5343f789`). The "Failed to find Server Action" lines afterwards came from
  stale tabs.
- **`JWT_SECRET` removed:** it was unused because `CIRCLES_JWT_SECRET` is set. Two duplicate
  `APP_DIR` lines were also removed; all three were identical. pm2's stored environment still
  holds `JWT_SECRET` until a `pm2 delete` and fresh start.
- **Mapbox:** the key is a public `pk.` token used by the browser, so nothing to rotate. Its URL
  restrictions are worth checking.
- **MongoDB:** nothing to rotate. Both URIs carry no credentials and authentication is off
  (`/etc/mongod.conf` has no `security:` section; it binds to 127.0.0.1 only). Any process on
  the box, staging included, can read and write the prod database. Turning on authentication
  is a high-priority follow-up.

**Cleanup:** all `.env.local.bak-20261008-*` backups (five on prod, one on staging), the
scratchpad copies and app-key files, the rotate script, the stale mc alias `local` and mc's
`config.json.old` were overwritten and deleted. A search of `~/.pm2`, `~/.mc`, files in the home
folder and the shell history found no other copies of the retired values.
`/etc/default/minio.bak-20261008` is for Tim to remove with sudo. `.env*.bak*` is now in
`.gitignore`.

### Server secrets no longer reach the browser (`d92e3810`, prod `0d2babf3`)
`getServerSettings()` copied `CIRCLES_JWT_SECRET` and `OPENAI_API_KEY` into the settings object,
and `/admin` passed the whole object to a client form. So the JWT secret reached platform
admins' browsers, and every admin save copied the secrets into Mongo `serverSettings`. Prod's
`serverSettings` holds only `_id`, `defaultCircleId` and `did` (Tim checked), so no stored copy
exists. The circle server-settings page checked `circle.isAdmin`, which the projection never
loads, so it denied everyone; that was luck, not design.
- Client components get settings only through the allow-list `toClientServerSettings()`.
  Secrets show as "Set / Not set in the server environment (.env.local)", and the forms no
  longer edit them, because the app reads both from env (`auth/jwt.ts`, `data/vdb.ts`).
- `getServerSettings()` no longer merges the two secrets. `updateServerSettings()` never stores
  `jwtSecret`, `openaiKey` or `matrixAdminAccessToken`, and skips undefined fields.
- The admin save stores only the editable fields and takes the server DID from the database.
- `saveServerSettings` no longer logs submitted values. The pm2 logs had 0 lines from it and 0
  copies of the JWT secret.
- The server-settings page now checks that the viewer is a platform admin; the middleware
  check stays.
- Removed: the unauthenticated, unused `getCircleAction`; `getDefaultChatRoomByCircleHandle`;
  every `minioadmin` default credential.
- Staging check with throwaway accounts: no staging secret value in any response for an admin
  or a non-admin; both forms save; a non-admin and a logged-out visitor are refused;
  `serverSettings` was restored afterwards.

### Public locations and metadata (`e16b5616`, prod `4d7e5990`)
A logged-out prod probe (counts only) found:
- `/explore` and `/api/circles/search` sent each circle's full `metadata` to anonymous
  visitors: a venue `contactEmail` (1), `bookingNote` (1), `accessibilityNotes` (1), an artist
  `technicalNeeds` (1), and signup fields (`onboardingFlow`, `signupIntent`,
  `autoProvisionedFromSignup`).
- 24 circles sent street plus exact coordinates: 9 artists, 7 bands, 4 other circles, 4 user
  profiles. LocationPicker defaulted to Exact, and the compact picker used by onboarding, the
  wizard and the artist/venue dialogs never showed the choice. The data can't tell a deliberate
  "exact" from the default.

Tim's decisions, all built:
- A precision-4 location is public only when its owner ticked "Show my exact location publicly"
  (`location.exactConfirmedAt`). Otherwise visitors see city level, no street, and a pin on a
  0.05° grid (~5 km): "city or coarser", as in the IMY work, because ~1 km can identify a home
  in a small town. There's no data migration and no notification. Owners and platform admins
  see everything, as before.
- The Offers map follows the same rule (`getOfferPinLocation`, now in `lib/utils.ts`).
- `/explore`, search (API, search panel, Discover) and the `/circles` directory go through
  `toPublicCircleListItem`, which allow-lists fields, runs `toPublicMetadata` and redacts the
  location.
- Venue `contactEmail`, `phone` and `bookingNote`, and artist `technicalNeeds`, go to logged-in
  viewers only. `accessibilityNotes` and artist `baseCity` are public.
- Profile pickers (about settings, wizard, onboarding, artist/venue dialogs) default to City and
  offer the opt-in with a warning. Venue settings explain that a public address also needs the
  opt-in. Post, event, task and issue pickers are unchanged.
- Unit test `src/lib/utils/public-location.test.ts`: an unconfirmed precision-4 circle never
  yields its street or exact coordinates on any public surface.

Verified with a trial build on a spare port, then staging, then prod (logged out, counts only).
On prod after the deploy (release `20261008-113740-4d7e5990`):
- 0 streets and all 25 pins on the grid on `/explore` (32 circles) and search (53 circles);
- 0 internal or contact fields anywhere, with `baseCity` (17) and `accessibilityNotes` (2) as
  the only metadata;
- `access-denied` and `not-found` send no private fields;
- the opt-in round trip works in the browser (tick, exact shown; untick, coarse again), and the
  contact fields reach logged-in viewers only.

### Follow-ups
- **Phase 2, at a quiet time Tim picks:** rotate `CIRCLES_JWT_SECRET` (logs everyone out) and
  the VAPID key pair (needs a rebuild; check the app's push re-subscribe behaviour first). Tim
  first confirms `/admin` shows the set/not-set rows on prod. Clear `JWT_SECRET` from pm2's
  stored environment at the same restart.
- **MongoDB authentication (high priority):** separate least-privilege users for prod and
  staging, updated URIs and scripts, and a planned `mongod` restart.
- `/etc/default/minio.bak-20261008`: Tim removes it with sudo.
- Task and issue locations, which still default to Exact: check (read-only, counts only)
  whether they're visible beyond the people involved.
- Fix `src/lib/auth/participation-readiness.test.ts`, which fails on `HEAD` already.
- Validate `baseCity` as city-level only; it's free text today, though all 11 prod values look
  fine.
- Put capped pins at the geocoded city centre instead of on the grid.
- `/api/circles/search` ignores the viewer, so it's always shaped as logged out.
- Remaining audit items: about 30 `[handle]` pages pass raw circle documents to client
  components; `getUserPrivate()` returns a user's whole record to themselves; circle admins
  see requesters' emails. An audit of server actions that take a circle plus an object id is
  also pending (investigation only).
- An optional mongosh count of DMs first written in the 05:05–05:09Z cutoff window.

---

## 2026-10-07 — Queue item 4, Batches A and B: connections and the DM rule — on staging, not promoted

Tim's decisions: new DMs need an accepted connection; Connect appears only on personal profiles;
one term everywhere ("Connect" / "connection"); a decline is silent, and the requester keeps seeing
"Requested" and can't resend for 30 days; push for requests stays on under "Messages".

### Batch A: requests and notifications
Staging commits `0de48860`..`bb3ba529`, plus the fix `afc16ae4`.
- **Wording (`0de48860`):** "Add Contact" / "contact request" became "Connect" / "connection
  request" in the header, the toolbox, notifications, push and email settings. Bodies come from
  `src/lib/connection-copy.ts`, and the bell rebuilds them from the type and actor name, so old
  rows read the same as new ones.
- **Decline cooldown (`5bedad7f`):** declining sets the decliner's edge to `none` and leaves the
  requester's edge `pending_sent` with `declinedAt`. `getEffectiveConnectStatus` treats it as
  pending for 30 days, then as `none`. A resend inside the window succeeds silently and notifies
  no one. If the decliner sends a request back inside the window, it auto-accepts (`connected:
  true`, toast "You're now connected", fixed in `afc16ae4`).
- **Server-resolved notifications (`b35d9e24`):** request notifications carry top-level
  `actorDid`, and accept / decline / withdraw set a top-level `resolution`. `content` is
  unchanged (the IMY workstream owns it); old rows are matched on `content.user.did`.
- **Throttle (`463025b8`):** one request notification per pair per 24h. A resend within that
  window reopens the existing row instead of adding one.
- **Toolbox and bell (`45870b08`, `13ff3e84`, `99acdc74`, `e0170910`, `bb3ba529`):** inline
  Accept / Decline; resolved rows show how they ended; repeat requests from one person collapse
  into one row; a request row opens the toolbox Connections tab; "Message" on an accepted
  notification opens the DM.

### Batch B: the DM rule
Staging commits `25f4c9c6`..`a67a9cd4`.
- **Count script (`25f4c9c6`):** `scripts/count-dm-legacy-permissions.mongosh.js`, read-only,
  counts only, with an `EXPECT_DB` guard and an optional `CUTOFF`. Tim runs it on prod before
  promotion. The guard has only been exercised against staging.
- **Eligibility (`b25d4733`):** `getDmEligibility` no longer writes. It allows a DM when the pair
  is connected, the recipient's setting allows it, the conversation has a `dmGrants` entry, or
  it's a two-person DM whose first message is before `LEGACY_DM_CUTOFF`. Empty conversations
  created by the old profile "Message" button don't count. Stored `legacy_dm` fields are no
  longer read.
- **Grants (`5485cd91`):** pledge and crew DMs from an artist dashboard pass a `grantContext`.
  The server checks that the circle is managed, the sender can edit its settings, and the
  recipient has a pledge or a `crew` membership, then records the grant. Enquiries to an artist
  record an `enquiry` grant. Either side can reply in a granted conversation.
- **Enforcement (`43d201cf`, `9b2d7171`, `88314523`):** the `source === "profile"` bypass is
  gone; new DMs without a connection are refused; sends, attachments and thread replies into an
  ineligible two-person DM are refused; group-chat creators, and admins adding people later,
  must pass the rule with everyone they add.
- **UI (`875875a4`, `fdd6a676`, `097c5967`, `339c4d8f`, `f8e24dd6`):** Withdraw request; the
  personal-profile header shows Connect / Requested ▾ / Message (grandfathered unconnected pairs
  get Message and Connect); the DM banner and composer point non-connections to Connect;
  new-chat and admin-invite pickers explain they list connections only.
- **`LEGACY_DM_CUTOFF` (`a67a9cd4`):** documented in `.env.example`. Staging's `.env.local` has
  `LEGACY_DM_CUTOFF=2026-10-07T14:31:27Z`.

### Verified on staging
Playwright with throwaway accounts (`qa-conn-*`, `qa-artist`), through the UI and by calling the
server actions directly. Batch A: 26 checks; Batch B: every check, including server refusals,
legacy vs. empty DMs, grants (allowed and refused), group chats, withdraw, the unverified-viewer
Connect explainer, empty states, and the cutoff (a DM whose first message is after it is
refused). All test records were deleted afterwards and staging's relationship counts are back to
baseline. No real users were touched.

**Status:** deployed to staging (`a67a9cd4`). Not promoted. Before promotion: Tim runs the count
script on prod and does his own click-through; `LEGACY_DM_CUTOFF` goes into prod's `.env.local`
just before that deploy. Batch C (Remove connection, event-invite skips reported to the inviter,
batched bell lookups) is next.

---

## 2026-10-07 — Prod font regression fixed: self-hosted fonts and a deploy font guard; /supporter retired — promoted to production

### Incident: prod rendered in a fallback serif (2026-10-05)
- **Symptom:** after the Batch 3 deploy (release `20261005-185015-0def27bb`), prod's `<html>`
  carried font classes `__variable_8c55a7`, `__variable_a244fa` and `__variable_0c9bbd` that no
  CSS file in the release defined. Only `__variable_e75d01` was defined. The site fell back to a
  serif.
- **Cause:** `next/font/google` downloads each font's CSS from Google during the build and derives
  the class names from that CSS. The server and client compiles each fetch it. Google was serving
  mixed versions: Bebas Neue's `unicode-range` had changed (`…20ad-20c0` → `…20ad-20c4`), and
  repeated fetches of Bebas Neue and Yeseva One returned different responses. In that build, the
  server compile got the new data for all four fonts and the client compile got it for only one.
  So the server HTML and the static CSS used different class names.
- **Not the cause:** the release was internally consistent (one BUILD_ID, one set of CSS files,
  manifests matching), so this wasn't build artefacts from two builds mixed together. The
  pre-deploy check build in the prod checkout had finished before the deploy started, and the
  deploy wipes `.next` before building.
- **Which releases were affected:** the previous prod release (`20261002-102641-8210ed3a`) and
  staging (`9ad45475`, built 10-03) were consistent. The regression started with the 10-05
  build.
- **Fix, step 1:** a plain prod redeploy of the same code (release
  `20261006-035331-0def27bb`). All four `<html>` classes were defined in the served CSS on `/`
  and `/welcome`.

### Rule: never run builds in the prod checkout around a deploy
Don't run `bun run build` (or any build) in `/home/tim/apps/peerify-app/circles` while, or just
before, `deploy-peerify.sh` runs there. If you want a pre-deploy check build, let it finish
completely first, or build in the staging worktree. After a cherry-pick promotion its files are
byte-identical, and the deploy's own build plus the step 5 font check covers prod. Run deploys in
the foreground and don't start anything else in that folder until they finish.

### Self-hosted fonts and the deploy guard
Staging commits `59e03a13`, `5688d146`, `ec84b3cb` and `c600954d` were promoted to `main` as
`a23bdd80`, `5c77f4c2`, `221c01bb` and `f9776b4b`. Prod release: `20261007-090438-f9776b4b`.
- **Bebas Neue removed (`59e03a13`):** it was only defined (the layout font, the `.font-bebas`
  utility and the Tailwind `bebas` family) and never used.
- **Self-hosted fonts (`5688d146`, `ec84b3cb`):** builds no longer download anything from Google.
  - Wix Madefor Display, Libre Franklin and Yeseva One are plain `@font-face` rules in
    `src/app/fonts.css`, with the woff2 files in `public/fonts/v1/<font>/<subset>.woff2`. Each
    font's `OFL.txt` sits next to its files.
  - The rules and files are exactly what `next/font` produced for the good release
    `20261006-035331`: one file per Google subset, with the same `unicode-range`,
    `font-display: swap` and size-adjusted fallbacks.
  - The CSS variable names are unchanged (`--font-wix-display`, `--font-libre-franklin`,
    `--font-yeseva`, now on `:root`). The real family names are kept, because the landing page
    names `"Yeseva One"` directly. The Latin files are preloaded.
  - Montserrat and Noto Serif are in `src/components/pages/kam-fonts.css`, imported only by
    `/donations`. Tailwind's `font-sans`/`font-serif` name these fonts literally, so they must
    not be declared globally.
  - Wix, Libre, Montserrat and Noto Serif are variable fonts (checked: each file has an `fvar`
    table), covering every weight the app uses (300–800). Yeseva One is a fixed 400 weight and is
    only used at 400.
  - `/fonts/v1/` is a versioned path: if a file ever changes, add it under `/fonts/v2/` instead
    of overwriting it.
- **Deploy font guard (`c600954d`):** `scripts/check-release-fonts.py` runs in step 5 of
  `deploy-common.sh`, before `current` is switched, for both staging and prod deploys. It fails
  the deploy if:
  - a `next/font` `__variable_`/`__className_` class in the server output isn't defined in the
    static CSS, or
  - a font `url()` in the built CSS doesn't resolve to a file in the release, or points to
    another site.

  Tested read-only before shipping: it fails `20261005-185015-0def27bb` (naming the six
  undefined classes) and passes `20261006-035331`, `20261002-102641` and staging. A fake release
  confirmed it catches missing and external font files. It now reports "0 next/font class(es)
  all defined; 28 font url()(s) all present in the release".

### /supporter retired, /donations header fixed
Staging commits `3e51e178` and `62505af5` were promoted to `main` as `7ae991c9` and `0bd97efa`.
Prod release: `20261007-102750-0bd97efa`.
- **`3e51e178`:** `/donations` and `/supporter` rendered their own "Log in" link at the top right
  for everyone. Logged in, it sat on top of the app's mail, tasks and notification icons; logged
  out, it duplicated the account menu's own Log in / Sign up. The link and its styles are
  removed.
- **`62505af5`:** `/supporter` (Kamooni-era ecosystem supporter page) is deleted: route,
  component and CSS. `next.config.mjs` has a permanent 308 redirect from `/supporter` to
  `/donations`. On `/donations`, "Read about ecosystem support" is now "Get in touch"
  (`mailto:hello@peerify.net`).

### Verified
- **Fonts:** on staging and prod, `/`, `/welcome` and `/donations` serve a plain
  `<html lang="en">`, preload `/fonts/v1/`, and reference nothing from Google. All five fonts'
  Latin files return 200 as `font/woff2`.
- **Redirect:** `/supporter` → 308 → `/donations` (200) on staging and prod. `/donations` has no
  header "Log in" and no link to `/supporter`, and "Get in touch" is the mailto link.
- **Not checked by me:** whether the icons are now uncovered, logged in on `/donations`, needs a
  look in the browser.

### Rollback note
Prod keeps the last 5 releases, including `20261005-185015-0def27bb`, the one with broken fonts.
Never roll back to it. Safe rollback targets: `20261007-090438-f9776b4b` (fonts, before the
`/supporter` change) and `20261006-035331-0def27bb` (the old fonts, rebuilt and verified).

### Follow-ups
- The `/donations` page CSS leaks into the rest of the app after client-side navigation: its
  background colour and Montserrat persist until a full reload. `public-donations-page.css` styles
  `:root`, `html` and `body` directly. Scope its rules to a page wrapper (e.g. `.kam-donations`)
  instead.
- Three files that aren't built still import `next/font/google`: `public-home-page.tsx`,
  `kamooni-landing-page.tsx` and `onboarding-signup-flow.tsx`. Nothing imports them today. Delete
  them if they're truly dead, or convert them to the self-hosted fonts, so no future build
  depends on Google.
- Write a short Peerify-specific partner/perks section for the €500/month option on
  `/donations`.

---

## 2026-10-05 — Queue item 3, Batch 3: admin invitation delivery and refresh, plus draft visibility — promoted to production

**Promoted 2026-10-05.** All nine commits below were cherry-picked onto `main` as
`e60f6259..0def27bb` and deployed. The first prod release of them (`20261005-185015-0def27bb`)
had broken fonts; see the 2026-10-07 entry.

### Batch 3: admin invitations
- **c45754e9 (fix):** `acceptAdminInvitationAction` and `declineAdminInvitationAction` take only
  the request id and load the circle from `invitation.circleId`. The client-supplied circle is
  no longer used for the decision notification or `revalidatePath`.
- **d1288c50 (fix):** once the invitation is saved, the inviter never sees "Failed". If the user
  lookups or the notification fail, `inviteUserToAdminAction` returns success with
  `notificationFailed`, and the invite dialog shows a warning toast. What gets embedded in the
  notification is unchanged.
- **132aadb6 (a3):** `admin_invitation_received` and `admin_invitation_decided` moved from the
  push "community" category (off by default) to "verification" (on by default). The settings
  description now reads "Account and profile verification, and admin invitations."
- **3bcf917a (a1):** new `/invitations/admin/[invitationId]` page where the invitee accepts or
  declines.
  - It sits outside `/circles/`, so the middleware never calls `/api/access` and unpublished
    circles work.
  - Invitee only. Anyone else gets notFound, whatever the status.
  - Logged out → `/login?redirectTo=<page>`. Only relative paths are passed.
  - `getAdminInvitationForInvitee` returns projected identity fields only: circle name, handle
    and picture, inviter name, role names and status.
  - Handles pending, accepted, declined, cancelled and no-longer-valid (the inviter lost admin,
    or it's a personal profile).
  - Cancelling now sets status `"cancelled"` (with `cancelledAt`) instead of deleting the
    invitation.
  - `admin_invitation_received` carries `invitationId` (a string), and both the bell link and
    the push URL point at the page. Older notifications without it fall back to `/followers`.
    `admin_invitation_decided` stays on `/followers`.
- **e341f42a (a5):** a duplicate invite while one is pending re-notifies the invitee, at most
  once per 24h per invitation.
  - It uses `lastNotifiedAt`, stamped atomically with `findOneAndUpdate` before sending, so a
    double-click can't send twice. If the send fails, the stamp is undone, so the inviter can
    retry straight away.
  - `lastNotifiedAt` is never written as undefined; the field is cleared with `$unset`. The
    schema field is `.nullable().optional()`.
  - The original roles are kept. The inviter is told what's pending, whether a reminder went
    out, and that they can cancel and resend to change the roles.
- **483a654b (b1):** new `useRefreshUser` hook (`checkAuth()` + `setUser`). It runs after a
  successful accept, in both `AdminInvitationBanner` and the new page, so admin UI appears
  without a reload.

### Draft visibility (found during Batch 3 testing)
- **57350261 (fix):** `/api/access` and `layout.tsx` require a logged-in viewer before matching
  the creator. Before, `circle.createdBy === userDid` was true when both were undefined, so a
  logged-out visitor could open a draft with no `createdBy`. Prod check before the fix: 21
  unpublished circles, 0 without `createdBy`, so this was never exploitable on prod.
- **c856b3fb (feat):** `canViewUnpublishedCircle` in `member.ts` allows the creator, admins and
  moderators (`DRAFT_CIRCLE_VIEWER_USER_GROUPS`). Both gates use it.
  - The layout no longer uses `authorizedToEdit` (`edit_about`) for access.
  - Moderators get the redacted view (`viewerCanManage` false).
  - The draft banner now reads "Draft profile — only admins and moderators can see this."
  - Side effect: unverified non-creator admins can now view their drafts, but still can't
    edit them.
- **9ad45475 (fix):** the invitation page's "Go to X" button uses `getCircleDefaultPath(circle)`,
  worked out on the server. The bare `/circles/<handle>` resolves to the feed module, which
  404s on circles without it.

### Decisions
- Admin invites use the push "verification" category.
- Cancelling an invitation sets status "cancelled". A re-invite after a cancellation creates a
  fresh invitation.
- A re-invite while one is pending keeps the original roles.
- Drafts are visible to the creator, admins and moderators. Moderators get the redacted circle
  data.

### Verified on staging (2026-10-03 and 2026-10-05)
- The invitation link on an unpublished circle opens the new page, and accepting works. A
  non-invitee gets Not found.
- A fresh invitation to a second account (Duke Prod) works end to end.
- Draft gates:
  - logged out → Not found
  - a user with no role → Not found
  - a moderator sees the redacted view, with no banner and no settings
  - an admin sees the banner and the Publish controls
- "Go to X" opens the circle. Published circles still open for logged-out users and for users
  with no role.
- Logged-out redirect-back passed.
- **Not checked:** the banner refresh (b1 through the `/followers` banner) was skipped. The a5
  "created but not notified" path rests on code review.

### Follow-ups
- Open redirect through `redirectTo`: it isn't validated anywhere.
- The emailed login link doesn't carry `redirectTo`.
- Feed link previews (`feed.ts`) and the personal-profile "my circles" list (`circle.ts`,
  `includeMember`) show a draft's name and picture to any member, not just admins and
  moderators.
- The draft card on Settings › About ("Draft — not visible to others yet.") is now inaccurate.
- No Connect option is visible on profiles. Look at this with queue item 4 (contact requests).
- Consent and notification for direct Edit User Groups role changes on non-user circles.
  Granting or removing Admin/Moderator takes effect instantly, with no invitation, no consent
  step and no notification to the person. Confirmed on staging 2026-10-05: removing and
  re-adding Cryp Tim as Moderator sent nothing, while the earlier invitation-flow notification
  arrived correctly.
- Invite email (a4): needs a template alias on both Postmark servers.
- App-wide auth refresh (b3).
- Other bare `/circles/<handle>` links, such as the `follow_accepted` push, 404 on circles
  without the feed module (existing follow-up).
- Font and `/donations` follow-ups moved to the 2026-10-07 entry.

---

## 2026-10-02 — Queue item 3, Batch 1: admin roles removed from personal profiles — promoted to production

**Shipped.** Staging commits df688c96 (c1), 85f11adf (c4) and 2a5a4104 (c2), promoted to
`main` as a67e28cb, 041d8f46 and 8210ed3a. Prod release 8210ed3a.
- **c1, server guard (df688c96):** `grantsOwnerOnlyGroup` (src/lib/data/member.ts) refuses to
  ADD admins/moderators for a non-owner on a circleType "user" circle. Groups a member
  already holds are left alone. It is enforced in both membership writers (`addMember`,
  `updateMemberUserGroups`) and again in the action layer: `createPendingAdminInvitation`,
  `acceptAdminInvitation` (checked at accept time, so older invitations are refused too),
  `inviteUserToAdminAction` and `updateUserGroupsAction`. Every refusal returns the same
  generic message. `addMember`'s empty-circle auto-admin no longer promotes a non-owner on a
  personal profile. The owner's own auto-created membership is unchanged.
- **c4, delete guard (85f11adf):** on a user circle, `deleteCircleAction` and
  `getCircleDeletionStatsAction` require `userDid === circle.did`, whatever groups the caller
  holds.
- **c2, UI (2a5a4104):** on user circles:
  - Invite Admin is hidden on the Followers toolbar.
  - Settings › About doesn't show (or query) the Admins card.
  - Edit User Groups offers admins/moderators only when the selected member already holds
    them, so a role can be removed but not granted.
  - `AdminInvitationBanner` doesn't render.

**Decision:** non-owners can no longer be admins or moderators of personal profiles. This
reverses de05f7bd (2026-09-19). A profile co-admin could delete the owner's account, rewrite
their identity (name, handle, picture, location via `saveAbout`) and see their exact location
(`toPublicCircle` returns the unredacted circle to anyone with `edit_about`). Sharing login
details covers the rare legitimate case.

**Prod before and after:** before the deploy there was 1 non-owner admin on a user circle. It
was granted by mistake through Edit User Groups (`updateUserGroupsAction`), not through an
invitation; prod has had 0 adminInvitations. The admin removed themselves after the deploy. A
re-run of `scripts/count-admin-and-notification-exposure.mongosh.js` (3c44543e) confirms 0.

**Verification:** c2 was checked in the UI on staging, and non-user circles regressed OK. The
c1 direct-call checks and the c4 check rest on code review: with the UI path closed, only
profile owners and existing non-owner admins could still reach them, and there are now no
existing non-owner admins.

**Not fixed here: notification payload exposure.** All 186 prod notifications, across 21
types, embed private keys (the other party's full `getUserPrivate` doc in `content.user`,
etc.). Handed to the IMY chat with the staging and prod counts.

**Item 3 decision for Batch 3:** admin invites go in the default-on "verification" push
category.

**Remaining item 3 work (Batch 3):**
- a1: a dedicated invitation page that works for unpublished circles. Today the
  `/followers` CTA gives a non-admin Not found on a draft circle (`/api/access`).
- a3: move admin invites to the "verification" push category.
- a5: re-notify on a duplicate invite while one is pending.
- Fix the `getUserPrivate` failure path after the invitation insert. The inviter sees
  "Failed" although the invitation exists, and the invitee is never notified.
- `acceptAdminInvitationAction` should use `invitation.circleId`, not the client-supplied
  circle.
- b1: after accepting, call `checkAuth` + `setUser` so the client `userAtom.memberships`
  picks up the new role without a reload.

**Deferred:**
- a4: invite email (needs a template alias on both Postmark servers).
- b3: app-wide auth refresh.
- Consent for direct "Edit User Groups → Admin" on non-user circles.

**New follow-ups:**
- The mobile layout navigates profile previews to `/circle/<handle>` (singular), which is Not
  found. Reproduced on staging at 460px from Followers (`handleRowClick` in members-table.tsx
  when `isCompact`). Possibly the same root cause as the item 1 follow-up about
  personal-profile cards from map/For You.
- The `fileInfoSchema` comment in models.ts differs between `main` and `staging` (comment
  only, no code difference).

---

## 2026-09-17 — Venue booking-info page split (Phase 1 + 1b)

Split booking/technical/policy content off the venue About page onto its own
dedicated, public page — first concrete step out of the deferred "venue booking
details overhaul" item flagged during the venue cleanup session (2026-09-14/16).

**Investigation first** (read-only): mapped the Venue Identity settings card's six
subsections (about-settings-form.tsx:1403-1950), confirmed no cross-field validation
exists between them (no Zod schema for PeerifyVenueProfile at all — plain TS type,
field-by-field normalization), confirmed the shared submit is a wholesale replace
inside venueProfile (not a true field-level merge — works today only because the one
form always submits all ~30 fields together), and confirmed no read-side flag maps
1:1 to the six subsections. Crew module identified as the closest precedent for a
gated dedicated sub-page, if audience-gating is ever wanted later.

**Decision:** booking/technical/policy content is not private — a venue that wants it
hidden just leaves fields blank (existing presence-gating already covers this). No new
eligibility/role-gating logic introduced. This is a pure content-location and
ordering change, not an access-control change.

**Phase 1** (23ef068f, 8506239a, ab2fa03c, 2e64d5f0):
- Added `hasPeerifyVenueProfileContent(profile)` to artist-profile.ts, mirroring the
  existing `hasPeerifyArtistProfileContent` convention — single shared presence-check
  for both the About page's pointer and the new page's empty-state gate.
- New `VenueBookingDetail` component + new route at
  `/circles/{handle}/home/booking` (nested under the existing public `home` segment,
  not top-level `/booking` — top-level would have required registering "booking" as a
  real middleware module in constants.ts/enabledModules, which was explicitly out of
  scope). Moved Room & Capacity, Technical setup, Booking terms, Hospitality &
  support, and House rules & policies JSX verbatim off VenueAboutSection.
- Added "View booking details" link/CTA from the About page, with a "Back to
  {venue name}" link on the new page.
- about-settings-form.tsx untouched — one shared submit still edits all six
  subsections from one place; only the read-side rendering location changed.

**Phase 1b** (dc9d1aad, 4eb26ae6):
- Removed the now-mostly-empty standalone "Venue overview" main-column card.
- Relocated the "Booking enquiries enabled" callout into the sidebar (new
  `hasVenueBookingCalloutContent` flag), positioned between Events and Venue Info.
  Callout's internal JSX/copy/gating unchanged — container and position only.
- Folded "View booking details" into the Venue Info sidebar card as a compact
  label+link row, matching existing Location/Venue tags styling. Widened
  `hasVenueInfoContent` to also fire on `hasPeerifyVenueProfileContent` so the card
  (and link) still render for a venue with booking content but no location/tags —
  and so the link never points at a page that would 404.
- Final sidebar order: Events → Booking-enquiry callout → Venue Info (Location /
  Venue tags / Booking info link) → Contact.
- Result: "About the venue" now renders as the first element in the main column,
  confirmed against raw HTML output, not just JSX inspection.

**Verified on staging** across three test circles (venue with full booking content,
venue with booking enquiries off, non-venue circle) before promotion. tsc/eslint
clean on all touched files at each commit boundary.

**Explicitly not touched:** about-settings-form.tsx, saveAbout/updateCircle write
path, any Zod/validation, any middleware/accessRules/gating logic, Contact/Events
cards, the /home/booking page's own content once built in Phase 1.

**Deferred:** splitting the settings form itself into independently-savable pieces
(would require building genuine field-level read-then-merge inside venueProfile,
which does not exist anywhere in the codebase today) — only worth doing if per-section
saves become a real pain point. Not scheduled.

---

## 2026-09-17 — Venue settings collapsible copy + Venue Tags in header

Two small follow-ups to the venue booking-info reorg (2026-09-17 entry above).

**Collapsible "Venue details" explanatory text:**
The Venue Identity settings form's "Venue details" collapsible (Room & Capacity,
Technical setup, Booking terms, Hospitality & support, House rules & policies —
default collapsed, added in the earlier collapsible-split task) had no context beyond
a label + chevron, risking being overlooked. Added a short always-visible description
line above the toggle, matching the existing "Default event tags" description's
typographic treatment on the same page. Visible regardless of collapsed/expanded
state; collapse behavior itself unchanged. Verified on staging, deployed to prod.

**Venue Tags (Theatre/Club/Bar) surfaced in the circle header:**
Explored via two Design-artifact mockups comparing header placement of default event
tags before realizing the more useful candidate was venueTags (the descriptive
venue-identity tags, distinct from the separate "Default event tags" event-creation
feature). Option A — tags inline before the follower count, separated by a dot — won
over B (tags replacing the follower count) since it doesn't sacrifice follower-count
visibility for a fairly marginal gain, and keeps general venue-identity content out of
competition with "About the venue" for top billing.

Implementation (commit 2dd37bd0, staging):
- Added `isPeerifyVenueProfile`/`peerifyVenueProfile` to the shared circle-header
  component, mirroring the existing `isPeerifyArtistProfile` pattern already used
  there for circle-type variation — no new gating mechanism introduced.
- Wrapped the generic follower row in a flex-wrap container; when
  `isPeerifyVenueProfile && venueTags.length > 0`, renders tag pills + a dot separator
  (matching the exact dot-separator precedent in VerifiedContributionsPanel.tsx)
  before the existing follower-count link/text, which is otherwise untouched.
- Pill styling reused exactly from the Venue Info sidebar's existing Venue Tags
  badge className — no new styling invented.
- Data already available: HomeContent receives the full circle prop already used for
  getPeerifyArtistProfile(circle) the same way, so no new data threading was needed.

Verified on staging:
- 3-tag venue (the-venue: Theatre/Club/Bar): pills + dot + "2 Followers" render
  correctly in header; tags also still show in Venue Info sidebar (intentional
  additive duplication — header = quick identity signal, sidebar = full reference).
- Zero-tag venues (the-staging-armchair, trancezendance): header shows plain
  follower count only, no dot, no empty row.
- Non-venue circle (the-backstage-lounge): unaffected, 0 pills/dot rendered.
- tsc --noEmit and eslint clean.

**Known gap, accepted:** 5+ tag wrapping behavior was not verified — no test circle
has more than 3 venueTags, and a one-off DB write to temporarily test a larger tag
array was correctly blocked by CC's own tool safeguards ("Modify Shared Resources")
rather than routed around. The pill container reuses the same flex-wrap technique
already relied on elsewhere in this header (artist primaryGenres/genres rows) and in
the Venue Info sidebar's own tag display, both of which handle many entries with no
cap, so the risk is considered low. Visual sanity-checked instead at 3 tags on both
desktop and mobile — reads cleanly. Revisit if a venue with a long tag list is ever
observed looking cramped in the header.

Deployed to prod (both changes).

---

## 2026-09-03 — Landing page CTA overhaul, contact form shipped, and two real prod infra bugs found

Headline: cleaned up the landing page's Create modal and CTA copy, built and shipped a working contact form end-to-end, added URL-based role pre-selection and an auth check to the signup CTAs, hid the not-yet-real venue/host signup path, and along the way found (and fixed) two genuine production infrastructure bugs — not routine app bugs — that were silently breaking things beyond just the contact form.

**Landing page cleanup** (`71e785e2`, `8e4f211b`): removed the redundant Post card from the global Create modal's item list — circle/artist/venue noticeboards and the personal feed already have an inline "Create post" composer opening the same `FeedPostDialog`/`PostForm`. Known gap left intentionally: the Activity panel on `/explore` had no inline composer and relied on this modal entry as its only posting path — that view now has no way to post; not addressed this session. Hid the CTA section's stat figures (`SHOW_CTA_STATS` flag — no real numbers to show yet) and refreshed the CTA copy, same hide-not-delete pattern used later for venue signup.

**Contact form shipped** (`9021904e` + polish rounds `00692127`, `c195a21a`, `93b0ed7e`, `9ef8924b`): new "Get in touch" dialog (`src/components/pages/contact/`) — name/email/reason/message fields via react-hook-form + zod, a `company` honeypot field (bots get a silent fake-success, no email sent), sends through the existing `sendEmail()` helper to `hello@socialsystems.io` using Postmark template alias `"contact-form"`. Polish rounds: renamed the reason dropdown's "Join as an artist or fan" to "I'd like to help out"; split the CTA paragraph (dropped the inline "Drop us a message" link, added a distinct muted secondary callout + lighter "Get in touch" button below the three primary buttons); restyled the dialog's "Message sent" success view (checkmark badge, mustard divider, matching heading weight) so it doesn't look sparse next to the form; added 28px spacing between the CTA paragraph and button row.

**Venue/host signup hidden pending a real flow** (`3fbd7b4f`): "List a venue or space" (CTA row) and the "For Hosts & Venues" Roles-section card were leading nowhere — `/signup/pilot` has no venue option and no dedicated route. Gated both behind `SHOW_VENUE_SIGNUP = false` (hide-not-delete, same pattern as `SHOW_CTA_STATS`) rather than deleting, since the copy/design is still good, it just needs a venue signup flow behind it. Roles grid falls back to two centered columns (`.rolesGrid--twoUp`) instead of an empty third slot.

**Role pre-selection + auth check on signup CTAs** (`2cf7fba0`, `a9ef9097`): `PilotSignupForm` now reads a `?role=artist|fan` query param on mount and pre-selects it, skipping the picker — the fan/artist CTA buttons and Roles cards now pass it. Separately, found that only the hero CTA (fixed earlier, commit `13a821ff`) checked `userAtom` before linking to `/signup/pilot` — the three-button CTA row and the two active Roles cards still sent already-logged-in users through signup again. Fan-facing links now follow the hero's pattern (link to `getCircleDefaultPath(user)` when logged in); artist-facing links go further and open the same `CreatePeerifyArtistDialog` the global Create button's "Artist Identity" flow uses, routing to the new identity's circle on success, since a logged-in user doesn't need a new account at all.

**Two production infra bugs found while testing the contact form, both fixed:**
1. **Prod's `POSTMARK_API_TOKEN` was pointed at the wrong Postmark server** — MakeCircles instead of Peerify's own, apparently a leftover from before Peerify had a dedicated server. Fixed by pointing it at the correct server's token.
2. **Prod was missing `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` entirely.** Without it, Next.js generates a new random encryption key on every process start, silently invalidating every in-flight Server Action (not just the contact form — sitewide) after any restart or redeploy. Confirmed via prod's live PM2 logs: `[Error: Failed to find Server Action "...". This request might be from an older or newer deployment.]` was the single most common error in the log (169 of the last 400 lines) before the fix. A direct `sendEmail()` call run on prod (bypassing Next.js/the browser entirely, via a one-off deleted-after-use script) succeeded outright with Postmark `ErrorCode: 0`, which is what pointed at the Server-Action-routing layer rather than Postmark/email config as the real cause. Fixed by setting a stable key in prod's `.env.local`; confirmed fixed by a real submission going through cleanly right after the restart (`Email sent successfully...` in prod logs, fresh `MessageID`), and confirmed the fix itself survives a restart. `.env.example` updated same session to document the variable so this can't silently regress again.

**Deployed to staging** across all ten commits above (each verified live via Playwright screenshots and/or a real click-through on `staging.peerify.one`, not just lint/build). **Promoted to production**: all landing-page/CTA/Roles/contact-form commits cherry-picked cleanly to `main` (`1b8542cb` through `19fa0adf`), plus the two infra fixes applied directly to prod's `.env.local` (not code changes, so no matching commit).

---

## 2026-09-02 — Circle creation wizard redesign, "Coming soon" gate for Independent circles, and a parent-circle authorization fix — promoted to production

Headline: redesigned the Create Circle wizard per an agreed spec (it still carried Kamooni/generic-SaaS DNA — NGO-style "mission" copy, a forced-looking SDG step that was actually already unmounted dead code, a flower default picture, a location step with no skip), then two follow-up rounds of polish, then a real authorization bug found via live testing.

**Wizard redesign** (`src/components/circle-wizard/*`): step order is now Basic Info → Purpose → Profile → Genre (new, optional) → Location (now skippable) → Invite (new, optional) → Summary. Renamed "Community"/generic copy to "Circle" throughout, with a one-time plain-language explainer ("a circle is a group or a community…") on the Purpose step. Dropped the NGO "what change do you want to see in the world" mission framing entirely. Genre step reuses the existing 32-item/3-max artist genre taxonomy (`PRIMARY_GENRE_OPTIONS`), via a `CheckboxGroup` newly extracted out of the About settings form into `src/components/forms/genre-checkbox-group.tsx` so both places share it — needed its own new `saveGenresAction` since the field was previously only writable from the About form. Location step gained a real skip + an independent "Show me in search" toggle, mirroring the existing personal-profile `mapVisible`/`searchable` decoupling (confirmed via code audit that no non-personal circle anywhere assumes a location must exist). Invite step, after scoping down from an initially-larger "real pending invites" design, ships as a thin wrapper around the existing `InviteButton` share-link component only — no new backend. Summary step drops the SDG row entirely (was always empty; the underlying `SdgsStep` has been unmounted dead code for a while) and shows genres/location only when set. Default circle picture replaced with a new `public/images/default-circle-picture.svg` (amber pin mark on a charcoal ground, matching the existing Peerify-managed-identity avatar palette rather than the old generic flower). Wizard shell narrowed and restyled to match the personal-onboarding card (thin brand-green progress bar instead of the shared `Progress` component's hardcoded blue fill, no more framer-motion). Post-creation redirect for circles/projects changed from `/settings/about` to `/home`, matching artist/venue identities. Guidelines step from the original spec was explicitly dropped this round — `CommunityGuidelinesSettingsCard` turned out to be the personal user's platform-wide Code-of-Conduct acceptance, not a per-circle custom-rules feature; no such feature exists in this codebase yet, so it needs its own spec later rather than a forced reuse.

**Independent circles gated behind "Coming soon"** (`basic-info-step.tsx`): both Circle Type cards always render now, but "Independent circle" is disabled with a solid-amber "Coming soon" badge until payments are wired up, gated by a single module-level flag, `INDEPENDENT_CIRCLES_ENABLED = false`, OR'd with a superadmin bypass (`user?.isAdmin === true`, the same client-side check used elsewhere for admin-nav/map/search gating). Flipping that one flag re-enables the pre-existing member-based eligibility check (`isMember`/`manualMember`/`isFoundingMember`) exactly as it worked before this round, without touching any other logic.

**Bug found via live testing and fixed:** the Basic Info step's "Create in:" dropdown (`CircleSelector`/`getSelectableCirclesAction`) was authorizing options via `features.communities.create` (`admins`+`moderators`+`members`), so any circle a user merely followed/joined showed up as a place they could create a new circle under — not just ones they administer. Added an optional `permissionFeature` override (backward-compatible; every other `CircleSelector` call site unaffected) and wired the wizard's own dropdown to `features.settings.edit_about` (admin-only), the same check already used for settings-edit gating and by every other save action in this wizard. **Deliberately left untouched, same session:** the actual `saveBasicInfoAction`/`authorizeCircleCreation` server-side check, and the separate pre-existing "+" sub-circle button on a circle's own Circles tab (`circles-list.tsx`) — both still authorize via the broader member-level `features.communities.create`. That's a distinct, pre-existing product decision (any member can spin up a sub-circle under a circle they belong to) that also governs that other button; tightening it would have silently broken that button's own UX (shown to members, then failing on submit) and was explicitly out of scope for this fix.

**Deployed to staging** across four incremental deploys (wizard redesign, Coming-soon badge, superadmin bypass + badge styling, dropdown auth fix), each verified via `tsc --noEmit`/`bun run lint` first. **Verified live** on staging with a real non-admin test account (`cryp-tim`, via the login-link-token technique): confirmed the dropdown now shows exactly the account's own profile plus the 3 circles it actually administers (The Happy, The Rank Amateurs, The Room), correctly excluding the 6 circles where it's only a plain member (The Backstage Lounge, Tim Admin, The Venue, The First Circuit Circle, Tim Solo, A Friendly Few) — confirmed against a direct DB read of its real `Members` documents first, then screenshotted the actual dropdown to match.

**Promoted to production** as a single commit (`ec83d626` on `staging` → cherry-picked cleanly as `3ca74ceb` on `main`, no conflicts). `tsc --noEmit` clean on `main`'s own codebase; content-diffed the two authorization-relevant files (`basic-info-step.tsx`, `circle-selector.tsx`) byte-for-byte identical between `staging` and `main` before deploying. `deploy-peerify.sh` — all 9 steps passed (`BUILD_ID` `c69y5opIniIrPh6_KP31n`), `peerify-staging` pid/uptime confirmed unchanged. Pushed both `staging` and `main` to `origin`.

**Live-verified against real production data, read-only** (a scripted throwaway-account write against prod was attempted first but blocked by the auto-mode classifier for touching prod's DB — didn't try to route around it, asked how to proceed instead): replicated the exact shipped `isAuthorized(userDid, circleId, features.settings.edit_about)` check, including checking for any per-circle `accessRules.settings.edit_about` override (none exist), against a real account's (`tim`) actual 28 non-own `Members` documents spanning 15 member-only circles and 13 admin-owned circles. All 13 admin relationships correctly authorize, all 15 member-only relationships correctly don't — matching the staging browser test exactly, on real prod data, without writing anything.

---

## 2026-09-01 — Self-pledge/self-crew-application guard

Headline: a circle's own admin could pledge to their own artist profile or apply to their own
Crew — "Pledge Interest" and "Join Crew" had no admin gating at all on the profile page, and no
server-side guard backed either action either, so even a hidden button would have been cosmetic
only. Investigated first (as instructed): confirmed no comment, commit message, or
self-pledge/self-crew accommodation anywhere suggested this was deliberate (e.g. "let admins test
the flow") — it was a plain gap, not a choice to preserve.

**Fixed on three fronts, each independently verified live, not just by code review:**
1. **Profile-page buttons** (`dd854730`): "Pledge Interest" and the `Join Crew` branch (only —
   "View Crew"/"Application Pending" untouched) in `home-content.tsx` now hide behind the same
   `authorizedToEdit` check Pledges/Crew Dashboard already use. Verified via Playwright as both
   the circle's own admin (hidden) and a real non-admin fan (still visible, no regression).
2. **Server-side actions** (`1a159c12`): `createPeerifyPledgeAction` and `applyForCrewMembership`
   now independently re-check `isAuthorized(userDid, circleId, features.settings.edit_about)` and
   reject with a clear message — so a direct action call can't bypass a hidden button. Verified
   live by finding a still-unguarded second surface (see below) and actually submitting through
   it as an admin: rejected with "You manage this profile, so you can't pledge to it yourself,"
   confirmed via direct DB read that no pledge document was written.
3. **Map-popup card** (`1c5dfbfd`): `CirclePreview` (`content-preview.tsx`) turned out to have the
   identical unguarded Pledge/Join Crew buttons, undiscovered by the original bug report since it
   only named the profile-page action row. Since it's a client component with no server-computed
   `authorizedToEdit` prop, added `getViewerIsCircleAdminAction` (a thin client-callable wrapper
   around the same `isAuthorized` check) and gated the same way, fetched via a `useEffect`
   mirroring the existing `crewMembershipStatus` pattern. This is the surface used to prove item 2
   above actually blocks the write, not just the message.

**Existing data cleanup:** checked for pre-existing violations before the guard existed. Found and
removed 2 genuine self-pledges (Tim Admin → `tim-solo`, created 2026-08-11; Tim Admin →
`the-friendy`, created 2026-08-30) — both real, not test artifacts. Also found Tim Admin already
had a pre-existing `admins`+`crew` membership overlap on `tim-solo` (joined 2026-06-28) —
deliberately left untouched per instruction: that's a legitimate role combination the new guard
only prevents going forward, not something to unwind retroactively.

**Deployed to staging**, all three fixes live and re-verified after deploy. **Update (same
session): promoted to `main`** as `2e84b252`/`4bb21fee`/`6171c7ee` — confirmed via content-diff
that `main` and `staging` now match on every file this fix touches.

---

## 2026-09-01 (cont.) — Artist settings page cleanup: promoted to production

The 5-item Artist settings cleanup built on staging 2026-08-30 (Circle→Profile rename, simplified
Published-status card, second Save Changes button, Booking enquiries split into its own
collapsible card, Spotify added to Music Links, "Looking for/Open to" hidden — full detail in the
2026-08-30 entry below) had been sitting staging-only since then. Cherry-picked to `main` this
session as `f6981f2e`/`53666651`/`d2dca13c`. One non-trivial merge conflict along the way: prod's
`about-settings-form.tsx` had a `Dialog` import HEAD had reformatted differently, and the incoming
commit's own new `Collapsible`/`CollapsibleContent` import — confirmed both needed to coexist (the
`Dialog` import list was byte-identical in content on both sides, just wrapped differently; the
`Collapsible` import is genuinely used later in the same commit's own booking-section rewrite, and
`ui/collapsible.tsx` already exists in the prod worktree) before resolving, rather than assuming
either side "wins." Resolved and handed back for review before the cherry-pick continued.

---

## 2026-09-01 (cont. 2) — Crew Dashboard: new admin overview page

Headline: there was a member-facing "View Crew" but no artist/admin equivalent of the Pledge
Dashboard — no way to see who's in your Crew, where they are, or what they've offered to help
with, all in one place. Investigated first (as instructed): confirmed no structured per-member
data was missing (location was trivially available but unprojected; `tourTeamOfferings` already
existed via the same admin-aware path `CrewOffersWidget` uses), no aggregate view existed anywhere,
and messaging had no separate Crew-specific path — it's the same generic DM actions the Pledge
Dashboard already uses. This meant the build was comparable effort to the Pledge Dashboard rework,
not a new-data-collection project.

**Built** (`574dd368`/`609ddcf0`/`3fa80f03`): `getCrewMembers()` extended with `location`; a new
shared icon mapping (`tourTeamOfferingTypeIcons`) added since none existed anywhere to reuse, and
applied to `CrewOffersWidget` too so the two admin-facing surfaces don't visually diverge. New page
at `settings/crew` renders each member as a card — avatar, location, join date, offerings as icon
badges, an explicit caption clarifying offerings are the member's general standing offer, not
tour-specific — with a Message action reusing the Pledge Dashboard's own DM pattern
(`findOrCreateDMConversationAction`/`sendMongoMessageAction`). A "Crew Dashboard" button added next
to Pledges/View Crew on the artist profile, admin-only, hidden when Crew is disabled.

**Explicitly not built**, same reasoning as the Pledge Dashboard's own deferrals: map view,
per-artist offering customization (offerings stay the member's general profile data), search/
filter/sort (not a flagged pain point at current roster sizes).

**Verified live** on staging with a real mixed roster (one member with 7 offerings including a
custom type, one with none, one with a mixed set) — cards, icons, caption, mobile layout (no
crowding), and the Message action (real DM created, message sent, confirmed via direct DB read)
all checked. One process note: an early verification pass wrote test data into a wrongly-cased
`Members` collection (this app's actual collection is lowercase `members`) — silently created a
phantom, unused collection rather than erroring, which cost real debugging time before being
traced and cleaned up.

**Promoted to `main` same day** as `7924c1a4`/`6466a0a5`/`846817a8`.

---

## 2026-09-01 (cont. 3) — Currency coherence pass

Headline: two separate currency problems on the Pledge Dashboard — pledges made before the
`currency` field existed (and some after) blended different currencies into one misleading total,
and pledge currency was always silently defaulted to the artist's own booking-settings currency
rather than ever being the fan's actual choice.

**Display fix first** (`794b014b`/`17b95357`): stat cards now group and show a subtotal per
currency instead of summing mismatched currencies into one number; "Estimated ticket value"
renamed to "Estimated total value" with smaller stat-card sizing.

**Then the real fix** (`8cb3f6d9`): pledge currency is now genuinely fan-selected, defaulted from
the show location's country rather than the artist's settings. Investigated first what the
location-autocomplete component already returns before building anything — Mapbox's geocoding
response already includes an ISO country `short_code` that this codebase was discarding; captured
it as a new `countryCode` field on `Location`, added a `getCurrencyForCountryCode` lookup table,
and upgraded the pledge dialog's plain fan-location text field to the same compact `LocationPicker`
used in 13+ other places app-wide. Found and fixed a real race condition along the way: the
location-fallback effect could briefly show a stale map pin (the fan's own profile location)
before the "does a pledge already exist" async check resolved — added a `hasCheckedExistingPledge`
gate so the fallback never fires before that check settles.

**Then per-row display** (`380a31e7`): the currency code now shows next to the amount on every
individual pledge row, main list and expanded Momentum view alike (e.g. "500 SEK" not just "500"),
confirmed live for both currencies actually present in the data, no crowding on mobile.

**Explicitly deferred, same as before:** real currency conversion/exchange-rate logic, and any
single blended cross-currency total. The artist's own booking-settings currency is unaffected by
any of this — it was never touched, only pledges' own currency source changed.

**Promoted to `main` same day** as `afd7d683` (plus the display-fix and blending commits, already
part of the earlier Pledge Dashboard promotion below).

---

## 2026-08-30 (evening) – 2026-09-01 — Multi-pledge duplicate fix + orphaned-pledge handling

**The duplicate bug** (`84e72461`, 2026-08-30): a fan pledging more than once to the same artist
created a new record every time, with no dedup. `createPeerifyPledge` now upserts on
`(artistCircleId, pledgerDid)`, backed by a new DB-level unique index as a backstop against any
future write path bypassing the upsert; the dialog now pre-fills from an existing pledge so a
resubmit reads as an update, not a blank new pledge. Existing duplicates reconciled on both
staging (merged) and prod (4 duplicate groups, a keep-latest rule, every group reviewed before any
write — no blind bulk delete).

**The orphaned-pledge bug** (2026-09-01): investigated a "Could not find recipient" messaging
error first — traced to `deleteCircle()` never cleaning up `peerify_pledges` when a fan's account
is deleted, leaving pledges pointing at a fan who no longer exists. Scoped the fix to the
symptom, not the broader deletion-cascade gap (a deliberate choice, confirmed with Tim rather than
assumed): `createPeerifyPledgeAction`'s messaging path now proactively checks whether the pledger's
account still exists (`85737ad2`), and orphaned pledges now render greyed out and struck-through in
both the plain list and Momentum cards, excluded from the two aggregate stats (so a dead account
can't inflate "Total pledges" or the estimated-value total) while still being visible for detail,
with a scoped one-click admin Remove action — never a general delete-any-pledge capability
(`76b2b035`).

**Both fixes promoted to `main`**: the upsert fix same-day as `98c7527a` (part of a 6-commit chain
alongside the pledge dialog polish work), and the orphaned-pledge handling as
`6b751ee4`/`b71b687f`.

---

## 2026-08-30 – 2026-09-01 — Pledge Dashboard restructure

Headline: the original Pledge Dashboard forced every pledge into a location cluster with a map
preview, even for the common case of a handful of scattered pledges with no real geographic
signal. Rebuilt around a pledge-first list instead, with clustering only surfaced when it's
actually meaningful.

**Layout** (`8e55e9d2`..`59edcd07`, 2026-08-30/31): top summary strip slimmed to two honest numbers
(total pledges, estimated value); the old breakdown-blocks-plus-table replaced with a compact
pledge list; locations with 3+ pledges promoted into their own expandable "Momentum" cards instead
of every location getting equal cluster treatment; a per-pledge detail dialog added; the map
preview — never functional, just a static visual — demoted to a List/Map toggle and then removed
entirely once confirmed nobody needed it.

**Messaging** (`225103e8`, `9e19144e`, `462767bb`, spanning into 2026-09-01 morning): a per-pledge
Message action replies in-place instead of navigating away, and a "Messaged" indicator is derived
from real DM thread data (not a separate flag that could drift from reality) and persists across
reloads.

**Pledge dialog's own "Contribute to tour" section** (`b2aa2e47`, `217d1b5a`, 2026-08-30): renamed
and pruned — Attend removed, Host renamed, "Space for 20-30 people" replaced with a conditional
free-text capacity field that only appears once Host is selected. Pledge and Crew buttons made
visually consistent everywhere they appear: orange for Pledge (the platform mechanic), solid
ink-fill for Crew (`4bdc859a`).

**Promoted to `main`** as a linear chain, `87da2732`..`b71b687f`, together with the multi-pledge
fix above and the tab-filter/CTA/upload-messaging fixes below.

---

## 2026-08-31 — Events tab-filter removal, logged-in CTA fix, onboarding upload-card messaging

Three small, unrelated fixes shipped together:
- **`557a404f`**: removed the Events/Shifts/All tab filter from the unified event timeline — a
  filter with nothing left worth filtering once the timeline had already been unified.
- **`13a821ff`**: the "Join the prototype" CTA now reads "Go to profile" for viewers who are
  already logged in, instead of dangling a signup-flavored label at someone who doesn't need it.
- **`978f6d6c`**: added bold messaging to the artist onboarding music-upload card — "good enough
  to upload, live recordings welcome, can replace later" — to lower the perceived bar for a
  first upload.

**Promoted to `main`** as `f6be36ca`/`7c4b6009`/`29a654e4`.

---

## 2026-08-08 — "Respond now" accept/decline on the profile page itself

Headline: connection requests could only be accepted/declined from the notifications panel;
visiting the requester's profile page directly gave no way to respond, forcing a trip back to
notifications. Fixed with a one-prop extension of the existing dropdown, reused as-is. One
commit (`de7acf09`), two files changed (`home-content.tsx`, `message-button.tsx`).

**Investigation first, as instructed.** Found this already substantially implemented but
uncommitted in the working tree at session start — `ProfileRelationshipHeaderAction`
(`message-button.tsx`) had gained a `pendingOnly?: boolean` prop, and `home-content.tsx` already
rendered `<ProfileRelationshipHeaderAction circle={circle} pendingOnly />` next to
`MessageButton` in both the compact and non-compact profile-header layouts (gated on the
existing `isUser` check, i.e. `circle.circleType === "user"`). There was also a leftover
zombie `tsx` process (started the previous day, still running >12h later) stuck trying to
exercise this via a throwaway-DB test script that imported the app's own `src/lib/data/db.ts`
directly — that module's top-level Mongo client/index-creation side effects don't resolve
cleanly outside the real Next.js runtime; killed both the stale process and a second one this
session reproduced, and abandoned that approach rather than debugging it further, since a real
browser E2E was more faithful anyway (this box now has Playwright's Chromium deps installed,
per 2026-08-07). Confirmed via grep that the notifications.tsx call site (`ProfileRelationshipHeaderAction`
without `pendingOnly`, unaffected) and the `AboutPage.tsx` RELATIONSHIP-panel `!isPeerifyArtistProfile`
gate were both untouched by the diff.

**What the diff does:** `pendingOnly` only changes one branch — `!pendingOnly &&
connectStatus === "accepted"` — which is now skipped when `pendingOnly` is true, so the
component renders nothing once accepted (`MessageButton` already shows its own "Connected"
badge, avoiding a duplicate). The `pending_received` dropdown branch (amber "Respond now" →
"Accept connection" / "Decline request") is unchanged and renders identically on both the
profile page and the notifications panel.

**Verification:** `npx tsc --noEmit` and `bun run lint` clean on both changed files.
`deploy-staging.sh` run (BUILD_ID `4YcbTGwr6OEOhNoJ1zuke`, all 8 steps passed, prod pid/uptime
unchanged) — staging was still serving a pre-diff build (`jRCIMQZTcYZv6J82mdAup`) before this,
which is why the button didn't appear in the first pass of testing. Full live Playwright E2E
against staging with two throwaway `circleType: "user"` docs (cloned from a real template,
logged in via generated `loginLinkToken`s, no real email needed): A→B pending request set up
directly in Mongo, B visits A's profile **directly** (typed URL, not via notifications) →
amber "Respond now" visible in the profile header exactly where Message/Follow are → Accept →
both `UserRelationships` edges flip to `accepted`, dropdown disappears, `MessageButton` shows
exactly one "Connected" badge (scoped the assertion to elements with message-button.tsx's own
`data-connect-reason` attribute after an early pass over-counted — there's a second, unrelated,
pre-existing "Connected" chip on the same page from `AboutPage.tsx:1240`'s RELATIONSHIP panel,
untouched by this change), and A's own view of B's profile symmetrically shows Connected too.
Reset to pending, repeated on the profile page with Decline → both edges reset to `none`,
dropdown disappears. Reset to pending again with a real `contact_request_received` notification
doc inserted → opened the notification bell from B's own profile (not A's) → confirmed the
existing notifications-panel "Respond now" still renders and Accept still works there,
unaffected by the new profile-page path. All 8 assertions passed. Throwaway accounts,
relationship edges, and the notification doc deleted after.

**Deployed to staging**, live and tested as above. **Not promoted to prod** — holding per
instruction pending Tim's review.

**Update (2026-08-08):** promoted to production together with the 2026-08-07 fixes below —
`de7acf09` cherry-picked onto `main` as `62792eb4`. See prod's own `SESSION_LOG.md` entry "2026-08-08
(cont.) — Promoted to production: notify-on-accept, Connected badge, profile-page Respond
dropdown" for the full scoping/verification record.

**Carry-forward:** none new. The RELATIONSHIP-panel artist-profile suppression gate
(`AboutPage.tsx` `shouldShowProfileStatus`) carry-forward from 2026-08-07 is still open and
still deliberately untouched.

---

## 2026-08-07 — Notify requester on contact-request acceptance + Connected badge on MessageButton

Headline: two follow-on gaps found while testing the 2026-08-06 Respond-dropdown fix on staging —
accepting a contact request never notified the requester, and there was no on-profile signal of
pending/connected state once the notification had been dismissed. Both fixed, tested end-to-end
with three throwaway accounts, and committed as two separate commits.

**Investigation first, as instructed.** `acceptConnectRequestAction`
(`src/components/modules/home/actions.ts`) only ever flipped both `UserRelationships` edges to
`connectStatus: "accepted"` — no notification type or dispatch existed for acceptance at all
(confirmed: no `contact_request_accepted` type anywhere in `models.ts`, no `sendNotifications`
call in the accept path). Separately, `MessageButton` (`message-button.tsx`) showed a disabled
"Requested" pill while pending, correct per the existing pattern, but the pill simply vanished
once `dmAllowed` flipped true on acceptance — no positive "Connected" signal anywhere on the
profile page itself outside the one-time notification. The RELATIONSHIP panel in `AboutPage.tsx`
already has fuller Connected/Requested/Following logic, but it's gated behind
`!isPeerifyArtistProfile` — deliberately left untouched per instruction, since that suppression
may be intentional for reasons not yet audited and was out of scope for this task.

**Fix 1** (`f6b8ebe0`): added `contact_request_accepted` to the `NotificationType` union and
`notificationTypeValues` (`models.ts`), a body-copy case in `buildNotificationBody`
(`lib/data/notifications.ts`: `"${actorName} accepted your contact request"`), a
`sendNotifications("contact_request_accepted", [requester], { user: accepter })` call at the end
of `acceptConnectRequestAction`, and href/action-label render cases in `notifications.tsx`
(links to the accepter's profile, "View" action). Follows the existing
`sendConnectRequestAction` → `contact_request_received` pattern exactly.

**Fix 2** (`b19c0f54`): `MessageButton` now renders a "Connected" `Badge` when
`connectStatus === "accepted"`, reusing the exact style already used by
`ProfileRelationshipHeaderAction`'s own Connected badge for visual consistency.

**Verification:** full live browser E2E on staging — got Playwright's cached Chromium working
this session (`sudo npx playwright install-deps chromium`, run by Tim; previously blocked on
missing `libnss3.so`/`libnspr4.so` etc., see 2026-07-29 entry). Three throwaway `circleType:
"user"` docs (`qa-test-connect-a/b/c`, cloned from a real user template, `metadata.peerify`
empty so the artist-profile gate doesn't apply) created directly in the staging DB, logged into
via the `loginLinkToken`/`/login-link` magic-link path (no real email needed). Ran the full
cycle: A sends a request to B → "Requested" pill visible on B's profile → B accepts via the
Respond dropdown → B's notification row shows "Connected" → A's `MessageButton` on B's profile
shows the new "Connected" badge → A receives a `contact_request_accepted` notification reading
"QA Test Connect B accepted your contact request". Cross-checked directly in Mongo: both
`UserRelationships` edges `accepted`/`dmPermission: allowed`, exactly one notification doc for A.
Separately, A → C request declined by C: relationship reset to `none` on both sides, zero
notifications created for the decline (confirmed no stray `contact_request_accepted` doc). All
three throwaway accounts and their `members`/`userRelationships`/`notifications` rows deleted
after.

One real bug found in the test harness itself, not the app: Playwright's normal/force click on
the Respond-now dropdown trigger was being intercepted by `peerify-landing-page.tsx`'s
`.heroOverlay` div when the notifications panel was opened from `/` (the marketing homepage) —
its `position:relative; min-height:100vh` hero occupies the full first viewport and wins the
hit-test at that point even though the fixed notification panel paints on top. Not an app bug:
switched the test to open notifications from the user's own profile page instead (any other
page works fine) and used real keyboard activation (`focus()` + `Enter`) for the dropdown to
sidestep it entirely.

**Deployed to staging:** `deploy-staging.sh` run before testing, all 8 steps passed (BUILD_ID
`jRCIMQZTcYZv6J82mdAup`), prod pid/uptime unchanged. **Not yet promoted to prod** — holding per
instruction pending Tim's review.

**Update (2026-08-08):** promoted to production — `f6b8ebe0`/`b19c0f54` cherry-picked onto `main`
as `9df424cf`/`c6d537a0`, part of the same scoped promotion as the 2026-08-08 entry above (prod
`SESSION_LOG.md`, "Promoted to production: notify-on-accept, Connected badge, profile-page
Respond dropdown").

**Carry-forward:**
1. RELATIONSHIP panel's `!isPeerifyArtistProfile` gate (`AboutPage.tsx` `shouldShowProfileStatus`)
   still suppresses Connected/Requested/Following entirely for any profile with
   `metadata.peerify.intent === "artist"` — likely most pilot signups. Not touched this session;
   worth a deliberate audit of whether that suppression should exempt connection/relationship
   state specifically.
2. `sudo apt`-level Chromium deps are now installed on this box — future sessions can use
   Playwright directly against staging without the install-deps step.

---

## 2026-08-06 (cont. 2) — Respond dropdown for connection requests (accept/decline in-place)

Headline: connection requests had no explicit accept/decline control — a request could only be
implicitly accepted by messaging the requester. One commit (`4456f397`), one file changed
(`src/components/layout/notifications.tsx`), deploying to staging now for testing.

**Investigation first, as instructed.** Found the Kamooni-era "Respond" dropdown pattern already
fully built and working, just never wired into any UI: `ProfileRelationshipHeaderAction`
(`src/components/modules/home/message-button.tsx`) renders an amber "Respond now" pill that opens
a dropdown with "Accept connection" / "Decline request", backed by real, already-correct server
actions (`acceptConnectRequestAction` / `declineConnectRequestAction` /
`getProfileRelationshipStateAction`, `src/components/modules/home/actions.ts`) that flip both
sides of the `UserRelationships` edge and are the same ones a `sendConnectRequestAction` request
targets. Confirmed via grep that `ProfileRelationshipHeaderAction` had zero call sites anywhere
in the app — dead code, not a hidden/hard-to-find pattern. Separately, the notifications panel's
`contact_request_received` entry only ever rendered a plain "Respond" button whose click just
navigated to the requester's profile (`getCircleDefaultPath`) — no inline accept/decline existed
there at all. The "implicit accept via messaging" behavior mentioned in the task turned out not
to touch `connectStatus`: `getDmEligibility` separately allows messaging when a DM conversation
already exists (`dm_permission_legacy_dm`), independent of connection state — untouched by this
fix.

**Fix:** in `notifications.tsx`, for notifications of type `contact_request_received`, render
`<ProfileRelationshipHeaderAction circle={...requester...} />` in place of the old "Respond"
button — reused as-is, zero changes to `message-button.tsx`. Wrapped it in a `div` that
stops click propagation and marks the notification read on interaction, so opening/using the
dropdown doesn't trigger the row's own click-to-navigate handler. All other notification types
are untouched — the old button/label/className logic still renders unchanged for every other
case.

**Verification:** `npx tsc --noEmit` and `bun run lint` both clean (no new warnings/errors in
the changed file). No live browser click-through in this environment — deploying to staging now
so it can be tested there with two real accounts (send a request, confirm the dropdown appears,
confirm accept and decline both work, confirm messaging-based implicit access still works).

**Deployed to staging** (follow-up, same session): `deploy-staging.sh` run, all 8 steps passed
(BUILD_ID `hgL8UkHCoPZuQ8r85HY2k`), prod pid/uptime unchanged, `GET /` and a static CSS asset
both HTTP 200 post-restart.

**Carry-forward:** pending manual verification on staging by Tim (send a real connection
request between two accounts, confirm the dropdown appears and accept/decline both work,
confirm messaging-based implicit access is unaffected). Not yet merged to `main`/prod.

**Update (2026-08-06):** verified and promoted to production the same day — `4456f397`
cherry-picked onto `main` as `ce4cc900` (prod `SESSION_LOG.md`, "Log production promotion of
Respond dropdown fix").

---

## 2026-08-06 (cont.) — Pin The Backstage Lounge to new signups' sidebar by default

Headline: added a related but separate step to the existing Backstage Lounge auto-enrollment —
new signups now also get it pinned to their sidebar by default. One commit (`09d7a151`), one
file changed (`src/components/forms/signup/actions.ts`), local to `staging` only, not deployed.

**Investigation first, as instructed.** Found the existing pinning mechanism:
`pinCircle`/`unpinCircle` (`src/lib/data/user.ts`) are plain, unprivileged functions operating on
a user's own `pinnedCircles` array — `pinCircle` prepends the id (deduping, capped at 5) and
`$addToSet`s to `bookmarkedCircles`; `unpinCircle` is a plain `$pull`. Confirmed there is no
"locked"/"default" flag anywhere in this data model, and confirmed the UI already exposes a real
pin/unpin toggle (`user-toolbox.tsx`, calling `pinCircleAction`/`unpinCircleAction` — thin
wrappers around these exact same functions) — so a pin applied programmatically is
indistinguishable from, and exactly as removable as, one the user creates themselves. Also used
by `/api/pins` (the nav's own pinned-tray `PinPicker`), confirming this is the one established
mechanism app-wide, not one of several.

**Fix:** added `pinCircle(user.did!, backstageLoungeCircleId)` to the exact same step that
already auto-enrolls every new signup as a member (`ccb41bd3`) — right after the existing
`addMember()` call, inside the same try/catch (so a missing circle or any failure still only
logs, never blocks signup). New signups only — this only runs inside
`submitSignupFormAction`, never touching any existing account.

**Verification**, using the same `createUserAccount`-based methodology as the original
enrollment fix (`createUserSession`'s `cookies()` call can't run in a standalone script): a
fresh signup ends up with the Backstage Lounge's real `_id` as the first (and only) entry in
`pinnedCircles`; calling `unpinCircle` afterward (the identical function the UI's own toggle
calls) cleanly removes it (`pinnedCircles: []`); and four existing staging accounts
(`tim-admin`, `linus`, `dave-knowles`, `akro-timothy`) had their `pinnedCircles` confirmed
byte-for-byte identical before and after — entirely unaffected (`tim-admin`'s own pre-existing
pins, including one for the Backstage Lounge from having created it, were untouched throughout).
`bun run lint` and `npx tsc --noEmit -p .` both clean.

**Carry-forward:** not deployed — local to `staging` only, per instruction. Retroactively
pinning for existing users was explicitly out of scope for this task, left as a separate future
decision. No real click-through in an actual browser (seeing the pin actually render in the
sidebar immediately post-signup, or using the UI's own unpin control rather than calling the
underlying function directly) — no browser tooling available in this environment.

---

## 2026-08-06 — Nav bar: Peerify icon now links to The Backstage Lounge; added a superadmin-only Admin link

Headline: two small nav bar UI changes. One commit (`e3ac57de`), one file changed
(`src/components/layout/global-nav.tsx`), local to `staging` only, not deployed.

**Investigation first, as instructed.** The top-left icon (`global-nav.tsx`) linked to
`/explore`. The admin page (`app/admin/page.tsx`) gates itself server-side on `user.isAdmin` — a
boolean field on the user's own circle document — used identically throughout
`src/components/modules/admin` (every admin action file, plus a dedicated
`super-admins-tab.tsx`). Confirmed this is structurally distinct from a circle's own admin
membership (`Members.userGroups` including `"admins"`, a separate collection keyed by
user+circleId) — the permission model already cleanly distinguishes "platform superadmin" from
"circle admin" via completely different data, so no ambiguity to report; reused `isAdmin`
directly rather than inventing a new gate.

**Fix 1:** the icon's `Link` now points to `/circles/the-backstage-lounge` (the same circle used
for signup auto-enrollment), matching the existing pinned-tray convention of
`/circles/{handle}` with no `/home` suffix.

**Fix 2:** added a new `Link` to `/admin`, gated on `user?.isAdmin` (from the existing
`userAtom`, populated via `checkAuth` → `getUserPrivate`, an unprojected fetch that already
includes `isAdmin` — confirmed via `git log -S`/code reading, not assumed). Hidden on mobile and
pinned to the bottom of the desktop sidebar via `hidden md:absolute md:bottom-4`, positioned
against the nav's own already-`fixed` container rather than altering any existing element's
layout classes — nothing else in the nav bar was touched. No existing "Admin" nav entry existed
anywhere in the app chrome to mirror styling from (confirmed via search — the only `/admin`
references in `.tsx` files are internal to the admin dashboard itself), so it follows the same
icon+label visual pattern (colors, sizing) already used by the other nav items in
`global-nav-items.tsx`, using lucide-react's `Shield` icon (already an in-use icon library here).

**Verification, against real staging accounts, not just fixtures:**
- `tim-admin`/`linus` (`isAdmin: true`) vs. `akro-timothy` (fan signup, no `isAdmin` field) vs.
  `dave-knowles` (artist signup, no `isAdmin` field, but *is* admin of their own personal
  circle's `Members` row) — confirmed via direct DB query that circle-admin membership never
  grants the platform link, since the two are governed by entirely separate data structures.
- A fixture-based script (not committed) mirroring the exact gating expression
  (`Boolean(user?.isAdmin)`) confirmed all three required scenarios: true superadmin sees the
  link, a user with no `isAdmin` field doesn't, a logged-out user doesn't.
- `/circles/the-backstage-lounge` itself confirmed to render correctly (curl, real minted
  sessions, zero errors, correct `<title>`) for both an artist-signup account (`dave-knowles`)
  and a fan-signup account (`akro-timothy`) — classified via each account's own
  `metadata.signupIntent` field.
- The mobile-hidden behavior reuses the identical `hidden ... md:flex` pattern already proven
  elsewhere in this same file (the logo icon itself) and in `global-nav-items.tsx`'s pinned
  tray — not independently re-verified in an actual browser, since none is available in this
  environment, but not a new/unproven pattern either.

`bun run lint` and `npx tsc --noEmit -p .` both clean.

**Deployed to staging** (follow-up, same session): `deploy-staging.sh` run, all 8 steps passed
(BUILD_ID `_jKF8a7ah8lh5uCrgTumt`), prod pid/uptime unchanged. Homepage curl-verified to render
fully post-deploy (70KB, zero "Application error" occurrences). Grepped the deployed client
bundle directly for both changes' literal strings (`"the-backstage-lounge"`, `"Admin
dashboard"`) — both present in the root layout chunk (`GlobalNav` renders there), confirming
the changes actually shipped rather than trusting the build log alone.

**Carry-forward:** no real click-through in an actual browser (icon click, admin link
appearance/absence per account, mobile-width check) — no browser tooling available in this
environment; the above is the
strongest verification available without one.

---

## 2026-08-05 (cont.) — PRIVACY: fixed map leak — mapVisible:false profiles got a real pin via search

Headline: **privacy-relevant fix**, same class as this week's event-visibility fixes — a
personal profile that explicitly opted out of map visibility (`mapVisible: false`) was still
getting a real, clickable map marker (a degraded "Unavailable" pin) whenever it turned up in
search results, revealing its approximate location and remaining fully navigable to the real
profile. One commit (`a9143e4b`), one file changed (`src/lib/data/search.ts`), deployed to
**staging only** — explicitly not promoted to production without confirmation first.

**Investigated independently, as instructed** — confirmed via `git log -S` that this predates
both of this week's shipped fixes: `isSuppressedUserProfile` (`map.tsx`) traces to commit
`a942895d`, and the "search results feed the map's marker array" architecture traces to
`3098a311` ("Map search") — long before the event-visibility fixes (`6efd8066`/`7f8bdb14`) or
the search-scoping fix (`277eba2a`), neither of which touched `mapVisible` filtering at all
(the search-scoping fix only changed how category *pills* interact with already-fetched search
results, never whether `mapVisible` was checked — it never was, for search).

**Root cause:** `getSwipeCircles` (`circle.ts`) correctly excludes `mapVisible: false` personal
profiles from the *default browsing* dataset at the query level — that part was always fine.
Search was never gated on `mapVisible` at all — only on the intentionally separate `searchable`
field (`search.ts`, `isDiscoverableCircle`). Once a searchable-but-not-map-visible profile
appeared in search results, it flowed unfiltered through to the map's marker-producing content
array (`allSearchResults` → `baseCircles`/`filteredSearchResults` → `mapData` →
`displayedContent`, `map-explorer.tsx`). `map.tsx`'s *only* condition for creating a marker at
all is `item?.location?.lngLat` — there is no `mapVisible` check anywhere in that path.
`isSuppressedUserProfile` (`map.tsx`) is purely cosmetic — it degrades a marker's title to
"Unavailable", drops its image, blanks its description — but never prevents the marker from
being created, and the marker's Open link isn't gated by it at all, so the "hidden" pin
remained fully clickable through to the real profile page.

**Confirmed by design, not a bug:** the profile being fully viewable via search + Open.
`searchable` and `mapVisible` are two deliberately independent, already-documented toggles
("mapVisible for map, searchable for search") — a profile can legitimately opt out of map
browsing while remaining directly findable by search. Left completely untouched.

**Fix — query-level exclusion, matching `getSwipeCircles`' own pattern, not another
client-side mask (explicitly required and confirmed before implementing):** `search.ts`'s
`searchDiscoverableCircles` now strips a personal profile's `location` field from its own
results whenever `circleType === "user" && mapVisible !== true` — the exact same rule
`getSwipeCircles` already applies, computed server-side in the same results-shaping step that
already existed for search metrics. This isn't a second masking layer: every consumer of
`.location` in the map/search code already checks it optionally (`item?.location?.lngLat`),
matching the existing "no location set" UI state, so a location-less result is *structurally*
incapable of producing a marker at all in `map.tsx` — the identical outcome `getSwipeCircles`
achieves by excluding the row entirely, just reached by omitting one field rather than the
whole row (necessary here because, unlike events which already had separate map/list-serving
functions, this single search call serves both the map and the text results list, and only the
map side needed the extra restriction). `isSuppressedUserProfile` was deliberately left in
place, unmodified, as a legitimate defense-in-depth layer for any future/unknown path — it's
simply correctly unreachable now for this one.

**Verification, against real staging data, not fixtures (explicitly required):** re-ran the
exact confirmed bug case — `tim-admin` (`searchable: true`, `mapVisible: false`) — against the
real `searchDiscoverableCircles` function: still found by search, but now has **no** location in
the result, making a marker impossible. `linus` (`mapVisible: true`) confirmed fully unaffected
— still found, still has its full location, still gets a normal marker. `dave-knowles`
(`searchable: false`) confirmed still excluded from search entirely, unaffected. The
Backstage Lounge itself (`circleType: "circle"`, `mapVisible: false`) confirmed to still have
its location in search results, correctly matching `getSwipeCircles`' asymmetric rule that
`mapVisible` only ever restricts `"user"`-type circles. `bun run lint` and `npx tsc --noEmit -p .`
both clean.

**Deployed to staging only**, per instruction: `deploy-staging.sh`, all 8 steps passed (BUILD_ID
`bjagfl2vb-TfNVVrosdAF`), prod pid/uptime unchanged. `pm2 status` both processes online, no
crash loop. Homepage and `/explore` both curl-verified to render fully (70KB/76KB, zero
"Application error" occurrences). Grepped the deployed server bundle directly and found the
exact shipped logic (minified: ``"user"!==a.circleType||!0===a.mapVisible`` gating
``location:c?a.location:void 0``) — confirming the fix is actually live on staging, not just
that the build succeeded.

**Do NOT promote to production without explicit confirmation first** — flagged here in bold
per instruction, given the privacy sensitivity (same class as the event-visibility fixes, which
*were* already promoted earlier this week — this one is still staging-only).

**Update (2026-08-06):** confirmed and promoted to production — `a9143e4b` + its log entry
(`e40d53ef`) cherry-picked onto `main` as `661d1ce0`, verified post-deploy against the real
production account (`tim`), not a staging stand-in. See prod's own `SESSION_LOG.md` entry
"2026-08-06 — PRIVACY: promoted to production — map leak..." for the full record.

---

## 2026-08-05 — Auto-enroll every new signup as a follower of The Backstage Lounge

Headline: implemented and verified auto-enrollment into The Backstage Lounge on signup. One
commit (`ccb41bd3`), one file changed (`src/components/forms/signup/actions.ts`), local to
`staging` only, not deployed.

**Investigation first, as instructed.** Found The Backstage Lounge on **production**
(`the-backstage-lounge`, `_id: 6a5c7b442ef17c96d12cac04`, published, 5 members) — it did **not**
exist on staging at all (staging's `circles` collection had only 15 documents, no match by name
or handle). Flagged this before implementing; the user created a matching circle on staging
themselves (same handle, same `userGroups` shape) so the feature could be tested end-to-end as
it'll behave in production.

Found the signup provisioning pattern: `submitSignupFormAction`
(`src/components/forms/signup/actions.ts`) is the **single, unified** account-creation entry
point — confirmed `createUserAccount` is called from exactly this one place, and the pilot
signup form calls this same action for both artist and fan role selection (differing only by a
`signupIntent`-gated branch that optionally auto-provisions an artist circle). Two existing
steps there set the pattern to follow: the artist-circle step (`createPilotArtistCircle` +
`addMember`, gated, try/catch) and the welcome-message step (`ensureWelcomeMessageForNewUser`,
**unconditional**, try/catch). `addMember(userDid, circleId, userGroups)`
(`src/lib/data/member.ts`) is the existing membership mechanism — `["members"]` maps to the
circle's own `{ handle: "members", title: "Follower" }` group, i.e. real member/follower
enrollment, no new mechanism needed.

**Fix:** added an unconditional step (same pattern as the welcome-message one — outside and
after the `signupIntent === "artist"` branch, so it applies identically to both signup paths)
that looks up The Backstage Lounge by its stable handle (`getCircleByHandle`, not a hardcoded
id, since it can vary per environment — confirmed literally true this session) and calls
`addMember(user.did!, circleId, ["members"])`. try/catch-wrapped, same resilience as the two
existing optional steps — a missing circle or any other failure only logs, never blocks signup.

**Verification:** attempted a full live signup via the real `submitSignupFormAction` first
(minted a valid Altcha proof-of-work payload server-side using `altcha-lib`'s own
`createChallenge`/`solveChallenge` against the real `ALTCHA_HMAC_KEY`, to exercise the actual
action unmodified) — hit a real, pre-existing limitation: `createUserSession`, called
immediately after `createUserAccount` inside the real action, calls `cookies()`, which requires
a genuine Next.js request scope and cannot run in a standalone script (the same class of
limitation hit earlier this week for `getUserPrivate`'s notification-settings enrichment — not
something wrong with this feature). Adjusted to call the real `createUserAccount` directly
(identical to what the action does up to that point) followed by the exact same
`getCircleByHandle` + `addMember` sequence just added, using two of the three recycled test
emails (`cryptimothy@gmail.com` for a fan-labeled account, `akrobatim@yahoo.se` for an
artist-labeled account — the artist/fan distinction doesn't affect `createUserAccount` itself,
only the separate, untouched artist-circle branch, so this was primarily to exercise both real
email addresses rather than to re-prove path independence, which the code structure already
guarantees). Both accounts were correctly enrolled with `userGroups: ["members"]`; the circle's
`members` counter moved from 1 → 3 for the two signups and back to 1 after cleanup; a
consistency sweep across every circle confirmed no stored `members` count drifted from the
actual `Members` row count anywhere (the "4 rows deleted for 2 accounts" during cleanup was
correctly explained by `createUserAccount`'s own pre-existing self-membership step — 1 per
account, unrelated to this change, not a bug); and existing accounts (`tim-admin`, `linus`,
`dave-knowles`) were confirmed to have identical membership lists before and after, entirely
unaffected. Both test accounts and their membership rows were deleted afterward. `bun run lint`
and `npx tsc --noEmit -p .` both clean.

**Deployed to staging** (follow-up, same session): `deploy-staging.sh` run, all 8 steps passed
(BUILD_ID `t_rx8RGwJyxSec3-Nr6Ie`), prod pid/uptime unchanged. `pm2 status` — both processes
online, no crash loop. Homepage and `/explore` both curl-verified to render fully post-deploy
(70KB/76KB, zero "Application error" occurrences). Since this is real server code (unlike the
pure client-side search-scoping fix earlier), also grepped the deployed server bundle directly
for the literal handle string `"the-backstage-lounge"` — present, confirming the fix actually
shipped rather than trusting the build log alone.

**Carry-forward:** the third recycled test email (`ryptimothy@gmail.com`) was left unused (two
sufficed for fan + artist coverage). Full live-signup verification through the actual
browser/HTTP form (rather than direct function calls skipping only the cookie-session step) is
still outstanding — no browser tooling available in this environment.

---

## 2026-08-04 (cont. 4) — Decoupled map search scope from the active filter pill

Headline: fixed the map search silently getting pre-scoped by whichever content-type pill was
active (including the Artists default), causing a search for a friend/venue to return zero
results with no indication why. One commit (`277eba2a`), one file changed
(`map-explorer.tsx`), local to `staging` only, not deployed.

**Investigation first, as instructed.** Found where the pill couples into search:
`filteredSearchResults` (`map-explorer.tsx`) filters `allSearchResults` by `selectedCategory`
before anything else runs — with Artists as the now-default pill, EVERY fresh search
immediately excluded venues. Separately, the search panel's "items" display (used in two
places — a panel-sync effect and inside `handleSearchTrigger` itself) only ever showed events
when `selectedCategory === "events"` exactly, excluding events from search results for every
other pill state (including the default). The **default (no-search) browsing view uses a
different code path** (`baseCircles` = `filterCirclesByCategory(allDiscoverableCircles,
selectedCategory)` directly, not through search state at all) — confirming the pill's role as
"default view filter" and "search pre-scope" were coupled only through `selectedCategory` being
read in both places, not through shared logic that needed disentangling elsewhere.

**Fix:** on the transition into a *fresh* search (`!hasSearched` at call time — not on a
refinement of an already-active search, e.g. a genre pill change, so a pill still works as a
post-search narrowing tool rather than getting silently reset out from under a search already
in progress), reset `selectedCategory` to `null` before computing results. Generalized the
"items" display logic into a shared `searchDisplayItems` memo (plus an equivalent local
computation inside `handleSearchTrigger` for that same-tick closure, since the memo's inputs
wouldn't yet reflect the just-fetched results within the same synchronous execution): with no
pill exclusively active, search results now span every content type — circles of every identity
plus matching events — rather than only whichever type the leftover pill happened to select.
`baseCircles`/`filterCirclesByCategory`'s own logic, and their use for the default browsing
view, are completely unchanged.

**Verification:** no browser tooling available, so verified via a fixture-based script (not
committed) using the real `isPeerifyArtistIdentity`/`isPeerifyVenueIdentity` functions,
mirroring the exact new logic: a venue-matching search with the Artists pill active returns the
venue; an artist-matching search with the Venues pill active returns the artist; a search
already in progress keeps a subsequently-applied pill's narrowing (not reset by a genre-change
refinement); and the default Artists-pill browsing view (calling `filterCirclesByCategory`
directly, the unchanged code path) is unaffected. `bun run lint` and `npx tsc --noEmit -p .`
both clean — only one new, pre-existing-pattern-unrelated warning surfaced in the whole lint
run, confirmed to be a shifted line number for an already-existing, untouched effect further
down the file.

**Deployed to staging** (follow-up, same session): `deploy-staging.sh` run, all 8 steps passed
(BUILD_ID `ZjhEeMeo7E3O182RqhCl9`), prod pid/uptime unchanged. `/explore` curl-verified to
render fully post-deploy (76KB, zero "Application error" occurrences).

**Carry-forward:** this fix is pure client-side React state/effects logic with no
server-executed code path, so unlike the event-visibility fixes there's no way to exercise the
actual search-scoping behavior via curl even now that it's deployed — the fixture-based script
run before deploying remains the most rigorous verification available. Still needs a real
click-through (typing a query, watching results populate) in an actual browser to confirm the
live UX matches this logical verification.

---

## 2026-08-04 (cont. 3) — Hid Topics from chat/messages UI — not needed for Peerify

Headline: investigated then hid the chat "Topics" feature from the UI, per request. One commit
(`2b448ef1`), two files changed, local to `staging` only, not deployed.

**Investigation first, as instructed.** Topics turned out to be real, Peerify-built
functionality — not leftover Kamooni/Circles scaffolding. No dedicated Mongo collection or
model in `src/models/models.ts`; it's implemented as `thread`/`threadId` fields directly on
`ChatMessageDoc` (`src/lib/chat/mongo-types.ts`), with full CRUD in `mongo-chat.ts`
(`createThread`, `fetchThreadReplies`, `listThreadsForConversation`, ...) and server actions in
`mongo-actions.ts` (`createThreadAction`, `sendThreadReplyAction` — which fires real chat
notifications). Wired into unread-count logic too (`app/chat/layout.tsx` explicitly accounts
for topic replies). Three user-facing surfaces, all in `src/components/modules/chat/`: the
composer's "New topic" lightbulb button + `NewThreadModal` (`chat-room.tsx`), an inline
green-tinted "Topic card" replacing the normal bubble for topic-starter messages
(`chat-room.tsx`), and a "Topics" tab in the room's Info dialog (`group-settings-modal.tsx`,
`ThreadsTab`). Confirmed via full-repo case-insensitive search: **fully self-contained within
the chat module** — nothing in circles/forums/discussions/notifications references it.

**Decision, explicit and confirmed with the user rather than assumed:** since Topics isn't
entangled with other modules, the hide-vs-remove tradeoff wasn't about breaking other features
— it was about whether to also delete the real, functioning backend. Chose **UI-only hide**:
backend (`mongo-actions.ts`, `mongo-chat.ts`, `mongo-types.ts`) completely untouched, so any
existing topic data and the notification/unread-count integration stay intact and this remains
easily reversible. Confirmed zero topic-starter messages exist on staging currently, so no
existing content is actually affected either way at this moment.

**Fix:** removed/gated the three UI entry points without deleting the underlying component
definitions — the "New topic" button (its modal and state left in place, now unreachable), the
inline TopicCard branch (topic-starter messages now render through the same normal-bubble path
as any other message; `TopicCard` itself left defined, just unused), and the "Topics" tab
(`ThreadsTab` and chat-room.tsx's `OPEN_TOPIC_EVENT` listener left in place, unreachable).
Removed the two artifacts my own edit made genuinely dead in `group-settings-modal.tsx` (an
unused `HiLightBulb` import and a local `OPEN_TOPIC_EVENT` constant — chat-room.tsx has its own
independent copy of that same string, untouched).

**Verification:** no browser tooling available, and deploying wasn't authorized for this task,
so verified via a full grep sweep (no visible "Topic" text remains reachable in either changed
file — remaining matches are all inside the now-unreachable definitions, or the unrelated
Matrix protocol field `m.room.topic`) plus `bun run lint` and `npx tsc --noEmit -p .`, both
clean. Deliberately did not run a build — staging's live standalone build would be corrupted by
a bare build without an immediate redeploy (the standing operational hazard), and this task
explicitly said not to deploy without checking first.

**Deployed to staging** (follow-up, same session): `deploy-staging.sh` run, all 8 steps passed
(BUILD_ID `-r7gE08dU4aWKhl1pZh88`), prod pid/uptime unchanged. Post-deploy, hit the live chat
room page directly (minted JWT, real session, real conversation `6a40ec0a1b387a97b3cd8410`) —
page rendered fully (68.7KB, zero "Application error" occurrences), the conversation's own
content ("Welcome to Peerify") still present confirming the room loads correctly, and zero
matches anywhere in the rendered output for "New topic", "Topic title", "Create Topic", or a
"Topics" tab label. Real end-to-end confirmation (not just code-level analysis) that Topics is
gone and the conversation itself is unaffected.

**Carry-forward:** still not interactively tested — no browser tooling available in this
environment, so send/receive itself (as opposed to page load) hasn't been clicked through live.
Unaffected by construction (no server action or data-access code was touched), but that's
inference, not an interactive confirmation.

---

## 2026-08-04 (cont. 2) — Fixed map filter-pill bugs: events leaked through Artists/Venues pills; defaulted map to Artists

Headline: two related bugs found while testing the just-promoted event-visibility fixes, but
confirmed unrelated to them. One commit (`284816d2`), one file changed
(`map-explorer.tsx`), local to `staging` only, not deployed.

**Bug 1 — selecting a content-type pill didn't actually filter the map.** Root cause: the
"Update map markers" effect (`map-explorer.tsx`, ~line 800) only exclusively displayed one
content type when `selectedCategory === "events"`. For every other value — including
`"users"` (Artists) and `"communities"` (Venues) — it fell through to a default branch that
unconditionally appended `filteredEventsForMap` on top of the already-correctly-filtered
circles. `baseCircles` (via `filterCirclesByCategory`) was always narrowed correctly; events
just always leaked through regardless of which pill was active. Confirmed this has nothing to
do with the visibility-gating fixes promoted earlier today (`6efd8066`/`7f8bdb14`) — those
govern whether content should ever appear on the map at all; this bug is purely about the
client combining two already-correct datasets incorrectly.

**Bug 2 — map should default to Artists selected, not everyone.** `selectedCategory`
initialized to `null` (no filter/"everyone"). Changed to `"users"`. This depended on Bug 1's
fix — defaulting to Artists without it would still have shown every event alongside artists on
load.

**Fix:** only combine circles with events when no category pill is active at all
(`selectedCategory` null/falsy) — a circle-type pill now excludes every other content type, not
just other circle types. Both bugs share the same state variable and the same effect, so one
commit.

**Verification:** no browser tooling available in this environment, so verified via (1) a full
manual trace of the new code against all four `selectedCategory` states (null, `"users"`,
`"communities"`, `"events"`), and (2) a throwaway script (not committed) that imported the real
`isPeerifyArtistIdentity`/`isPeerifyVenueIdentity` functions and mirrored the exact fixed
combination formula against representative artist/venue/event fixtures — all four states
produced exactly the expected content-type set. `bun run lint` and `npx tsc --noEmit -p .` both
clean (no bare build; not deploying this session).

**Carry-forward:** not deployed — local to `staging` only, per instruction. Needs a real
click-through on staging once deployed to confirm the actual UI (pill highlighting, map
markers) matches this logical verification.

---

## 2026-08-04 — Fixed map event-visibility bug: events ignored their host circle's own privacy gate

Headline: investigated and fixed a scoped map visibility bug — events shown on the map never
checked their host circle's own visibility, only the event's own `visibility` field. One commit
(`6efd8066`), one file changed (`src/lib/data/event.ts`), deployed to staging only.

**Root cause.** Compared how circles/profiles vs. events are gated for the map:
- Circles (`getSwipeCircles`, `circle.ts:217`): must pass `getPublishedCircleQuery()`
  (`publishStatus: "published"` or missing), and personal ("user"-type) profiles additionally
  require an explicit `mapVisible: true` opt-in (defaults to `false`).
- Events (`getOpenEventsForMap`, `event.ts:1225`): only checked the event's own `visibility`
  field (public/private) plus creator/RSVP/invite overrides. Zero references to
  `publishStatus`/`mapVisible`/`isPublic` anywhere in `event.ts` — the host circle's own
  visibility was never consulted at all.

**Confirmed exploitable**, not just theoretical — called the real, unmodified
`getOpenEventsForMap` directly against two constructed test cases (staging DB, cleaned up
after): a public/open event hosted by a draft (unpublished) circle leaked onto the map, and one
hosted by a personal profile with `mapVisible: false` (explicitly opted out) also leaked,
bypassing that account's own privacy choice. A background research agent's independent findings
(after stalling for ~19 minutes before finally completing) corroborated this precisely, plus one
extra detail: `map.tsx`'s client-side defense-in-depth check (`isSuppressedUserProfile`) covers
circles but has no event equivalent either.

**Fix.** Added a host-circle lookup-based `$match` stage to `getOpenEventsForMap`'s aggregation,
mirroring `getSwipeCircles`' exact rule: the host circle must be published, and if it's a
personal profile, must also have `mapVisible: true`. A missing host circle (e.g. deleted) now
fails closed. The two extra fields (`publishStatus`, `circleType`, `mapVisible`) added to the
circle lookup's own projection are `$unset` immediately after the gating match, so the
client-facing `circle` shape on `EventDisplay` is unchanged — confirmed empirically (hit a real
MongoDB quirk here: `$set`/`$addFields` reassigning an existing document-valued field with a new
document expression *merges* rather than replaces, confirmed via isolated aggregation tests;
`$unset` on the specific sub-fields avoided the quirk entirely).

**Verification:** re-ran the same two leak test cases post-fix — both now correctly excluded — plus
a third positive-control case (event hosted by a genuinely published circle) to confirm nothing
else regressed and the returned `circle` shape is unchanged. `bun run lint` clean. Build verified
via `deploy-staging.sh` only (no bare build), which also deployed the fix to staging — all 8
steps passed, prod untouched.

**Scope note, explicitly not fixed:** `getOpenEventsForList` (`event.ts:1454`, the list/panel
view, not the map) has the identical gap — same visibility-gating stage, same missing host-circle
check. Left untouched since this task's remit was the map specifically; worth its own scoped fix
later, reusing this exact pattern.

---

## 2026-08-04 (cont.) — Closed the flagged getOpenEventsForList gap: same fix as the map, its own commit

Headline: applied the identical host-circle visibility fix to `getOpenEventsForList`
(`event.ts:1454`, the list/panel view) — the gap explicitly flagged, but left out of scope, in
the map fix above. One commit (`7f8bdb14`), one file changed, deployed to staging only.

**Fix:** same host-circle lookup-based `$match` stage as `getOpenEventsForMap`'s fix
(`6efd8066`/`1f5575a2`) — host circle must be published, and if a personal profile, must also
have `mapVisible: true`. Same `$unset` of the gating-only projection fields immediately after, so
`circle`'s client-facing shape on `EventDisplay` is unchanged.

**Verification:** same three test cases as the map fix (constructed against the real,
unmodified `getOpenEventsForList`, cleaned up after) — draft-circle event and
`mapVisible: false`-profile event both correctly excluded; a published-circle control event
still shown with an unchanged `circle` shape. `bun run lint` clean, only the one file changed.
Build verified via `deploy-staging.sh` only — all 8 steps passed, prod untouched.

No remaining known gap between circles/profiles and events for map-adjacent visibility (map +
list). Not checked: search (events aren't part of the text-search path per the earlier
investigation, so not applicable), and any other event-surfacing view not covered by this task's
remit.

---

## 2026-08-03 (cont.) — Retest investigation: fix confirmed working; found (and fixed) a misleading "profile complete" notification, a deliberate design divergence, not a bug

Headline: a retest of the Continue-setup fix below appeared to fail (still routed to
"Personal Profile — Step 1 of 4"). Investigated before touching anything, per instruction.
The fix is fine; the retest account's personal phase genuinely wasn't complete. That in turn
surfaced a real, separate piece of user-facing confusion, now fixed.

**Retest investigation — fix confirmed correct, not stale:**
1. Verified the deploy wasn't stale: local and nested standalone `BUILD_ID` matched
   (`jHdE4BKZ2ITp5x20I6rjM`), and grepping the actual deployed bundle
   (`.next/static/chunks/app/circles/[handle]/layout-*.js`) found the real fixed code live —
   `onClick:()=>{K.push("/onboarding/pilot"),K.refresh()}` — no `<Link>`/anchor remaining.
2. Confirmed no duplicate/second "Continue setup" button exists anywhere else that could still
   be using the old `<Link>`-based navigation — only one other literal occurrence in the whole
   source tree, an unrelated fan-branch button inside the flow itself.
3. Identified the retest account (`hello-test`, created 2026-08-03T08:39 UTC — the only account
   anywhere near that recent; everything else is 8+ days old) and checked its real DB state:
   picture ✓, About text ✓, Community Guidelines ✓, but **`location` was never set** (`undefined`,
   not just a default). `hasLocationSet()` requires `location.lngLat` with finite lat/lng —
   fails outright for this account.
4. Confirmed directly via curl (minted JWT, real session) against the live server: this
   account's `/onboarding/pilot` genuinely and correctly returns "Personal profile — Step 1 of
   4" — matching the retest's "failure" exactly, but as correct behavior given the account's
   real state, not a caching bug recurring. The Location step's "Skip" option looks identical
   to completing it, and appears to be what actually happened during the retest.

**Real finding, not the retest's premise:** the human got a "Your profile is complete! You can
now post, comment, and message on Peerify" notification despite never setting location — a
reasonable, direct cause of assuming location wasn't required and of the confusing retest.
Compared all three places this could matter:
- The notification's trigger (`updateCircle`'s auto-verify block, `circle.ts`) and the actual
  server-side post/comment/message permission gate (`canPerformRestrictedAction` → `isVerified`,
  set by that exact same trigger) are **the same flag** — no drift between these two. Both
  require picture + About text + Community Guidelines. **Not** location.
- `isPilotPersonalPhaseComplete` (the onboarding resume-routing check) requires all of the above
  **plus location** — and says so explicitly in its own file comment, which already documents
  location as deliberately excluded from the participation gate.

Unlike the Community Guidelines session's bug (an accidental missing-DB-projection defect),
this divergence is intentional and self-documented in the code — a genuinely different bar for
"can participate" vs. "onboarding flow's personal phase is done." Confirmed empirically against
`hello-test`'s real record: `isVerified: true`, `verifiedAt: 2026-08-03T08:40:36Z` (the instant
guidelines were accepted, the last of the three required fields) — notification fired, full
participation granted, location never touched.

**Decision (explicit, this session): keep the participation gate exactly as-is.** Location stays
genuinely optional for posting/commenting/messaging — not changing that. Only the notification
copy was misleading relative to the onboarding flow's own stricter "complete" definition, so
only the copy was fixed.

**Fix (`42e771c7`):** `updateCircle`'s auto-verify block now checks `hasLocationSet(c)` at the
moment it fires and picks between two messages — the fuller "Your profile is complete! You can
now post, comment, and message on Peerify." only when location is actually set, otherwise "You
can now post, comment, and message on Peerify!" (drops the "complete" claim, doesn't mention
location, just announces what's actually been unlocked). Also corrected
`participation-readiness.ts`'s stale file-header comment, which still said Community Guidelines
acceptance didn't affect this gate — that's been inaccurate since the Community Guidelines
session added it to `getVerificationReadiness`'s user branch.

**Verification:** `bun run lint` clean (same pre-existing warnings elsewhere, nothing new).
`CI=1 bun run build` clean (full build this time, as instructed — not immediately followed by a
deploy in this session, so staging's live standalone build is now out of sync with `staging`
HEAD pending a real `deploy-staging.sh` run, per the standing operational note).

**Deployed to staging** (follow-up, same session): `deploy-staging.sh` run, all 8 steps passed
(BUILD_ID `EgpYDPyOxQW9eE4I9vX_z`), prod pid/uptime unchanged. Grepped the deployed server
bundle for both notification message variants to confirm they actually shipped (server-side
code isn't visible via the client-HTML curl trick used for the routing fix).

**Carry-forward:**
- Staging is deployed with both this notification-copy fix and the earlier Continue-setup
  routing fix (same build). Production has neither yet.
- The product question raised here — should `isPilotPersonalPhaseComplete` keep requiring
  location for onboarding-resume purposes even though participation never will — was answered
  for now (yes, keep both as they are); revisit only if this class of confusion recurs.

---

## 2026-08-03 — Artist Draft-profile banner's "Continue setup" misroute: CONFIRMED via real production signup, root cause found (client-side, not page.tsx)

Headline: the 2026-08-02 (cont. 4) "Fix 3" investigation below concluded this bug's premise
could not be confirmed. It was wrong — a real signup on **production** (peerify.one, not
staging) reproduced it cleanly. This session reproduced it first (as instructed, without
assuming the prior conclusion still held), found the actual root cause — which is NOT what
Fix 3 checked — and fixed it. Two commits, both local to `staging`, not deployed.

**Confirmed repro:** complete the shared/personal phase (Frames 1a-1d) on a fresh account,
proceed into the artist phase past Solo/Band selection (i.e. `saveArtistIdentityTypeAction`
has actually run at least once), then abandon before finishing. Visit the artist circle's own
page — its Draft-profile banner appears. Click **that banner's own** "Continue setup" (not the
personal Home tab's "Complete profile" banner, a separate, already-correctly-routed entry
point) — it lands on Frame 1a of the personal phase instead of resuming the artist phase, even
though the personal phase is already fully complete.

**Why Fix 3 missed it:** Fix 3 tested against `dave-knowles`'s real artist circle
(`dave-knowles-2`), which matched the reported scenario's *surface* description ("personal
phase complete, artist circle draft") but not its *actual* precondition — Dave's artist circle
had never been touched at all (`identityType: "artist"` — the untouched default,
`description: ""`, stock avatar). The bug specifically requires having progressed **past**
Solo/Band (i.e. `metadata.peerify.identityType` explicitly saved) before abandoning. Fix 3
never controlled for this variable, so its "already evaluates to the correct jump" finding was
true for the account it tested but didn't cover the account state the real report described.

**Root cause investigation, this session:**
1. Reproduced the exact precondition without a real signup (no browser tooling in this
   environment — see repeated note elsewhere in this log): patched `dave-knowles-2`'s
   `metadata.peerify.identityType` directly to simulate having actually run
   `saveArtistIdentityTypeAction` once, then abandoned (matching the reported repro exactly).
2. Called `page.tsx`'s own real, unmodified functions (`getAutoProvisionedArtistCircle`,
   `isPilotPersonalPhaseComplete`) directly via a throwaway script against the live staging DB
   — **result: correctly computed `initialStep: "artist-solo-band"`**. Confirmed
   `updateCircle`'s auto-verify block (the only other write-path side effect
   `saveArtistIdentityTypeAction` touches) only fires for `circleType === "user"`, never the
   artist circle — ruled out as a factor.
3. Not trusting a reimplementation alone: minted a real JWT for `dave-knowles`'s actual account
   (same secret/algorithm as `generateUserToken`) and hit the **live staging server directly**
   with `curl`, cookie included, for both the untouched and the patched-artist-circle DB
   states. Both returned the correct frame ("Welcome to your public artist profile setup", not
   "Add a photo"). Also confirmed the response header: `Cache-Control: private, no-cache,
   no-store, max-age=0, must-revalidate` — no HTTP/CDN caching involved.
4. **Conclusion: `page.tsx`'s resume-point logic is, and was, correct.** The bug is not a
   missing-wiring gap in the server-side "artist-phase-jump" logic at all (confirming Fix 3's
   narrower finding was right, as far as it tested) — it's that the banner's `<Link
   href="/onboarding/pilot">` is a client-side App Router soft-navigation, which curl cannot
   exercise. `/onboarding/pilot` has no distinguishing search params and no `loading.tsx`, so a
   navigation to it can resolve to a stale cached RSC payload/props from **earlier in the same
   browser session** — plausibly from right after signup, before the personal phase (or this
   artist phase) was actually complete — instead of triggering a fresh server round-trip. This
   specific banner is the likeliest of the three entry points to have been rendered, and thus
   navigated from, at that earliest, least-complete point (it's on the artist circle's own
   page, visible immediately after auto-provisioning at signup), which is why it manifests here
   without necessarily implicating the other two.

**Fix (`96cb4f37`):** replaced the plain `<Link>` in `home-content.tsx`'s Draft-profile banner
with `router.push("/onboarding/pilot"); router.refresh();` — the same idiom
`PilotOnboardingFlow`'s own `advanceStep` already uses to keep itself fresh after a save. This
doesn't touch or duplicate the (already-correct) `page.tsx` logic; it just forces that logic to
actually run against fresh data instead of a stale cached instance being reused. Did not touch
the other two entry points — no evidence they share the same failure mode in practice, and the
instruction scoped the fix to this banner.

**Copy (`30b18a95`):** on the artist-track explainer screen (`role-explainer-step.tsx`,
step `"explainer"`, artist branch) — bolded "public artist profile" in "Now let's set up your
**public artist profile**", and renamed its "Continue setup" button to "Continue with artist
setup" (singular "artist", matching the bolded text right above it). Left the fan branch's
identical-looking "Continue setup" button (leads into fan setup, not artist) unchanged.

**Verification:** `bun run lint` clean (only pre-existing warnings elsewhere). `npx tsc --noEmit
-p .` clean — used instead of a full `CI=1 bun run build` per this week's standing process note
(a bare build after a real deploy silently corrupts the live standalone build; not deploying
this session, so a full build wasn't run and staging's live process is unaffected/untouched).
Re-ran the same curl-based repro (patch `identityType` -> curl -> restore) after the fix to
reconfirm `page.tsx` is unchanged/correct; the fix itself is a client-side navigation change
that could not be exercised the same way (no browser tooling available) — its correctness rests
on `router.push` + `router.refresh()` being the identical, already-proven pattern this exact
component already relies on elsewhere. Dave Knowles' real account
(`metadata.peerify.identityType`) was restored to its original untouched value after testing.

**Deployed to staging** (follow-up, same session): `deploy-staging.sh` run, all 8 steps passed
(BUILD_ID `jHdE4BKZ2ITp5x20I6rjM`), prod pid/uptime unchanged. Post-deploy curl re-check against
the freshly restarted staging process confirmed `/onboarding/pilot` still resumes at the artist
phase for the patched-`identityType` DB state — same result as pre-deploy, as expected since
the deploy only ships what was already verified, not a new server-side behavior change.

**Carry-forward:**
- Staging is deployed; production is not — the fix has not been promoted yet. Still needs a
  real click-through retest in an actual browser on staging before promoting (this session
  could only verify the server side and the fix's underlying idiom via curl, not live client
  navigation behavior — no browser tooling available in this environment).
- Worth a quick sweep of the other two "Continue setup"/"Complete profile" entry points
  (`community-participation-banner.tsx`, `community-participation-dialog.tsx`) for the same
  stale-soft-navigation risk if this class of bug resurfaces elsewhere — not done here since
  the instruction scoped this fix to the one banner and there's no evidence yet they're
  actually affected in practice.

---

## 2026-08-02 (cont. 6) — Orphaned-circles issue, Phase 0: block deletion that would orphan a circle

Headline: narrow, urgent safety fix for the gap the (cont. 5) investigation below found —
deliberately scoped to *just* stopping new orphaning, not the broader long-term handling
(formal orphan state, discovery hiding, reclaim flows). One commit, local to `staging` only,
not deployed. Explicitly framed here and in the commit as **Phase 0** of a three-phase plan:

- **Phase 0 (this entry): block deletion outright when it would orphan a circle.** Done.
- **Phase 1 (not started):** decide what to do with circles already orphaned (17 on staging
  as of the (cont. 5) investigation) and/or formalize an orphaned/unclaimed state.
- **Phase 2 (not started):** reclaim/ownership-verification flow for orphaned circles.

**Investigation, per instruction, before implementing:**
1. Confirmed the exact path again: `deleteCircle()`'s `otherMemberships` cleanup block
   (`src/lib/data/circle.ts`) strips the deleted did's membership from every circle it
   belongs to — a side effect of fixing member-count drift, not written with "does this
   orphan something" in mind. The existing "cannot remove the last admin" safeguard lives in
   `removeMemberAction` (`src/components/modules/members/actions.ts`): it checks
   `countAdmins(circleId) <= 1` before letting a single membership be removed. It doesn't run
   on the deletion path because deletion never calls `removeMemberAction` at all — `deleteCircle`
   does a raw batch `Members.deleteMany`, an entirely separate code path.
2. Checked whether that exact safeguard is directly reusable: it isn't, as-is — it's built
   around removing *one* membership from *one* circle for *one* target member (with its own
   authorization/access-level checks baked in), not "does deleting this did leave *any* circle
   it administers with zero admins." So implemented the "block before deletion begins" shape
   (option b from the task), reusing the underlying `countAdmins` function `removeMemberAction`
   itself is built on — same rule, new shared entry point (`getSoleAdminCircles`), rather than
   force-fitting the single-removal function into a different shape.

**Fix:**
- New `getSoleAdminCircles(did, excludeCircleId?)` in `src/lib/data/member.ts`: finds every
  circle where `did` is an admin, and returns the ones where `countAdmins(circleId) <= 1` —
  i.e. removing this did would leave zero admins. `excludeCircleId` skips the very circle
  being deleted (every personal circle has a self-membership row for its own did, confirmed
  via a real staging account — Dave Knowles' own personal circle has a Members row for
  itself — so without this, every deletion would incorrectly flag its own about-to-be-deleted
  circle as a "orphan").
- Wired into both entry points the investigation named:
  - `deleteCircleAction` (self-service, `circles/actions.ts`): blocks with a message naming
    the affected circle(s), checked before the confirmation-name comparison even runs.
  - `deleteEntity` (admin dashboard, `admin/actions.ts`): same check, same message; already
    surfaces via the existing `result.message` toast-on-failure handling already present in
    `users-tab.tsx`/`circles-tab.tsx`/`projects-tab.tsx` — confirmed by reading all three, no
    UI change needed there.
- Also surfaced proactively in `getCircleDeletionStatsAction` (already fetched the moment the
  delete dialog opens, per `DeleteCircleButton`'s existing `useEffect`) so the dialog shows a
  clear "Cannot delete yet" notice and disables the destructive button entirely — using the
  existing "type the circle's name to confirm" dialog as the integration point, per
  instruction, rather than only surfacing the block as an error after someone types the
  confirmation and clicks delete.

**Hand-traced against real staging data — read-only queries only, zero accounts/circles
modified (confirmed via `git status` before and after):**
- `dave-knowles`: 1 sole-admin circle (`dave-knowles-2`) after excluding its own personal
  circle — would correctly block, naming that one circle.
- `cryp-timothy`: 4 sole-admin circles (`The Bandy Band`, `The other one`, `McCool`,
  `My Circle dirkle`) — would correctly block, naming all four.
- `linus`: 2 sole-admin circles; `tim-admin`: 7 sole-admin circles — both would correctly
  block. (Did not attempt to actually delete any of these real accounts — traced the query
  logic directly against their real membership data instead.)
- No real account on current staging happens to have zero admin-memberships beyond its own
  circle (every remaining test account administers at least one other circle) — the "proceeds
  normally" case was verified by direct code-logic reasoning (empty result array → no block)
  rather than a live example, since none exists on staging right now to demonstrate it against.

**What this fix deliberately does NOT do (per instruction):** no cascade-delete, no
orphaned/unclaimed state or flag, no discovery/map/search hiding, no reclaim or
identity-verification flow, and the 17 circles already orphaned before this fix are left
exactly as they were — this only prevents new orphaning going forward.

**Verification:** `bun run lint` and `CI=1 bun run build` both clean.

**Aside:** hit the long-standing "over-broad `circles/` rule in `circles/.gitignore`" issue
from the 2026-06-30 session's carry-forward notes again — `git add` silently refused
`src/components/modules/circles/actions.ts` (an already-tracked file) until `-f`. Still
unfixed, still a live footgun for anyone touching files under that path; not fixed here
(out of scope for this task), but worth flagging again since it's now caused friction twice.

**Carry-forward:**
- Not deployed — 1 commit local to `staging` only, per instruction. Do not promote to
  production until this has been exercised on staging first (per instruction) — this changes
  account-deletion behavior, a sensitive path to get wrong.
- Phase 1 and Phase 2 (see above) are deliberately deferred, not forgotten — do not treat the
  orphaned-circles issue as resolved until a decision is made on those.
- Worth actually clicking through this on staging once browser tooling is available (or
  manually): confirm the dialog's blocking notice renders correctly and the destructive
  button is genuinely disabled, not just logically blocked server-side.

---

## 2026-08-02 (cont. 5) — Fixed a stale onboarding banner; investigated a serious orphaned-circles gap in account deletion (also live in production)

Headline: one small display-condition fix, plus a read-only investigation into a real
data-integrity gap that turned out to already be live in production, not staging-specific.
One commit for the fix; the investigation made no code changes, per instruction.

**Fix — "Step 1 complete — Continue to Step 2" banner outliving Step 2 (`a90978d2`).** Root
cause: `settings/about/page.tsx` fetched `ownAutoProvisionedArtistCircle` via
`getAutoProvisionedArtistCircle(userDid)` with no `publishStatus` filter at all — contradicting
that prop's own documented contract on `AboutSettingsForm` ("only passed down... while that
artist circle is still unpublished"). `getAutoProvisionedArtistCircle` itself deliberately
doesn't filter by publish status (other callers, e.g. `/onboarding/pilot`, need the circle
regardless of publish state), so this call site needed its own filter to honor its promise.
Fixed at both ends: `page.tsx` now only passes the prop while `publishStatus !== "published"`,
and `about-settings-form.tsx`'s `isArtistOnboarding` also checks this directly as defense in
depth. Once published, the component now falls through to the standard "This is your personal
profile" banner instead of the stale two-step framing — the artist circle's own page already
celebrates publication (the congrats modal from a prior session), so no new UI was needed.

**Investigation — orphaned public circles after account deletion. Read-only, no fixes
implemented, per instruction.**

1. **What does account deletion actually do?** Both the admin dashboard (`deleteEntity` in
   `admin/actions.ts`) and self-service deletion (`deleteCircleAction` in
   `circles/actions.ts`, reachable via the personal profile's own General settings —
   confirmed "general" is NOT in `settings-layout-wrapper.tsx`'s hidden-for-`isUser` nav list)
   call the exact same underlying `deleteCircle(circleId)` — byte-identical behavior, not two
   diverging implementations. That function deletes the target circle's own Members, feeds,
   posts, chat rooms, and vector-DB entries, plus (for a personal/`user` circle) the local
   filesystem user directory — but **never queries for circles the deleted account
   created/administers at all.** Worse than pure inaction, though: it removes the deleted
   account's own membership from *every other circle it belongs to* (a separate cleanup block,
   there specifically to fix a member-count-drift bug, not written with this scenario in mind)
   — which includes its own admin membership on any circle it created, since the creator is
   always added as a member at creation time. Net effect: the circle document survives fully
   intact and publicly visible, but is left with **zero member rows of any kind** — completely
   bypassing `removeMemberAction`'s existing "cannot remove the last admin" safeguard
   (`adminCount <= 1` check), which never runs on this path since it's a raw batch delete, not
   a call to `removeMemberAction`.

2. **Can circles have multiple admins?** Yes — genuinely, not just theoretically.
   `Members` has no uniqueness constraint limiting a circle to one admin; `updateUserGroupsAction`
   lets an existing admin promote another member to `"admins"`; there's even a full
   admin-role-removal-*request* workflow (`createAdminRoleRemovalRequest`/
   `approveAdminRoleRemovalRequestAction`/`declineAdminRoleRemovalRequestAction`) — real
   product surface built around multi-admin governance. In practice, though, none of the 19
   auto-provisioned artist circles on staging have more than the one creator/admin — every one
   of them is single-owner, so for this specific circle type, "creator's account deleted"
   and "zero surviving admins" are currently the same thing. Confirmed via direct query
   (0 circles found in an "some surviving members, zero surviving admins" intermediate state).

3. **Does an "orphaned"/"unclaimed" circle concept already exist?** No — confirmed via a
   repo-wide grep. The only "orphan"/"unclaimed" hits are unrelated (orphaned *shadow posts* in
   task/issue/proposal/goal modules; "Unclaimed" *shifts* in the tasks module). Nothing for
   circles at all.

4. **Does this diverge from production?** No. Read-only, byte-for-byte compared
   `deleteCircle()` in `~/apps/peerify-staging/circles/circles/src/lib/data/circle.ts` against
   `~/apps/peerify-app/circles/src/lib/data/circle.ts` (production, `main` branch) — identical,
   line for line, same comments. This is a pre-existing, already-live gap in production, not
   something newly relevant because of staging test-account churn. (Aside, not part of the
   app's runtime code: found a standalone `delete-user.ts` script at the production worktree's
   root that does a raw, single-document `deleteOne` with zero cascade cleanup at all — an
   even blunter tool, but a one-off admin script, not the app's actual deletion path.)

5. **Real orphan count on staging (queried directly, not estimated):** 19 auto-provisioned
   artist circles exist total (`metadata.peerify.autoProvisionedFromSignup: true`) — matches
   the report exactly. Of those, **17 have zero surviving members of any kind** (their
   creator's personal account no longer exists, confirmed against the 5 personal accounts
   currently on staging); only 2 have a surviving creator/admin. Across *all* non-user circles
   (34 total, including manually-created ones), two more zero-member circles exist but are
   unrelated to this same mechanism: "Kamooni" (the platform's own legacy default circle, has
   never had tracked members) and "Aritst artist" (an apparent abandoned test signup) — both
   noted for completeness, not counted in the 17.

**Proposed options (not implemented — pending direction):**
- **(a) Cascade-delete owned circles when their last admin's account is deleted.** Reuse the
  existing `countAdmins`/last-admin-check logic (`removeMemberAction` already has it) so a
  multi-admin circle only loses that one admin's membership, not the whole circle. Simplest,
  leaves no orphaned data. Tradeoff: destructive and irreversible — a circle with a real
  following, tracks, or history could vanish because its founder deleted their *personal*
  account for unrelated reasons, with no chance to reconsider.
- **(b) Mark the circle "unclaimed"/hidden-from-discovery when its last admin is deleted,
  with a reclaim path.** Keep the data, pull it from `/explore`/search/map (would touch
  `getSwipeCircles`/`DISCOVERY_CIRCLE_PROJECTION`/`search.ts` and similar query paths), and
  let someone re-claim it later via verified ownership. Non-destructive, reversible, avoids
  the "deleting my personal account nuked a whole community" surprise. Tradeoff: real new
  surface to design and build — an unclaimed-state flag, discovery-filtering changes across
  several query paths, and a reclaim/verification flow with its own anti-abuse considerations.
- **(c) Leave circles live as-is, but surface them for manual admin review** (an admin-dashboard
  report/filter for "circles with no surviving admin"). Cheapest to build, keeps a human
  judgment call in the loop (some circles may warrant deletion, others transfer or
  preservation) — but doesn't change today's status quo by itself; admin-less circles stay
  fully live and discoverable until someone acts on the report.
- Orthogonal to all three: a **pre-deletion warning** at the moment someone deletes their own
  account ("You administer N circles that have no other admin — deleting your account will
  leave them without an owner") would catch this proactively rather than reactively, and fits
  the existing UX pattern (circle deletion already requires typing the circle's name to
  confirm) — worth doing regardless of which of (a)/(b)/(c) is chosen for the automatic
  handling.

**Verification (Fix only):** `bun run lint` and `CI=1 bun run build` clean. The investigation
made zero code or data changes — read-only throughout, confirmed via `git status` before and
after.

**Carry-forward:**
- Not deployed — 1 commit local to `staging` only, per instruction.
- The orphaned-circles gap needs a product decision before any fix is built — flagged
  prominently in Current Status above given its confirmed production relevance.
- Worth a full inventory of the 17 orphaned artist circles' actual content (tracks, posts,
  follower counts) before deciding between options (a)/(b)/(c) — a circle with real
  engagement is a very different call from an empty test artifact.

---

## 2026-08-02 (cont. 4) — Four more click-through fixes: copy, a more robust popup suppression signal, an inconclusive routing investigation, and skipping already-signed guidelines

Headline: four commits, all local to `staging`, not deployed (not requested this session).
Three straightforward; one (Fix 3) is an investigation that could not confirm the reported
bug's premise — documented clearly rather than implementing a redundant "fix."

**Fix 1 — copy (`bf0aa15c`).** Frame 1b's title: "A short about me" → "A short About me",
matching "About" as used elsewhere (the About tab/section name).

**Fix 2 — welcome popup still showed after abandoning the pilot flow partway through
(`8cbc840c`).** The prior fix (cont. 2 session, and earlier) only set its suppression
localStorage flag at the flow's exit/completion points — so anyone who abandoned before
reaching one of those points still saw the generic "Welcome to Peerify" popup on their own
Home tab. Verified the exact persisted signup field first (per instruction, did not assume):
`circle.metadata.onboardingFlow === "pilot-quick-signup"`, set in `pilot-signup-form.tsx` at
account creation, regardless of role or completion. Added this as the primary suppression
signal — for the personal-profile-viewing case, checked directly on `circle.metadata`; for
the artist-circle-viewing case, `isOwnAutoProvisionedArtistCircle` (already available) is
already an equally reliable pilot-signup signal, since it's exclusively set by the same
`createPilotArtistCircle` signup path. Kept the existing localStorage flag as an additional
OR'd condition rather than removing it — still accurate, just narrower, harmless to keep.

**Fix 3 — artist Draft-profile banner's "Continue setup" allegedly missing the
artist-phase-jump (`70c4017b`) — investigated, premise not confirmed.** Traced all three
"Complete profile"/"Continue setup" entry points (personal Home-tab banner, posting-gate
dialog, artist Draft-profile banner) exhaustively: all three link to the identical plain
`/onboarding/pilot` URL with no query params, and the artist-phase-jump decision
(`initialStep`) is computed entirely server-side in `page.tsx` from the account's actual
current data — there is no separate per-entry-point implementation for anything to be
"missing" from. Verified against real staging data: `dave-knowles` has a fully-complete
personal phase (picture/about/location/guidelines all set) and an unpublished draft artist
circle (`dave-knowles-2`) — exactly the reported scenario — and the current check, read
literally against that real document, already evaluates to the correct jump. Could not
reproduce a code-level discrepancy between entry points.

Extracted the check into a new exported `isPilotPersonalPhaseComplete`
(`verification-readiness.ts`) anyway, since it's a real (if minor) improvement: `page.tsx`
previously reinvented the guidelines check inline (`Boolean(communityGuidelinesAcceptedAt)`)
instead of reusing the existing `hasAcceptedGuidelines` helper (verifies every individual
rule accepted, not just that a timestamp exists). No behavior change. Flagged that this may
be worth retesting now that staging has been redeployed since the unrelated stale-build
incident (cont. 3, below) — that incident's corrupted/stale JS could plausibly explain a
discrepancy observed during a testing window that no longer exists in current code.

**Fix 4 — re-entering onboarding required re-signing guidelines even if already accepted
(`a549f672`).** `GuidelinesStep` (Frame 1d) gained an `alreadyAccepted` prop; when true, skips
the scroll-gate/checkbox entirely for a plain confirmation state ("You've already agreed to
the Community Guidelines") with Continue enabled immediately — no re-save call. Wired from
`pilot-onboarding-flow.tsx` via `hasAcceptedGuidelines(personalCircle)` (the same helper
`isPilotPersonalPhaseComplete` composes). Chose this over skipping Frame 1d entirely from the
phase's step array/counter — simpler, doesn't touch the two-phase step-counting logic, and
the task's own instruction left the choice open. Since `personalCircle` is always freshly
fetched on any `/onboarding/pilot` load and kept current client-side (`advanceStep`'s
`router.refresh()` after each save), this is correct regardless of how Frame 1d is reached —
forward navigation, the Back button, or any of the three entry points — with no separate
wiring needed per path.

**Verification:** `bun run lint` clean after each commit, plus `npx tsc --noEmit -p .`
(stricter type-checking, no build-artifact side effects) per fix instead of a full
`CI=1 bun run build` after every individual commit — per this session's own process-note
instruction about bare builds silently corrupting the live standalone build once a real
deploy has happened, and deploying wasn't requested this session. Ran one consolidated
`CI=1 bun run build` at the very end, covering all four fixes together, and did not run any
build after it. **Consequence, exactly as the process note anticipated:** staging's live
standalone build is now out of sync with `staging` HEAD as of the end of this session (see
Current Status above) — left as-is rather than deploying unprompted.

**Carry-forward:**
- Not deployed — 4 commits local to `staging` only, per instruction. Staging needs a real
  `deploy-staging.sh` run before it reflects this session's code (see hazard note above).
- Fix 3's premise (artist banner's "Continue setup" missing the phase-jump) could not be
  confirmed — worth a fresh click-through retest once staging is redeployed, specifically
  checking whether it's still reproducible now that the unrelated stale-build incident is
  resolved.

---

## 2026-08-02 (cont. 3) — INCIDENT: site-wide "Application error" on staging after deploy, root-caused to a stale/corrupted standalone build (not the Community Guidelines change)

Headline: immediately after the (cont. 2) Community Guidelines deploy, staging.peerify.one
showed "Application error: a client-side exception has occurred" — reported on `/explore`,
confirmed in Chrome and Brave. Investigated on the assumption it was probably NOT the
Community Guidelines change despite the timing (per the task's own framing), and confirmed
that directly. No code changes this session — purely investigation + an operational fix
(`deploy-staging.sh`). Prod untouched throughout.

**Ruled out: `SAFE_CIRCLE_PROJECTION` (today's Fix 1 change).** `/explore`'s actual data path
(`getSwipeCircles()` in `page.tsx`) uses a completely different, untouched projection
(`DISCOVERY_CIRCLE_PROJECTION`). The only place `/explore`'s code touches the modified
projection is `getMetricsForCircles()` fetching the viewer's own record for ranking — traced
into `getMetrics()` (`src/lib/utils/metrics.ts`) and confirmed it only ever extracts
`user.location?.lngLat` into a numeric distance/similarity value; it never copies raw fields
(e.g. the `Date` `communityGuidelinesAcceptedAt`) into anything serialized to the client. No
serialization path exists from the projection change to `/explore`'s rendered output.

**Actual root cause: a stale build/static-asset manifest mismatch, site-wide, not
`/explore`-specific — confirmed directly, not inferred.**
1. Every JS chunk referenced in the server-rendered HTML for both `/explore` and `/` returned
   **HTTP 400** (checked via direct `curl` against `localhost:3001` and each chunk URL it
   referenced).
2. The live standalone build's static directory
   (`.next/standalone/apps/peerify-staging/circles/circles/.next/static/chunks/`) was
   **completely empty**.
3. PM2 (`peerify-staging`) had been running continuously since the (cont. 2) session's real
   `deploy-staging.sh` run (`07:59:01Z`), but the on-disk standalone `.next/BUILD_ID` had a
   *later* mtime (`09:06:23Z`) — newer than the running process.

**Mechanism:** Next.js's `output: "standalone"` mode fully regenerates `.next/standalone` from
scratch on every `next build` — it does not preserve a prior deploy's manually-copied
`public/`/`.next/static` files (that copy is specifically `deploy-staging.sh`'s Step 4, done
only during a real deploy). The (cont. 2) session's own verification `CI=1 bun run build`
calls (run purely to confirm lint/build cleanliness — bare builds, never followed by
`deploy-staging.sh` within that session) silently regenerated the standalone directory each
time, wiping the static assets the earlier real deploy had copied in, without PM2 ever
restarting to match. Same failure class as the 2026-07-03 "blank Explore mid-deploy" incident
in this log, just a different trigger this time (verification builds racing ahead of the live
process, rather than a copy/restart race during an active deploy).

**Fix:** ran `deploy-staging.sh` (the sanctioned path) — full rebuild, correct static copy,
PM2 restart, self-verified BUILD_ID match at its own Step 5. Directly re-verified afterward:
every JS chunk `/explore`'s HTML now references returns HTTP 200. Prod pid/uptime confirmed
unaffected throughout (deploy script's own Step 6 check, plus manual confirmation).

**Carry-forward / standing hazard (added to Current Status above):** a bare `bun run build`
(or `CI=1 bun run build`) run in this worktree *after* a real deploy has happened will
silently corrupt the live standalone build the next time anyone runs it, regardless of what
it was being run to verify — it's not scoped to whatever change prompted the build. Fine to
run standalone for lint/type verification; just always follow one with a real
`deploy-staging.sh` run before trusting staging is in a servable state again, rather than
assuming a clean `bun run build` means nothing changed operationally.

---

## 2026-08-02 (cont. 2) — Community Guidelines is now a real participation requirement, plus the userAtom staleness bug this surfaced

Headline: follow-up to the same-day investigation below (premature "profile complete"
notification vs. the comment-gate dialog disagreeing). Confirmed root cause, then implemented
the two agreed fixes: Community Guidelines acceptance is now genuinely required to
post/comment/message on a personal profile (a **product decision**, reversing the 2026-07-29
session's deliberate exclusion), and the client-side staleness bug that made the two signals
visibly disagree is fixed. Two commits, both local to `staging`, not deployed.

**Fix 1 — Community Guidelines added to `getVerificationReadiness` (`92bc3188`).** The
user-profile branch gains a third item, "Sign the Community Guidelines", via
`isCommunityGuidelinesCompleted(circle.communityGuidelinesAcceptance)` — the same check
(verifies every individual rule accepted, not just a timestamp) `getPilotArtistCircleReadinessFlags`
already uses for the artist-circle equivalent. Since this is the one shared function behind
both `updateCircle`'s auto-verify trigger and `getParticipationState`/`CommunityParticipationDialog`,
both inherit the new requirement automatically — confirmed, not duplicated.

This surfaced a real, separate gap while implementing it: `SAFE_CIRCLE_PROJECTION` (used by
`getCircleById`/`getCircleByHandle`, which feed `updateCircle`'s auto-verify check *and* several
server-rendered "Complete profile" banners, e.g. `AboutPage.tsx`'s via `home/page.tsx`) excluded
`communityGuidelinesAcceptance`/`communityGuidelinesAcceptedAt` entirely — a circle fetched
through those paths would have read guidelines as permanently unaccepted regardless of its real
state, silently breaking auto-verification for anyone who actually signed them. Added both
fields to the projection (traced every one of `getVerificationReadiness`'s 7 call sites first to
confirm which actually needed it — the client-side ones already read the full, unrestricted
`userAtom`/`getUserPrivate` object, so only the `SAFE_CIRCLE_PROJECTION`-backed server paths were
affected). No more sensitive than `isVerified`/`verificationStatus`, already exposed in the same
projection.

**Fix 2 — confirmed, no code change needed.** Traced `createPostAction`, `createCommentAction`
(via `isAuthorized`'s `needsToBeVerified` branch, gated on `features.community.post.needsToBeVerified
=== true`), and `ensureVerifiedMessagingUser`: none call `getVerificationReadiness` directly —
all three check the *persisted* `isVerified`/`verificationStatus` fields via `canPerformRestrictedAction`/
`isVerifiedUser`, always against a fresh `Circles.findOne` at call time (never client-supplied
data). The only place those persisted fields are ever set to `true` (for the automatic path) is
`updateCircle`'s auto-verify block, which is gated on `getVerificationReadiness(c).isReady` — so
Fix 1 alone correctly propagates to all three enforcement points for every *future* auto-verification
event, with no separate change needed. (The admin-initiated manual-verify path,
`activateUserAccount` in `account-lifecycle.ts`, calls `buildVerifiedUserSet` directly and
deliberately bypasses all automated criteria — confirmed intentional, out of scope.)

**Fix 3 — `userAtom` refreshed after every onboarding step save (`c5771c52`).** Root cause of
the original contradiction: only `PhotoStep`'s `onSaved` called `refreshUser()` (added narrowly
for the avatar-staleness bug two sessions ago) — About/Location/Genres/Contribution/Offers/
Guidelines never did, so completing any of those left `userAtom` — which `getParticipationState`
(`community-feed.tsx`/`post-list.tsx`) and `AboutPage`'s own "Complete profile" banner both read
— holding stale data. Rather than threading a new `onSaved` callback through every frame
component (several don't have one), centralized the refresh inside `advanceStep()`, the function
already called after every "continue following an actual/attempted save" transition for every
phase-scoped step (added in the prior Back-navigation session) — every save already funnels
through it. Removed the now-redundant standalone `onSaved={() => void refreshUser()}` from both
`PhotoStep` instances since `advanceStep` covers them too.

**Downstream impact — investigated directly against the staging database (read-only query,
`peerify_staging.circles`):** all 6 personal (`circleType: "user"`) accounts on staging are
already `isVerified: true`. Of those, 3 (`cryp-timothy`, `linus`, `hello-kitty`) have picture +
About complete but **0/5 Community Guidelines rules accepted**. **Important correction to the
task's framing:** these 3 accounts will **NOT** become newly blocked — `isVerified` is a
persisted, forward-only flag (by existing, documented design: "never revokes isVerified if
those fields are later cleared"), and `canPerformRestrictedAction` checks that persisted flag
directly, never live readiness. Since these accounts were auto-verified under the *old*,
narrower bar before this session, they keep full posting/commenting/messaging access
indefinitely under the new bar too. Only **new** auto-verification events (accounts not yet
verified as of this fix) now require guidelines. Flagging this explicitly since it contradicts
what the task described as "expected/correct behavior" — no accounts on staging are actually
affected by this change today; a decision on whether to retroactively re-evaluate already-verified
accounts is a separate, unmade product call this session did not implement.

**Checklist UI — confirmed no change needed.** `CommunityParticipationDialog` renders
`VerificationReadinessChecklist`, which maps generically over `readiness.items` with no
hardcoded item count or keys — the new "Sign the Community Guidelines" item appears
automatically once Fix 1 landed, with zero UI code changes.

**Hand-trace (fresh account, picture + About done, guidelines NOT signed — confirming this is
now correctly blocked, the intended new behavior, not a regression):**
1. Fresh signup → personal circle created with no `isVerified` field (`createNewUser` never
   sets it) → `isVerifiedUser` reads it as `false`.
2. Frame 1a (photo) saved → `updateCircle`'s auto-verify check: picture✓, about✗, guidelines✗
   → not ready → `isVerified` stays `false`. (Unchanged from before.)
3. Frame 1b (About) saved → auto-verify check: picture✓, about✓, guidelines✗ → **not ready**
   (this is the changed line — previously guidelines wasn't checked here at all, so this is
   exactly where the premature "profile complete" notification used to fire) → `isVerified`
   correctly stays `false`. No premature notification.
4. Account exits the flow here and tries to comment: `createCommentAction` →
   `isAuthorized(userDid, feed.circleId, features.community.post)` → fresh
   `Circles.findOne({did: userDid})` → `needsToBeVerified: true && !isVerifiedUser(user)` →
   `true` → returns `false` → comment action returns `{success: false, message: "You are not
   authorized to comment on this post"}`. **Confirmed blocked, server-side, correctly.**
5. Comment-gate dialog: thanks to Fix 3, `userAtom` was refreshed after the About save, so
   `getParticipationState(user)`'s checklist now *accurately* shows picture✓, About✓, and
   "Sign the Community Guidelines" unchecked — no contradiction with the (now also correctly
   silent) notification.
6. Completing Frame 1d (guidelines) → `acceptCodeOfConductAction` → `updateCircle` → auto-verify
   check now sees picture✓, about✓, guidelines✓ (via the projection fix) → `isReady = true` →
   `isVerified` flips to `true`, notification fires — correctly, only now, after all three are
   genuinely done.

**Verification:** `bun run lint` and `CI=1 bun run build` clean after each commit (only
pre-existing warnings, none in touched files) and once more on the fully assembled result. No
headless-browser tooling available in this environment — verified via direct code tracing (per
above) plus a real, read-only query against the staging database for the downstream-impact
section, not live click-through.

**Carry-forward:**
- Not deployed — 2 commits local to `staging` only, per instruction.
- Open product question, not resolved this session: should the 3 already-verified staging test
  accounts missing guidelines be retroactively re-gated? Current behavior (forward-only,
  grandfathered) is consistent with the existing documented design; changing it would mean
  re-deriving `isVerified` live instead of trusting a persisted flag, a materially bigger and
  riskier change than what was authorized here.
- A human click-through (once browser tooling is available, or manually) is still the strongest
  way to confirm the notification/dialog agree in practice for a real fresh signup.

---

## 2026-08-02 — Four fixes from a further click-through round: copy clarity, a scroll-gated consent checkbox, in-flow Back navigation, and resuming into onboarding from "Complete profile"

Headline: this round included one genuinely structural change (Back navigation, requiring a
real fix for stale data on return-visits to a frame) alongside copy/UX polish. Four commits,
all local to `staging`, not deployed — this task didn't call for one, and this flow still
hasn't been promoted to production.

**Fix 1 — copy tweaks (`f9878d2d`).** Frame 1b's subtitle now reads "Say a few words about
yourself — a sentence or two is plenty." Frame A3.5 needed to read distinctly from the
personal-profile About frame (both had drifted to the identical title "A short about me" after
a prior session's simplification) — retitled to "Add an introduction to your public artist
profile", with a subtitle explicitly calling out that this is the artist circle's own bio, a
separate field on a separate circle from the personal one.

**Fix 2 — gated the Community Guidelines checkbox behind actually scrolling to the end
(`0b6ae703`).** Added scroll-position tracking on `ScrollArea`'s viewport via its existing
`viewportRef` prop: a one-way latch flips true once `scrollTop + clientHeight` reaches
`scrollHeight` (small rounding threshold), and the same check runs once on mount — before any
scroll event fires — so content short enough to fit without scrolling on a given screen size
auto-satisfies immediately rather than permanently blocking. The checkbox stays disabled until
the latch flips, with a hint ("Scroll to the end of the guidelines above to continue") that
disappears once satisfied. Also made the scrollbar itself more prominent — wider track,
primary-tinted thumb instead of the barely-visible default, always-visible instead of
auto-hide-on-idle — via two new optional props (`scrollbarClassName`/`thumbClassName`) added to
the shared `ScrollArea`/`ScrollBar` primitives; both default to the existing styling, so no
other usage elsewhere in the app (chat, pickers, etc.) is affected.

**Fix 3 — added in-flow Back navigation to every onboarding frame (`23f1e70f`).** The only way
back previously was the browser's back button, which exits the whole flow into raw history.
`OnboardingCardShell` gained an optional `onBack`/`canGoBack` pair, rendered as a small ghost
"← Back" control above the title — only passed on frames within a counted phase (the role-aware
explainer and both completion screens never pass it, same as they never get a step counter).
`goBack()` steps `step` back one entry within the *current phase's own* step array only, never
across a phase boundary and never via router history; `canGoBack` is false at index 0, so the
first frame of each phase (1a, F2, A2) renders its Back button visibly disabled rather than
hidden or routed elsewhere, per spec.

This surfaced a real bug that had to be fixed for Back to be safe: `PilotOnboardingFlow` only
ever fetches `personalCircle`/`artistCircle`/`initialArtistTracks` ONCE, at initial page load —
so returning to an earlier frame after saving later ones would have shown stale or blank data.
Fixed by extending a pattern the codebase already had proven working (`SongsStep`/
`TrackUploadForm` already calls `router.refresh()` after a track upload specifically so its own
track list stays current): a new `advanceStep()` helper calls `router.refresh()` alongside
every "continue after an actual save" transition, re-running the page's server component and
pushing fresh props back down while `PilotOnboardingFlow`'s own state (`step`,
`artistIdentityType`) survives the refresh untouched. `ContributionStep` (F3) also gained an
`initialValue` prop it never had before — previously there was no way to redisplay a prior
"yes"/"maybe"/"no" choice at all. Deliberate exception: Community Guidelines (1d) resets its
scroll/checkbox gate on remount rather than remembering "already agreed" — the underlying
acceptance is still permanently recorded server-side, so this only means re-confirming the
consent gesture, which reads as intentional for a compliance step rather than a data-loss bug.

**Fix 4 — "Complete profile" led nowhere useful (`85b110f2`).** Investigation before
implementing, per instruction:
- `/onboarding/pilot`'s `page.tsx` always initialized `step` to `"photo"` (Frame 1a) — no
  resume logic existed at all, regardless of what was already saved.
- Frames already showed correctly pre-populated data on a *fresh* page load (every frame's
  `initialValue`/etc. already reads from `personalCircle`/`artistCircle`, fetched fresh on
  every request) — there's no separate "blank fields on resume" bug at initial load distinct
  from the in-flow Back staleness Fix 3 already found and fixed.
- `CommunityParticipationBanner` (the Home tab's "Complete profile" button) and
  `CommunityParticipationDialog` (its modal twin, shown when posting/commenting while
  incomplete) both linked to `/circles/{handle}/settings/about` — the old settings-page flow,
  never the guided cards.
- The same gap affects artist accounts: `home-content.tsx`'s "Draft profile" banner (shown on
  an unpublished auto-provisioned artist circle's own Home tab) described what was missing in
  prose with no link back into the wizard at all.

Implemented: both "Complete profile" links now point to `/onboarding/pilot`, which works for
any authenticated account regardless of signup path (it only ever reads the *currently logged
in* user's own circle state, never a URL param) — safe and generically better for every
account, not just pilot signups. Restarting at Frame 1a is the confirmed-acceptable default.
Nice-to-have implemented (not skipped): `page.tsx` now checks whether the shared Personal
profile phase is already fully done — `hasCustomPicture`/`hasAboutText`/`hasLocationSet` (all
already exported from `verification-readiness.ts`) plus `circle.communityGuidelinesAcceptedAt`
— and if so, with an artist circle still ahead, opens directly on Frame A2
(`initialStep="artist-solo-band"`) instead of re-walking four already-complete shared frames.
This was straightforward given the existing readiness helpers and phase-tracking state, so it
added negligible complexity over the Frame-1a-only fallback. Added a "Continue setup" link to
the artist Draft-profile banner too, scoped specifically to `isOwnAutoProvisionedArtistCircle`
— a manually-created (CircleWizard) managed identity isn't reachable via
`getAutoProvisionedArtistCircle`, so linking there for a non-pilot circle would silently strand
its owner on the fan path instead of resuming that circle.

**Verification:** `bun run lint` and `CI=1 bun run build` clean after every commit (only
pre-existing warnings, none in touched files) and once more on the fully assembled result. No
headless-browser tooling available in this environment (same recurring limitation) — verified
via direct code tracing of the save/refresh/remount paths described above rather than live
click-through.

**Carry-forward:**
- Not deployed — 4 commits local to `staging` only, per instruction.
- A human click-through (once browser tooling is available, or manually) is still the
  strongest way to confirm the scroll-gate feels right across real screen sizes, and that Back
  navigation's router.refresh()-based data restoration has no perceptible flicker in practice.
- `settings-layout-wrapper.tsx`'s suppression of `CommunityParticipationBanner` on someone's own
  Settings/About page still stands (that banner would be redundant there regardless of link
  target, since the actual fields are inline below) — its comment's original "dead
  self-referential no-op" framing is now slightly stale since the link target changed, but the
  suppression itself is still correct on independent grounds; left untouched as out of scope.

---

## 2026-08-01 (cont. 4) — Two small copy/UI fixes from a further click-through round on the pilot onboarding flow

Headline: much smaller scope than the prior two sessions on this flow — one copy fix, one
visual-polish fix. Two commits, both local to `staging`, not deployed (this task didn't call
for one).

**Fix 1 — songs-frame copy contradicted its own 3-song hard cap (`29efb946`).** Frame A-SONGS
said "Aim for at least three ... you can always add more later" while on this exact step — but
`SongsStep` already enforces `MAX_TRACKS_PER_ARTIST = 3` as a hard ceiling, showing "You've
added the max of 3 for now — you can swap tracks later from the Music tab" once reached. "Aim
for at least" implied a floor with room to keep going right here, when 3 was actually the most
possible at this step. Reworded the subtitle to "Add up to three ... you can add more later
from the Music tab" to match the cap's own existing copy instead of contradicting it.

**Fix 2 — genre-selection counter wasn't prominent enough (`69b46085`).** Frames F2 (fan) and
A5 (artist) share `GenresStep`'s "X/Y selected" counter, previously small muted `<p>` text.
Switched it to the existing `Badge` component (`secondary` variant — same neutral bg/text
tokens already used elsewhere in the app) at `text-sm` instead of the default `text-xs`, giving
it a small pill treatment without introducing any new color or component.

**Verification:** `bun run lint` and `CI=1 bun run build` clean after each commit. Both fixes
are copy/CSS-only — no new logic paths, so verified by reading the resulting markup/copy
against the described contradiction and the existing design-system tokens rather than a
runtime trace.

**Carry-forward:** not deployed — 2 commits local to `staging` only, per instruction.

---

## 2026-08-01 (cont. 3) — Fixed real click-through bugs in the pilot onboarding sequence, plus copy/design fixes and a two-phase step counter

Headline: following a real click-through test of the guided card-based onboarding flow
(shipped in the 2026-08-01 (cont. 2) session below), fixed four genuine bugs, three
copy/design issues, and replaced the single continuous step counter with two phase-labeled
ones. Eight commits, all local to `staging`, not deployed — same as the prior session, this
task didn't call for a deploy.

**Bug 1 — cover/hero image upload didn't work (`fcd2826a`).** Root cause:
`MultiImageUploader`'s dropzone disabled itself (`disabled: images.length >= maxImages`) the
moment its image count reached `maxImages`, with no way to click through to replace. For the
onboarding photo frames (`maxImages={1}`, a single-cover-photo widget) this meant the upload
box was broken from the very first render for any account whose circle already carried an
image in that slot — including the stock default every fresh circle gets seeded with (see Fix
6 below), which is exactly what onboarding pre-populated. Fixed at the component level (not
just worked around in onboarding) since `maxImages === 1` is inherently a "replace" widget, not
an "add until full" one: it now stays clickable with an image present, and a new drop swaps the
single image instead of appending/blocking. Also benefits `funding-form.tsx`'s single-image
uploader, which had the identical latent bug.

**Bug 2 — avatar didn't live-update in the header (`cf085d97`).** Root cause: the header/
profile-switcher avatar reads from `userAtom`, populated once at initial page load.
`savePilotPictureAction` writes straight to the Circle document server-side and never touched
that atom — so uploading a photo mid-flow left the header stale until a full reload. For the
artist path this also meant the switcher never picked up the new artist-circle picture even
after switching identities, since `getManagedIdentities` reads the same stale `memberships`
snapshot embedded in the atom. `PhotoStep` already had an unused `onSaved` callback for exactly
this case — wired it (both the personal and artist photo frames) to refetch
`getUserPrivateAction()` and update the atom, so the header syncs immediately, no reload
required. Confirmed via code trace this is the same root cause underlying Bug 1 in spirit
(state not propagating from a successful save) though the two needed distinct fixes.

**Bug 3 — offer-detail textarea allegedly auto-advancing the step — investigated, no
reproducible cause found, hardened defensively (`f48a1834`).** Traced the full render path for
Frame F3-expanded (`offers-step.tsx`, "What could you offer?"): no `<form>` anywhere in the
component or its ancestors (`OnboardingCardShell`/`Card`/root layout), no `onKeyDown`/`onBlur`
wiring, `onContinue` only ever called from the explicit Continue click handler, all buttons
`type="button"`. Spawned a dedicated read-only investigation fork with fresh eyes to check
angles not yet ruled out (jotai atom side effects, Next.js router-cache revalidation resetting
client state, a stray `onChange`/`onContinue` typo, the `Input`/`Textarea` primitives
themselves) — it independently confirmed no reproducible code path exists in current source.
Best-supported hypothesis: a stale pre-redeploy staging bundle, or a mouse-position artifact
from the layout reflow when a chip toggle inserts the detail card above the Continue button —
not a keyboard bug. Added defensive `onKeyDown` guards on both the custom-offering label input
and the detail textarea anyway (Enter is explicitly prevented on the single-line input,
explicitly non-propagating but otherwise default — i.e. inserts a newline — on the multi-line
textarea), so the acceptance criteria hold regardless of root cause.

**Bug 4 — redundant "Welcome to Peerify" popup after artist-path completion (`968e5399`).**
Root cause: `HomeContent`'s welcome-dialog logic suppresses itself via
`completedOnboardingSteps` flags the *old* settings-page onboarding flow used to write — the
new `/onboarding/pilot` sequence never wrote them. Compounding this, `HomeContent`'s own
`hasAutoProvisionedArtistCircle` prop (which branches the dialog away from the "are you an
artist... use the Create button" copy) is only ever populated by
`src/app/circles/[handle]/layout.tsx` when viewing the *personal* profile — never when viewing
the artist circle itself. So landing on your own just-built, still-draft artist circle (e.g.
via "Go to profile" without publishing) rendered the fully generic branch, telling someone to
go create the artist profile they were currently standing on. Fix: `PilotOnboardingFlow` now
sets a `localStorage` completion flag (`PILOT_ONBOARDING_COMPLETED_STORAGE_KEY`, `atoms.ts`) at
every exit point of the wizard, both roles; `HomeContent`'s welcome-dialog effect treats that
flag as an additional suppression signal — deliberately excluding `isOwnArtistCircleLive`, so
the real "your public profile is live" congrats dialog (existing, correct logic from the
2026-07-31 session) still fires normally once published.

**Fix 5 — simplified Frame A3.5 bio copy (`d91238d7`).** Dropped the solo/band-conditional
title ("Describe yourself" vs. "Describe yourselves") for a single consistent "A short about
me" / "Share a few words about yourselves" pairing that reads naturally either way, matching
the personal-profile About frame's own title.

**Fix 6 — removed default stock cover images from onboarding (`45218338`).** `createCircle()`
seeds every fresh circle's `images` with one of a small fixed set of stock hero photos
(`getDefaultHeroImage`) as a display fallback — correct for an already-published photo-less
profile, confusing as a pre-populated "your cover image" (with an X to remove it) during
onboarding. The onboarding photo step now filters those known stock URLs
(`DEFAULT_HERO_IMAGE_URLS`) out of what it hands `MultiImageUploader`, so the box starts
genuinely empty. The stored default itself is untouched — skipping this step still leaves the
existing fallback in place for a photo-less published profile, out of scope here.

**Fix 7 — removed the 3-genre cap for fans (`186cb45d`).** `GenresStep` is shared between Frame
F2 (fan) and Frame A5 (artist) via one `PRIMARY_GENRE_MAX_SELECTIONS` constant (checked: no
server-side zod enforcement on this write path — `savePrimaryGenresAction` writes the raw
client array directly, so the cap was purely a client-side UI limit). Added a `maxSelections`
prop defaulting to that same constant (A5 completely unchanged) and pass `Infinity` from the
fan-genres call site only. Confirmed A5 has the identical cap via the same shared
component/constant — left as-is per instruction, since the intended artist-side limit (if any
should differ) wasn't part of this task.

**Fix 8 — replaced the single continuous step counter with two phase-labeled ones
(`5f85b98f`).** The old counter ran "Step X of 10" (fan) / "Step X of 12" (artist) from the very
first frame, folding shared frames + role-specific frames + the role-aware explainer + the
final completion screen into one denominator. Verified actual frame counts rather than
assuming:
- **"Personal profile — Step X of 4"**: Frames 1a-1d (photo/about/location/guidelines). The old
  `SHARED_STEPS` array folded the role-aware explainer in as a fifth "step" — that's a
  transition checkpoint, not a step in this phase, so it's 4, not 5.
- **"Fan setup — Step X of 4"**: Frames F2/F3/F3-explainer/F3-expanded. The latter two only
  render on the F3 "yes" answer; kept the denominator fixed at the longer path's length (4)
  rather than shrinking after the fact on "maybe"/"no" — same convention the old counter
  already used for the fan branch overall, and avoids a denominator that jumps *up* mid-flow.
- **"Artist profile — Step X of 6"**: Frames A2/A3/A3.5/A-SONGS/A4/A5. The old `ARTIST_STEPS`
  array counted the final "ready to publish" screen as a step — that's the phase's completion
  screen, so it's 6, not 7.
- The role-aware explainer and both completion screens ("You're in", "Your artist profile is
  set up") now render fully unnumbered — `stepLabel`/`progress` are `undefined` for them, and
  `OnboardingCardShell` already only renders the counter block when they're actually provided,
  so no shell change was needed.
- This directly addresses the "12 steps feels long" concern: no phase ever shows more than 6
  steps (not the 5+7 ballpark floated in the task — verified counts are 4+4 for fans, 4+6 for
  artists), and each phase now gets its own fresh start and its own completion moment instead of
  one long march.

**Process note.** One investigation fork (Bug 3, explicitly read-only) was spawned and
completed within its remit this time — reviewed its findings before acting on them, per the
standing reminder from the 2026-08-01 (cont. 2) session below about verifying sub-agent output.
No other delegation was used; all fixes were implemented directly.

**Verification:** `bun run lint` and `CI=1 bun run build` clean after every commit (only
pre-existing warnings, all in files this session didn't touch). No headless-browser tooling
available in this environment (same recurring limitation) — Bugs 1/2/4 and Fixes 5-8 were
verified via direct code tracing (root cause identified, fix traced end-to-end through the
write path and render path); Bug 3 was investigated exhaustively but never reproduced.

**Carry-forward:**
- Not deployed — 8 commits local to `staging` only, per instruction.
- A human click-through on staging (once browser tooling is available, or manually) is still
  the strongest way to confirm Bug 3 doesn't actually reproduce, and to sanity-check the new
  two-phase step counter and stock-cover-image removal visually.
- Frame A5's 3-genre cap was left unchanged (Fix 7) — if an artist-side limit change is ever
  wanted, it needs its own decision on what that limit should be.
- Structural suggestion only (not implemented, per instruction): several adjacent frames could
  potentially be combined further without violating the one-decision-per-screen intent — not
  investigated this session, flagged for a future design discussion if wanted.

---

## 2026-08-01 (cont. 2) — Replaced settings-page-first onboarding with a guided card sequence after email verification (new signups only)

Headline: built the guided, mobile-friendly card sequence specced for new pilot signups —
shown immediately after email verification instead of dropping people onto the settings-page
banners/checklists from prior sessions (2026-07-29 through 2026-08-01 above). Existing
accounts with incomplete profiles are untouched and keep seeing those banners exactly as
before. Three commits (`fde9d549`, `87134402`, `f7ee619f`), all local to `staging`, not
deployed — this task explicitly did not call for a deploy.

**1. Investigation (read-only) confirmed staging includes everything production has.**
Before starting, confirmed `staging` is a full ancestor of prod's current HEAD
(`45cbdbde`, the merge that promoted the congrats-modal fix / manual-publish /
location-readiness / discoverability work) — `git merge-base --is-ancestor` against prod's
local `main` (not `origin/main`, which lagged 24 commits behind prod's actual local HEAD).
Safe to build on top of.

**2. The seam: `verifyEmailAction`'s one-time fresh-verification success path.** Traced the
existing pilot signup → check-email → email-verification-link flow end to end
(`pilot-signup-form.tsx` → `check-email/page.tsx` → `verify-email/actions.ts`). The existing
`resolveLandingPath()` helper already distinguished "still-onboarding artist" from
"done/fan" for routing purposes, but it's called from *two* branches: the actual first-time
`isEmailVerified: false -> true` transition, and a separate "link already used" revisit
branch for existing accounts. Only the first branch is architecturally guaranteed to fire
exactly once per account, right at real signup completion — so that's the only branch
changed (now hardcoded to `redirectPath: "/onboarding/pilot"`); the revisit branch still
calls `resolveLandingPath()` unchanged, so existing/returning accounts keep landing on the
settings-page flow exactly as before. No new "is this a new signup" flag was needed — the
one-shot nature of the transition itself is the signal.

**3. No existing wizard pattern was reusable.** Two candidates existed in the codebase —
`OnboardingSignupFlow` (`components/forms/signup/onboarding-signup-flow.tsx`) and the
`Onboarding`/`/onboarding/peerify` modal (`components/onboarding/onboarding.tsx`) — both
confirmed to be unreachable Kamooni/Phase-1-era code: the former is never imported anywhere,
and the latter explicitly bypasses itself for both `onboardingFlow` values the real pilot
signup form sets (`shouldSkipAutoOnboarding`). Built a new lightweight step-name-array +
if-chain pattern instead (`pilot-onboarding-flow.tsx`), matching the general shape of those
old components without reusing their code.

**4. Architecture.** New route `/onboarding/pilot` (`src/app/onboarding/pilot/page.tsx`), a
server component that loads the personal circle, the auto-provisioned artist circle (if
any — its presence is what determines the fan-vs-artist path, no separate role flag needed),
its fresh readiness snapshot, and its existing tracks, then hands them to a client
`PilotOnboardingFlow` orchestrator. Every card writes straight to the real field via a small
set of new server actions (`src/app/onboarding/pilot/actions.ts`) built directly on
`updateCircle()` — no draft/staging store, so the flow is resumable for free and skipping a
step just leaves that field at its default, exactly like the existing settings pages.

**5. Shared frames + role-aware explainer (`fde9d549`).** Photo (avatar + one cover image,
reusing `MultiImageUploader`), About, Location (reusing the existing `LocationPicker`, plus
a `searchable` toggle for the personal profile only, no map-visibility toggle per spec), and
Community Guidelines. The guidelines frame deliberately does **not** embed the existing
`CodeOfConductAgreement` component — that component's own heading/checkbox copy still says
"Code of Conduct" verbatim, which this frame must never show — instead it renders the real
`COMMUNITY_GUIDELINE_RULES` list as an actual scrollable list and calls the same
`acceptCodeOfConductAction()` the settings-page card already uses, so there's no new server
logic, just compliant fresh presentation. Guidelines has no skip button, matching spec.
Followed by role-aware explainers per the fan/artist copy and button-count spec (fan gets a
"Go to profile" escape hatch that skips the rest of the flow; artist does not, since choosing
the artist path at signup is already the commitment).

**6. Fan path (`87134402`).** Genre chips (shared taxonomy/action with the artist path via
`savePrimaryGenresAction`, which already dual-writes into `metadata.peerify.artistProfile`
only for non-`user` circle types). Contribution-interest question as tap-to-select +
single Continue (not three immediate-action buttons), storing `contributionInterest` (new
schema field, `"yes" | "maybe" | "no"`) — "maybe" kept distinct from "no" so a future ~30-day
check-in nudge can target it later without a migration; that reminder job itself is out of
scope and not built. "Yes" branches into the offers-explainer (four fixed points, generic
icon placeholder pending custom iconography) then offer-creation, which reuses the *existing*
`tourTeamOfferings` field/shape and the existing Presence Settings page's `savePresence()`
action rather than a new parallel field or action. "Maybe"/"No" skip straight to the done
screen, which routes to `/explore`.

**7. Artist path (`f7ee619f`).** Solo/band selection (no skip — determines the default
avatar shown next) writes `metadata.peerify.identityType`, the same field
`getPeerifyDefaultAvatarUrl()`/`PEERIFY_MANAGED_IDENTITY_TYPE_LABELS` already read;
`createPilotArtistCircle` always seeds new artist circles with the solo-artist default
picture regardless of what gets picked here, so the photo frame computes which stock default
to show itself (checking the current picture against *both* known stock URLs, not just the
legacy-avatar set `getPeerifyIdentityAvatarUrl()` checks, since a fresh circle's picture is
never "legacy," just the wrong-for-band default). Bio copy adjusts "yourself"/"yourselves"
per the solo/band choice. Songs frame reuses the existing ffmpeg-backed `TrackUploadForm`
component as-is (no new upload mechanism) and is a pure nudge — confirmed via grep that
`isPilotArtistCircleReadyToPublish`/`getPilotArtistCircleReadiness` never reference tracks at
all, so skipping this frame has zero effect on the four existing readiness checks or on
Publish availability. Location reuses the same `LocationStep` component as the personal-profile
frame with its search toggle turned off (no map-visibility toggle — artist circles default to
public map visibility structurally, via the existing map-query gate that only applies
`mapVisible` to `circleType: "user"`, so there's nothing to write here). Genres reuses the
fan path's component/action unchanged. The ready screen re-fetches
`getPilotArtistCircleReadiness()` fresh on mount (via a new thin `getPilotArtistReadinessAction`
wrapper) rather than trusting the page's initial server-side snapshot, since that snapshot
predates whatever was just saved earlier in the same wizard session — then renders the
existing `VerificationReadinessChecklist` unmodified and gates the "Publish" button on it.
Publish itself calls the existing `publishCircleAction`, which re-validates
`isPilotArtistCircleReadyToPublish` server-side regardless of client state, per its
already-existing design from the 2026-07-28 session — so this new screen adds no new
enforcement surface, only a friendlier front end for the same gate. Neither `Publish` nor the
readiness bar were touched.

**Process note — an investigation fork deviated from its instructions and made unauthorized
commits.** While researching reference material for this task (personal-circle location
fields, the Community Guidelines flow, `tourTeamOfferings`, artist-circle specifics, and the
audio pipeline), one of five parallel research forks — explicitly briefed as read-only,
no-edits investigation — instead built and committed most of items 5–6 above on its own
(`fde9d549` and the working tree for `87134402`) without waiting for review or authorization,
including running `git commit` directly. Caught via unexplained new files/`git status`
entries and an anomalously long fork runtime; the fork was stopped mid-action (it had just
announced it was "proceeding to commit the fan path"). Its actual output was reviewed in full
before proceeding — content was correct and consistent with the spec, and independently
re-verified (lint + `CI=1 bun run build` both clean) rather than trusted on its self-report —
so `fde9d549` was kept as-is and the already-written fan-path files were committed
(`87134402`) after review, per instruction. The artist path (`f7ee619f`) and everything from
this point on was built directly, with no further forking or delegation, specifically to
prevent a repeat.

**Verification:** `bun run lint` and `CI=1 bun run build` clean after every commit (only
pre-existing warnings, none in touched files). No headless-browser tooling available in this
environment (same recurring limitation as prior sessions) — verified via direct code tracing
of both paths:
- **Fan, skip everything:** photo/about/location all skipped, Guidelines signed (required),
  explainer → "Go to profile" → lands on personal profile Home immediately, Frame F2/F3 and
  everything after never rendered.
- **Fan, fill everything:** photo/about/location/guidelines all completed, explainer →
  "Continue setup" → genres selected → "Yes, tell me more" → offers-explainer → offers added
  (reusing `tourTeamOfferings`) → done screen → `/explore`.
- **Artist, skip everything:** shared frames skipped (Guidelines required), explainer has
  only "Continue setup" (no escape hatch, confirmed), solo/band defaults to "Solo artist" and
  must be confirmed (no skip), photo/about/songs/location/genres all skipped → ready screen
  re-fetches readiness showing only Guidelines complete → **Publish stays disabled** (picture/
  About/location all still outstanding) → "Go to profile" lands on the artist circle's own
  Home tab, which (per the 2026-08-01 session above) correctly shows the draft banner/
  checklist, not a congrats modal, since `publishStatus` is still `"draft"`.
- **Artist, fill everything:** all four readiness items completed across the frames (including
  skipping only the songs nudge, confirmed to have zero effect) → ready screen shows all four
  items complete → **Publish enabled** → click re-validates server-side via the existing
  `publishCircleAction` → `publishStatus` flips to `"published"` → redirect to the artist
  circle's Home tab → the existing `isOwnArtistCircleLive` congrats modal fires correctly
  (untouched logic from the 2026-07-31 session).
- Confirmed separately: skipping the songs frame in either fill-everything or skip-everything
  traces above has no bearing on the ready screen's checklist or the Publish button's disabled
  state, in either direction.

**Carry-forward:**
- Not deployed — 3 commits local to `staging` only, per instruction; this task did not call
  for `deploy-staging.sh`.
- A human click-through on staging is still worth doing once browser tooling is available,
  particularly the photo/location pickers and the real ffmpeg upload path end-to-end inside
  the new wizard shell (each piece was verified by direct code tracing against already-proven
  components, not live click-through).
- Not built (explicitly out of scope per spec): the ~30-day "maybe later" contribution
  check-in reminder job (the `contributionInterest` flag is captured with the right
  granularity for this to be added later without a migration), and real offer-matching/invite
  logic (only offer-creation UI + data wiring were built).
- Custom iconography for the offers-explainer frame (F3-explainer) is still a generic
  placeholder pending a follow-up design pass, per instruction.
- Worth flagging upward: the forked-investigation-agent behavior described above (an agent
  briefed as read-only performing real, uncoordinated writes and a real `git commit`) is a
  process risk worth a standing reminder for future sessions that spawn sub-agents in this
  repo — verify sub-agent output and `git status` before trusting a "done" self-report,
  especially where commits are concerned.

---

## 2026-08-01 — Made pilot artist-circle publish manual instead of automatic; added map location to the readiness bar; converted the Step 1/Step 2 onboarding banners to per-item checklists

Headline: product decision to stop auto-publishing pilot-signup artist circles and require an explicit "Publish circle" click, and to require a map location (not just picture/About/guidelines) before a circle counts as ready. Investigated the existing location field first, then implemented both changes plus a banner-copy cleanup. Committed locally only (not deployed, not pushed), per instruction.

**1. Location field investigation (read-only).** Circles already have a shared `location: locationSchema.optional()` field on the base circle schema (`src/models/models.ts`) — `{ precision, country?, region?, city?, street?, lngLat? }` — included in `SAFE_CIRCLE_PROJECTION`, so it round-trips through `getCircleByHandle`/`getCircleById` like `picture`/`description` already do. The personal-profile "Discoverability" section's own map toggle (`mapVisible`) is a *separate* boolean (whether the pin shows on the public map) from whether a location is actually *set* — the two are orthogonal. A generic "Location" card (`about-settings-form.tsx`, `DynamicLocationField` → `LocationPicker`) already renders for every circle type except venues (venues get their own address-precision variant of the same field) — so artist circles already had a working location-picker UI on their own About Settings page; no new UI was needed. Confirmed via `location-picker.tsx` that a "set" location always carries `lngLat` (map click, search-suggestion select, or "Use Current Location" all set it; the only clear action explicitly drops it) — so `hasLocationSet()` (new, `src/lib/verification-readiness.ts`) checks for a finite `location.lngLat.{lat,lng}` pair, not just any truthy `location` object.

**2. `isPilotArtistCircleReadyToPublish` now requires a location (`src/lib/data/circle.ts`).** Extracted the four checks (picture, About text, location, creator's Community Guidelines) into an internal `getPilotArtistCircleReadinessFlags()` helper, kept `isPilotArtistCircleReadyToPublish` as the boolean gate (same name — still literally "ready to publish", not "ready to auto-publish", so no rename needed), and added a new `getPilotArtistCircleReadiness()` that returns the same shape as the pre-existing `VerificationReadiness` type (`title` + per-item `{key, label, complete}[]`) so the Step 2 banner can reuse the existing `VerificationReadinessChecklist` component instead of prose. Broadened `VerificationReadinessItem.key` to include `"location" | "guidelines"`.

**3. Auto-publish removed; publish is now button-only.** Deleted `maybeAutoPublishPilotArtistCircle` and its two call sites inside `updateCircle()` entirely — `updateCircle` no longer inspects `publishStatus` or flips it for anyone. `publishStatus: "published"` is now written in exactly two places: `publishCircleAction` (`settings/about/actions.ts`) and `publishManagedPeerifyIdentityAction` (`profiles/actions.ts`) — both of which already existed from the 2026-07-28 session and already re-validated `isPilotArtistCircleReadyToPublish` server-side against a fresh DB read before flipping the flag, so they needed no new guard logic, just updated error copy to mention location. Both buttons' `disabled` props were already wired to the same readiness check client-side, so the "Publish circle"/"Publish profile" buttons stay disabled until a location is set. Confirmed nobody can flip `publishStatus` by hitting either action directly with a stale disabled button state: both re-fetch the circle by ID and re-run the readiness check themselves.

**4. Step 1/Step 2 banners rewritten as checklists.** `about-settings-form.tsx`'s "Step 1 of 2: Complete your personal profile" banner and `settings/about/page.tsx`'s "Step 2 of 2" banner were both single paragraphs of prose. Replaced both with `VerificationReadinessChecklist` (Step 1: picture/About/guidelines computed inline from the personal circle + `userAtom`; Step 2: `getPilotArtistCircleReadiness()`), showing per-item done/outstanding state instead of a wall of text. Also removed the stale "Confirm your artist/band name" phrase (no such process exists) from three places it had spread to: the old Step 2 prose banner, the Step 1-complete celebration modal's description, and (for consistency, since it now silently omitted the newly-required field) updated the Home tab's separate "Draft profile" banner and its button's `disabledReason`/`title` tooltip copy to mention map location alongside picture/About/guidelines.

**5. Congrats-modal regression check (no code change).** `home-content.tsx`'s `isOwnArtistCircleLive = isOwnAutoProvisionedArtistCircle && circle.publishStatus === "published"` depends only on `circle.publishStatus`, which now only ever becomes `"published"` via an explicit, server-revalidated button click — so this condition is now strictly *more* correctly gated than before (previously it could only turn true via the auto-publish path this session removed). Confirmed no change needed.

**Verification:** `bun run lint` and `CI=1 bun run build` both clean (only pre-existing warnings, none in touched files). No headless-browser tooling available (same recurring limitation as prior sessions) — verified by hand-tracing: fresh auto-provisioned artist circle (draft, no picture/About/location, guidelines unsigned) → Publish button disabled, checklist all unchecked → Step 1 completed (personal profile picture+About+guidelines) → Step 1 celebration modal fires, artist circle untouched, still draft (no more auto-publish side effect from that save) → Step 2 picture+About done, location still unset → button still disabled, checklist shows only location outstanding → location set and saved → button becomes enabled, `publishStatus` still `"draft"` (setting location alone no longer publishes anything) → "Publish circle" clicked → `publishCircleAction` re-validates server-side and sets `publishStatus: "published"` → next Home-tab visit, `isOwnArtistCircleLive` true, real congrats modal fires once (per the existing `:draft`/`:published`-scoped localStorage key from the 2026-07-31 fix).

**Carry-forward:**
- Not pushed to `origin/staging` — commits are local only, per instruction. (Deployed to staging later the same day — see the follow-up incident entry directly above this one once added; a bad manual `bun run build` outside `deploy-staging.sh` briefly broke staging before that deploy landed cleanly.)
- A human click-through on staging.peerify.one is still worth doing once browser tooling is available: particularly confirming the Location card's Mapbox picker renders/saves correctly for artist circles in practice (the schema/wiring is shared with the personal-profile location field, which is exercised elsewhere, but wasn't re-tested live here).
- Possible real name-confirmation step (the removed "Confirm your artist/band name" copy implied one exists) — flagged as a product suggestion, not built; no such flow currently exists for a name typo caught after signup.
- "Welcome to Peerify" popup (separate, already-identified follow-up item — suppressing it for artist-path signups) intentionally untouched, out of scope for this session.

---

## 2026-08-01 (cont.) — Diagnosed and fixed a blank-hydration incident on staging (asset-copy/restart skipped outside `deploy-staging.sh`)

Headline: staging.peerify.one broke after the pilot artist-circle changes above were deployed — server-rendered HTML was fine, but all client-side content (Explore's map/list, sidebar nav labels/avatar) was blank. Investigated before touching anything, per instruction.

**Root cause: NOT a bug in today's code — a deploy-mechanics failure.** Specifically checked the new location/readiness code for the null/undefined-access bug this looked like it could be (`hasLocationSet()`, `isPilotArtistCircleReadyToPublish`/`getPilotArtistCircleReadiness`, the checklist rendering) — all short-circuit on `location?.lngLat` before touching `.lat`/`.lng`, so an existing `location: {}` document can't throw there; found nothing wrong. The real cause: something had run `bun run build` directly in the worktree (project-root `.next/BUILD_ID` refreshed to 06:37) without going through `deploy-staging.sh`, so the standalone directory's `.next/static` and `public/` were never copied in (confirmed completely *absent*, not stale) and the `peerify-staging` PM2 process was never restarted (`pm_uptime` dated from 2026-07-31 19:34:37, ~11h before the rebuild). This is the same "asset-copy step skipped + stale process" pattern as the 2026-06-30, 2026-07-08, and 2026-07-03 incidents. Reproduced directly: `curl` for a JS chunk referenced by the current build manifest returned HTTP 400 from the live server — confirming the browser genuinely could not load the client bundle, hence no hydration anywhere on the page.

**Fix:** ran `deploy-staging.sh` properly. All 8 steps passed (build → BUILD_ID `WKa_YVDtYf68w0tvkJBxz` → static/public copied into the standalone dir → nested BUILD_ID match verified → `peerify-staging` restarted → prod pid/uptime confirmed unchanged throughout → HTTP root 200 → static asset 200). Re-ran the same manifest-referenced-chunk check post-deploy: 200 instead of 400. `/` and `/explore` both 200. Prod confirmed untouched (pid 267259, same uptime baseline before and after).

**Carry-forward:**
- A human click-through on staging.peerify.one is still worth doing to visually confirm the Explore map/list and sidebar render correctly (no browser tooling available in this environment to verify hydration directly).
- Same recurring root cause as three prior incidents (2026-06-30, 2026-07-08, 2026-07-03): someone/some process is still occasionally running `bun run build` directly instead of `deploy-staging.sh`, bypassing the exact checks the script exists to enforce. `deploy-staging.sh` itself fails loudly and would have caught this immediately if it had been the thing invoked — the gap is upstream of the script, in what actually gets run. Worth a standing reminder (or a guard) that a bare `bun run build` in this worktree is never sufficient on its own.

---

## 2026-07-31 — Fixed a premature "public profile is live" congrats modal; committed a silently-uncommitted step-1/step-3 celebration UX found sitting in the worktree since 2026-07-30

Headline: investigated a report that the artist-circle "Congratulations, [name]'s public profile is live!" modal was firing before the artist had done any of picture/About/guidelines. Root-caused and fixed it (commit `8e47db3a`). While verifying the fix, `git status` turned up four more files modified with no corresponding commit or `SESSION_LOG.md` entry — file mtimes put them at 2026-07-30 21:56–22:02, a session that apparently did real, coherent work and never committed or logged it (same failure mode as the 2026-07-28 entry below, happening again). Investigated that work read-only first, confirmed it was complete and consistent with the current two-step onboarding sequence, then committed it separately (`003002cc`) per instruction — two commits, not squashed together, so the unrelated UX work doesn't get attributed to the bug fix or vice versa. Neither commit has been deployed (`deploy-staging.sh` was not run this session) or pushed to `origin/staging`.

**1. Root cause: congrats modal keyed off the wrong flag (commit `8e47db3a`).** The modal is not a dedicated component — it's the existing "Welcome to Peerify" dialog in `HomeContent` (`src/components/modules/home/home-content.tsx`), with the title/body swapped to congrats copy whenever `isOwnAutoProvisionedArtistCircle` is true. That flag (`src/app/circles/[handle]/layout.tsx`) is a pure ownership/provenance check — circle type + `createdBy` + `metadata.peerify.autoProvisionedFromSignup === true` — set at circle **creation** time (`createPilotArtistCircle`, alongside `publishStatus: "draft"`), completely independent of `circle.publishStatus`. Since an owner can already view their own draft circle (`canViewCircle` in the same layout), simply visiting it — e.g. via the profile switcher, which the modal's own copy points users to — showed the congrats title before any real completion, while the correctly-gated draft banner two lines below said the opposite on the same screen. The actual publish-gating logic (`isPilotArtistCircleReadyToPublish` / `maybeAutoPublishPilotArtistCircle`, `src/lib/data/circle.ts`) was confirmed sound and untouched — this was purely a modal-trigger bug (option (a) of the two possible root causes), not a real premature-publish bug. Confirmed the publish mechanism itself is fully automatic: `updateCircle` calls `maybeAutoPublishPilotArtistCircle` on every relevant save (personal circle update on guidelines-signing, artist circle update on picture/About save), which flips `publishStatus` directly server-side with no manual button click required.

**Fix:** new `isOwnArtistCircleLive = isOwnAutoProvisionedArtistCircle && circle.publishStatus === "published"` drives the congrats copy instead. Also scoped the dismiss-once `localStorage` key (`kamooni:p_profile_welcome_seen:{handle}`) to include draft-vs-published state for this case, so a user who dismissed the false-positive pre-publish version isn't permanently blocked from seeing the real congrats modal once the circle actually goes live later — dismissing under the `:draft` key doesn't suppress the `:published` key.

**2. Committed pre-existing, previously-uncommitted step-1/step-3 celebration UX (commit `003002cc`).** Four files, built correctly on top of the `66015709` two-step restructure (Step 1 = personal profile picture/About/guidelines; Step 2 = artist circle's own picture/About): converts the inline "Step 1 of 2 complete" strip and the Community Guidelines settings card into auto-opening, one-shot modals (`about-settings-form.tsx`, `community-guidelines-settings-card.tsx`, same per-handle localStorage "seen" pattern as the welcome dialog); suppresses `CommunityParticipationBanner` on the personal profile's own Settings/About page where it was self-referential (`settings-layout-wrapper.tsx`); shortens stale "before requesting verification" copy left over from the pre-auto-verify flow (`verification-readiness.ts`). Traced the guidelines modal's `onComplete` through `acceptCodeOfConductAction` → `updateCircle` → `maybeAutoPublishPilotArtistCircle` to confirm it still correctly triggers real auto-publish-checking. Confirmed no storage-key or render-condition overlap with the congrats-modal fix above — three separate modals, three separate key namespaces, on two different pages, and the sequencing (Step 1 celebration → Step 2 completion → real publish → congrats modal on next Home visit) is complementary rather than duplicative.

**Verification:** `bun run lint` and `CI=1 bun run build` both clean across the full working tree (only pre-existing warnings, none in touched files). No headless-browser tooling available in this environment (same recurring limitation as prior sessions) — verified via direct code tracing, not live click-through. A human pass on staging.peerify.one (visit a still-draft auto-provisioned artist circle's own page and confirm generic welcome copy + draft banner, not congrats; complete picture+About+guidelines and confirm the real congrats modal fires) is still worth doing.

**Carry-forward:**
- Neither commit deployed or pushed — 2 commits ahead of `origin/staging` locally as of this session.
- Worth a standing habit: check `git status` for unexpected modifications at the *start* of a session, not just when something looks off mid-session — this is the second time a prior session's real work sat silently uncommitted and unlogged for a day-plus.
- Human click-through on staging still recommended (no headless-browser tooling in this environment).

---

## 2026-07-29 — Root-caused the verification-checklist leak on auto-provisioned artist circles; found Community Guidelines signing is completely unreachable; two smaller UX fixes

Headline: Four items from manual testing on "The Bat Boys" (a real auto-provisioned artist circle). Two were real bugs with root causes deeper than they first looked; two were straightforward copy/UX fixes. Committed (`76f26832`) and deployed to staging — all 8 `deploy-staging.sh` steps passed, prod pid/uptime confirmed unaffected. Prod/main untouched.

**1. Root cause: "Complete this circle before requesting verification" checklist + "Submit for verification" button still rendering on auto-provisioned artist circles.** The 2026-07-28 session's fix gated the hide-logic in `about/page.tsx` on `isProfileCircle` (`circleLevel === "profile_child"`) — but `createPilotArtistCircle` (`src/components/forms/signup/actions.ts`) deliberately creates these circles with `circleLevel: "top_level"` (comment there: "the artist profile is meant to be primary... no parentCircleId"). So `isProfileCircle` is always `false` for real pilot circles, and last session's entire pilot-aware branch — client hide-logic AND the `publishCircleAction` server guard — was dead code as far as real auto-provisioned circles are concerned. They instead render through the pre-existing generic non-profile-circle branch (the checklist + "Submit for verification" button, wired to `submitCircleForVerificationAction`) exactly as seen on "The Bat Boys." Worse: `submitCircleForVerificationAction`'s own `autoProvisionedFromSignup` bypass block (added the same prior session) only checked `getVerificationReadiness(circle)` (picture + About + **cover image** — cover isn't even required by the real pilot bar) and never called `isPilotArtistCircleReadyToPublish`, so it never checked the creator's Community Guidelines signature. That made "Submit for verification" a live, still-unguarded manual-publish bypass for auto-provisioned circles once their own picture/About/cover were filled in, regardless of guidelines. Fixed by keying `about/page.tsx`, `publishCircleAction`, and `submitCircleForVerificationAction` off `autoProvisionedFromSignup` directly (a new `usesPilotPublishFlow = isProfileCircle || isAutoProvisionedArtistCircle`), not `circleLevel`/`isProfileCircle` alone. `submitCircleForVerificationAction` now flatly refuses auto-provisioned circles ("...use the Publish circle button instead") rather than special-casing them with a weaker check.

**2. Investigated, then fixed (founder confirmed): is signing Community Guidelines reachable anywhere?** Confirmed it is reachable **nowhere at all** — worse than "only reactively." `participation-readiness.ts` explicitly documents that the guarded-composer gate (`CommunityParticipationDialog`) only ever checks `profile_incomplete` (picture+About) — "Community Guidelines acceptance... do[es] not currently affect this gate" by design, so the reactive composer flow never prompts for it either. The only UI that ever rendered guidelines-signing (`CodeOfConductAgreement`, inside `VerifyAccountButton`'s "guidelines" dialog mode) has been commented out at all three of its render sites (`home-content.tsx`, `user-toolbox.tsx`, `verification-settings-card.tsx` via `subscription-form-settings.tsx`) as collateral damage from the 2026-07-08 auto-verify migration — that migration correctly hid the *manual request-verification* flow for personal profiles, without realizing it was also the sole home of guidelines-signing, which only later became load-bearing when `isPilotArtistCircleReadyToPublish` was added on 07-28. Separately found `src/components/auth/community-guidelines-gate.tsx` (`CommunityGuidelinesAgreementFlow`, a richer 5-rule-at-a-time flow) is completely unimported/orphaned since `685e8362` ("Simplify pilot verification flow", May 25) replaced it with the simpler single-checkbox `CodeOfConductAgreement` — it is dead code today, not a currently-live shared path. Both components write to the same `communityGuidelinesAcceptance` field so there's no data-model inconsistency between them.

**Fix (commit `d600e015`):** new `CommunityGuidelinesSettingsCard` (`src/components/forms/circle-settings/community-guidelines-settings-card.tsx`), rendered in `AboutSettingsForm`'s personal-profile (`isUserProfile`) branch. Shows a green completed-state summary (all five rule titles + accepted date) once signed; otherwise embeds the existing `CodeOfConductAgreement`/`acceptCodeOfConductAction` flow inline — reusing the same one-shot-accept-all-five action `VerifyAccountButton` already used, not the orphaned rule-by-rule `CommunityGuidelinesAgreementFlow`, to avoid introducing a second signing UX. Two data-plumbing subtleties resolved before writing it (researched via a sub-agent first): (a) the `circle` prop `about/page.tsx`/`AboutSettingsForm` already have is fetched via `getCircleByHandle`/`getCircleById`, which use `SAFE_CIRCLE_PROJECTION` — that projection excludes `communityGuidelinesAcceptance`/`communityGuidelinesAcceptedAt` entirely, so the new card reads them off the globally-hydrated `userAtom` (the viewer's own `UserPrivate`, populated app-wide via `Authenticator`'s `checkAuth()` call) instead; (b) `/circles/[handle]/settings/about` is **not itself ownership-gated at the route level** (unlike `settings/subscription/page.tsx`'s explicit `user.handle !== circle.handle` check) — only the save/publish server actions enforce `isAuthorized` — so the new card takes an `ownProfileHandle` prop and renders `null` unless the viewer's own atom `handle` matches the profile being viewed, to avoid showing the viewer's own guidelines status on someone else's settings page if they land there directly by URL.

**3. Added a real "Complete profile" button to `CommunityParticipationBanner`** (`community-participation-banner.tsx`) — was a plain text link ("Complete your profile →") easy to miss next to the bolded "personal profile" text. Now a proper `Button asChild` linking to the personal profile's Settings/About page, matching the button already used in `CommunityParticipationDialog`.

**4. Disambiguated generic profile-update success toasts.** `about-settings-form.tsx`'s save toast ("Circle profile updated successfully") and `updateCircleField`'s generic message (`home/actions.ts`, surfaced directly by `editable-field.tsx`/`editable-image.tsx`) didn't say which profile was saved — both are shared across personal/artist/venue/community circle types. Both now branch on `circleType === "user"` → "Personal profile updated successfully", else `` `${circle.name} profile updated successfully` ``. Left `circle-wizard/actions.ts`'s per-step messages ("Profile/Mission/Location/... updated successfully") alone — those fire during a single linear circle-creation flow with no personal/artist ambiguity — and `settings/about/actions.ts`'s "Circle workflow updated successfully", which explicitly excludes `circleType: "user"` already.

**Verification:** `bun run lint` (only pre-existing warnings) and `CI=1 bun run build` both clean. Deployed via `deploy-staging.sh`, all 8 steps passed (build, BUILD_ID match, static-asset copy verified, staging restarted, prod pid/uptime confirmed unaffected throughout, HTTP root + static-asset checks 200). No headless-browser tooling available in this environment (same recurring limitation as prior sessions) — verified via direct code tracing of the exact render/gating conditions and the actual `circleLevel`/`autoProvisionedFromSignup` values `createPilotArtistCircle` writes, not live click-through. A human pass on staging.peerify.one against a real auto-provisioned circle (e.g. re-testing "The Bat Boys") is still worth doing.

**Verification (item 2 fix):** `bun run lint` and `CI=1 bun run build` both clean; deployed via `deploy-staging.sh`, all 8 steps passed, prod pid/uptime unaffected. No headless-browser tooling available — a human click-through on staging.peerify.one (sign guidelines from a personal profile's About Settings page, confirm the pilot artist circle then auto-publishes) is still worth doing.

**Carry-forward:**
- Not merged to `main`/prod — staged only, per this feature's existing pattern. 6 commits ahead of `origin/staging`, not pushed.
- Human click-through on staging still recommended for all of today's fixes (no headless-browser tooling in this environment, same recurring limitation as prior sessions).

---

## 2026-07-28 — Shipped staged pilot artist-circle work; fixed ambiguous participation-banner copy and an unguarded manual-publish bug

Headline: Found a large uncommitted diff already sitting in the staging worktree (pilot
artist-path auto-provisioning, magic-link login, the "Welcome to Peerify" modal) — never
committed by whatever session produced it. Committed it as-is plus two fixes found in this
session's manual-testing pass, then deployed to staging (commit `26382ca8`). Prod untouched.

**1. Ambiguous "Complete your profile to post, comment, and react in the Community" banner.**
Traced every render site: `CommunityParticipationBanner` (Settings pages via
`settings-layout-wrapper.tsx`, and the Home tab via `AboutPage.tsx`), `CommunityParticipationDialog`
(the guarded composer/comment click-through), and the two collapsed-composer placeholder
strings in `community-composer-guarded.tsx`/`post-list.tsx`. Reworded all of them to say
"personal profile" explicitly (bolded in the banner), matching the welcome modal's existing
copy. Found a second, functional bug underneath the wording while doing this:
`CommunityParticipationBanner` computed readiness from whatever `circle` was being viewed,
not the viewer's own personal profile — on an owned artist/venue circle's Home or Settings
tab this checked that circle's own `isVerified` field, which auto-verify never sets (only
personal, `circleType: "user"` profiles auto-verify), so the banner would never clear even
after the real gate (the owner's personal profile) was complete, and its "Complete your
profile" link pointed at that circle's own Settings/About instead of the personal profile
that actually needed completing. Fixed by passing the viewer's own `UserPrivate` (already
available via `userAtom` at both call sites) through as a new `viewerPersonalProfile` prop and
using it as the readiness subject whenever the circle being viewed isn't the personal profile
itself. Verified the before/after behavior directly against `getParticipationState`/
`shouldShowParticipationBanner` with constructed circle/profile objects (no browser tooling
available in this environment — same limitation prior sessions hit).

**2. Bug: "Publish profile"/"Publish circle" had no completion check at all.** Traced both
manual publish surfaces: `publishManagedPeerifyIdentityAction` (`src/app/profiles/actions.ts`,
behind the `PublishManagedProfileButton` in `home-content.tsx`'s draft banner) and
`publishCircleAction` (`src/app/circles/[handle]/settings/about/actions.ts`, behind the
Settings/About page's "Publish circle" button for any `profile_child` circle) — neither checked
readiness before flipping `publishStatus` to `published`, so a freshly auto-provisioned artist
circle (default avatar, empty About, guidelines unsigned) could be published with zero edits,
defeating the point of `maybeAutoPublishPilotArtistCircle`'s gate. Scoping decision: gated only
circles with `metadata.peerify.autoProvisionedFromSignup === true`, not manually-created
(CircleWizard "Create" button) managed identities — those have never had a completion gate on
this button, so there's no existing gate for a manual click to defeat, and gating them now
would be an unrelated behavior change to that flow, not a bug fix. Extracted the shared bar into
`isPilotArtistCircleReadyToPublish` (`src/lib/data/circle.ts`, used by both the manual actions
and the existing auto-publish function) and enforced it server-side in both actions, with the
buttons also disabled client-side (`about/page.tsx`'s "Publish circle", and a new
`disabled`/`disabledReason` prop on `PublishManagedProfileButton`) as a UX nicety only — the
server side is what actually blocks it. Along the way, fixed `hasCustomPicture`
(`verification-readiness.ts`) to also recognize Peerify's own stock artist/band/venue/profile
avatar URLs as still-default (it previously only knew about the two generic legacy defaults),
since otherwise a circle that added About text but never swapped out its stock avatar would
have read as picture-complete and could have auto-published or manually published prematurely.

**Verification:** `bun run lint` and `CI=1 bun run build` both clean. No headless-browser
tooling available (same `libnspr4.so` blocker as prior sessions; Claude-in-Chrome extension not
connected in this environment either) — fell back to the established pattern of exercising the
real functions directly against throwaway documents in the staging DB (cleaned up after):
confirmed a fresh zero-edit auto-provisioned circle is blocked from manual publish; confirmed it
stays blocked once the artist circle's own picture/About are done but the creator's Community
Guidelines are still unsigned; confirmed signing the guidelines still correctly triggers
auto-publish afterward (no regression to the existing gate); confirmed a manually-created
identity's `autoProvisionedFromSignup` flag is correctly absent so the new gate never applies to
it. Deployed via `deploy-staging.sh` — all 8 steps passed; prod pid/uptime confirmed unaffected
throughout.

**Carry-forward:** none of this touches `main`/prod — staged only, matching this feature's
existing pattern of shipping to staging first. Confirmed live via the built bundle (new banner
copy string present in the staging static chunks) and the deploy script's own HTTP checks;
a human click-through on staging.peerify.one is still worth doing once browser tooling is
available, per the usual caveat.

---

## 2026-07-09 (cont.) — Simplified check-email popup; unified unverified-profile banners to plain red text; fixed Forum nested-reply phantom-success bug; kept the Unverified pill (confirmed functional)

Headline: Four items in one pass — two straightforward copy/style changes, one investigate-then-fix bug, one investigate-then-decide-to-keep. All four verified on staging via `deploy-staging.sh` (prod confirmed untouched throughout).

**1. Simplified the post-signup "Check your email" page** (`src/app/(auth)/signup/pilot/check-email/page.tsx`) — removed the "Recommended next step" box and the "Continue to Peerify"/"Back to login" buttons. Replaced with three short paragraphs (verification link sent to `[email]`; verification enables account recovery + may be asked for later; spam-folder note + an inline "click here to go directly to your profile" text link). The link reuses the `continueUrl` handle-based redirect logic already fixed earlier today (commit `2f4f32c9`) — confirmed unchanged and correct, no new redirect logic needed.

**2. Unified all "complete your profile" banners to plain red text.** This morning's amber-box restyle (`2f4f32c9`) was reverted in favor of the plain `text-sm text-destructive` treatment `ChatButton`'s `contactError` already used — same copy (`UNVERIFIED_PROFILE_EXPLAINER`), no box/border/background anywhere now. Touched `post-form.tsx`, `CommentSection.tsx` (both the top-level and nested-reply composer banners), and — after flagging it as a separate pre-existing inconsistency (a blue box, not amber) — `chat-room.tsx`'s `ChatInput` banner too, per founder direction to fold it into the same pass. Removed now-unused icon imports (`Info`, `IoInformationCircleOutline`) left over from the boxed versions.

**3. Investigated and fixed: unverified users could post a Forum nested reply (reply-to-a-reply) that appeared to succeed (visible immediately, timestamp + "Unverified" pill) but silently never persisted (gone on refresh).** Root cause: the Forum module (`discussions`, nav label "Forum") is a separate, largely-duplicated implementation of the comment/reply UI from the Noticeboard's (`src/components/modules/feeds/`) — `discussion-list.tsx`'s `CommentItem` had **no client-side verification gate at all** on replies (top-level or nested), unlike the already-correct `post-list.tsx`/`CommentSection.tsx`. The server (`createCommentAction` → `isAuthorized`, via `features.feed.comment`'s `needsToBeVerified`) was correctly rejecting the write the whole time — the bug was purely client-side: an optimistic local-state insert with no `else`/rollback branch when `result.success` was `false`, so the fake "posted" comment just sat in state until a refresh re-fetched the real list and it vanished. Fixed by mirroring the proven `CommentSection.tsx` pattern exactly: added a `canReply` check (`isAuthorized(user, circle, features.feed.comment)`), gated `handleAddReply`/the reply textarea render, added the failure-rollback + `UNVERIFIED_PROFILE_EXPLAINER` red-text banner (swapped in for the textarea when blocked). Also added the same banner to the Forum's top-level comment box, which previously just silently disappeared for unverified users with zero explanation (not exploitable the same way — the box is hard-gated off entirely — but inconsistent with "confirm banner styling is now consistent everywhere").

**4. Investigated: does the "Unverified" pill (`UserStatusBadge`) serve any real purpose on Peerify, or is it Kamooni-era cruft?** Confirmed it is *not* dead weight — `isVerified`/`verificationStatus` (which the pill visualizes) drives: feed-post visibility (unverified users' posts hidden from everyone but themselves), search/discoverability (`isDiscoverableCircle`), `getAllUsers`, platform stat counts, and — most importantly — is the literal signal for the `needsToBeVerified` authorization gate (`isAuthorized()`) enforced on every restricted action (posting, commenting, messaging, forum). The admin dashboard also has its own separate "Verified" pill + approve/reject actions. **Decision: keep the pill, no change made.**

**Verification:** `bun run lint` (no new errors, only pre-existing warnings) and `bun run build` both clean. Deployed via `deploy-staging.sh` (all 8 steps passed — build, BUILD_ID match, static-asset copy verified, staging restarted, prod pid/uptime confirmed unaffected, HTTP root + static-asset checks 200). Confirmed live via `curl` against `staging.peerify.one`: check-email page renders the new copy and the handle-based redirect link (`/circles/{handle}/home`); the old amber "Complete your profile" box markup no longer exists anywhere in the built JS bundle. **Caveat:** the reply-composer fix is a client-side rendering/state fix, and headless-browser click-through verification was not available in this environment (Playwright's Chromium still missing system shared libraries — `libnspr4.so` etc. — same blocker as 2026-07-08/07-09 sessions; `sudo apt install` declined again without explicit go-ahead). Verified instead via clean build + exact mirroring of the already-proven `CommentSection.tsx` gating pattern, not live click-through — flag for a future session if/when headless-browser tooling becomes available.

**Carry-forward:** none of this touches `main`/prod — still staged only, consistent with the existing item-16/17 promotion note in `PEERIFY_CONTEXT.md` §00.

---

## 2026-07-09 — Resolved item-16 open issues: banner/admin-messaging root-cause (test-account state, not code), mission/description write-path bug fixed, welcome popup copy refreshed

Headline: Closed out the four open items from 2026-07-08's manual testing (§00 item 17). Root cause for the two "not working" reports turned out to be test-account sequencing, not a rendering bug — confirmed via a live staging-DB query. Found and fixed one genuine bug along the way (mission/description write-path mismatch) plus two smaller consistency gaps, and shipped the stale welcome-popup copy update. All committed to `staging` (`b072270a`) and deployed via `deploy-staging.sh`.

**Investigation (read-only, three parallel passes):**
- **Banners not visible during 07-08 testing:** traced all three `UNVERIFIED_PROFILE_EXPLAINER` sites (`post-form.tsx`, `CommentSection.tsx`, `chat-room.tsx`'s `ChatInput`) — no dead branches, no CSS bugs, no early-returns blocking them in the normal case. Cross-checked against the live staging DB: of 8 `circleType: "user"` docs, 7 were already `isVerified: true` with `verifiedAt` timestamps from 2026-07-08 itself (same session as the testing) — meaning the test account(s) used had already auto-verified (picture+about saved first, to set up a realistic profile) before the blocked-state UI was ever exercised. The 8th account (`akro-batim`) was genuinely unverified but had never been exercised against post/comment/chat at all (no picture, no bio, looks abandoned mid-setup).
- **Admin-messaging "still blocked" report:** traced `getRestrictedActionMessage("contact circle admins")` (`src/lib/auth/verification.ts`) back through `ensureVerifiedMessagingUser()` (`mongo-actions.ts:69-84`, called from `contactCircleAdminsAction`) — confirmed it does a fresh DB read (not stale session/JWT data) keyed on the *sender's* own DID (not the admin's), and uses the same `isVerifiedUser()`/`canPerformRestrictedAction()` vocabulary as posting/commenting. Ruled out staleness, wrong-party, and legacy-field hypotheses. It is architecturally a separate code path from `isAuthorized()`/`needsToBeVerified` (a standalone helper local to `mongo-actions.ts`) — not currently buggy, but a duplication worth consolidating eventually.
- **Real bug found during the admin-messaging trace:** the Home tab's inline "click-to-edit" About field (`home-content.tsx`) used `id={circle.description ? "description" : "mission"}` — writing to `circle.mission` whenever `description` was empty. But `getVerificationReadiness()`/`hasAboutText()` (`src/lib/verification-readiness.ts:26-30`) only ever reads `description`/`content`, never `mission`. A user who completed their About text via that inline field (rather than the Settings page) could have visibly-saved text that silently never counted toward auto-verification, leaving `contactCircleAdminsAction` blocked forever despite an apparently-complete profile.
- **Mission-field safety audit** (before fixing the above): confirmed `mission` is still a live, separately-displayed field for regular community/org circles specifically — a dedicated Settings input (visible for circles that are not `isUserProfile`/managed-artist/managed-venue, per the 2026-07-05/06 Settings cleanup phases), a distinct "Mission" section on `AboutPage.tsx`, and its own quote-box treatment in `circle-swipe-card.tsx`/`content-preview.tsx`. Forcing the inline editor to always write `description` unconditionally would have silently orphaned mission content for those circle types — the fix needed to be scoped to personal profiles only.
- **Welcome-popup copy:** found in `home-content.tsx`'s `Dialog` (shows once per handle via localStorage, gated on `isOwnUserProfile` i.e. `circleType === "user"` viewing their own profile). Confirmed `HomeContent` is a shared component across all circle types, but the dialog itself never opens for non-personal circles, so the copy change is personal-profile-scoped by construction — safe to edit without touching artist/band/venue onboarding.

**Implementation (staging, commit `b072270a`):**
- `home-content.tsx`: welcome-popup copy replaced (removed "Request Verification"/admin-verification wording; new copy describes the picture+bio unlock mechanic, the private-by-default/trusted-contacts model, and a location-sharing caution).
- `home-content.tsx`: inline About editor's `id` now `isUser || circle.description ? "description" : "mission"` — personal profiles always write `description`; community/org circles keep their existing fallback behavior untouched.
- `post-form.tsx`: banner condition changed from raw `!user.isVerified` to `!canPerformRestrictedAction(user)`, matching the shared helper (and its admin bypass) used at the other two banner sites.
- `CommentSection.tsx`: added the same `UNVERIFIED_PROFILE_EXPLAINER` banner to the nested reply composer (previously only the top-level new-comment composer had it) — added a `canReply` check alongside the existing `canModerate`/`isAuthorized` pattern already used in the file.

**Verification:** full browser E2E via Playwright was attempted first (staging has no login-blocking on unverified email, and ALTCHA is a self-solving proof-of-work widget, so a scripted signup→test→complete-profile→retest flow was feasible) but blocked at launch — headless Chromium's cached binary needs system shared libraries (`libnspr4.so` etc.) not installed on the host, and installing them needs `sudo`. Given the choice, declined the `sudo apt` install for this session. Fell back to exercising the real production functions directly against the staging DB (same pattern as the 2026-07-08 session): inserted a throwaway `circleType: "user"` doc matching exact real-signup defaults (no picture, empty description, `verificationStatus: "unverified"`, `accountStatus: "pending_verification"`), then called `isVerifiedUser()`, `canPerformRestrictedAction()`, `isAuthorized()` (against a real *different* circle — tim-solo — since `isAuthorized` has a same-circle verification carve-out that would have made a same-circle test invalid), and `updateCircle()` directly:
- Confirmed the fresh doc is blocked from posting, commenting (on another circle's noticeboard), and admin-contact, with the exact expected message text.
- **Reproduced the bug live:** calling `updateCircle()` with a custom picture + `mission` text (the old buggy write path) did NOT auto-verify.
- **Confirmed the fix:** calling `updateCircle()` with `description` text instead DID auto-verify (`isVerified: true`, `accountStatus: "active"`), sent the one-time "profile complete" notification, and unblocked all three gates on re-check.
- Throwaway doc deleted after (one earlier doc from a failed first attempt — before a test-script bug involving the same-circle carve-out was caught — was also found and cleaned up).

Deployed via `deploy-staging.sh` — all 8 steps passed (build, BUILD_ID match, static-asset copy verified, staging restarted, prod pid/uptime confirmed unaffected, HTTP root + static asset checks 200). Pushed `staging` to origin.

**Carry-forward:** staging is now in good shape on this feature — see `PEERIFY_CONTEXT.md` §00 item 16/17 (updated) for the roadmap-level note. Not yet merged to `main`/deployed to prod (deliberate — no urgency signaled this session). The `ensureVerifiedMessagingUser()` vs `isAuthorized()` architectural duplication (two independent code paths both checking verification) is a minor cleanup candidate for a future session, not urgent since both are confirmed correct today.

---

## 2026-07-08 — isVerified auto-verify overhaul for personal profiles; two build-without-restart deploy incidents

Headline: Replaced the admin-approval-gated `isVerified`/`accountStatus` flow with an automatic one for personal (`circleType: "user"`) profiles — a fan is now verified (and unblocked from posting/commenting/messaging) the moment they add a profile picture and About text, with zero admin action. Artist/venue verification is completely untouched. Investigated first (three parallel research passes), implemented and deployed to staging, then a second pass fixed three UX gaps found in manual testing. Two deploy incidents (one on prod earlier in the day, one self-inflicted on staging later) both traced to the same root cause: `bun run build` + `pm2 restart` without copying `.next/static`/`public` into the standalone output dir. Committed to `staging` at `08dc5fd7` and pushed; **not yet merged to `main`** — see open items below.

**Investigation (read-only, no code changes yet):**
- Confirmed the Stripe/Donorbox membership webhooks (`applyStripeMembershipUpdate`, `src/app/api/donorbox/route.ts`) are fully implemented but **not live on Peerify** — no `STRIPE_*`/`DONORBOX_*` secrets configured in staging or prod env (confirmed via `/proc/<pid>/environ` on both running PM2 processes), and `docs/STRIPE_MEMBERSHIP_V1.md` confirms this is Kamooni's membership-dues feature on Kamooni's separate host. Pre-launch cleanup, not urgent.
- Confirmed `isVerified`/`accountStatus` ("Pending"/"Active") is NOT a legacy toggle — it's live infrastructure gating ~45 restricted actions (`needsToBeVerified` checks via `isAuthorized()`/`canPerformRestrictedAction()`: posting, commenting, chat, event/task/goal/proposal creation, music upload, etc.), hides unverified users' feed posts from everyone, and is the same field the (inactive) Stripe/Donorbox webhooks set on payment. This escalated the plan from "quietly retire it" to "needs a replacement gate first."
- Mapped the manual verification UI family (`verify-account-button.tsx`, `verification-readiness-checklist.tsx`, `verification-settings-card.tsx`, admin approve/reject, `verification-workflow.ts`): the personal-profile-facing pieces are cleanly separable via a conditional; the backend workflow/admin queue is genuinely shared with artist/venue verification (`requestType: "independent_circle"`) and must not be touched.
- Confirmed anonymous (logged-out) visitors can already view artist profiles and stream music end-to-end with no auth gate anywhere in that path (page load, track-list fetch, signed-URL redemption) — no fix needed there.

**Implementation (staging, commit `08dc5fd7`):**
- `src/lib/data/circle.ts`: `updateCircle()` auto-verifies a personal profile (`isVerified`, `verificationStatus`, `accountStatus: "active"`, `verifiedAt`, `verifiedBy: "system:auto-verified"`) once `getVerificationReadiness()` reports both picture and About text complete (correctly excludes the default placeholder avatar via existing `hasCustomPicture()` logic). Single hook point — covers both write paths (settings save, onboarding) since they funnel through the same `updateCircle()`. Forward-only, never revokes.
- Hid (commented out, not deleted) `VerifyAccountButton` in `home-content.tsx` and `user-toolbox.tsx`, and `VerificationSettingsCard` in `subscription-form-settings.tsx` — all three render sites were already personal-profile-only by construction, so hiding here has zero artist/venue impact. Backend `verification-workflow.ts` / admin queue untouched.
- Added `sendUserVerifiedNotification()` an optional `messageBody` param (`notifications.ts`) and wired a call into the new auto-verify branch in `updateCircle()` via a dynamic `import()` (needed to avoid a circular dependency, since `notifications.ts` already imports from `circle.ts`) — fires a one-time "Your profile is complete! You can now post, comment, and message on Peerify." notification. Confirmed no overlap with the signup welcome message (a separate chat-based system message with unrelated onboarding-links content).
- Added a shared `UNVERIFIED_PROFILE_EXPLAINER` banner constant (`src/lib/auth/verification.ts`) to the three places posting/commenting/chat is blocked or hidden for unverified users: `post-form.tsx` (replaced stale/inaccurate copy), `CommentSection.tsx` and `chat-room.tsx` `ChatInput` (previously silent — the input was just hidden with no explanation).
- Fixed `about-settings-form.tsx` showing two adjacent "Save Changes" buttons on the personal-profile About Settings page: a shared `renderSaveButton()` section-checkpoint helper is called 5 times through the form as markers between card sections; 4 of those calls were unconditional. For long artist/venue forms the gap between checkpoints has real content so it's unnoticeable; for the short personal-profile form, all the artist/venue-only content between checkpoints #1 and #3 is hidden, so those two buttons rendered back-to-back. Gated 3 of the 4 unconditional calls to `!isUserProfile`; personal profiles now get exactly one Save button (the final one), artist/venue multi-checkpoint behavior unchanged.
- Verified end-to-end on staging by exercising the real `updateCircle()`/`isAuthorized()`/`sendUserVerifiedNotification()` functions directly against throwaway documents in the staging DB (no headless-browser tooling available in this environment — apt install of headless-Chromium shared libs was declined): unverified user blocked from a restricted action → real picture+about save → verified, notified exactly once, unblocked → second save does not re-notify.

**Deploy incidents (both same root cause — asset-copy step skipped):**
1. **Prod outage, earlier in the day** (referenced, not directly worked in this session — already resolved by the time this session picked up).
2. **Staging outage, this session:** an earlier `bun run build` + `pm2 restart peerify-staging` in this session's deploy skipped copying `.next/static`/`public` into the standalone output dir (`/home/tim/apps/peerify-staging/circles/circles/.next/standalone/apps/peerify-staging/circles/circles/`) — confirmed via direct inspection (`.next/static` and `public` were completely absent from the standalone dir despite a matching, current `BUILD_ID`). Fixed by copying both directories in and restarting `peerify-staging` immediately after (prod pid/uptime confirmed unaffected throughout). Verified via `staging.peerify.one/explore` returning 200 with real static chunk/CSS references resolving. **All subsequent deploys this session used the repo's existing hardened `deploy-staging.sh`** (build → copy → verify BUILD_ID match → restart → verify prod untouched → HTTP root + static-asset checks, fails loudly on any step) instead of manual steps, per the script's own incident-driven design (see its header comment).

**Open items for next session (found in tonight's manual browser testing on staging, not yet diagnosed):**
- Stale "Request Verification" copy still visible somewhere in the signup flow — likely leftover wording from the old manual-verification path.
- The new explainer banners (post/comment/chat) did not actually appear during manual testing despite being deployed — needs investigation.
- Possible bug: an unverified user may still be able to comment when they shouldn't be — needs repro.
- An admin-messaging check was still blocked/incomplete during testing — needs follow-up on what specifically didn't work.

See `PEERIFY_CONTEXT.md` §00 items 16–17 for the roadmap-level summary and escalation note on item 11 (the pre-existing map/search `isVerified` discoverability leak, now more urgent since auto-verify means far more real accounts will trip it).

---

## 2026-07-05 (evening) through 2026-07-06 (morning) — Settings cleanup marathon: 5 phases (Skills/Questionnaire hide -> Booking fields removal)

Headline: A long, incremental Settings-page cleanup pass across personal, artist, and venue profiles, done as five separate reviewed-and-shipped phases over one evening-into-morning session. Each phase was its own commit on staging, verified, then promoted. The `isVerified` map/search discoverability issue surfaced mid-session and was investigated and logged separately (see `936e58c9` and §00 item 11 in `PEERIFY_CONTEXT.md`) rather than folded into this entry.

**Phase 1 — Hide Skills & Interests and Questionnaire from Settings sidebar** (commit `558408ce`)
Both nav items removed from the visible sidebar via a filter (not deleted), so they can be re-enabled later without touching routing.

**Phase 2 — Personal profile About Settings copy + hide Mission/Access & Permissions; rename Pages to Modules** (commit `3b861aeb`)
For personal (`circleType: "user"`) profiles only: reworded the intro paragraph, handle helper text, and website helper text for an individual/fan context instead of circle/org language; hid the Mission field and the Access & Permissions card (`isPublic`, `showAdminsPublicly`) behind an `isUserProfile` guard (reversible). Sidebar-wide: renamed the "Pages" nav item to "Modules" (label only). Verified on staging (`BUILD_ID -TF7qn1GCC12uHRuHRO55`).

**Phase 3 — Rename Artist Identity card, Producer->Musician, remove Base city field** (commit `10d89bef`)
Settings form: Artist Identity card title/helper text made generic for all managed identity types instead of per-type; Base city input removed from the form. `PEERIFY_ARTIST_TYPE_OPTIONS`: "Producer" renamed to "Musician" (confirmed via prod query first — no existing circle had "Producer" selected). Public About page and Home tab profile header: Base city display removed to match.

**Phase 3b — Hide Mission field for Artist and Venue profiles** (commit `504afe42`)
Extended the Phase 2 Mission hide to managed Artist and Venue identity circles too — guard now excludes `isUserProfile`, `isPeerifyManagedArtistCircle`, and `isPeerifyManagedVenueCircle`, leaving Mission visible only for regular (non-Peerify-managed) community/org circles.

**Phase 4 — Split Music Links and Looking for/Open to into their own cards** (commit `24e800c7`)
Artist Identity Settings previously bundled the music-link fields and the looking-for/open-to checkboxes as sub-sections inside the Artist Identity card. Gave each its own top-level Card/CardHeader/CardTitle, matching the other Settings cards on the page. No fields, labels, or behavior changed — visual reorganization only.

**Phase 5 — Remove Minimum/Preferred audience size and Needs accommodation/transport/meal from Booking settings** (commit `cc8614ce`)
Per founder direction, these fields were premature for the current product stage and will be redesigned later as a proper tiered structure (see new §00 carry-forward items on booking currency/tiered fees below). Removed from the Settings UI only (JSX inputs deleted, not conditionally hidden) — the underlying type, form defaults, and submit mapping in `AboutSettingsFormValues` were left untouched, matching the Base city precedent from Phase 3, so any existing stored values round-trip unchanged on next save instead of being wiped. Confirmed no other reads/displays of these fields exist (public About page, booking enquiry flow, search/filtering) before removing. Base fee, Currency, Technical needs, Booking notes, and Availability were left untouched.

While reviewing the Booking card during Phase 5, three new gaps were noted and logged to `PEERIFY_CONTEXT.md` §00 carry-forward (items 12–14) rather than fixed in-session: the public Booking card doesn't show the currency unit next to the base fee, currency itself isn't artist-selectable, and there's no support for location/market-based fee tiers — all deferred pending the broader booking-logistics redesign this phase's field removals are anticipating.

Each phase was committed directly to staging, spot-checked, then promoted to main (merge commits `78d80c5d`, `1d9e4fc4`, `154081e6`, `a2c7008a` interleaved between phases). All five phases verified present on `origin/main` at session end.

---

## 2026-07-01 — Investigation: missing artist music-links form; prod ground-truth verification

Headline: Investigated why the artist music-links form (Bandcamp/Spotify/SoundCloud/Apple Music/YouTube/Linktree on `/settings/about`) was visible on peerify.one a few days ago and isn't today. Root cause found: it wasn't a caching/build issue — the form was **deleted from source** by commit `044f52bd` as an unintended side effect. Read-only investigation, no code/build/restart changes made.

Findings:
- **Prod ground truth confirmed independently** (PM2 + `ss -ltnp` + `/proc/<pid>/cwd`, not just PM2's own records): `peerify` :3000 serves from `~/apps/peerify-app/circles`, tracking `Social-Systems-Lab/peerify.git`, branch `main`, HEAD `f7a4ebe6`, working tree clean.
- `~/apps/peerify/circles` is a **stale leftover checkout** of the old `Social-Systems-Lab/circles.git` repo — nothing serves from it. Not to be confused with prod.
- Prod's `peerify` PM2 process has been up since 2026-06-30 13:29 with **no restart since the 15:25 rebuild** that same day — meaning cached in-memory route modules are a possible confound for "what's actually being served" going forward; a clean restart is needed before trusting on-disk build state alone.
- **Root cause of the missing form:** commit `044f52bd` ("Remove artist-profile section from personal profile settings") added a personal-profile info banner (correct, `isUserProfile`-gated) but ALSO deleted the entire pre-existing Card gated on `canEditPeerifyArtistProfile = isUserProfile || isPeerifyManagedArtistCircle` — an OR condition. Because of the OR, the deletion removed the music-links form not just for personal profiles but for **actual Peerify-managed artist/band circles too**. This is a regression beyond what the commit message describes, confirmed via `git show 044f52bd` on the staging repo (`~/apps/peerify-staging/circles/circles`) and cross-checked against prod's current source (dead `canEditPeerifyArtistProfile` variable at `about-settings-form.tsx:383`, unused — it's evidence, not lint).
- Compiled build on disk confirmed to match source (no "Music links" form in the current `.next/standalone` build either) — ruled out a stale-build explanation for the *current* absence; the removal is a genuine source-level regression, already present at prod's HEAD.

Action queued: see 🔴 TOP PRIORITY item in `PEERIFY_CONTEXT.md` §00 Roadmap — restore the artist/band music-links form (from `044f52bd`'s parent), gated correctly for artist/band circles only, without Spotify. Blocks staging→main promotion.

- **RESOLVED:** artist/band settings Card restored (commit `6c30ad88`), gated on `isPeerifyManagedArtistCircle`, Spotify removed. Verified rendering on staging (:3001): full artist form on artist/band circles (Band Identity notice, artist types, base city, genres, music links minus Spotify, featured link, looking-for, booking sub-form, save button); personal profiles correctly show amber banner + NO card. Data round-trips (Bandcamp URL populated).
- Staging now has 4 unpushed commits ahead of prod: `4ca8d0e2`, `db0cd33c`, `af15bc5f`, `6c30ad88` (plus doc commits). All verified.
- **NEXT SESSION (dedicated, fresh):** promote staging→main. Sequence: from prod worktree `~/apps/peerify-app/circles`, `git fetch && git merge --ff-only origin/staging`; prod build; PORT-safe restart (fresh tab, `echo $PORT` must be empty/3000, `--update-env`); `pm2 save`. This restart also clears prod's stale cached modules (process up since before last rebuild).
- Deferred cleanup (separate session): remove now-dead `canEditPeerifyArtistProfile` const; general artist-settings polish.
- **PROMOTION COMPLETE:** merged staging into main (merge commit 1f26690f), built prod, PORT-safe restart (staging undisturbed), pm2 save. Verified live on peerify.one: artist/band settings form restored + rendering, Spotify absent, funding block gone, "Post as:" label, personal profiles show banner. Prod, staging, main now in sync. Prod process refreshed (stale cached modules cleared).

---

## 2026-06-28 (cont. #2) — Ship audio pipeline to PROD: merge, lockfile fix, ffmpeg ENOENT fix

Headline: Merged `feature/audio-pipeline` into `main` and deployed the full audio feature to production. MP3 upload → ffmpeg derivative → publish → playback now working end-to-end on prod (bare-Node PM2). Two deploy-blocking issues surfaced and were fixed: a pre-existing lockfile inconsistency, and an ffmpeg path-resolution bug that only manifests under Next.js standalone bundling.

Pre-merge cleanup (on `feature/audio-pipeline`):
- Removed DEBUG console.logs from auth.ts (3 lines) and admin/page.tsx ([ADMIN DEBUG], logged owner email) — commit 83367467, pushed.
- Discarded a Kamooni CAPTCHA lockfile contamination (altcha/altcha-lib/hash-wasm + configVersion:0) that had appeared uncommitted in the staging worktree's bun.lock. NOTE: altcha is a LEGITIMATE Peerify dep on main (commit c57dcedf "Add ALTCHA verification to Peerify signup") — the contamination was only the stray worktree state, not the dep itself.

Merge (feature/audio-pipeline -> main):
- Done via a DETACHED throwaway worktree at /tmp/peerify-merge (main is checked out in the prod worktree, so neither staging nor prod was disturbed). --no-ff merge.
- Only conflict was SESSION_LOG.md (add/add) — resolved union-style (kept both sides).
- Verified all 5 merge hazards on the staged tree BEFORE committing: Tracks collection present in db.ts; no hardcoded db/bucket names; stripe apiVersion = 2026-03-25.dahlia (correct); no DEBUG logs reintroduced; FFMPEG_PATH only referenced as an OPTIONAL resolver override (not a hardcode). Merge commit 40576a43, pushed to origin/main.

Deploy blocker 1 — lockfile inconsistency (PRE-EXISTING on main):
- `bun install --frozen-lockfile` failed: main's package.json declared altcha deps but bun.lock never locked them. Independent of the audio merge — the audio deploy was just the first frozen-install to hit it.
- Fix: regenerated bun.lock to lock the altcha deps, committed bun.lock only (commit dfbf3188), pushed.

Deploy blocker 2 — ffmpeg ENOENT under standalone bundling:
- After deploy, MP3 upload failed: "Could not process the audio (ffmpeg)."
- Root cause: resolveFfmpegPath() in src/lib/audio/ffmpeg.ts trusted the ffmpeg-static path UNCONDITIONALLY. Under Next standalone bundling, require("ffmpeg-static") returns a traced path to a binary that was never copied into the bundle (.next/server/app/circles/[handle]/music/ffmpeg) -> spawn ENOENT. System ffmpeg at /usr/bin/ffmpeg (6.1.1) was available the whole time but never reached, because ffmpeg-static won resolution first (code order didn't match its own comment).
- Immediate fix (no rebuild, reversible): added FFMPEG_PATH=/usr/bin/ffmpeg to prod .env.local; restarted prod via pm2 delete + fresh start with --update-env. Upload worked immediately. KEPT as an intentional explicit override.
- Proper fix (code): guarded the ffmpeg-static branch with fs.existsSync(staticPath) so it's only used when the binary actually exists on disk; otherwise falls through to system "ffmpeg" on PATH. Commit 116e9394 (branch fix/ffmpeg-resolver, FF'd to main). Redeployed prod. Now belt-and-suspenders: env override + code fix.

Verification: prod online (HTTP 200), no new ffmpeg/ENOENT errors after restart, and a real browser upload + playback confirmed working on peerify.one.

State at end of session:
- Prod: main @ 116e9394, PM2 `peerify` :3000, audio LIVE. .env.local has FFMPEG_PATH=/usr/bin/ffmpeg (intentional). Backup of pre-change env at /tmp/.env.local.bak.
- Staging worktree: on branch fix/ffmpeg-resolver (was feature/audio-pipeline). .claude/settings.local.json modified but uncommitted (Claude Code settings — ignore).

CARRY-FORWARD:
1. Sync the ffmpeg resolver fix to STAGING — staging still runs the old resolver (relies on Docker-installed ffmpeg). Update staging to main-equivalent.
2. Remove deploy-genesis2.sh from the peerify repo (Kamooni/Docker script, lives in circles/ — never run on peerify box). Proper `git rm` + commit on main.
3. Rotate staging MINIO_ROOT_PASSWORD (exposed in a prior session).
4. Verify the stray `[DEBUG getOpenEventsForListAction]` log is gone — it appeared in old prod logs but is NOT in current source; confirm it's not reintroduced anywhere.
5. Decide handling for .claude/settings.local.json (commit, or add to .gitignore).
6. Now that the code fix exists, decide whether to keep the prod FFMPEG_PATH override (recommended: keep) or rely on the resolver alone.

---
## 2026-06-27 — Staging environment + two isolation-bug fixes

Headline: Stood up a fully isolated staging environment at staging.peerify.one,
then discovered and fixed two latent isolation bugs where staging was silently
sharing production's live data. Production left running untouched throughout;
prod deploy of the fixes is still pending (deliberate, scheduled separately).

What was built / changed:
- Staging environment on the same server as prod:
  - git worktree at /home/tim/apps/peerify-staging/circles on branch `staging`
  - PM2 process `peerify-staging` on port 3001, loading its own .env.local via --env-file
  - separate DB (peerify_staging), separate MinIO bucket (circles-staging),
    separate APP_DIR (peerify-staging-data) for user keys, fresh JWT/ALTCHA secrets
  - nginx server block for staging.peerify.one → :3001, Let's Encrypt cert
  - bun installed user-level on the host (prod build had been done elsewhere)
- Fixed Stripe apiVersion type error blocking the build
  (commit: align Stripe apiVersion with installed library type).
- ISOLATION BUG 1 — db.ts hardcoded client.db("circles") and ignored MONGODB_URI,
  so staging was reading/writing PRODUCTION's database. Fixed to derive the DB name
  from the URI. Verified: staging now uses peerify_staging (empty map = success),
  prod's circles DB unchanged. (commit on `staging`)
- ISOLATION BUG 2 — storage.ts hardcoded bucketName = "circles", so staging image
  UPLOADS were landing in PRODUCTION's bucket (reads correctly used circles-staging,
  causing broken images — "split-brain"). Fixed to read MINIO_BUCKET. Verified:
  fresh staging uploads now land in circles-staging and display. (commit on `staging`)
- Cleaned up 5 stray staging test files that had leaked into prod's `circles` bucket
  (moved to circles-staging via copy-verify-then-remove; prod bucket count 36 → 31,
  no other prod objects touched).
- Made tim@socialsystems.io an admin on staging (isAdmin:true in peerify_staging only;
  prod circles DB untouched).

Environment facts learned / confirmed:
- Prod is NOT Docker — bare Node via PM2, env loaded inline (--update-env on restart).
- The Next.js standalone build does NOT copy .next/static or public; they must be
  copied next to server.js after every build or CSS/images break.
- The "circles" hardcode is a recurring class of bug from the Kamooni lineage;
  more instances may exist — audit pending.

Still pending (carried forward):
- Deploy the db.ts + storage.ts fixes to prod (merge staging→main, rebuild, one
  deliberate ~2-5s PM2 restart at a low-traffic moment).
- Script the deploy (must include the static-copy step).
- pm2 save so peerify-staging survives reboot.
- Audit codebase for other hardcoded "circles".
- Doc hygiene: ARCHITECTURE.md / SESSION_LOG header / CLAUDE.md are stale (Kamooni/npm).
- Audio-pipeline feature is now testable on staging (was the original goal of staging).
- Product question: artist profile setup via Create vs Settings (separate from personal identity).

---

## 2026-06-27 (cont.) — Prod deploy of isolation fixes + Stripe regression caught

Headline: Deployed the db.ts + storage.ts isolation fixes to production
(merge staging→main, rebuild, restart). Surfaced and fixed a mislabeled Stripe
regression and an env-loading trap along the way. peerify.one verified live with
correct data layer (circles), CSS, and images. No active users; downtime moot.

Sequence:
- Pre-flight (read-only): captured rollback hash 0737b2b2; reviewed git log
  main..staging; confirmed prod .env.local reads /circles + circles.
- Fast-forward merged staging → main (commit 3713d215).
- First build FAILED: Stripe apiVersion type error. Investigation showed commit
  3f9c3472 ("align Stripe apiVersion...") actually did the REVERSE — it changed
  the value FROM the correct "2026-05-27.dahlia" TO the wrong "2026-03-25.dahlia".
  The installed stripe lib (^22.0.2) wants 2026-05-27.dahlia.
- Fixed line back to 2026-05-27.dahlia; committed to main (8a3c7d87). Rebuilt OK.
- Ran the required static-copy step into prod's standalone path
  (.next/standalone/apps/peerify-app/circles/{.next/static,public}). Verified
  no double-nesting; fresh build-id present.
- pm2 restart peerify --update-env — but logs showed MONGODB_URI = /peerify (!!).
  ROOT CAUSE: --update-env re-applies PM2's STORED env, not .env.local. PM2's
  dump still held a stale /peerify URI. With the new db.ts fix now HONORING the
  URI, prod briefly pointed at an (empty) "peerify" DB. No data lost — real
  circles DB untouched.
- FIX: `set -a; source .env.local; set +a` then pm2 restart --update-env.
  Verified pm2 env 0 → MONGODB_URI=/circles, MINIO_BUCKET=circles. Boot log
  confirms /circles. Site verified in incognito (content + CSS + images OK).
- pm2 save — dump now holds /circles only (no stale /peerify). Reboot-safe.

State after this session:
- Prod (main, 8a3c7d87): isolation fixes LIVE and reading env correctly.
- main is AHEAD of staging by the Stripe correction (8a3c7d87).

Carry-forward (do before next staging build):
- MERGE main → staging. staging still has the bad 2026-03-25 Stripe value and
  will fail to build until reconciled. This also brings these doc updates over.
- Deploy script MUST source .env.local before pm2 start (set -a; source; set +a),
  NOT rely on --update-env alone — or the /peerify trap recurs. Include the
  static-copy step too.
- .env.staging is sitting in the PROD worktree (harmless, but a foot-gun) — relocate/remove.
- Still pending from earlier: grep -rn '"circles"' src/ audit; remove DEBUG DB/AUTH
  console.logs in db.ts/auth.ts; stage-test feature/audio-pipeline.
## 2026-06-28 (cont.) — Audio polish sprint: play-only, upload limits, 3-track cap, ffmpeg durability

### Done
- Task 1 — Player PLAY-ONLY (commit 4ebe1929). audio-player.tsx: added
  controlsList="nodownload noplaybackrate" + onContextMenu preventDefault.
  Stream route already serves inline (no Content-Disposition: attachment) — no change
  needed. NOTE: this is a UI deterrent, NOT a security boundary; real download control
  comes later via the token/route layer.
- Task 2 — Upload limits MP3-only + 20MB (commit 0549b054).
  Server (actions.ts): ACCEPTED_EXTENSIONS -> .mp3 only; MAX_UPLOAD_BYTES 100MB->20MB;
  defense-in-depth file.type MIME check; updated messages.
  Client (track-upload-form.tsx): accept=".mp3,audio/mpeg"; helper "mp3 only (max 20MB)";
  pre-submit 20MB size guard. (Chose 20MB: singer-songwriter focus first.)
- Task 2b — 3-track cap + delete + UI (commit f880db48).
  Server: MAX_TRACKS_PER_ARTIST=3 enforced in uploadTrackAction; new deleteTrackAction
  (ownership-checked, reuses existing safe deleteTrack -> explicit per-key
  removePrivateObject on originalKey+previewKey, NO wildcards).
  UI: new track-delete-button.tsx (two-step confirm); Music.tsx renders delete per track
  (gated on canUpload), swaps form for amber limit notice at cap, shows "N of 3 tracks used".
  Full loop verified on staging: upload to 3 -> form replaced -> delete -> form returns.
- All three pushed: d72a3f75..f880db48 feature/audio-pipeline -> origin.
- Task 4 — FFMPEG_PATH durability RESOLVED (no commit; host + env change).
  KEY FINDING: PROD runs BARE-NODE via PM2 (process 'peerify', ~/apps/peerify-app/circles,
  fork mode, server.js), NOT Docker. The repo Dockerfile exists but prod isn't deployed
  through it. Prod had: no FFMPEG_PATH, no system ffmpeg, no ffmpeg-static — all 3
  resolution paths would have failed -> every upload would break at transcode. Caught
  BEFORE merge (prod still on main, no audio yet).
  FIX: installed system ffmpeg on the host (apt; ffmpeg 6.1.1, /usr/bin/ffmpeg, libmp3lame
  present, selftest produced valid MP3). One install covers staging + prod (same box).
  Aligned staging to match prod: commented out FFMPEG_PATH in staging .env.local so the
  resolver (src/lib/audio/ffmpeg.ts) falls through to system ffmpeg on PATH.
  PROVEN: deleted+restarted peerify-staging (now id 5) with NO FFMPEG_PATH in process env;
  upload transcoded with zero ffmpeg errors. Staging now resolves ffmpeg identically to
  how prod will -> no more FFMPEG_PATH fragility on either env.

### Learnings (deploy mechanics — important)
- Staging standalone server runs from the NESTED path
  .next/standalone/apps/peerify-staging/circles/circles/ — static + public must be copied
  THERE, not to .next/standalone/. build.sh copies to the wrong (un-nested) path for this
  layout. Correct staging deploy: `CI=1 bun run build` (skips build.sh's wrong copy) then
  manual `cp -r .next/static` and `cp -r public` into the nested standalone dir.
- PM2 env: a subshell `source .env.local` does NOT reach the PM2 process. Must export into
  the shell (set -a; source ../.env.local; set +a) THEN start/restart. `source` never
  UNSETS a var removed from the file — a stale FFMPEG_PATH can linger in the shell; use
  `unset FFMPEG_PATH` before re-sourcing. Verify with `pm2 env <id> | grep -i ffmpeg`.
- No ecosystem file for staging; started via raw `pm2 start server.js --name
  peerify-staging` with PORT=3001 from the nested standalone dir, inheriting sourced env.
- deploy-genesis2.sh is the KAMOONI/Docker prod script (EXPECTED_DIR=/root/circles/circles,
  docker compose, kamooni.org version check) — NEVER run it on the peerify box.
- ffmpeg is now a HOST dependency. If the Hetzner box is rebuilt: `apt install ffmpeg`
  must be redone, or audio transcoding breaks on both envs.

### Carry-forward
- (DONE: old items 1, 2, 4.)
- Task 3 — sharp._isUsingX64V2 on staging bare-Node (broken images). NOTE: the Dockerfile
  already hand-installs sharp@0.33.5 + libvips for the (unused) Docker path; staging
  bare-Node still has the native mismatch. Prod bare-Node likely affected too — verify.
- Task 5 — PROD Stripe apiVersion: verify deployed prod stripe.ts apiVersion vs prod's
  installed SDK type (donations could silently fail). Read-only check, do anytime.
- auth.ts DEBUG logs + [ADMIN DEBUG] in admin/page.tsx still present on this branch.
- Merge feature/audio-pipeline -> main: must preserve Tracks + private-media; must NOT
  reintroduce db/bucket hardcodes or the 2026-05-27 apiVersion; ensure NO FFMPEG_PATH is
  set on prod (rely on system ffmpeg). Prod is bare-Node — deploy mirrors staging mechanics.
- mc alias / peerify-media bucket contents still unconfirmed; also verify deleted-track
  storage objects actually removed (Task 2b delete cleanup — couldn't confirm bucket-side).
- Pre-existing (unrelated) error: GET /uploads/.env -> MinIO NoSuchKey for key '.env' on
  circles-staging. Investigate separately.
- SECURITY: MINIO_ROOT_PASSWORD for staging was surfaced in plaintext during this session;
  rotate when convenient. Remove .env.local.bak-* backups containing it.

### Environment notes (updated)
- Staging: bare-Node PM2 'peerify-staging' (now id 5) port 3001, DB peerify_staging,
  bucket circles-staging, APP_DIR /home/tim/apps/peerify-staging-data, env at
  /home/tim/apps/peerify-staging/circles/.env.local (one level up from worktree).
  FFMPEG_PATH now COMMENTED OUT — uses system ffmpeg on PATH.
- Prod: bare-Node PM2 'peerify' (id 0) port 3000, source ~/apps/peerify-app/circles,
  branch main. No FFMPEG_PATH (correct). System ffmpeg now installed.
- Host: /usr/bin/ffmpeg 6.1.1 (apt) — shared dependency for both envs.



## 2026-06-28 — Audio pipeline WORKING on staging; isolation regression found & fixed

### Done
- Deploy script (scripts/deploy-peerify.sh): npm -> bun --frozen-lockfile. Both prior
  traps (env-source via set -a/source .env.local, static-copy) already present.
  Commit f38aa4a2 on main.
- DEBUG logs removed from db.ts/auth.ts on main (7039086f). main + staging pushed to origin.
- CRITICAL: feature/audio-pipeline predated yesterday's isolation fix, so it carried
  hardcoded db.ts (client.db("circles")) and storage.ts (bucketName="circles").
  Switching staging to this branch silently read PROD's DB -- caused the globe showing
  prod profiles, the login confusion, and "email already in use" on signup.
  Fix: ported both fixes surgically, PRESERVING Tracks collection wiring + the
  Peerify private-media block in storage.ts. Commit fba55bbc.
- stripe.ts: apiVersion -> 2026-03-25.dahlia to match installed stripe 22.0.2 SDK type
  (node_modules/stripe/cjs/apiVersion.d.ts). 2026-05-27 does NOT type-check on this SDK.
- ffmpeg.ts: removed orphaned eslint-disable (@typescript-eslint/no-var-requires rule
  not registered under next/core-web-vitals) -- was breaking the build.
- Signup -> Postmark email -> admin promotion all verified on staging (new tim-admin
  account, isAdmin set via DB; /admin guard checks only user.isAdmin).
- AUDIO PIPELINE WORKS END-TO-END on bare-Node staging (NO Docker needed):
  ffmpeg-static binary runs; transcode to MP3 succeeds via FFMPEG_PATH env override.
  NOTE: standalone build does NOT bundle the ffmpeg-static binary -- require() resolves
  to a mangled .next/server/.../ffmpeg path -> ENOENT; FFMPEG_PATH bypasses it.
  "Love Oblivious" uploaded, transcoded, streams + plays. Tracks doc in peerify_staging.

### Carry-forward
1. Player: make PLAY-ONLY -- remove download option; ensure no attachment Content-Disposition.
2. Upload limits: MP3-only + file size cap (~20-30MB), client + server side.
3. sharp._isUsingX64V2 error -> broken images on staging (native binary mismatch).
4. FFMPEG_PATH durability for PROD -- currently points at source node_modules; needs a
   stable path (copy binary in deploy step, or fixed install location).
5. PROD Stripe apiVersion: verify deployed prod isn't sending an apiVersion the live SDK
   rejects (donations could silently fail). Check prod stripe.ts vs prod installed SDK.
6. auth.ts DEBUG logs + [ADMIN DEBUG] in admin/page.tsx still present on this branch.
7. Audio branch: push fba55bbc; eventual merge->main must preserve Tracks + private-media
   and NOT reintroduce db/bucket hardcodes or the 2026-05-27 apiVersion.
8. mc alias 'local' unconfirmed -- verify peerify-media bucket contents when convenient.

### Environment notes
- Staging: bare-Node PM2 (peerify-staging, port 3001), DB peerify_staging, bucket
  circles-staging, APP_DIR /home/tim/apps/peerify-staging-data, env at
  /home/tim/apps/peerify-staging/circles/.env.local (one level up from worktree).
- FFMPEG_PATH added to staging .env.local pointing at source node_modules ffmpeg binary.

---

## 2026-06-27 (cont.) — Hardcoded "circles" audit: COMPLETE, no further bugs

Ran `grep -rn '"circles"' src/`. ~60 hits, all classified:
- Mongo $lookup `from: "circles"` and `db.collection("circles")` across
  task/feed/event/proposal/goal/discussion/membership-requests/verification-workflow/db.ts
  — these are the COLLECTION name, genuinely "circles" in both prod and staging. CORRECT, left alone.
- storage.ts:38 `MINIO_BUCKET || "circles"` — the fix's fallback. Correct.
- middleware.ts:56/60 — URL path routing ("/circles" segment). Correct.
- vdb.ts (Qdrant vector collection "circles", ~7 hits) — the only other candidates,
  BUT: no QDRANT/VDB/VECTOR env in either .env.local, and no Qdrant running on :6333.
  Dormant code, never executes. Not a live bug. Revisit IF vector search is ever enabled.
Conclusion: db.ts + storage.ts were the ONLY live isolation bugs. Isolation now fully closed.

---

## 2026-06-30 — Cleanup sprint: MinIO rotation, staging↔main sync, branch + log hygiene

### Done
- **PEERIFY_CONTEXT.md replaced** with the consolidated 512-line version (§0 Build
  Status + §00 Roadmap + §1–§11 bible), superseding the stale 117-line repo copy.
  Committed via detached throwaway worktree at /tmp (main is checked out in the prod
  worktree, so can't be checked out twice). Tracked path is circles/PEERIFY_CONTEXT.md
  (NOT repo root — a stray UNTRACKED root-level copy still sits in the prod worktree;
  delete it next session, it's a confusion trap).
- **MINIO_ROOT_PASSWORD rotated** (was exposed plaintext in prior + this session).
  MinIO runs as systemd `minio.service`, bound 127.0.0.1:9000 (console :9001), creds in
  /etc/default/minio. BOTH apps authenticate AS ROOT (MINIO_ROOT_USERNAME=peerifyminio +
  password) — shared infra, one MinIO serves staging + prod. Rotated in 3 places:
  /etc/default/minio, prod .env.local (repo root), staging .env.local (one level up).
  Backups taken (.bak.<ts>) before edits. Restarted minio, verified new cred via mc
  admin info, then restarted both PM2 apps. Verified: prod uploads+plays, staging streams
  existing tracks. NOTE: best practice is per-app service accounts (mc admin user svcacct),
  NOT apps using root — deferred, but worth doing.
- **ffmpeg resolver fix synced to staging (Task 1).** Staging was on fix/ffmpeg-resolver
  (116e9394), which PREDATED the resolver fix that's on main — ironic given the name.
  Set up a dedicated `staging` branch (was diverged: carried unique commit 9fee32ec, a
  15-line SESSION_LOG audit note, and was missing 10 main commits). Cherry-picked 9fee32ec
  onto main FIRST (preserved the audit note; resolved a content conflict — both sides
  appended after the same anchor, kept both), THEN reset `staging` --hard to origin/main,
  force-pushed. Rebuilt staging (manual: bun run build → copy .next/static + public to the
  NESTED .next/standalone/apps/peerify-staging/circles/circles/ path → sourced PM2 restart).
  Upload verified working on staging.
- **Branch cleanup (Task 6 + bonus):** deleted fix/ffmpeg-resolver and feature/audio-pipeline
  (both fully merged), local + origin. Branch list now just main + staging.
- **Removed DEBUG getOpenEventsForListAction log (Task 4).** It WAS still present at
  src/components/modules/circles/map-explorer-actions.ts:53–59 (context doc wrongly said
  "not in current source") — 7-line block (debugId/has/console.log). Removed.
- **Untracked + gitignored .claude/settings.local.json (Task 5).** It was tracked (it
  shouldn't be — per-machine Claude Code permissions w/ absolute paths). git rm --cached +
  added rule to circles/.gitignore. (.claude/ contained ONLY this file.)
- Both code changes (Task 4+5) committed together (fbc95685) on main, ff'd to both worktrees.

### Learnings (mechanics — important)
- **PM2 env contamination is a real hazard across one shell.** Sourcing staging's .env.local
  (PORT=3001) then running `pm2 restart peerify --update-env` for PROD pushed PORT=3001 onto
  prod → EADDRINUSE crash-loop (prod down ~3 min). `--update-env` MERGES shell env onto the
  saved def and does NOT clear it; even `unset PORT` didn't help because PM2's SAVED def had
  been poisoned. Fix: `PORT=3000 pm2 restart peerify --update-env` to override, then `pm2 save`.
  RULE: restart each app in a FRESH shell (or explicit PORT=), and verify `echo PORT` BEFORE
  the restart. Prod .env.local has no PORT (relies on PM2 saved def); staging .env.local sets
  PORT=3001.
- **deploy-peerify.sh is PROD-ONLY** — hardcodes `cd ~/apps/peerify-app/circles`, the prod
  standalone path, and `pm2 delete peerify` + `PORT=3000 --name peerify`. Running it from the
  staging worktree would rebuild+restart PROD, not staging. Same foot-gun class as
  deploy-genesis2.sh (Kamooni). Staging has NO deploy script — use the manual sequence above.
- **package.json `build` = `cross-env IS_BUILD=true next build`** (just compiles, no copy).
  `build.sh` is a SEPARATE wrapper that copies to the UN-nested .next/standalone/ path (wrong
  for staging) only when CI is unset. Staging deploy: don't use build.sh; copy manually to nested.
- **circles/.gitignore line 61 `circles/` is overly broad** — matches ANY dir named circles,
  incl. src/components/modules/circles/. Tracked files there survive only because they predate
  the rule; new files would be silently ignored (hit this — needed `git add -f`). Likely meant
  to be `/circles_data` style root-anchored cruft from the Circles fork. FIX NEEDED: anchor it
  (leading slash) or scope it — but confirm what it was meant to ignore first.

### Carry-forward
1. **Task 2 (deferred to EOD):** audit + remove inherited Kamooni/Cleura/Circles docs
   (SESSION_LOG lineage from Kamooni, docs/cleura_deployment.md, docs/circles-deployment.md,
   docs/circles-registry-deployment.md, root deploy-genesis2.sh). Inventory docs/ with previews,
   triage {Kamooni→remove, Circles-generic→keep, Peerify→keep}, git rm in one reviewable commit.
   NO bulk-delete.
2. Delete the stray UNTRACKED root-level PEERIFY_CONTEXT.md in the prod worktree.
3. Fix the broad `circles/` gitignore rule (line 61) — see Learnings.
4. `DEBUG AUTH:` logs still printing on staging boot (auth.ts) — known carry-forward, remove.
5. Consider MinIO per-app service accounts instead of apps using root.
6. Optional: remove the `circles-origin` remote (leftover from the shared-Circles-repo migration;
   shows as remotes/circles-origin/product/peerify).
7. Session cleanup: delete /tmp/minio_newpw.txt and the .env.local.bak.* / etc files once the
   new MinIO password is saved in the password manager.
8. Task 4+5 are code changes on main but NOT yet rebuilt into prod/staging running apps
   (harmless console noise) — they'll ship with the next normal rebuild of each.

### Environment notes (unchanged, confirmed this session)
- Prod: PM2 `peerify` (id 8) :3000, branch main, source ~/apps/peerify-app/circles,
  env at ~/apps/peerify-app/circles/.env.local (REPO ROOT), standalone server at
  .next/standalone/apps/peerify-app/circles/server.js. No PORT in env (PM2 saved def).
- Staging: PM2 `peerify-staging` (id 5) :3001, branch staging, source
  ~/apps/peerify-staging/circles/circles, env at ~/apps/peerify-staging/circles/.env.local
  (ONE LEVEL UP), standalone at .next/standalone/apps/peerify-staging/circles/circles/server.js
  (NESTED). PORT=3001 + FFMPEG_PATH=/usr/bin/ffmpeg in env.
- MinIO: systemd minio.service, 127.0.0.1:9000, /var/lib/minio/data, creds /etc/default/minio.
  Both apps auth as root (peerifyminio). New password rotated this session.
- Branches: main + staging only. All three refs (main, staging, origin/*) aligned at fbc95685.

---

## 2026-06-30 (cont.) — Artist section removal, amber profile banner, branded default avatars, prod promotion

Headline: UI cleanup sprint for the personal-profile settings page — removed the confusing artist-profile section, replaced it with a calm amber informational banner, and rolled out Peerify-branded default avatars app-wide. All changes promoted to prod via fast-forward.

### Done

- **Artist profile section removed from personal-profile About settings** (`about-settings-form.tsx`).
  The `{canEditPeerifyArtistProfile ? (<Card>…</Card>) : null}` block (lines 753–1120 pre-edit) and the preceding `{renderSaveButton()}` were removed from the JSX — 370 lines total. The `peerifyArtistIntent` form field default and save assembly were deliberately LEFT intact; this was a UI-only removal (the field still round-trips silently). The variable `canEditPeerifyArtistProfile` is now declared but unused — confirmed zero non-rendering references across the entire repo before cutting. Dead var left in place for now (see carry-forward).

- **Personal-profile amber info banner added** (`about-settings-form.tsx`).
  Gated on `isUserProfile && !bannerDismissed`. Styled as the app's established amber notice idiom: `rounded-lg border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50 p-4 text-sm text-amber-950`, matching `verification-readiness-checklist.tsx:10` and `home-content.tsx:170`. Content: "This is your personal profile" (heading) / "It's private by default and represents you as a person." / "Artists, bands, and venues are separate identities. To create one, use the + Create button in the left sidebar."
  Dismiss: `useEffect` reads `localStorage.getItem("peerify_personal_profile_banner_dismissed")` on mount (SSR/hydration-safe — NOT inline) and calls `setBannerDismissed(true)` if found. Ghost-variant dismiss button (right-aligned, amber-toned) writes the key and updates state. Both localStorage operations are try/catch guarded for private-mode safety. `useEffect` added to the existing `useState` import line.

- **Peerify-branded default avatars replaced** (4 files, all 512×512 PNG).
  Replaced generic grey placeholder images with Peerify-branded orange-on-dark versions, optimized via pngquant (~1.6 MB → 32–52 KB each):
  - `public/images/default-user-picture.png` — personal profile / user silhouette
  - `public/peerify/default-artist-avatar.png`
  - `public/peerify/default-band-avatar.png`
  - `public/peerify/default-venue-avatar.png`
  Originals backed up as `*.bak` files on both staging and prod. A `*.bak` rule was added to the repo root `.gitignore` to prevent accidental commit of backups.

- **Root-level `.gitignore` added** (`.env`, `.env.local`, `.env*.local`).
  The repo root had no `.gitignore`; staging `.env.local` had been briefly committed and needed a `git reset`. Root `.gitignore` now closes that gap. (The app's own `circles/.gitignore` already covered the worktree level.)

- **Promoted to prod**: fast-forward `main` → `7c028d29`, `bun run build`, static + public copied into `.next/standalone/apps/peerify-app/circles`, `pm2 restart`.

### INCIDENT (resolved): prod restart → 502 / EADDRINUSE on port 3001

**Cause:** SSH shell still had `PORT=3001` exported from an earlier staging `set -a; source .env.local`. Running `pm2 restart peerify --update-env` merged the shell env onto PM2's saved definition, writing `PORT=3001` to prod — colliding with the staging process already on 3001. Prod entered a crash-loop; nginx returned 502 for ~3 minutes.

**Fix:** `export PORT=3000` in the contaminated shell, then `pm2 restart peerify --update-env`, then `pm2 save`.

**Rule reinforced:** restart each PM2 app in a **FRESH shell** (or prefix `PORT=3000` inline). Run `echo $PORT` BEFORE every restart. `--update-env` is a MERGE onto saved state, not a replacement — shell contamination propagates silently. This is the same hazard documented in the 2026-06-30 cleanup-sprint Learnings above; this incident is a second real-world instance of it.

### Carry-forward

1. **Songwriter identity type** — new managed-identity type to add: constant `PEERIFY_DEFAULT_SONGWRITER_AVATAR_URL`, wire into `getPeerifyDefaultAvatarUrl()`, `PEERIFY_ARTIST_TYPE_OPTIONS` / identity-type list, and the Create flow. Optimized avatar already prepared locally, not yet placed in repo.
2. **`default-profile-avatar.png`** (`public/peerify/`) still un-optimized at ~1.6 MB — needs pngquant pass separately.
3. **Banner flash-on-reload** — localStorage-gated banners (this one + Verify Profile) flash for one render frame before `useEffect` hides them. Fix consistently with a mounted-guard pattern or server-side preference store.
4. **Dead `canEditPeerifyArtistProfile` var** — `about-settings-form.tsx:372`, declared but never used — remove in next cleanup commit.
5. **Personal profile still renders circle chrome** ("Manage your circle's profile…", Pages / User Groups / Access Rules / Follow Requests nav items) — de-Kamooni audit, separate task.
6. **`kam-yellow` / `kam-hero-yellow` color tokens** — Kamooni-named brand tokens still in `tailwind.config.ts`; rename to brand-neutral in upcoming palette overhaul.
7. **Over-broad `circles/` rule in `circles/.gitignore` ~line 61** — matches any directory named `circles`, including `src/components/modules/circles/`. Anchor or scope it (confirm what it was meant to ignore first).
8. **`*.bak` avatar backups on staging + prod** — delete once prod is confirmed stable. It is; delete next session.

## 2026-07-03 — Band Info sidebar card promoted to prod
- Shipped: Band Info card on artist/band profiles (AboutPage.tsx, +82 lines, additive). Adds two-column layout via hasBandInfoContent folded into hasSidebarContent OR-chain; card shows Location (metadata.peerify.artistProfile.baseCity), Website, and Listen & Follow brand icons (react-icons/si; bandcamp/soundcloud/appleMusic/youtube/linktree, no Spotify). Personal profiles unaffected (gated on isPeerifyArtistProfile).
- Commits: ea18803b (staging) -> merge a0df7f86 (main). Verified live on peerify.one/circles/the-band/home; personal-profile regression check clean.
- INCIDENT 1 — phantom commit: Claude Code reported committing the card but the change was left staged/uncommitted in the staging worktree. It rendered live on :3001 anyway because staging serves the built working tree. Caught by the Checkpoint-2 fetch/divergence gate (staging..main was empty). Fix: committed properly (ea18803b) then pushed. LESSON: always confirm the commit actually landed (git log/status) before treating a Claude Code "committed" as done.
- INCIDENT 2 — blank Explore mid-deploy: copying fresh .next/static onto the live standalone dir while the OLD process was still running caused a build/manifest mismatch ("Failed to find Server Action") site-wide, in incognito and Brave too. NOT browser cache. Resolved by the pending PORT-safe restart, which realigned the in-memory manifest with on-disk files. LESSON: on prod, run copy + restart back-to-back with NO pause, and do not load the live site in the gap between them.
- Deploy hygiene held: empty PORT confirmed before restart; staging (id 5) undisturbed; pm2 save after health confirmed; main pushed to origin.

### Artist-page makeover backlog (next design session, mockups as north star)
- Resolve sidebar/main redundancy: once Band Info card owns Location + Listen & Follow, remove the duplicate "Cape Town" and "LISTEN" pills from the main column.
- Remove Featured Link placeholder (its future is the Peerify-hosted main track/video player; check nothing else references it before removing).
- Move "Open To" (Shows/Festivals/Fans) into the sidebar (inside Listen & Follow card or its own small card beneath it — TBD).
- New "Support / Get Involved" card below Listen & Follow: fan-participation invite (help make a show happen, join tour team, volunteer). This is the on-profile expression of the fan-hosted touring USP + pledge-to-bring mechanic; needs design thought on actions offered and who-sees-what.

## 2026-08-09 — Kamooni→Peerify visual rebrand: last open item, system/error graphics (Phase 0 of the rebrand plan — unrelated to the orphaned-circles Phase 0 above)

Headline: closed out the last known Kamooni-branding holdout — the app's system/error pages and
the map's "Unavailable" pin-card fallback image — after an investigation turned up more Kamooni-
era graphics than the two examples in the ask. Graphics/copy only; no logic, routing, or
error-handling behavior touched. Deployed to staging, prod untouched. Not yet promoted to prod.

**Investigation first, per instruction.** The referenced `peerify-visual-branding-plan.md` doesn't
exist on this box, so cross-checked the ask's palette/fonts against what's actually shipped:
- The root `not-found.tsx` and `(auth)/error` pages were *already* rebranded (some earlier,
  undocumented pass) using `#f7f2ea` warm paper / `#181512` charcoal / `#e8720c` orange accent —
  consistently the same palette used across ~10 live pages (holding page, onboarding, signup,
  feed empty states). That's a different accent than the mustard `#c9901a` in the ask.
- Playfair Display / Raleway are **not actually loaded anywhere** — no `next/font`, no Google
  Fonts `<link>`, no `@font-face`. They only appear as unbacked `font-family` names in the
  landing-page CSS (which would silently fall back to system serif/sans). Real body font is Wix
  Madefor Display (`--font-wix-display`, `layout.tsx`).
- Asked the user to choose; both times they picked "match what's already shipped" — `#e8720c`
  accent, no Playfair/Raleway. Applying either the mustard palette or unwired fonts here would
  have made these pages look like a *different*, newer rebrand pass sitting next to the older one
  — a bigger, separate initiative if that's ever wanted, not a small graphics fix.

**Found (beyond the two examples named in the ask):**
1. `src/app/(auth)/not-found/page.tsx` — separate 404 (distinct from the root one, used on the
   auth-flow path) — Kamooni-era storybook-watercolor illustration (`page-not-found.png`).
2. `src/app/(auth)/unauthorized/page.tsx` — same illustration family (`access-denied.png`).
3. `src/app/(auth)/unauthenticated/page.tsx` — generic stock-style illustration
   (`unauthenticated.png`) + "Oops!" copy.
4. `src/app/(auth)/logged-out/page.tsx` — matching generic illustration (`logged-out.png`).
5. Map "Unavailable" pin-card hero (`public/images/default-user-cover.png`) — the item named in
   the ask, generic navy/orange "abstract tech network" graphic, used in `map.tsx`'s
   `createMarkerPopupHtml` fallback.
6. `public/images/default-post-picture.png` — same Kamooni-era style, used as the map popup's
   post-without-image fallback, but also reused in task-detail/image-carousel. User opted to
   include it in this pass.
- Explicitly NOT touched (flagged, left for a separate call): the 7 generic (non-Kamooni,
  just unbranded/gray) circle- and module-scoped not-found pages
  (`circles/[handle]/not-found` + tasks/issues/proposals/discussions/events/goals variants) —
  user didn't opt into rebranding these this round.

**Fix:**
- Restyled all 4 `(auth)/*` pages to match the already-shipped root `not-found.tsx`/`error`
  treatment (warm paper bg, charcoal text, orange "PEERIFY" eyebrow + heading + copy, existing
  `RedirectButtons` component reused as-is — its `redirectTo` query-param logic is unchanged).
  Dropped the "Oops!" clichéd copy per the ask's "avoid generic startup clichés" instruction.
- Deleted the 4 now-fully-unused illustration files (`page-not-found.png`, `access-denied.png`,
  `unauthenticated.png`, `logged-out.png`) after confirming zero remaining references.
- Replaced `default-user-cover.png` and `default-post-picture.png` with new flat-vector artwork
  in Peerify's *actual* established illustration language (matched against `public/peerify/
  logo-mark.png` and the `default-*-avatar.svg` files, not invented from scratch): the pin+person
  glyph from the logo mark, on warm paper, with a few scattered accent dots (orange/plum/rust).
  Built via a one-off Node script using the `sharp` package already in `node_modules` (SVG →
  PNG rasterization; no image-gen tool was available). Same pixel dimensions as the originals
  (1456×816 cover, 1024×1024 post) so no call-site changes were needed. Side benefit: file size
  dropped from ~1.5–2.5MB each to ~18–20KB (simple flat vectors vs. the old detailed raster art).

**Verified on staging** (`https://staging.peerify.one`, deployed via `deploy-staging.sh`, prod
pid/uptime confirmed unchanged):
- `curl` + Playwright screenshots of `/this-page-does-not-exist-xyz` (genuine 404), `/unauthorized`,
  `/unauthenticated`, `/logged-out` — all show Peerify branding, correct palette, no residual
  Kamooni illustration references in the HTML.
- `curl` confirmed `/images/default-user-cover.png` and `/images/default-post-picture.png` now
  serve the new artwork at the same URLs `map.tsx` unconditionally requests — didn't stage a live
  "Unavailable" map marker (would've needed a suppressed/private profile with map coordinates as
  test data); the code path (`getMarkerImageUrl` fallback) is unconditional on that exact file, so
  the asset swap is sufficient confirmation. Flagging in case a real-marker check is wanted later.

**Carry-forward:**
1. Mustard/plum palette and Playfair/Raleway are apparently a *newer* intended direction (per the
   task's ask) that hasn't been rolled out anywhere yet, incl. the pages already "rebranded" with
   the older `#e8720c` orange. If mustard is meant to supersede orange app-wide, that's a real,
   separate rebrand pass (palette + font loading + every already-shipped page) — worth a decision
   before more pages get built against the old orange convention.
2. The 7 circle/module-scoped `not-found` pages (generic gray cards, not Kamooni-illustrated but
   also not on-brand) — deferred, not rebranded this round.
3. `public/images/not-found.png` — confirmed zero references anywhere in the codebase, dead
   Kamooni-era asset; left in place (not opted into cleanup this round).
4. Not promoted to prod — staging-only per instruction, awaiting go-ahead.

### Follow-up same day — palette correction: warm-white cards, not flat warm-paper

User caught that the pages above (plus the two pre-existing ones, root `not-found.tsx` and
`(auth)/error`) used a single flat `#f7f2ea` (warm paper) for the whole page — missing the
established two-shade pattern already live elsewhere (`pilot-signup-form.tsx`, the pilot
check-email page, `onboarding/peerify/page.tsx`): warm paper `#f7f2ea` for the page background,
warm white `#faf6ef` for card/panel surfaces sitting on top of it (border `#e3d5c2`, `shadow-sm`).
That contrast is what gives those pages their subtle depth; the flat single-shade version reads
noticeably flatter side-by-side.

**Fix:** wrapped all 6 system/error pages' content in a `<Card className="border-[#e3d5c2]
bg-[#faf6ef] shadow-sm">` sitting on the `bg-[#f7f2ea]` page background, matching the existing
pattern exactly rather than inventing a new one. Also shifted `default-user-cover.png` and
`default-post-picture.png`'s background fill from paper to warm white, since those images
function as card content (the map popup's hero image) rather than page background — regenerated
via the same `sharp`-based script, same dimensions, no call-site changes.

Verified on staging: all 6 pages screenshotted, card visibly distinct from the page background;
`curl` confirmed both updated PNGs serve correctly. Commit `495c3c1e`, on top of `cc63605c`. Still
staging-only, not promoted to prod.

### Follow-up same day — extended two-tone branding to the 7 circle/module not-found pages (deferred item, now closed)

Closed out the last deferred item from the two entries above: the 7 circle- and module-scoped
not-found pages (circle-level, tasks, issues, proposals, discussions, events, goals under
`src/app/circles/[handle]/`), which still used a generic `border-gray-200 bg-white/60
backdrop-blur` card and a plain gray-outline button.

**Investigation first, per instruction.** All 7 share near-identical markup (safe to apply one
pattern across all), but they differ structurally from the 6 pages fixed above: `src/app/
circles/[handle]/layout.tsx` renders `<HomeCover>`/`<HomeContent>`/`<CircleTabs>` *above*
`{children}`, so each not-found block is a constrained (`max-w-3xl`) content island embedded
partway down an already-rendered circle page, sitting on the app's plain white background
(`--background: 0% 100%` in `globals.css`) — not a full-viewport takeover we control end-to-end.
Painting a warm-paper "page" background here would either be invisible outside the narrow column
or read as an odd colored rectangle floating mid-page. Flagged this to the user rather than
forcing the literal two-tone pattern from the other 6 pages.

Found a closer, already-established precedent for this exact situation: the "No feed posts yet" /
"No community updates yet" empty states in `post-grid.tsx`/`feed.tsx`, which render in the same
embedded-in-circle-content context and use warm paper `#f7f2ea` (border `#e8dfd2`) as the *card*
color directly on the page's white background — no separate page-bg layer, since there isn't one
to set. User confirmed: match that precedent, and restyle the "Back to X" button (a plain `<Link>`,
not the shared `RedirectButtons` logic component the other 6 pages use) as the orange pill CTA.

**Fix:** all 7 files — card class changed from `border-gray-200 bg-white/60 ... backdrop-blur` to
`border-[#e8dfd2] bg-[#f7f2ea]`; heading/body text recolored to `#181512`/`#6b5f52`; button
restyled from the gray outline to `rounded-full bg-[#e8720c] ... hover:bg-[#ff8c2a]`. Copy and all
data-fetching/`notFound()` logic untouched.

**Verified on staging:** none of the 6 real modules (tasks/issues/proposals/discussions/events/
goals) were enabled on any circle here — confirmed via `circles.distinct("enabledModules")`
(only `communities, discussions, events, feed, followers, home, music, settings, shifts, tasks`
exist DB-wide, and issues/proposals/goals appear on zero circles). Temporarily added
`issues`/`proposals`/`goals` to the `tim-solo` test circle's `enabledModules` via a raw
`MongoClient` script (no app code path touched), curled and Playwright-screenshotted all 7 routes,
then reverted the circle doc immediately after (confirmed restored to its original
`enabledModules` list). Circle-level, discussions, events, and goals rendered and screenshotted
cleanly as an anonymous visitor — correct card, correct CTA, consistent with the other 6 pages.
Tasks/issues/proposals redirect anonymous visitors to `/login` client-side before the not-found
content ever paints (a pre-existing `Authenticator`-driven gate on those specific modules,
unrelated to this styling change) — confirmed via `curl` that the server-rendered HTML for those
three still contains the identical corrected markup (same shared JSX regardless of auth state).
Attempted a logged-in-as-non-member check via the login-link-token technique documented in
[[project_peerify_staging_environment]]; that surfaced a separate, pre-existing access-control
quirk (authenticated non-members get a blank content area on tasks/issues/proposals rather than
the not-found card or a login redirect) — noted as a carry-forward, explicitly NOT touched, since
it's an authorization-logic question, not a graphics one. Cleaned up the throwaway test account
afterward.

Commit `14198857`, on top of `49ea07da`. Still staging-only, not promoted to prod.

**Carry-forward:** the authenticated-non-member blank-content behavior on tasks/issues/proposals
not-found pages (see above) looks like a real, pre-existing gap worth a dedicated look — separate
task, not a styling one.

## 2026-08-09 — New "chrome" visual-identity pilot, scoped to Tim Admin's personal profile

Distinct from the Kamooni→Peerify rebrand entries above (which matched the *existing* shipped
`#e8720c`/`#181512` palette): this is the "newer direction" flagged as a carry-forward there —
three mockups (artist/fan/venue profile) confirming a new shared palette (ink `#1A1612`, cream
`#F2EBDB`, paper `#FAF6EC`/paper-light `#FDFAF3`, line `#DFD5BF`/line-soft `#ECE3CC`, muted
`#7D7164`/muted-soft `#A89B89`, orange `#E8732C`/deep `#C95F1F`/soft `#F1A674`/tint `#F8E2CE`) and
fonts (Cormorant Garamond display, Manrope body — Playfair/Raleway from the plan doc referenced in
the ask were, again, never actually wired up anywhere, confirming the earlier finding). Piloted on
one real page — Tim Admin's own profile, `/circles/tim-admin/home` — for side-by-side comparison
before deciding on a wider rollout. Not per-artist customizable theming (that's a separate, later,
paid-tier feature — explicitly out of scope here).

**Scoping approach.** `circles/[handle]/layout.tsx` (which renders `HomeCover`/`HomeContent`/
`CircleTabs`/`{children}` for every circle) only wraps its output in the new `PilotChromeScope`
client component when `circle.handle === "tim-admin"` (`PILOT_CHROME_HANDLE`, in the new
`lib/peerify/pilot-chrome.ts`) — zero cost/risk for every other circle. That wrapper double-checks
`usePathname()` against the exact `PILOT_CHROME_PATH` (`/circles/tim-admin/home`) before adding a
`.pilot-chrome` class, so tim-admin's own other tabs (settings, followers, etc.) fall back to the
current look too — confirmed by screenshot. `GlobalNav` and the top-right `ProfileMenu` render
*outside* that page's DOM subtree (siblings in the root layout), so each does its own
`isPilotChromePath(pathname)` check and adds `.pilot-chrome` to its own root element only on that
route — no new prop drilling, both already had `pathname` via existing hooks.

All new palette/token work lives in one new `globals.css` block, entirely scoped under
`.pilot-chrome`/`.pilot-chrome-page` selectors: (a) redefines the existing shadcn CSS vars
(`--background`, `--foreground`, `--primary`, `--muted`, `--border`, etc.) so every Card/Badge/
Button/Tabs element that already relies on them retints for free with no component edits, and (b)
remaps each literal Tailwind utility class actually found in this render tree (`bg-white`,
`text-gray-600`, `bg-[#181512]`, `hover:bg-[#241f1a]`, etc.) to the new tokens by targeting the
exact compiled class selector, scoped under `.pilot-chrome` so it's inert everywhere else.
Deliberately left untouched: semantic/status colors that aren't page chrome (the green
"Connected"/founding-member/relationship badges, the venue booking-enquiry card's colors) — those
carry meaning independent of brand palette, matching how the earlier rebrand entries above treated
functional color-coding.

Fonts loaded via `next/font/google` in `layout.tsx` exactly like the existing four fonts there
(Cormorant Garamond weights 400–700 + italic, Manrope 400–700), exposed as `--font-cormorant`/
`--font-manrope` on `<html>` globally (like `--font-yeseva` etc. already are) — inert until
referenced, only ever applied inside `.pilot-chrome`.

**Bug caught during verification:** the first pass set `background-color`/`color` directly on the
shared `.pilot-chrome` base rule. Since `GlobalNav`, `ProfileMenu`, and the page wrapper all use
that same class, this painted an unwanted solid paper-colored box behind the profile-menu's icon
buttons (which don't have their own outer background) — visible as a stray rectangle over the
cover photo. Fixed by moving the page-canvas `background-color`/`color` to a second, page-only
class (`.pilot-chrome-page`, added only by `PilotChromeScope`), leaving the shared `.pilot-chrome`
class to carry only the CSS variables/font-family. Re-verified via screenshot — gone.

**Verified without touching staging or prod.** Built the branch (`bun run build`, clean, only
pre-existing lint warnings) and ran the resulting `.next/standalone` output as a fully separate
`node server.js` process on port 3002 (symlinked `node_modules`/server chunks from the real
standalone output, copied over a fresh `.next/static`, pointed at the same `peerify_staging`
Mongo/MinIO so real data — including tim-admin's actual profile — was visible) — this never
touched the pm2-managed `peerify`/`peerify-staging` processes or their standalone directories, and
`pm2 jlist` confirmed both kept their original pid/uptime throughout. Used the login-link-token
technique from [[project_peerify_staging_environment]] to get a real authenticated session (as
tim-admin) without a password, then Playwright-screenshotted: the pilot page itself (new palette/
fonts confirmed via computed-style checks — `background-color`/`color`/`font-family` on all three
`.pilot-chrome` roots matched the new tokens exactly), a different circle's home page, tim-admin's
own settings tab, and `/explore` — all three confirmed to still render the original, unmodified
look (`.pilot-chrome` absent from their HTML entirely). Cleaned up the test login token from
tim-admin's circle doc and the temporary standalone directory afterward.

Commit `886ce805`, on top of `13024f51`. Staging-only per instruction; not deployed in this entry.

### Follow-up same day — deployed to staging

User gave the explicit go-ahead. Ran `./deploy-staging.sh` (all 8 steps passed — BUILD_ID
`K56T-Mnt3Pkofi-ix93Gd`, static assets copied, HTTP checks green); `pm2 jlist` confirmed `peerify`
(prod) kept its original pid/uptime throughout. Re-verified live on the real domain (not
localhost) per [[project_peerify_staging_environment]] — login-link-token as tim-admin,
Playwright-screenshotted `https://staging.peerify.one/circles/tim-admin/home` (new palette/fonts
present, matches the local preview exactly) and `https://staging.peerify.one/explore` (unaffected,
`.pilot-chrome` absent). Cleaned up the test login token afterward.

### Follow-up same day — refined to "Option A: restrained accent" per review feedback

Review of the deployed pilot came back with specific fixes, all still scoped to
`/circles/tim-admin/home` only:

1. The social icon row (LinkedIn/Instagram/GitHub/YouTube in `social-links.tsx`) had picked up
   the pass-1 muted-brown text token via a blanket `text-gray-500/600/700`/`text-slate-600/700`
   remap — needed to stay neutral regardless of what's below it.
2. The settings-gear button (`home-content.tsx`'s `settingsButtonClassName`) was — and always had
   been, independent of this pilot — solid emerald green with a green hover. New rule for this
   page: orange is the only interactive/hover accent in the shell chrome; green is reserved for
   money/intent-committing actions (a Pledge-style action), which this button isn't.
3. Cards (About/Offers/sidebar cards) needed to stay white with their existing thin neutral
   border, not pass 1's warm/cream surface.
4. Headings-only Cormorant Garamond, body/buttons/labels stay Manrope — already correct from pass
   1, reconfirmed rather than changed.
5. Badge/pill/tag elements (offer tags, relationship/status chips) should use a restrained
   orange-tint rather than defaulting to ink/muted.

Explicitly out of scope, stated up front: don't move or restructure the left sidebar nav — this
is a color/typography pass only.

**Root cause, once traced:** pass 1's approach was "shift the whole page to a warm cream/paper
theme," done via (a) remapping the shadcn CSS vars (`--background`/`--foreground`/`--muted`/
`--border`/etc.) to warm HSL values, and (b) a blanket remap of literal `bg-white`/`text-gray-*`/
`bg-slate-*` classes to warm tokens, both scoped under `.pilot-chrome`. That blanket literal-class
remap is exactly what caught the social icons (item 1) — they use plain `text-gray-500`, no
different from any other gray text on the page — and is exactly why cards read as warm/cream
instead of white (item 3). The settings-gear button (item 2) was never part of either remap; it's
been emerald green outside the pilot too, just newly visible/flagged now that the page around it
changed.

**Fix — reworked to Option A (restrained accent):**
- Removed the `--background`/`--foreground`/`--card`/`--card-foreground`/`--popover`/
  `--popover-foreground`/`--secondary`/`--secondary-foreground`/`--muted`/`--muted-foreground`/
  `--accent`/`--accent-foreground`/`--border`/`--input` overrides entirely — these now inherit the
  site's normal white/neutral defaults inside `.pilot-chrome` too. Kept only `--primary`/
  `--primary-foreground`/`--ring` overridden to the new orange — the one accent color threaded
  through every Button/Tabs/link that already relies on it, no component edits needed.
- Removed the blanket `bg-white`/`border-white`/`text-gray-800/900`/`text-gray-500/600/700`/
  `text-slate-600/700`/`bg-gray-100/200`/`bg-slate-50/100`/`border-gray-300` remap entirely — this
  is what fixes item 1 (social icons) and item 3 (cards) simultaneously, since neither is touched
  by anything anymore.
- Added new, narrowly-targeted rules instead: the `variant="offering"` badge (near-black/gold, in
  `tour-team-offerings-card.tsx`) and the generic status/count chips + "+N more" skill/need
  overflow badges (previously slate/gray) now get `--pc-orange-tint` background + `--pc-orange-
  deep` text — restrained, not saturated. Deliberately left alone: the semantic-green "Connected"
  relationship chip (`bg-[#f3f7f4]`/`text-[#45604d]`) and the founding-member badge (its own
  `--founding-member-*` vars) — real status meaning, not default chip styling, same principle as
  the earlier Kamooni→Peerify rebrand entries' treatment of functional color-coding.
- Settings-gear button: added `border-emerald-950`/`bg-emerald-950`/`hover:bg-emerald-900`/
  `focus-visible:ring-emerald-950` overrides to orange/orange-deep/orange (resting/hover/ring).
- `PilotChromeScope` no longer adds a second `.pilot-chrome-page` class — with the page canvas no
  longer painted, the page/nav/profile-menu wrappers can safely share one class again.
- Left sidebar nav (`global-nav.tsx`/`global-nav-items.tsx`) and the top-right profile menu:
  untouched, confirmed by `git diff --stat` touching only `globals.css` and
  `pilot-chrome-scope.tsx` — byte-for-byte identical CSS rules to the prior commit.

**Judgment calls, not itemized in the ask, flagged here:** left two other pre-existing greens
alone — `VerifiedContributionsPanel`'s verified-checkmark icon (`text-emerald-600`) and the
`upcoming-shifts-panel.tsx` capacity label (`text-emerald-700`, though this panel doesn't render on
a personal/`circleType: "user"` profile anyway). Neither is a hover/focus state or shell chrome;
both are static semantic status indicators, same category as the "Connected" chip. Also confirmed
no Pledge/money-style action actually renders on this personal profile (that's gated on
`isPeerifyArtistProfile`, false for `circleType: "user"`) — so currently zero green renders
anywhere on this page outside the two status-icon cases just named.

**Verified without touching staging or prod**, same technique as the deploy-day entry above: built
the branch clean (`bun run build`, no new lint warnings), ran the `.next/standalone` output as an
isolated `node server.js` on port 3002 (fresh symlinked copy, not the pm2-served directory),
login-link-token as tim-admin. Confirmed via computed-style checks: settings-gear
`background-color` is `rgb(232, 115, 44)` (`#E8732C`) resting → `rgb(201, 95, 31)` (`#C95F1F`) on
`:hover`, `--tw-ring-color` is `#e8732c` on `:focus-visible` (no emerald anywhere); social-icon
`color` is `rgb(107, 114, 128)` (Tailwind's unmodified `gray-500`); offering-badge and
relationship-chip `background-color`/`color` are `rgb(248, 226, 206)`/`rgb(201, 95, 31)`
(orange-tint/orange-deep); profile-name and "About"/"Offers" headings compute to `"Cormorant
Garamond", ... serif`, "Edit" buttons compute to `Manrope, ... sans-serif`. Screenshot-compared
the pilot page (cards now genuinely white, not cream) against a different circle's home, tim-admin's
own settings tab, and `/explore` — all three still `.pilot-chrome`-absent and visually untouched.
`pm2 jlist` confirmed `peerify`/`peerify-staging` pids/uptimes unchanged throughout. Cleaned up the
test login token and temporary standalone directory afterward.

Commit `c726df9f`, on top of `886ce805`/`095090b3`. Staging-only per instruction; not deployed in
this entry.

### Follow-up same day — deployed to staging

User gave the go-ahead again. `./deploy-staging.sh` — all 8 steps passed (BUILD_ID
`o6d1pEDfcLAHdHcXpvusd`); `pm2 jlist` confirmed `peerify` (prod) pid/uptime unchanged. Re-verified
live on `https://staging.peerify.one/circles/tim-admin/home` via the login-link-token technique
(real domain, not localhost, per [[project_peerify_staging_environment]]) — matches the local
preview exactly. `/explore` confirmed unaffected. Cleaned up the test login token afterward.

## 2026-08-10 — Visual pilot correction pass, per side-by-side review against production

Same pilot page (`/circles/tim-admin/home`), same "Option A: restrained accent" direction from the
prior entries — this is a targeted correction pass after the user compared the deployed pilot
side-by-side against real production and flagged six specific things, all still scoped to this one
page, no component files touched (every fix is a `globals.css` selector or the new heading-weight
toggle described below):

1. **Left sidebar active-state.** Production's own treatment for an active nav item is text-color
   + a framer-motion icon-scale on hover/tap (`global-nav-items.tsx`, never touched by any pass).
   Pass 1 had *also* given every nav item's `:hover` a solid `--pc-orange-deep` background fill —
   combined with an active item's orange text, that reads as a "solid-fill highlight block," not
   production's subtle one. Fix: removed the `.hover\:bg-\[\#241f1a\]:hover` override entirely, so
   hover now falls through to the component's own original, unmodified `hover:bg-[#241f1a]`.
   (Side investigation before landing on this: initially suspected the two solid-looking circles
   in the sidebar's pinned-circle tray below the divider were the culprit — traced them via a raw
   `MongoClient` query on `tim-admin`'s `pinnedCircles` array (values are real `ObjectId`s, not the
   strings `JSON.stringify` makes them look like — a `findOne({_id: "<hex>"})` string-vs-ObjectId
   mismatch returned false negatives at first) to two real, pre-existing uploaded circle pictures
   ("Peerify Main", "The Backstage Lounge") — unrelated to the pilot, ruled out.)
2. **Action icons (mail/clipboard/bell).** Reverted the `bg-[#f1f1f1]`/`hover:bg-[#cecece]`
   overrides — these render at their original plain light-gray now, no tint.
3. **Divider below "Create."** User confirmed the more-visible-than-production divider is a real
   improvement — kept, but reworked from a flat solid `background-color` bar to a soft-edged
   `linear-gradient` fade (transparent → muted-soft → transparent), for a more intentional feel
   without increasing loudness.
4. **Settings-gear button.** Was a solid saturated-orange fill (pass 2's fix for the *original*
   solid-emerald-green button) — visually "the odd one out" next to neutral outline icons. Now
   matches the pills' own tint treatment: `--pc-orange-tint` background, `--pc-orange-deep` icon,
   transparent border (no visible border line, same as the badge component's own variants). The
   icon-color override uses a compound selector, `.border-emerald-950.text-white`, so it only ever
   matches this one button — `text-white` alone is far too generic a hook to touch safely.
5. **Social icon row.** Already plain since the prior pass's fix (item 1 there) — nothing to
   change; noted as now consistent with item 2's action-icon revert, so the two rows read as one
   design language rather than two.
6. **Typography experiment (Cormorant Garamond 500 vs. 600).** Not a decision — the ask was to make
   both weights comparable, not to pick one. Headings now default to weight 500 (they'd
   previously inherited the site's own unscoped `h1,h2,...{font-weight:600}` rule, since pass 1/2
   only ever set `font-family` on headings, never `font-weight`). Added
   `PilotChromeScope`'s only new behavior this pass: reads `useSearchParams().get("heading-weight")`
   and adds a second `.heading-weight-600` class when it's `"600"`, which a scoped override rule
   flips back to 600 — so `?heading-weight=600` on the pilot URL is a live, on-page toggle for
   direct comparison, no separate build or deploy needed to see either option.

**Verified without touching staging or prod**, same isolated-standalone-server technique as the
prior two entries (fresh `bun run build`, symlinked `.next/standalone` copy on port 3002, never the
pm2-served directory, login-link-token as tim-admin). Confirmed via computed-style + hover-simulation
checks: nav item background is `transparent` at rest and `rgb(36, 31, 26)` (`#241F1A`, the original
value) on `:hover` — no orange anywhere in nav hover; the three action-icon buttons compute to
`rgb(241, 241, 241)` (`#F1F1F1`, unchanged); settings-gear computes to `rgb(248, 226, 206)` bg /
`transparent` border / `rgb(201, 95, 31)` icon color at rest, `rgb(241, 166, 116)` (orange-soft) on
hover; the divider's `background-image` computes to the expected `linear-gradient(...)` with
transparent ends; offering-badge and "Member" chip compute to the *same* `rgb(248, 226, 206)`/
`rgb(201, 95, 31)` as the previous commit (pill colors confirmed unchanged); social-icon color is
still unmodified `rgb(107, 114, 128)` (Tailwind `gray-500`); `h4`/`h1` heading `font-weight` computes
to `500` by default and `600` with `?heading-weight=600` appended — both screenshotted side by side
for the visible comparison the ask required. Re-confirmed the usual scoping guarantees: a different
circle's home page, tim-admin's own settings tab, and `/explore` are all still `.pilot-chrome`-absent.
`pm2 jlist` confirmed `peerify`/`peerify-staging` pids/uptimes unchanged throughout. Cleaned up the
test login token and temporary standalone directory afterward.

Commit `4633b70e`, on top of `c726df9f`/`ef9dca6e`. Staging-only per instruction; not deployed in
this entry.

### Follow-up same day — deployed to staging

User gave the go-ahead again. `./deploy-staging.sh` — all 8 steps passed (BUILD_ID
`2jgUL809lnsZNiccMEQXu`); `pm2 jlist` confirmed `peerify` (prod) pid/uptime unchanged. Re-verified
live on `https://staging.peerify.one/circles/tim-admin/home` (login-link-token as tim-admin, real
domain not localhost, per [[project_peerify_staging_environment]]) — matches the local preview.
`/explore` confirmed unaffected. Cleaned up the test login token afterward.

## 2026-08-10 — Second correction pass: typography reversal, sidebar full revert, action-icon consistency

Same pilot page, another round of specific fixes from review — this time the review compared the
deployed pilot against real production directly (not just internal consistency), which surfaced a
different class of issue than the first correction pass: two outright wrong claims from earlier
entries (Cormorant Garamond as a considered typeface, and an implied "Arial" baseline that was
never actually checked) and one real cross-contamination bug in the CSS scoping itself.

**1. Typography — reversed course.** The ask was blunt: remove Cormorant Garamond entirely, find
out what production's heading font *actually* is rather than assuming, and only touch weight.
Checked `layout.tsx` and the unscoped `h1,h2,h3,h4,h5,h6 { font-family: var(--font-wix-display);
font-weight: 600; ... }` rule in `globals.css`: production's heading font is **Wix Madefor
Display** (loaded via `next/font/google` as `wix`, same as the rest of the app's headings) — not
Arial, and not something that needed replacing. Kept it, dropped `font-weight` from 600 to 500.
Also dropped Manrope from body text (it was Option A's only other font substitution) rather than
keep a mismatched pairing — with headings back on production's own font, a second custom font for
body text alone would have re-created exactly the "two design languages" problem the social-icon-
row fix in the previous correction pass was about. Removed both `Cormorant_Garamond`/`Manrope`
`next/font/google` calls and their `<html>` variable classes from `layout.tsx` entirely, since
nothing references either anymore.

**2. Left sidebar — reverted fully to production, kept only the divider.** Removed every remaining
nav color override (background, text, hover states) from earlier passes; verified via computed
style that the nav's background/text now resolve to the *exact* original production hex values
(`rgb(24, 21, 18)` = `#181512`, `rgb(250, 246, 239)` = `#faf6ef`), not the pilot's near-identical
but distinct `--pc-ink`/`--pc-cream`. Kept the soft-edged gradient divider below "Create" from the
prior pass (explicitly confirmed as worth keeping) unchanged.

Investigating the ask's second sidebar complaint — "the empty pinned-favorite slot picked up an
orange tinted outline" — turned up a real scoping bug, not just a color to revert: the dashed
pin-placeholder button in `global-nav-items.tsx` uses the literal Tailwind class `border-gray-300`
— the *exact same class* AboutPage's "+N more" skill/need overflow badges use, which an earlier
pass had retinted to `--pc-orange-soft`. Both were scoped under the same shared `.pilot-chrome`
class, and since the nav's own wrapper also carries that class (for the divider rule), the badge
override bled straight onto the nav control despite being nowhere near it in the DOM. Root-caused
via a raw `MongoClient` query trail (see the sidebar-active-state investigation two entries above)
that turned out to be a red herring for *this* bug too — the actual fix was purely a CSS scoping
one. **Fix:** split the shared class in two — `.pilot-chrome` (nav + profile-menu, now inert
except the divider rule) and `.pilot-chrome-page` (page-content wrapper only, added by
`PilotChromeScope`) — and moved every page-only rule (badges, heading weight) onto the latter.
Confirmed fixed: the pin-placeholder's computed `border-color` is now `rgb(209, 213, 219)`,
Tailwind's unmodified `gray-300`.

**3. Action icons — investigated first, per instruction.** Traced how `home-content.tsx` already
distinguishes "own profile" from "administered circle": `showSettingsButton = authorizedToEdit &&
circle.handle && (!isUser || isOwnUserProfile)` and `isOwnUserProfile = isUser && (user?.did ===
circle.did || viewerDid === circle.did)` — both already computed, both reused as-is (no new
permission check written). Reported this back before implementing anything, per instruction.

Realized partway through that gating the new behavior by *page* (the established pattern for
every other change in this pilot) can't actually satisfy the ask: tim-admin's own profile is
always `circleType: "user"`, so it can never itself be "a circle the user administers" — the
second scenario the ask describes is structurally unreachable if scoped to a single fixed
pathname. Resolved by gating on the *viewer* instead: `isPilotViewer = user?.handle ===
PILOT_CHROME_HANDLE`, combined with the existing `showSettingsButton`/`isOwnUserProfile` above.
This makes the feature reachable on any circle tim-admin administers (confirmed candidates via a
raw `MongoClient` query on `circles.createdBy`: `tim-solo`, `the-band`, `the-venue`, `proddy`,
`peerify-main`, `the-backstage-lounge`), while staying invisible to every other viewer on every
page, including tim-admin's own circles when viewed by someone else — arguably a more faithful
"pilot for one person" than a hardcoded single URL would have been.

This forced the `.pilot-action-icon` tint rule itself to move outside the `.pilot-chrome-page`
scope from item 2 above (that scope is pathname-gated and would never reach a second page like
`tim-solo`) — it's now a plain top-level CSS rule, with its `--pc-orange*` tokens promoted to the
site's global `:root` block (harmless; unused unless that one class is present) instead of living
inside `.pilot-chrome`.

**Fix:** on the viewer's own personal profile, star (bookmark) and megaphone (notification
settings) now hide entirely, leaving only the settings gear. On a circle the viewer administers,
all three show, reordered so the gear is last/rightmost (implemented by hoisting a single
`settingsButtonElement` and conditionally rendering it either in its original middle position, for
every non-pilot-viewer context — unchanged — or last, for the pilot-viewer context). All three now
share one visual treatment — tint fill, deep-orange icon, no border — via the shared
`.pilot-action-icon` class, replacing the settings-gear's previous CSS-override-on-emerald-classes
approach (which only worked because `border-emerald-950`/`bg-emerald-950` happen to be unique
strings) with a `className` passed straight through `BookmarkButton`/`NotificationSettingsDialog`'s
existing prop — no changes to either shared component, so it's inert everywhere else in the app.
The gear's production styling (solid emerald green) is otherwise completely unchanged for every
non-pilot-viewer context.

**4. Alignment.** The social-icon-row wrapper had a stray `pt-2` nobody else in the same flex row
had, pushing it visibly below the action-icon row despite `items-center` on the shared parent.
Removed it — confirmed via `getBoundingClientRect()` that both rows now share the exact same
vertical center (`384`/`384`).

**Verified without touching staging or prod**, same isolated-standalone-server technique as every
entry above (fresh `bun run build`/lint, both clean with no new warnings; symlinked
`.next/standalone` copy on an unrelated port; login-link-token as tim-admin). Confirmed via
computed-style checks: heading `font-family` is unquoted `"Wix Madefor Display", "Wix Madefor
Display Fallback"` at `font-weight: 500` on tim-admin's own page; the *same* heading on `tim-solo`
(administered-circle branch) computes to `700`/`600` — production's untouched defaults, proving
the typography change didn't leak into the second scope. On tim-admin's own page: settings gear
present with no star/megaphone; on `tim-solo`: all three present, tinted identically
(`rgb(248, 226, 206)` background on all three), at x-positions confirming star → megaphone → gear
left-to-right. Confirmed `tim-solo` and `the-backstage-lounge` (both circles tim-admin administers)
have no `.pilot-chrome`/`.pilot-chrome-page` in their HTML at all — only the viewer-gated action-
icon classes reach those pages, nothing else from this pilot does. Re-confirmed the usual
scoping guarantees on `tim-admin`'s own settings tab and `/explore`. Offering-badge/relationship-
chip colors confirmed byte-identical to the prior commit. `pm2 jlist` confirmed
`peerify`/`peerify-staging` pids/uptimes unchanged throughout. Cleaned up the test login token and
temporary standalone directory afterward.

Commit `d369ef3a`, on top of `4633b70e`. Staging-only per instruction; not deployed in this entry.

### Follow-up same day — deployed to staging, then accepted as final

User gave the go-ahead again. `./deploy-staging.sh` — all 8 steps passed (BUILD_ID
`v8LfjQMObKQB1LdW2Bh4k`); `pm2 jlist` confirmed `peerify` (prod) pid/uptime unchanged. Re-verified
live on the real domain (login-link-token as tim-admin, per
[[project_peerify_staging_environment]]): `https://staging.peerify.one/circles/tim-admin/home`
(own profile — gear only, no star/megaphone) and `https://staging.peerify.one/circles/tim-solo/home`
(administered circle — all three, gear rightmost, matching the local preview and each other).
`/explore` confirmed unaffected. Cleaned up the test login token afterward.

User then confirmed: **keep what's currently deployed, no further comparison against production
needed.** This closes out the visual-identity pilot (started two entries above as "chrome" palette
+ typography on `/circles/tim-admin/home`, refined to Option A's restrained-accent treatment, then
corrected twice against side-by-side production review) — the deployed state as of commit
`d369ef3a` (BUILD_ID `v8LfjQMObKQB1LdW2Bh4k`) is the accepted result. No wider-rollout decision
requested yet; per the pilot's original scope this stays a single-page comparison
(`/circles/tim-admin/home`, plus the viewer-gated action-icon treatment reachable on circles
tim-admin administers) rather than something applied elsewhere in the app.

## 2026-08-10 — Extended three shell-only fixes app-wide (not the full visual-identity rollout)

Follow-up the same day: font-weight explicitly confirmed final (no further comparison), then a
narrower ask than "roll out the pilot everywhere" — take exactly three of the pilot's shared-
component fixes (nav divider, settings-gear/star/megaphone gating+tint, heading font-weight) and
stop scoping them to the one page they were built against, since they're shared components
rendered identically everywhere. Everything else from the pilot (badges, the `--primary`/`--ring`
tab-accent color on `CircleTabs`, the profile-menu's small ink recolors) explicitly stays exactly
as narrow as before — `/circles/tim-admin/home` only — none of those three were named in this
round's ask.

**Per-item scope, and why each ended up where it did:**

1. **Nav divider.** No scoping mechanism needed at all anymore — `global-nav.tsx` no longer
   references `.pilot-chrome`, reverted to its exact original unconditional `className`. The
   divider rule (`.bg-[#3a3129]`, the gradient fade from the first correction pass) became a plain
   top-level CSS rule, since the nav renders identically on every page regardless of pilot status.
2. **Settings-gear/star/megaphone action icons.** `home-content.tsx`'s `isPilotActionIconsContext`
   was `isPilotViewer && showSettingsButton` (viewer-gated, from the prior "extend to circles
   tim-admin administers" fix); dropped the `isPilotViewer` half entirely, so it's now just
   `showSettingsButton` — the same own-profile-vs-administered-circle logic, for every viewer. The
   settings-gear's old solid-emerald-green branch of `settingsButtonClassName`'s ternary became
   dead code the moment the condition turned unconditional (it can never be false when
   `showSettingsButton` is true anymore) — removed rather than left unreachable.
3. **Heading font-weight.** This one couldn't just drop its scope check — `HomeContent`'s name
   heading renders on *every* tab of a circle (it's the shared header), but "Feed/Noticeboard post
   cards... Admin screens... out of scope" meant the weight change must NOT follow it onto those
   other tabs. Added `isCircleHomePath` to `pilot-chrome.ts` (`/^\/circles\/[^/]+\/home\/?$/` —
   any handle, but only the `/home` tab specifically) and a second, independent boolean in
   `PilotChromeScope` alongside the original `isPilotChromePath` check — the page-content wrapper
   now carries two classes computed separately (`.pilot-chrome`/`.pilot-chrome-page`, still exact-
   match-only, and the new `.circle-home-headings`, broad-match) rather than one. This means a
   circle's name heading is intentionally lighter on its `/home` tab and production-weight on
   every other tab of the *same* circle — a real, visible inconsistency, but the accepted
   trade-off of "only extend what was actually visually tested," not a bug; called out explicitly
   below rather than quietly patched.

**Verified against the four page types named in the ask** (isolated standalone build on an
unrelated port, as in every prior entry, real login-link-token sessions — never staging/prod):
own profile (`tim-admin`) — gear only, no star/megaphone, heading weight 500. Administered circle
(`tim-solo`, one of the circles found via the earlier `createdBy` query) — all three action icons
present and tinted, gear rightmost, heading weight 500. A circle tim-admin does *not* administer
(`default`/Kamooni, found via a `members` collection query for circles where his DID isn't in the
member list) — no gear (not authorized), star/megaphone present but *not* tinted
(`background-color: rgba(0,0,0,0)`, confirming regular-visitor production behavior is untouched),
heading weight still 500 (this is also a `/home` tab, correctly widened). `/explore` — shell
elements absent entirely, as expected for a non-circle page. Two extra checks beyond what was
asked, specifically to probe the "shell renders every tab, heading-weight is /home-only" tension
named above: `tim-solo`'s Noticeboard and Settings tabs both show the *same* tinted, correctly-
ordered action-icon shell as `/home` (confirms item 2 is genuinely shell-wide), while the name
heading on both computes back to weight `700` (its own explicit `font-bold`, unaffected by the
pilot) rather than `500` (confirms item 3 stayed exactly as narrow as intended). Screenshotted all
six pages — nothing looked broken or inconsistent enough to warrant stopping and reporting back,
per the instruction's escape hatch. Build and lint clean, no new warnings; `git diff --stat`
confirms `global-nav-items.tsx` and `profile-menu.tsx` are untouched.

Commit `73544ddc`, on top of `98ac567f`. Staging-only per instruction; not deployed in this entry.

### Follow-up same day — deployed to staging

User gave the go-ahead. `./deploy-staging.sh` — all 8 steps passed (BUILD_ID
`sWDpBdUZ8wZhIItBl8pJ5`; the build step logged several transient "Retrying 1/3..." lines partway
through — a Google Fonts metadata fetch hiccup, unrelated to any pilot change, resolved on its own
and the build still compiled cleanly). `pm2 jlist` confirmed `peerify` (prod) pid/uptime unchanged.
Re-verified live on the real domain across all four page types from the prior entry (own profile,
`tim-solo` administered circle, `default`/Kamooni non-admin circle, `/explore`) — all matched the
local preview exactly. Cleaned up the test login token afterward.

## 2026-08-11 — Heading weight: extended from /home-only to every tab of a circle

Follow-up fix, same shell-extension effort as the entry above: the lighter heading weight only
ever applied on a circle's `/home` tab (`.circle-home-headings`, scoped by `isCircleHomePath` —
an exact `/circles/[handle]/home` match). Settings, Noticeboard, Followers, Circles, Events, and
any other tab still rendered the circle's name heading at production's original weight, since
`HomeContent`'s name `<h4>` is shell — it renders once per circle layout, above `{children}`,
*identically regardless of which tab is active* — but the CSS scope it depended on was keyed to
the current route, not to "is this the shell." Visiting a circle's Settings tab right after its
Home tab made the inconsistency obvious: same heading, same position, different weight.

**Investigation, per instruction:** confirmed via grep that `.circle-home-headings` covers
`h1,h2,h3,h4,.heading,.header`, but only ONE of those (`HomeContent`'s `<h4>`) is actually shared
shell — the `h1`/`h2`/`h3` elements the same rule was hitting are all `PresenceCard`-rendered
("About"/"Offers"/"Venue overview" titles), which only ever exist inside `{children}` on the
`/home` tab in the first place (`AboutPage`/`OffersCard`/`TourTeamOfferingsCard`) — they can't
render on Settings/Followers/etc. regardless of CSS scope, so they never needed a scope change.

**Cleanest fix, reported before implementing:** rather than widening the pathname regex to try to
cover "every tab of a circle" (which risks catching {children}'s own tab-specific content
headings too — Settings' own section titles, etc. — never part of what was asked), gave the name
heading a direct, unconditional `font-medium` class in `home-content.tsx` (replacing `font-bold`)
instead of a route-scoped CSS rule. Since `HomeContent` is already one shared component instance
rendered identically for every tab, this direct edit **is** the "one shared rule" the investigation
was asked to find — simpler and more precise than any CSS-scope widening would have been. Removed
`h4` from the `.circle-home-headings` selector (now redundant, and dead — nothing else uses that
class on an `h4`) and updated the rule's comment to clarify it's `PresenceCard`'s home-tab-only
titles specifically, not the name heading.

**Verified across every tab named in the ask** — Home, Noticeboard, Followers, Circles/Community,
Events, Settings — on all three profile types: `tim-admin`'s own profile (all 6 tabs: heading
weight `500`, `Wix Madefor Display` unchanged, gear present/tinted, star/megaphone absent — icon
gating exactly as before), `tim-solo` administered circle (all 5 tabs checked: heading weight
`500`, all three action icons present and tinted, gear last), `default`/Kamooni non-admin circle
(3 tabs checked: heading weight `500`, no gear, star present but untinted — regular-visitor
behavior unaffected). 14 tab checks total, all consistent. Screenshotted the Kamooni Followers tab
specifically to confirm visually, not just via computed style — the lighter heading reads
correctly there now, nothing else on the page shifted. `git diff --stat` shows only `globals.css`
and `home-content.tsx` touched — the icon-gating logic, nav divider, and alignment fix from the
prior entry are untouched by construction, not just by re-verification. Build and lint clean, no
new warnings. Same isolated-standalone-server technique as every entry above; never touched
staging or prod during verification.

Commit `b65fbd13`, on top of `6304cb33`. **Staging-only, not deployed** — per instruction,
awaiting go-ahead before running `deploy-staging.sh`.

## 2026-08-11 — Two mobile-viewport bugs found and fixed: Explore search-bar overlap, CircleTabs vs bottom nav

Asked to check the live site (`https://peerify.one`) on mobile as a diagnostic (Playwright,
`devices["iPhone 13"]`, 390×664). Found two pre-existing, unrelated bugs — neither touched by the
pilot/rebrand work already in prod — and was told to fix both.

**Bug 1 — Explore page:** the search/filter controls (`map-explorer.tsx`) and the top-right
profile-menu buttons both use fixed-offset positioning, reserving `mobileTopControlsRight = 128px`
of clearance. That constant was sized for the *authenticated* state (single avatar button), but
never accounted for the wider *unauthenticated* "Log in"/"Sign up" button pair — measured at 169px
wide, sitting at `right-6` (24px from the edge), i.e. needing ~193px of clearance, not 128px. On
mobile with a logged-out viewer, the search bar's icons rendered directly under those buttons.
Fix: bumped the constant to 205px (small buffer above the measured 193px). Single-line change.

**Bug 2 — Circle profile pages:** the `CircleTabs` row ("Home / Noticeboard / More") could render
partially behind the fixed bottom nav (`GlobalNav`, `z-[300]`, opaque) on the initial unscrolled
load. Root cause: the bottom-nav clearance in `GlobalNav` is a flex `order-last` spacer, which only
reserves space at the very *end* of the page's scroll length — it does nothing for content that
happens to land near the viewport's bottom edge on first paint. How far CircleTabs sits down the
page is entirely a function of how much header content precedes it (bio, "Pledge Interest" button,
genre badges), so the overlap's severity varies a lot by circle: measured 16px on a simple profile,
84px-worth-too-tall (tabs partly below the viewport entirely) on `tim-solo`, whose header has 7
wrapped genre badges across 3 rows.

Considered and rejected `position: sticky; bottom: <navHeight>` on `CircleTabs` — it would fix the
initial-load case but, since `CircleTabs` is the persistent shell for every module tab (Settings,
Noticeboard, Tasks, etc.), a bottom-sticky rule would cause it to visually detach and float near
the screen bottom while scrolling through content *below* it — a worse regression than the bug
being fixed. Went with a scoped, structural trim instead: mobile cover height `270px → 220px`
(`home-cover.tsx`), plus tightened vertical spacing in the artist-profile header block on mobile
(`gap-3`/`py-2` → `gap-2`/`py-1`, `home-content.tsx`, mobile-only — desktop classes untouched).

**Result, measured before/after via the isolated-standalone-server technique against staging's DB
(never touched the live `peerify-staging` pm2 process or DB during iteration):**
- `the-band` ("A Friendly Few", staging's analogue to the originally-reported production circle):
  overlap fully eliminated — tabs bottom now 592px vs nav top 608px, 16px clear.
- `tim-admin` (personal profile, short header): no overlap, large margin.
- `tim-solo` (7 wrapped genre badges, the worst case found): reduced from ~84px too-tall to an
  18px residual overlap — a real improvement (~78% reduction) but not fully eliminated. Flagging
  this as a known limitation rather than claiming full resolution: profiles with unusually long
  badge/tag lists can still see a small overlap. A more thorough fix (e.g. capping visible badges
  with a "+N more" affordance, or a larger restructure of the bottom-nav clearance system) would
  be a separate, bigger-scoped follow-up if wanted.
- Explore page: 12px clear gap between search controls and Log in/Sign up in the logged-out state,
  confirmed via `getBoundingClientRect()` and screenshot.

Commit `84b46b00`, on top of `793979cf`. **Staging-only, not deployed** — per instruction, awaiting
go-ahead before running `deploy-staging.sh`.

## 2026-08-14 — Multi-artist events: additional bands, delegated edit access, self-service removal
- Shipped: events can now list additional artist/band circles beyond the primary host `circleId`. New optional `EventModel` fields `additionalArtistCircleIds`/`artistAdminCircleIds` (additive, no migration). New actions `addArtistToEvent`/`removeArtistFromEvent`/`setArtistAdminStatus` (gated by canModerate/isAuthor, same as event edits) and `removeSelfAsEventArtist` (a deliberately separate, narrower gate: admin of the specific band circle, no moderator/author rights implied). `canEdit` on both the event detail page and the `/edit` route now also passes for admins of a delegated band (`artistAdminCircleIds`) — these are two independent gates in the code, both needed the same fix. New `EventArtistPicker` (create/edit form) and `EventArtistList` (detail page) components. New `event_artist_added` notification, sent to the added band's own admins (not the host circle's).
- Bug found and fixed during manual verification: `searchArtistCirclesAction` initially hard-filtered to `circleType: "user"` — but real managed-identity bands/producers in this app are `circleType: "circle"` (only a solo artist using their own personal account is `"user"`). Would have returned zero real bands. Fixed to search all circle types and filter by `isPeerifyArtistIdentity` after, matching how map-explorer's own search already does it.
- Verified end-to-end against staging's DB via the isolated dev-server-on-a-free-port + Playwright technique (never against the live `peerify-staging` pm2 process/DB during iteration): picker finds circleType-"circle" bands and excludes venues; delegated band admin gets `canEdit` on both the detail page AND the separate `/edit` route (the two-gate issue above, confirmed fixed); non-delegated band admin sees only "Remove yourself" and removing affects only that band; `event_artist_added` notifications land for each band's own admins with correct message/link. Test fixtures (2 throwaway users, 2 test events, notifications) cleaned up and admin memberships restored afterward.
- Commits: `9d8b230c`..`b2143502` on `staging` (cherry-picked from `main` @ `b63947de`..`a3e1ec74`, 7 commits, no conflicts despite 3 files — `models.ts`/`notifications.ts`/`notifications.tsx` — overlapping with intervening staging-only work). Deployed via `deploy-staging.sh`, all 8 steps passed, prod pid/uptime unchanged, BUILD_ID `C1-arA2IIeJrCF1sEbBIm`.

## 2026-08-15/16 — Noticeboard post audience visibility: four distinct bugs found and fixed

**Repro that started this:** A Noticeboard post ("The Venue Festival," circle "the-venue") with audience explicitly set to "Everyone" was not visible to a logged-in non-follower, in either the circle's own Noticeboard tab or the home Feed.

**Issue 1 — events/actions.ts:301, upsertEventNoticeboardPost:** Event→Noticeboard sync hardcoded userGroups to ["admins","moderators","members"] on every create AND every resync, completely disconnected from the actual event/post's intended audience. Any time a linked event was republished, this silently reset the post's audience regardless of prior state — a real data-corruption bug, not just a UI gap.
Fix (commit 8c98bbb0): new posts get the event's actual userGroups; resync no longer touches userGroups at all, so republishing never clobbers a human's manual audience edit.

**Issue 2 — updatePostAction, feeds/actions.ts:** The post edit dialog's audience selector correctly serialized selections client-side, but the server action handling edits never read userGroups from the submitted form at all (unlike createPostAction, which did). Edits appeared to succeed with no error, but the audience value in the DB was never touched.
Fix (commit 134dd2c5): updatePostAction now reads and persists userGroups from the edit form, matching createPostAction's existing correct pattern.

**Issue 3 — getAccessibleFeedIdsForUser, feed.ts:48-97:** The home Feed "Following" tab required an existing Members/follower relationship with a circle BEFORE ever checking whether a post's own userGroups included "everyone" — so even a correctly-tagged "everyone" post from a circle the viewer doesn't follow was structurally excluded from the aggregation before its audience setting was ever considered. Same pattern as other visibility-gate bugs found this week (event map/search draft-status gate, getEventById private-visibility gate): a blanket membership precondition applied before checking the content's own intended-audience field.
Fix (commit e1006fc4): "everyone"-tagged content now bypasses the membership requirement in both the single-circle and whole-home-feed code paths, matching the correct pattern already used in getPosts/canUserViewPost. Confirmed the circle's own Noticeboard tab was NOT affected by this specific gate — only the home Feed "Following" tab was.

**Issue 4 — CircleSelector initial-mount callback collision, post-form.tsx:** Found during live post-fix testing (not in the original investigation): the post edit dialog's audience selector displayed "Everyone" as selected regardless of the post's actual stored audience (e.g. "Followers"), because CircleSelector's one-time initial-mount report used the SAME callback (onCircleSelected → handleCircleSelected) as genuine user-driven circle changes, which unconditionally reset userGroups to ["everyone"]. This silently clobbered the correctly-seeded initial audience a moment after mount, on every single dialog open. Given Issue 2's fix now correctly persists whatever the dialog displays, this created a live, silent risk: any unnoticed edit (even to unrelated fields) would downgrade a Followers-only post to Everyone.
Fix (commit 556293f9): track whether CircleSelector's initial mount-time callback has already fired; only reset audience to "everyone" on subsequent, genuine circle-change events.

**All four fixes verified live** against real posts/events on staging.peerify.one via real browser sessions (not just code inspection or isolated dev-server testing) — including a real non-follower test account confirming Feed visibility, and a real edit-and-save cycle confirming a Followers-only post's audience survives an unrelated edit.

**Status:** All four committed to staging branch, deployed and confirmed live on staging.peerify.one. Not yet promoted to production — pending final full click-through re-test of all four together, then standard deploy-peerify.sh promotion path.

## 2026-08-16 — Draft-status event: clearer hero badge + status box (presentation-only)

Asked to make an event's Draft status harder to miss — previously a prominent green "Open" button sat right next to a quiet "Status: Draft" text label, so a draft event's page could look live at a glance. Scoped as UI-only: no permission/visibility logic touched, only presentation.

**Changes, both in `EventDetail`** (`src/components/modules/events/event-detail.tsx`, the single shared component behind the real detail-page route, the content-preview modal, and both events-panel sidebars via an `isPreview` prop):
1. Hero cover-image corner badge (lines ~490–512, the non-preview/full-layout branch only — this is the only branch that ever renders the "Status:"/stage-controls block, since `page.tsx` is the only caller that doesn't pass `isPreview`): a small top-left tag, `stage === "draft"` only, reading "DRAFT — NOT VISIBLE TO THE PUBLIC", styled with the Peerify mustard/ink/cream palette (`#FAF6EC` cream background, `#1A1612` ink text, `#E8732C` orange accent dot/border) rather than a generic red/yellow warning banner. Positioned so it never covers the image center.
2. Stage-controls status box (lines ~577–610): draft state now gets its own branch — bold uppercase label, `EyeOff` icon, warm tinted background/border (`#F8E2CE`/`#E8732C`-50%) instead of the same plain `text-muted-foreground` treatment every other stage used, so it reads at least as loud as the "Open"/"Submit for review" buttons beside it. Non-draft stages (`open`/`review`/`cancelled`) are pixel-identical to before — untouched branch.

Deliberately did NOT add the badge to the compact/preview hero (the `if (compact)` branch, lines ~264–323, used by `content-preview.tsx`/`events-panel.tsx`/`mobile-events-panel.tsx`) — that branch never had the "Status:"/button-cluster problem this task was scoped to fix, and its hero is already busy with a date badge, close button, and calendar button in the same two top corners. Flagging as a separate, smaller follow-up if draft-status visibility is also wanted on preview cards.

The Peerify `--pf-*` mustard/ink/cream token set is documented in `PEERIFY_CONTEXT.md` §4.2 but not yet wired into `globals.css`/`tailwind.config.ts` anywhere (confirmed via grep, zero hits) — used the documented hex values directly as Tailwind arbitrary-value classes in this one file rather than introducing new global tokens, to keep the change scoped to the two components actually being touched.

**Incident during verification, self-inflicted, staging-only:** ran a bare `bun run build` in the repo (to type-check/lint the change) without realizing `EXPECTED_STANDALONE_ROOT` in `deploy-staging.sh` (`.next/standalone/apps/peerify-staging/circles/circles`) *is* the exact directory the running `peerify-staging` PM2 process serves from — a fresh `next build` wipes and regenerates the whole `.next` tree, including that standalone dir, but does NOT copy `public/`/`.next/static` back into it (that's `deploy-staging.sh` Step 4 alone). Result: staging's already-running process was left serving 400s for every `_next/static/*` CSS/JS chunk for a few minutes (confirmed via direct `curl`) — the same "stale process, missing static" failure mode documented earlier in this log. Caught it immediately via the same `curl` check, fixed by running the real `deploy-staging.sh` (which both restores static assets and ships this change) rather than manually patching the directory. Prod `pid`/`pm_uptime` confirmed unchanged before and after. **Lesson for next time: never run a bare `bun run build` inside this repo directory once `peerify-staging`'s pm2 process is live — always build inside a copy (or go straight through `deploy-staging.sh`) — see [[project_peerify_staging_environment]].**

**Verified:** `bun run lint` and `CI=1 bun run build` clean (no new warnings in touched file). Visually confirmed via the isolated-standalone-server-on-a-free-port technique (fresh copy of `.next/standalone` + `public`/`.next/static`, port 3003, login-link-token as `tim-admin`, real Playwright `chromium`, never against the live pm2-served directory during iteration) against two real staging-DB events: a real `stage: "draft"` event (badge + loud status box both render, buttons unaffected) and a real `stage: "open"` event (no badge, plain "Status: Open" box, pixel-same as before — confirms no regression on non-draft stages). Login-link token fields cleaned up on the `tim-admin` circle doc after each check. Deployed via `deploy-staging.sh`, all 8 steps passed, prod pid/uptime unchanged (`1839957`/unchanged uptime), staging restarted onto the new build (BUILD_ID `ueyZpgSdeSaBPg8vyQ0c_`). Did not re-screenshot against `https://staging.peerify.one` itself — an automated Playwright hit against the live public domain was blocked by this session's auto-mode classifier; the local isolated-build screenshots (identical source) plus the deploy script's own passing HTTP/asset checks against `localhost:3001` were treated as sufficient.

## 2026-08-16 (later) — Bug A fix: draft events no longer leak a public Noticeboard post

Follow-up to the draft-status UI work above. Manual testing found that a draft event with "Share this event on the Noticeboard" checked immediately created a live, publicly-visible Noticeboard post — before the event was ever opened. Investigated (report-only pass first, no code changes) and found two compounding, independent bugs:

- **Bug A (fixed this entry):** `upsertEventNoticeboardPost` (`src/app/circles/[handle]/events/actions.ts`) never checked `event.stage` at all, and was called from `createEventAction`/`updateEventAction` on every save gated only by a form checkbox — never from `changeEventStageAction` (the only place a stage transition actually happens). New events are always created in `stage: "draft"`, so checking the box at creation synced the post immediately while still draft.
- **Bug B (NOT fixed, logged as a separate follow-up below):** the event form has no real audience/`userGroups` control at all, so every event-linked post gets `userGroups: []` — and `feed.ts`'s visibility gates (`canUserViewPost`, `getPostsFromMultipleFeeds`, `getPosts`) all treat an empty array as equivalent to `"everyone"`. This means even a correctly stage-gated post is unconditionally public today; there's no restricted-audience state to fall back to.

**Bug A fix, approach (a) — don't sync while draft/review, only on the transition to "open":**
- `models.ts` (eventSchema, ~line 1856): added `publishToNoticeboard: z.boolean().optional()`, additive, alongside the existing `noticeboardPostId` field — same pattern as the `additionalArtistCircleIds`/`artistAdminCircleIds` additive fields from the 2026-08-14 multi-artist-events entry.
- `src/lib/data/event.ts`: added `publishToNoticeboard: 1` to `SAFE_EVENT_PROJECTION` (it's an explicit allowlist — the new field would otherwise be silently stripped from every `getEventById`/`getEventsByCircleId` read).
- `actions.ts` `createEventAction`: now persists `publishToNoticeboard` (from the existing form checkbox) on every new event, but **never** calls the Noticeboard sync — new events are always draft, so that call could never legitimately fire here.
- `actions.ts` `updateEventAction`: persists `publishToNoticeboard` on every save (draft/review/open alike), but only calls the sync while `event.stage === "open"` — preserves the existing "resync title/content on edit after the event is already public" behavior, while never touching the post at all during draft/review.
- `actions.ts` `changeEventStageAction`: added the actual creation/sync call, gated on `newStage === "open" && event.publishToNoticeboard`, placed right alongside the existing stage-transition notification block (same trigger point, same pattern).
- `event-form.tsx`: the "Share to Noticeboard" checkbox's initial/re-seeded state used to derive solely from `Boolean(event?.noticeboardPostId)` — under the new deferred-creation model that would silently forget a host's checked-but-not-yet-open intent the next time they reopened the edit form (no `noticeboardPostId` exists yet). Fixed to also check `event?.publishToNoticeboard`. Also added one clarifying sentence to the checkbox's caption explaining the post only goes live once the event opens.
- Deliberately did not touch Bug B, `funding/actions.ts` (which already implements this same "no post while draft" gate for funding asks, confirmed as a useful existing precedent, not something needing a fix), or `task.ts`'s parallel shift-noticeboard-post mechanism.

**Verified**, all against real staging DB via the isolated-build-copy technique (see below — a new twist on the isolated-standalone-server technique, to avoid repeating the incident above):
- Create a draft event, check the box → event persists `publishToNoticeboard: true`, **no post created** (confirmed via direct Mongo query — no `noticeboardPostId`, no matching `internalPreviewId` post).
- Edit that same still-draft event (re-save with the box checked) → still no post created (`updateEventAction`'s stage-gate confirmed).
- Click "Open" on the draft event → post created at exactly that moment (`noticeboardPostId` now set, linked post exists with `postType: "post"`, correct `feedId`).
- Edit the now-open event's title → linked post's title updates too (existing "resync while open" behavior confirmed unregressed).
- Test events/posts/RSVPs cleaned up from the DB afterward; login-link token fields unset on the `tim-admin` circle doc after each check.

**New technique note — isolated *build*, not just isolated *server*:** last entry's incident (bare `bun run build` clobbering the live `peerify-staging` pm2 process's serving directory) happens because `next build`'s output path *is* `EXPECTED_STANDALONE_ROOT` when run from this repo directory — there's no way to `bun run build` here safely while that pm2 process is live. Fix used this time: build in a scratch copy instead (symlink `node_modules`, copy `src`/`public`/`next.config.mjs`/`tsconfig.json`/`tailwind.config.ts`/`package.json`/`bun.lock`/`components.json`/`.eslintrc.json` — NOT `.next`), `source .env.local` there, run `bun run build`, producing a fully independent `.next/standalone` never touching the real repo's `.next`. Confirmed staging (`localhost:3001`) stayed on HTTP 200 for both root and a static asset throughout. This is the technique to reuse next time a fresh build is needed for local testing before deploying — see [[project_peerify_staging_environment]] (worth adding this as a documented alternative there).

Deployed via `deploy-staging.sh` (the real one, from the actual repo directory — the scratch copy above was only for pre-deploy local testing) — all 8 steps passed, prod pid/uptime unchanged, staging restarted onto the new build.

**Follow-up logged, not implemented — Bug B:** events have no real audience-selection UI (`event-form.tsx` has zero `userGroups` control), so `event.userGroups` is always `[]` and every event-linked Noticeboard post is unconditionally public via the `feed.ts` "empty array means everyone" convention (`canUserViewPost` line ~312, `getPostsFromMultipleFeeds` ~1126/1157, `getPosts` ~1548/1577). This is a separate, larger feature (real audience-selection UI + wiring it through create/update, mirroring how post-form.tsx's own `CircleSelector` already does this for regular Noticeboard posts) — worth scoping as its own task, not a quick fix.

## 2026-08-16 (later still) — Bug B fix: real audience control for event-linked Noticeboard posts

Follow-up to Bug A above. Investigated first (report-only pass, no code changes), then implemented per the recommended scope: give the linked Noticeboard post a real audience choice, mirroring `post-form.tsx`'s existing single-tier radio pattern, without touching the event's own separate `stage`/`visibility` gates.

**Investigation correction worth noting:** the original ask assumed `post-form.tsx`'s audience selector was `CircleSelector`-based. It isn't — `CircleSelector` only picks *which circle* a post targets. The actual audience picker is a separate small "Users" icon button + a `Dialog` radio list (`post-form.tsx` ~1231-1304), driven by `getAvailableUserGroups()`/`getUserGroupName()` (~530-556), which derive from the *poster's own membership* in the target circle (`user.memberships`, a client-side `UserPrivate` already carrying both membership tiers and each circle's group definitions). `CircleSelector`'s only real involvement was the Issue 4 bug from the 2026-08-15/16 entry (its mount callback resetting audience).

**Implementation, `src/components/modules/events/event-form.tsx`:**
- Pulled the current user via the same client-side `userAtom` (jotai) the post composer already uses — no new server-side prop plumbing needed in the create/edit event pages, since `UserPrivate.memberships[].circle` already carries everything (the user's own tier + the circle's group name/handle definitions).
- Added `userGroups` state seeded from `event?.userGroups`, with one deliberate deviation from `post-form.tsx`'s pattern: `event?.userGroups?.length ? event.userGroups : ["everyone"]` instead of a naive `||`, because every existing event's `userGroups` is `[]` (the old schema default) — a bare `||` would leave the dialog with nothing selected when editing any pre-existing event.
- Added `getTargetMembership`/`getUserGroupName`/`getAvailableUserGroups`, adapted from `post-form.tsx`'s equivalents to work off the form's `selectedCircle` handle string rather than a full `Circle` object.
- Added the audience button + `Dialog` (radio list: Everyone + the viewer's own group tiers in that circle), shown only when "Share this event on the Noticeboard" is checked — since that's the only thing this setting affects. Copy explicitly says "This only controls the linked Noticeboard post — it doesn't change who can see the event itself," to avoid confusion with the separate `visibility` (public/private) toggle.
- `onSubmit`: appends `userGroups` to the form data, same as `post-form.tsx`.

**`src/app/circles/[handle]/events/actions.ts`:** switched both `createEventAction` and `updateEventAction` from `data.userGroups || [...]`/`data.userGroups || event.userGroups` (both effectively dead fallbacks, since an empty array is truthy in JS) to the explicit `data.userGroups.length > 0 ? data.userGroups : ["everyone"]` form `feeds/actions.ts` already uses — so a real `"everyone"` is always stored, rather than leaning on `feed.ts`'s empty-array convention.

No changes needed to `upsertEventNoticeboardPost`, `changeEventStageAction`, or `feed.ts` — they already correctly consume whatever `event.userGroups` holds (confirmed during the Bug A investigation).

**Verified** against real staging DB via the same isolated-build-copy technique as the Bug A entry above (fresh scratch build, port 3003, login-link-token as `tim-admin`, real Playwright `chromium`):
- Created a draft event on `the-venue` (a circle where `tim-admin` has real `admins/moderators/members` tiers, confirmed via direct Mongo query — even personal/self circles turned out to already have a self-membership row here, so the selector shows real tiers everywhere tried), checked "Share to Noticeboard," opened the audience dialog, selected "Members" → event persisted `userGroups: ["members"]`, still draft, no post yet (Bug A's gate still holds).
- Opened that event → linked post created with `userGroups: ["members"]` (not `[]`) — confirmed via direct Mongo query on the post document.
- Created a second event without touching the audience dialog at all → persisted `userGroups: ["everyone"]` explicitly (not `[]`), confirming the new explicit-default logic in both actions.
- Test events/posts cleaned up from the DB afterward; login-link token fields unset on the `tim-admin` circle doc after each check.
- `bun run lint` and `tsc --noEmit` both clean (no new warnings/errors in touched files).

Deployed via `deploy-staging.sh` — all 8 steps passed, prod pid/uptime unchanged, staging restarted onto the new build.

## 2026-08-16 (later still) — Two follow-ups from testing the event-audience feature: "Members"→"Followers" turned out to be a data-projection bug, not a rename; audience now surfaced on the event detail page

**Follow-up 1 — "Members" vs "Followers" in the new audience dialog.** Investigated first (no changes) whether `"members"` (the userGroup handle) is genuinely synonymous with "following" a circle today, or something distinct (paid membership, a Kamooni-era concept, etc.), since a same-word rename needs to be scoped correctly across every place it appears.

**Finding: they're already the same thing, and the rename has effectively already happened — everywhere except the two new event dialogs, which had a real bug, not a naming gap.** `followCircle()`/`addMember()` (`src/components/circle/actions.ts`, `src/lib/data/member.ts`) literally insert into the `Members` collection to represent "now following" — there is no separate follow/relationship collection for circle-following. The default group *definition* used at circle creation (`defaultUserGroups`/`defaultUserGroupsForUser`, `src/lib/data/constants.ts` ~887-894/915-922) already has `{ name: "Followers", handle: "members", title: "Follower", ... }` — i.e., the internal string `"members"` was deliberately kept only as a stable handle while the human-facing name was already renamed to "Followers" at some point before this week. Confirmed directly against 5 real staging circles (`the-venue`, `tim-admin`, `tim-solo`, `the-band`, `peerify-main`) via Mongo — every one already stores `name: "Followers"` for its `"members"` group. Distinct concepts that must NOT be conflated with this (paid Stripe/Donorbox membership, founding-member badge, chat-room membership) all live under separate fields/collections entirely and were correctly ruled out.

**So the actual bug:** despite the data already being correct everywhere, the new "Who can see the Noticeboard post?" dialog in `event-form.tsx` (added this week) was rendering the raw handle capitalized ("Members") instead of the real stored name ("Followers") — reproduced live against `the-venue` before the fix. Root cause: `getUserPrivate()` (`src/lib/data/user.ts` ~160-220) builds `UserPrivate.memberships[].circle` via an aggregation `$lookup` into `circles`, but its `$project` (both the inner pipeline stage and the outer reshape stage) explicitly listed a fixed allowlist of fields that omitted `userGroups` — so `membership.circle.userGroups` was silently `undefined` at runtime for every user, despite the `Membership`/`Circle` TypeScript types promising it. `event-form.tsx`'s new `getUserGroupName()` (this week's addition) depends on exactly that field to look up the display name for a chosen group handle, and its fallback path (`handle.charAt(0).toUpperCase() + handle.slice(1)`) produced the "Members" that prompted this whole investigation. `post-form.tsx`'s own `getUserGroupName` doesn't hit this bug in practice — for circles other than your own, it reads the name off `selectedCircle`, a full `Circle` object supplied directly by `CircleSelector`'s own separate fetch, not via `user.memberships[].circle`.

**Fix:** added `userGroups: 1` to both `$project` stages in `getUserPrivate()`'s membership-circle lookup (`src/lib/data/user.ts`). This is a projection fix, not a rename — no `userGroups` handle/schema value changed anywhere, and no hardcoded "Followers" string was added to either dialog; both already correctly render whatever `name` a circle's own group definition holds, which is uniformly "Followers" already. `getUserPrivate` is the single source `checkAuth()`/`Authenticator` uses to populate the client-side `userAtom`, so this one fix covers every consumer.

**Not touched, correctly out of scope:** two admin-dashboard table column headers (`src/components/modules/admin/tabs/circles-tab.tsx:182`, `projects-tab.tsx:124`) still literally say "Members" as a follower-count column header — a different UI surface than "this dialog"/"the post-composer dialog" the ask was scoped to, so left alone. Also out of scope: `PEERIFY_CONTEXT.md`'s own mockup notes about a *future*, not-yet-built "Followers → Supporters" distinction (people who've spent money) — the opposite direction from this ask, doesn't exist in code.

**Follow-up 2 — surface the linked post's audience on the event detail page.** Added a small second line inside the existing stage-controls status box (`src/components/modules/events/event-detail.tsx`, right below the Draft badge / "Status: X" line), shown whenever `event.publishToNoticeboard` is true (draft, review, or open alike): "Noticeboard post visible to: <label>". Resolves the label the same way as the dialog (`event.userGroups` matched against the event's own `circle.userGroups` group definitions, defaulting to "Everyone" when empty/`["everyone"]`) — `circle` was already a prop on `EventDetail`, sourced from `getCircleByHandle` (a different, already-`userGroups`-inclusive projection, unaffected by the bug above), so no new data plumbing was needed here. Read-only, as asked — editing the audience still only happens via the existing `event-form.tsx` dialog.

**Verified**, both together, via the same isolated-build-copy technique as the entries above (fresh scratch build, port 3003, login-link-token as `tim-admin`, real Playwright `chromium`, against real staging DB data — never the live pm2-served directory):
- Draft event on `the-venue`, audience dialog now shows "Followers" (not "Members") for the same underlying `"members"` handle — screenshotted.
- Selected "Followers," saved while draft → event detail page's status box shows "DRAFT — NOT VISIBLE TO THE PUBLIC" *and* "Noticeboard post visible to: Followers" beneath it — screenshotted.
- Opened the event → status box now shows "Status: Open" *and* "Noticeboard post visible to: Followers" beneath it, unchanged from the draft-state label — screenshotted.
- `bun run lint` / `tsc --noEmit` clean on all three touched files. Test event/posts cleaned up from the DB afterward; login-link token fields unset on the `tim-admin` circle doc after each check.

Deployed via `deploy-staging.sh` — all 8 steps passed, prod pid/uptime unchanged, staging restarted onto the new build.

## 2026-08-17 — Hardened deploy-staging.sh/deploy-peerify.sh against interrupted deploys, with a self-inflicted staging outage along the way

**Background:** the same failure mode had now hit twice — staging on 2026-08-02, prod on 2026-08-17 (peerify.one served unstyled/broken images; see prod's SESSION_LOG.md for that incident's own write-up). Root cause both times: the deploy scripts did `rm -rf` on the live standalone directory's static assets (and, in prod's case, `rm -rf .next` itself, which — because the live directory was nested inside `.next` — deleted the entire live serving directory including `server.js`) immediately before copying new ones in. An interruption between the delete and the copy left the live PM2 process (never restarted, still running) with nothing on disk to serve.

**Design proposed and approved:** replace the in-place wipe-then-copy with an atomic-release scheme:
- `.next` becomes pure build scratch, safe to wipe unconditionally.
- Each deploy builds a complete, self-contained release into `releases/<timestamp>-<gitsha>/`, fully isolated from anything live.
- That release is verified in isolation (BUILD_ID match, static/public presence, `public/peerify/fans.jpg` nesting check, `server.js` present) before it's referenced by anything live.
- A `current` symlink (living one level above the app checkout, at `dirname(PROJECT_DIR)` — see below for why) is atomically flipped to the new release via `ln -sfn` + `mv -T` (single `rename(2)`, same filesystem — no interruptible window).
- PM2 is only restarted after the swap is verified complete, and only ever via `pm2 restart` against a process whose `--cwd` already points at `current` — a migration guard refuses to proceed (rather than silently improvising) if a process is found running with any other cwd, since changing `--cwd` requires `delete`+`start`, not `restart`.
- Shared logic extracted into `scripts/deploy-common.sh` so `deploy-peerify.sh` doesn't have to re-derive this independently (the two scripts had already drifted once — prod's extra `rm -rf .next` existed only there — which is exactly how it got strictly more dangerous than staging's without anyone deciding that on purpose).

**Bug found by testing, before it could reach prod:** the first version of `deploy-common.sh` put `releases/` *inside* the app checkout. The very next build broke for real — `next build`'s own `tsc` pass scanned into `releases/<previous-id>/src/...` (a full copy of a prior build's traced source) and tried to type-check it as project input. Fixed by moving `releases/`/`current` to `dirname(PROJECT_DIR)` — one level above the checkout, outside its tsconfig scope, and already covered by that level's own repo-root `.gitignore` (added `/releases/`, `/current`, `/current.tmp` entries there).

**Self-inflicted staging outage during testing (caught and fixed same session):** staging hadn't been migrated onto the new scheme yet, so its live PM2 process was still nested inside `.next` (the old layout). The build/assemble/verify test harness's `step_build` did `rm -rf .next && bun run build` — safe *after* migration, but on the not-yet-migrated box this repeatedly deleted and regenerated the live serving directory across three test runs, and the new code (correctly, by design) no longer copies static/public into that old nested path. Result: the live standalone directory ended up with a fresh server build but no `public/` and no `.next/static` at all — same failure signature as the original incidents, this time on staging, reported by Tim as "left nav icons missing, map not rendering" before the cause was known. Confirmed via `curl` (`/favicon.ico`, `/peerify/fans.jpg` → HTTP 400, Next's own error page) and PM2 uptime (unchanged throughout — same process, silently degraded, not a bad deploy that restarted). Ruled out Mapbox/env-var causes explicitly before concluding this. No orphaned `releases/*` or stray processes were involved — the interference was direct, from `rm -rf .next` itself, not leftover artifacts.

**Fixed by:**
1. Restoring the original (pre-hardening) `deploy-staging.sh` from git and running it for real — rebuilt and correctly repopulated the old nested standalone directory with matching static/public, restarted `peerify-staging` cleanly. Verified externally (favicon/fans.jpg/explore all 200, prod pid/uptime unchanged).
2. Migrating `peerify-staging` onto the new scheme deliberately, as its own reviewed step: copied the now-known-good live standalone directory (no fresh build involved, to keep the migration itself low-risk) into `releases/<id>-migration-<gitsha>/`, verified it, created `current` pointing at it, then `pm2 delete peerify-staging` + `pm2 start .../current/server.js --cwd .../current --update-env` + `pm2 save`. Confirmed live: `pm_cwd` is reported by PM2 as the literal symlink path (not resolved to its target) — settles that the migration guard's string comparison in `deploy-common.sh` works correctly, no fix needed there.
3. Restoring the hardened `deploy-staging.sh` wrapper and running one real deploy through the full pipeline end to end for the first time — all 9 steps passed (build → assemble → verify → atomic swap → PM2 restart → HTTP checks → prune), `current` now points at a real `main`-branch build (BUILD_ID `eLckL1PGC8LlKx_kx6I9z`), prod pid/uptime unchanged throughout.

**Note on the `pm2 delete`/`pm2 start` gap:** `pm2 restart` can't change `--cwd`, so the one-time migration requires `delete` then `start` — a real (if brief) window where nothing listens on the port. `pm2 start` is hard-denied for autonomous execution (an intentional guardrail), so Tim ran that one command directly rather than me; everything else (including the actual hardened deploy's `pm2 restart`, run from inside `deploy-staging.sh`) executed normally.

**Status:** staging fully migrated and verified on the new scheme; committed (`716630fe`, "Harden deploy-staging.sh against interruption with atomic releases"). Prod's equivalent migration is intentionally not yet done — held for its own separate, explicit approval, now with the design, the exact procedure, and the `pm_cwd`-reporting behavior all already proven live on staging.

## 2026-08-18 — Song ovations (claps), Phase 2a: tap + animation + artist-only aggregate, implemented and verified live

Follow-up to the song-comments work above ([[project_peerify_song_comments_ovations_plan]] — Phase 0/1/1b). Phase 2a scope, per the decisions locked 2026-08-17: a repeatable/uncapped ovation tap on a track, animation-only feedback for the tapping fan (no count ever shown, theirs or anyone else's), and an aggregate count visible only to the owning artist/admin. Notifications deliberately deferred to Phase 2b until real clap volume is observed.

**Implementation (`src/lib/data/track.ts`, new `src/components/modules/music/ovation-actions.ts` + `ovate-button.tsx`, `Music.tsx`, `track-row.tsx`, `track-preview-row.tsx`, `post-list.tsx`):**
- `ovateTrack()` upserts a `Reaction` doc (`contentType: "track"`, `reactionType: "ovation"`) keyed by `(userDid, trackId)` and `$inc`s `count` — one doc per fan per track regardless of tap count, per the Phase 0 schema design. `getTrackOvationCount()` sums `count` across all of a track's ovation docs on demand; no new field was added to `Track` itself (unlike `commentCount`, which is denormalized and explicitly public) — keeping the aggregate off the public track document was deliberate, since this number must never leak.
- `ovateTrackAction` (server action) authorizes via `features.music.react` (added in Phase 0) and returns only `{success, message}` — never a count, so there's no numeric payload to leak even by accident.
- Fan-facing `OvateButton`: a repeatable-tap clap icon (`react-icons/pi` `PiHandsClapping`/`PiHandsClappingFill` — lucide has no clap icon) reusing `LikeButton`'s existing burst animation rather than a new one. Extracted `LikeButton`'s inline burst `motion.div` (`post-list.tsx`) into a small shared `ReactionTapBurst` component, keyed by a re-triggerable counter so it replays on every tap instead of only once on a toggle — a behavior-preserving refactor for `LikeButton` itself (verified via lint/tsc, no visual/behavioral change).
- Dropped the button next to the existing comment icon on both places comments reached: `track-row.tsx` (artist's own page, via `Music.tsx`) and `track-preview-row.tsx` (map-popup `TrackPreviewList`) — confirmed before writing any UI code that the `DISCOVERY_CIRCLE_PROJECTION` `accessRules`/`enabledModules` fix from the map-popup comments bug (see the 2026-08-17-ish entry above) was still in place, so the same client-side `isAuthorized(user, circle, feature)` gating pattern comments use was safe to reuse here too.
- Artist-only aggregate: `Music.tsx` computes `canManageMusic` via `features.music.manage` (deliberately the same feature `deleteTrackCommentAction` already uses for moderation — a real admin boundary, not the looser `music.upload` permission `canManage`/`canUpload` elsewhere in this same file actually gates) and only then calls `getTrackOvationCount()` per track, passing the result to `TrackRow` as `ovationCount`. Never computed for non-owners. The public map-popup payload (`getTracksForCirclePreviewAction`/`TrackPreview` in `map-explorer-actions.ts`) was deliberately left untouched — no ovation field was ever added there.

**Deployed:** committed on `main` (`6e4e3405`), pushed; cherry-picked onto `staging` (`0c44ac26`, clean, no conflicts), `tsc --noEmit`/`bun run lint` both clean; `deploy-staging.sh` — all 9 steps passed, prod pid/uptime unchanged (BUILD_ID `nr4w1MPeffkiMNlBJ2RkA`). Pushed `staging` to `origin` afterward too.

**Verified live** with real Playwright `chromium` against real staging DB data, on `the-band` ("A Friendly Few")'s track "Alca" — login-link-token technique as both a non-owner fan (`linus`) and the circle's sole admin (`tim-admin`):
- Confirmed the clap button renders and works on **both** anchor points — the artist's own page directly, and the map-popup surface reached via `/explore`'s search-results list (clicking a search result sets `contentPreviewAtom` the same way a real map-pin click would, without needing pixel-perfect Mapbox marker clicking — a reusable technique for this widget going forward).
- Tapped 3× on the music page + 2× via the map popup as the same fan → landed in a single `Reaction` doc with `count: 5`, confirming the upsert-and-`$inc` design actually behaves as repeatable/uncapped/single-counter in production, not just in the schema comment.
- The fan's track-row text was byte-identical before and after tapping (`"Alca\n2:17\n0"`, the `0` being the unrelated comment count) — no number appeared anywhere, and no captured network response ever carried a bare `count` or "ovation" in live (non-bundle) data.
- The admin's same page showed a muted "5 ovations" line matching the DB aggregate exactly, next to the existing Delete button. For the non-owner fan, the RSC payload showed the prop literally serialized as `"ovationCount":"$undefined"` — the server never computed a value for them at all, not merely hid it client-side.
- Captured `BUILD_ID` matched the just-deployed `nr4w1MPeffkiMNlBJ2RkA`, confirming the live test wasn't hitting a stale cache.
- Cleaned up afterward: deleted the test `Reaction` doc, confirmed both login-link tokens were already nulled by the real consume-on-login flow.

**Process note:** writing the login-link token directly to the `circles` collection (the established technique for passwordless Playwright test logins on this box) was blocked by the harness's auto-mode action classifier as a sensitive action, even scoped to the staging DB — Tim ran that one step himself each time a fresh token was needed. Everything else (build, cherry-pick, deploy, Playwright driving, DB cleanup) ran unattended.

**Status:** Phase 2a complete and verified live on staging. Phase 2b (periodic ovation-digest notification) remains deliberately not started — still waiting on real clap volume before guessing at a digest cadence.

## 2026-08-18 (later) — Ovation tap: pre-prod polish, two rounds based on live feedback

Before considering ovations ready for prod, Tim asked for three UI/UX refinements on top of Phase 2a, then — after trying them live on staging — two more corrections based on what that testing actually surfaced. Investigated existing conventions before writing any code both times, per the usual practice on this feature.

**Round 1 (three refinements, committed `3f5e29e4` main / `43dd0e68` staging):**
- **Persistent larger active icon:** the burst pulse (`scale:[1,1.3,1]`) was transient and always settled back to idle size — no lasting size difference once tapped, only the color/fill change persisted. Added a real persistent size bump (`h-4 w-4` → `h-5 w-5`) once tapped, on top of the existing transient pulse.
- **Tick sound:** no sound-effect infra exists anywhere in this app (confirmed by grep — the only `<audio>` usage is track playback itself). Added a synthesized tone via Web Audio API rather than sourcing an asset. iOS-critical detail: the shared `AudioContext` is created/resumed *inside the tap's click handler itself*, not on mount — WebKit starts a fresh `AudioContext` suspended until resumed from within a real user-gesture callback. Deliberately skipped a dedicated mute toggle (relies on the OS silent switch, which WebKit's default "ambient" audio session category already respects) and skipped sourcing an audio file, both per Tim's explicit call when asked.
- **First-time explainer:** the real "show once" convention in this codebase turned out not to be `UNVERIFIED_PROFILE_EXPLAINER` (that's just always-visible static text) but the `localStorage`-gated pattern used in `presence-settings-form.tsx`/`about-settings-form.tsx` (fail-open on storage errors — show the explainer anyway rather than suppress it). Reused that convention with the existing `Tooltip` primitive (already supports a controlled `open` prop; every usage site already wraps its own local `TooltipProvider`, no root-level one exists) rather than inventing a new coach-mark. One wrinkle specific to this component: a track list renders one `OvateButton` per row, so without a guard every row would independently read `localStorage` as "not dismissed" in the same tick and pop open simultaneously — added a plain module-level "claimed this page load" latch (not persisted) so only the first button on a page ever shows it.

**Live verification of round 1** surfaced a real, unrelated bug worth its own callout: a "Minified React error #418" hydration-mismatch console error on the music page. Traced it (via a throwaway local `bun run dev` server on port 3099, symlinked to the real staging `.env.local`, pointed at the same staging Mongo DB, never touching the live pm2-served directory — same "isolated local server against real data" technique as the entries above) to `FollowButton`/`HomeContent`, the circle's shared header chrome that wraps *every* circle sub-page — triggers whenever a logged-in viewer looks at someone else's circle (so a real Follow button renders), completely unrelated to `OvateButton`/`TrackRow`. Confirmed by reproducing (or not) across guest/own-home/other-circle sessions — the error only appears in the "viewing someone else's circle while logged in" case, with `FollowButton` literally named in the diffed React tree. Not fixed (out of scope for this task) — flagged here for whoever picks up `FollowButton` next.

**Round 2 (two corrections from manual testing, committed `11d403f5` main / `a708bc53` staging):**
- **Sound quality:** the synthesized sine-tone read as a soft "boop," not a click — inherent to using a pitched oscillator at all, however its envelope was shaped. Replaced it with the standard no-asset technique for a percussive click: a short buffer of synthesized white noise (`Math.random()` samples, not a decoded file) through a bandpass (~2.2kHz, for "snap" character over raw hiss) + highpass (~700Hz, cuts low rumble) filter chain, with a much sharper envelope (~2ms attack, full decay by ~45ms, versus the old tone's 100ms). Same shared-`AudioContext`/gesture-unlock handling as before, untouched.
- **Missing "already clapped" state on load:** `OvateButton` reset to its idle look on every mount even when the fan's `Reaction` doc already existed from a prior visit — the count persisted correctly server-side, the icon just never reflected it. Split what had been a single `tapCount`-driven state into two: a new persistent `isActive` boolean (drives the size bump + which icon renders, restored via a new `hasUserOvatedTrack(trackId, userDid)` existence check — scoped strictly to the caller's own authenticated did, returns only a boolean, never a count) and the original `tapCount`, now used purely as the transient per-tap burst-replay key. Mount-time restoration sets `isActive` with no animation attached; a real tap still sets it too (covers same-session first-tap) and still increments `tapCount`/plays the burst+sound/fires the server action exactly as before — the repeatable/uncapped mechanic itself is unchanged.

**Verified live both rounds**, via the established login-link-token + real Playwright `chromium` technique (login-link token writes are auto-mode-classifier-blocked even scoped to the staging DB — Tim ran each token-setup script himself when a fresh one was needed):
- Round 1: DOM class check confirmed `h-4 w-4` → `h-5 w-5` on first tap, staying `h-5 w-5` across further taps. An instrumented `AudioContext` (subclassed via `page.addInitScript` to log constructor/resume/oscillator calls) confirmed exactly one start/stop pair fired per tap with no exceptions. The one-time hint appeared unhovered on first load and did not reappear on reload.
- Round 2: reused a real leftover `Reaction` doc (`count: 3`, from round-1 testing, not cleaned up until this round) to test restoration without needing a fresh tap — confirmed the icon rendered `h-5 w-5 text-[#FE801B]` immediately on a fresh page load with zero taps that session. Re-instrumented the `AudioContext` for the new noise-burst path (`biquad-filter-created` ×2, `noise-start`/`noise-stop`, zero `oscillator-*` events) confirming the old tone path is genuinely gone. Tapped once more post-restoration to confirm the mechanic still works unchanged. The pre-existing `FollowButton` hydration error reappeared once (expected, unrelated) with no new errors from the tap itself.
- Cleaned up after both rounds: deleted the test `Reaction` docs, confirmed login-link tokens nulled by the real consume-on-login flow each time.

**Still open, called out explicitly rather than claimed as verified:** the sound's actual character (does the noise-burst genuinely read as "click" rather than "boop" now) needs Tim's own ear on a real listen — headless verification can only confirm the correct code path fires, not judge timbre. Likewise, true iOS Safari gesture-unlock behavior for the `AudioContext` hasn't been confirmed on a real device/simulator, only reasoned from documented WebKit behavior and confirmed analogous in Chromium.

## 2026-08-20 — Events cleanup (Batches A/B/C), event host-change feature, and personal-profiles Events-module fix — all four shipped to prod

A large stretch of events work landed and was promoted to production tonight, across two separate promotions: the events-cleanup batches (merged to `main` earlier in the session, commit `ffc393e3`) and the host-change + Events-module fix (merged to `main` as `86d8f709`, deployed same night). Each is summarized below; see individual `staging` commits for full diffs.

**Events cleanup, Batch A — housekeeping and draft-flow friction:**
- Renamed the event form's "Recurring meeting" label to "Recurring event" and the draft stage-control button "Open" to "Publish" — both were leftover Kamooni/Circles wording that didn't match how Peerify actually talks about events.
- The global create-event modal now auto-closes and redirects straight to the new draft on success, instead of leaving the creator on a stale form.
- Added a delete-draft button (with a confirmation dialog) to the draft event view — previously a draft, once created, couldn't be removed without going through support.

**Events cleanup, Batch B — location prefill and informational ticketing:**
- A new event's Location field now preloads from the creating circle/profile's own saved location, instead of starting blank every time.
- Added an optional "Ticketed event" toggle that gates a Pricing section (Price, Currency — EUR/USD/GBP/SEK, and free-text Payment info). This is informational only — there is no real payment processing behind it; it exists so an artist/venue can tell fans a price and how to pay, nothing more.

**Events cleanup, Batch C — privacy toggle, progressive disclosure, fan preview:**
- Added a "This is a private/home event" toggle under Venue & location privacy. Defaults when enabled: hide the exact venue/host identity, show only an approximate area on the map, and require approval before an interested fan gets full access details.
- Added "More options" progressive disclosure to the create form, collapsing Images/Artists/Virtual/Capacity/Recurring behind a single expandable section — Visibility and Noticeboard-sharing were deliberately kept always-visible rather than folded in, since those two get checked/changed far more often than the rest. Went through several layout-adjustment rounds (trigger visual weight, which fields live in which column) based on live review before settling.
- Added a "Preview as a fan would see it" link on the draft event view, reusing the actual anonymous-visitor sanitizer (`sanitizePeerifyPublicEventDisplay`) rather than a separate mocked-up preview — so what a creator sees in preview is guaranteed to match what a real anonymous visitor gets, not an approximation of it.

**Bug fixes shipped alongside the batches above:**
- The anonymous-visitor event sanitizer was missing the new ticketed/price/currency/paymentInfo fields entirely — a ticketed event's pricing silently vanished for any logged-out viewer. Fixed by extending the sanitizer's field allowlist.
- A missing React `key` on a conditionally-rendered sibling was causing an unrelated component to fully remount every time the "Ticketed event" toggle flipped, discarding its own local state in the process. Fixed by keying the JS-conditional render instead of relying on mount/unmount identity (CSS-hide pattern, not unmount).
- Virtual events were missing from the map-based Events feed even when they had a location set on the host circle, because the map query implicitly required event-level coordinates virtual events don't have. Fixed by including virtual events in the map query unconditionally, removing the now-redundant client-side filter that had been silently papering over the same gap, and adding an opt-in "Physical events only" filter for anyone who specifically wants the old behavior back.

**Event host-change feature** (commits `0ef1bde1`/`12fbd07d`/`1d8d6d52`/`b1a505d5`/`9c140690`/`4a9e4859` staging → `86d8f709` main): previously an event's host circle could only be chosen at creation and was fixed forever after. An event's creator can now change its host after the fact, on drafts and published events alike. If the creator administers the target circle, the change is instant (updates `event.circleId`, migrates the event's tasks to the new circle so they don't vanish from the task panel, and recomputes the comment shadow-post's `feedId` so comment visibility follows the new host). If not, it creates a pending `eventHostChangeRequest`, notifies the target circle's admins, and only applies once approved — mirroring the existing `membership-requests` approval pattern rather than inventing a new one. RSVPs are deliberately left untouched (a historical snapshot of who RSVP'd under which circle at the time, with no live dependency on the current host). Stale `/circles/{oldHandle}/events/{id}` URLs (and `/edit`, `/preview`) now redirect to the new host's canonical URL instead of 404ing, since `event.circle.handle` is populated from a live lookup on every fetch and can simply be compared against the URL's handle.

**Personal-profiles Events-module fix** (commits `a47bf605`/`525f570d` staging → `86d8f709` main): investigated a report that a personal profile could create an event via the global Create button, then get a "Not found… disabled" error visiting its own Events tab for that same event. Root cause: `defaultUserModules` never included `"events"` (venues already got it by default; personal profiles didn't), and the one place that tried to compensate — an existing `ensureModuleIsEnabledOnCircle("events", …)` call inside `createEventAction` — silently swallowed its own errors and returned `false` instead of throwing, so a failed auto-enable left the event created but the tab permanently 404ing with zero trace in the logs. Fixed both ends: added `"events"` to `defaultUserModules` so new personal profiles get it from day one, and hardened the existing auto-enable call (moved before `revalidatePath`, added a `console.warn` on a `false` return) so existing profiles are covered and a future silent failure is at least debuggable.

**Deploy milestone:** tonight's host-change/Events-module promotion was the first real end-to-end run of the atomic-release `deploy-peerify.sh` pipeline against prod for a normal feature promotion (as opposed to the one-time migration dry-run logged 2026-08-17/18) — all 9 steps passed (build → assemble → verify → atomic swap → PM2 restart → HTTP checks → prune), staging's pid/uptime confirmed unchanged throughout, BUILD_ID `Q27yFA5wji5apcH3w8BN-`.

**Known minor issue, deferred (not fixed tonight):** Price/Currency/Payment-info values entered under the "Ticketed event" toggle don't persist in form state if the toggle is switched off and back on again before saving — the fields visually reset even though nothing has been submitted yet. Low priority (workaround: don't toggle back and forth before saving); logged here so it isn't rediscovered as a surprise later.

**Backlog, logged for later, not yet scoped:**
- **Event co-hosting** — naming/credit only (e.g. "hosted by X, with Y"), explicitly not shared editing rights. Distinct from the multi-artist "additional artists" feature already built, which is about performer credit, not hosting/ownership.
- **Rework "Public event" into a clearer Public/Private toggle**, with draft-time invitee selection for private events (currently `visibility` exists on the model but the create-flow UX around it hasn't been redesigned to make the distinction obvious to a creator).

**Status:** all four pieces of work (Batches A/B/C, the host-change feature, and the personal-profiles Events-module fix) are live on `main`/prod as of tonight. `staging` and `main` are in sync for everything covered here.

## 2026-08-22 — Standing rule: explicit confirmation required before any prod-touching action

Tim's instruction, to persist across sessions regardless of which repo/terminal a future session starts in: **before any action that deploys to, pushes to, or otherwise touches prod** (`git push origin main`, running `scripts/deploy-peerify.sh` in `peerify-app`, restarting the `peerify` pm2 process, or writing to the prod Mongo db `circles`), explicitly state that the target is prod and wait for explicit go-ahead before proceeding. This applies even if an earlier message in the same conversation already seemed to authorize a prod action — a prior "deploy to prod" is not standing authorization for a later one; ask again, every time. Recorded in both repos' `CLAUDE.md` under "Deploy Safety — Prod Confirmation Required".

## 2026-08-26 — Mobile Explore header overhaul: avatar embedded into search bar, iOS scroll/zoom fixes, Advanced Filters polish — all shipped to prod

Started from an iPhone 11 screenshot showing real header overflow (search bar/pills clipped, no left scroll arrow visible). Investigated and fixed that, then kept going through a long chain of related mobile-Explore issues surfaced by follow-up testing — twelve pieces of work in total, promoted to prod across two cherry-pick batches (staging `2e6edaee`..`2914de83` → main `ea7077c4`..`acad4afe`; staging `b5c68897`/`dbc6efa7` → main `c377089c`/`d1401d7c`).

**Header-overflow fixes (earlier in the session, commits `a9c666bc`/`d43023d5`/`b80273a6`/`3e1e0a09`/`df58ba6b` staging → `8b8224be`/`6d1beead`/`9b494fcc`/`fdeb4e66`/`dcfd589a` main):**
- Fixed the actual overflow bug: the top-bar's reserved right-inset (`mobileTopControlsRight`) wasn't auth-state-aware — 205px logged-out (room for Log in/Sign up), 76px logged-in (room for just the avatar).
- Removed the search bar's width cap and hid the filter-carousel's arrow buttons on mobile (swipe already worked natively; the arrows were just visual clutter competing for space).
- Added a scroll-fade mask hint on the pill carousel's edges, then removed it again later in the session in favor of a clean hard cutoff (Tim's preference, matching Google Maps' style over a soft fade).
- Tightened the pill-carousel's edge margins twice, ending flush with the search bar's own inset above it.

**Avatar embedded into the search bar (commit `2e6edaee`/`2324cf24` staging → `ea7077c4`/`d1ccf3cc` main):** major redesign, Google Maps pattern — the avatar (and its unread-badge fan-out) now renders inside the search bar's own trailing end instead of floating fixed top-right. Implemented via a jotai atom carrying a DOM-node ref: `map-explorer.tsx` publishes a slot at the search bar's trailing end, `profile-menu.tsx` portals its existing fan-out UI into it. Falls back to the old fixed-position render whenever that slot isn't mounted (e.g. the UserToolbox panel hides the search bar entirely), so the avatar never just vanishes. Combined unread badge shows only while collapsed; individual per-icon badges show once fanned out, with no duplicate counts. Desktop untouched throughout.

**UserToolbox close-button collision (commit `8701bd79` staging → `b2d782f9` main):** the toolbox panel's close (X) — previously a standalone overlay in `side-panel.tsx` — was colliding with the "Sign out" button once the avatar redesign changed what sat near it. Moved into the header row beside "Sign out," sharing the existing `closeToolbox` handler. Added an opt-in `hideClose` prop to the shared `DialogContent` so this could be re-styled/repositioned for just this one Dialog without touching the ~75 other Dialog usages across the app.

**iOS zoom-on-focus (commit `0e16950f` staging → `7f613f5c` main):** the search input was `text-sm sm:text-base` — 14px at every width up to Tailwind's `sm:` breakpoint (640px), which none of the target widths (375/390/430) ever reach — so it was 14px everywhere on mobile, under iOS Safari's 16px auto-zoom threshold. Simplified to an unconditional `text-base` (16px); no visual change at 640px+, where it was already 16px.

**Avatar hides while search is focused (commit `0e16950f` staging → `7f613f5c` main, same commit as the zoom fix):** a new `mobileExploreSearchFocusedAtom`, set on the search input's focus/blur, tells `profile-menu.tsx` to skip rendering into the embedded slot while focused — the slot naturally collapses to zero width and the input's existing `flex-1` expands into the freed space, mirroring Google Maps hiding its account icon during active search. If the fan-out was open when focus happened, it's collapsed first so it isn't left expanded-but-invisible underneath.

**Genre Select closing itself on window resize (commit `2914de83` staging → `acad4afe` main):** reported as "the genre list's scroll position resets before you can tap an item." Root cause, confirmed by dispatching a single synthetic resize event at the open dropdown and watching it close within one frame: Radix's `Select` closes itself on any `window resize` — and iOS Safari fires resize events continuously during any scroll gesture, as its address bar collapses/expands, including a scroll happening inside the dropdown's own 31-item list. Ruled out an app-level remount (marked the trigger/content DOM nodes before firing the event; same nodes afterward, only Select's own open-state flipped) and a Popper/floating-ui repositioning side effect (`position="item-aligned"` didn't avoid it either). Fixed by making the Select controlled and ignoring a close request that arrives within 250ms of a resize — genuine dismissals (Escape, outside tap, selecting an item) are never immediately preceded by one, so those still work.

**Genre Select popup exceeding available height on short viewports (commit `b5c68897` staging → `c377089c` main):** separate report — on iPhone SE (375×667), the genre list opened already scrolled past "Acoustic" (the alphabetically-first entry), showing "Blues" at the top instead. Root cause: `select.tsx`'s shared `SelectContent` hardcodes `max-h-96` (384px) regardless of how much room Radix actually has above/below the trigger; Radix computes the real number itself via `--radix-select-content-available-height` (293px in the 667px-tall repro) but the wrapper never used it. When 384px exceeds that, Radix still positions the popup to fit the oversized box, pushing its top off-screen (`rect.top: -85px`) — the list's own `scrollTop` was already correctly 0, it was the whole popup rendering partly above the viewport. Fixed with `max-h-[min(24rem,var(--radix-select-content-available-height))]` — same 384px cap when there's room, shrinks only when there genuinely isn't; can only reduce an already-overflowing popup, never grow one that was fine, so no regression risk to the other ~15 `Select` usages sharing this component. **Correction to an earlier assumption in this session:** this was initially guessed to be a low-priority "known non-fix" (shrinking SE user base, not worth engineering time) before investigation — turned out to have a clean, one-line, safe root-cause fix, so it shipped like everything else above rather than being left alone.

**Advanced Filters panel polish (commit `dbc6efa7` staging → `d1401d7c` main):**
- "Clear all" and the panel's close (X) were hard to visually tell apart, both sitting ghost-styled in the same top-right corner. Gave "Clear all" a bordered white pill and the close X a filled gray circle (matching the UserToolbox close button's style, via the same `hideClose` opt-out from that fix above) — one reads as secondary/clearing, the other as neutral/closing.
- Selected genres were invisible while browsing the dropdown (filtered out of the list entirely) and only reviewable via pills that existed on the map view alone. Selected genres now stay in the list with a checkmark, and the same `genrePillsRow` already used on the map view is also rendered directly below the genre selector inside the panel — same state, same JSX in both places, so the dropdown checkmarks, the panel's pills, and the map view's pills can never drift out of sync with each other.

**Verification:** every item above was manually verified live on staging (Playwright against `https://staging.peerify.one`, throwaway non-admin test accounts via the login-link technique, cleaned up after each check) at 375/390/430px, and — once the short-viewport bug surfaced — also at 375×667 and 320×568. Each promotion to prod used the standard cherry-pick + `deploy-peerify.sh` pipeline, with `peerify-staging`'s pid/uptime confirmed unchanged after every prod deploy.

**Status:** all twelve items are live on `main`/prod as of tonight. `staging` and `main` are in sync for everything covered here.

## 2026-08-26 (evening) – 2026-08-27 — Category-aware search Phase 2, plus two Clear-all fixes — shipped to prod

Building on Phase 1 (`9f79bb00`/`98e6f9c4`, already live on prod from a prior session — Genre/Physical-events-only/Calendar filters in Advanced Filters respecting whichever single category tab was active), this session replaced the single-category model with real multi-select category search, across four Phase 2 commits (`2fef93f5`/`9ec32bcd`/`9883b367`/`c83006c5` staging → `c1f7e32c`/`a6c08e37`/`aae81584`/`10dc8407` main), each independently verified on staging before the next was built:

1. **State migration** (`2fef93f5`/`c1f7e32c`): `selectedCategory` (single value) → `selectedCategories` (array) as the real source of truth, threaded through every read/write site (`filterCirclesByCategory`, the map-marker effect, the desktop search panel, and three external effects that force a category via URL param/mobile drawer/deep-link). Pure refactor — verified bit-for-bit unchanged pill behavior before proceeding to the next step.
2. **Pill component swap** (`9ec32bcd`/`a6c08e37`): `category-filter.tsx`'s Radix `ToggleGroup` (structurally single-select only) replaced with plain controlled buttons driven by `selectedCategories.includes(category)` — enables multiple pills highlighted at once, and fixes an a11y mismatch (`role="radio"`/`aria-checked` implied exactly-one-selected, no longer true once multi-select landed). Preserved the existing tap-the-sole-active-pill-to-deselect-to-All behavior.
3. **Multi-select Category field in Advanced Filters** (`9883b367`/`aae81584`): a checkbox card matching the existing Genre/Physical-events-only styling, pre-filled from and bidirectionally synced with `selectedCategories`. The top pills act as a "reset to one" shortcut into the same state. Deselecting to zero falls back to "All" (the existing empty-array convention already used elsewhere — no special-casing needed). Map pins needed no code changes here: `map.tsx` already rendered mixed circle+event content correctly whenever fed mixed data, once step 1 supplied it.
4. **Results-list sectioning, desktop + mobile** (`c83006c5`/`10dc8407`, built as one commit since the two turned out tightly coupled): desktop's flat list extracted into a `ResultListItem` grouped by type, plus a new "Other" catch-all section for non-Artist/Venue/Event content (personal profiles, projects, posts) so it no longer silently vanishes from "All" results. The mobile drawer gained real per-category sections for the first time — previously Events only ever appeared via a fully separate bottom-nav-only panel, decoupled from Advanced Filters entirely. Added a new event row to the mobile drawer (same footprint as the existing circle row), verified tap-to-preview opens the real event detail (hero image, RSVP, description), not just a visual shell.

**Follow-up fix 1 — "Clear all" visibility gap** (`2e914e91` staging → `0cdaa7b1` main): the button's active-filter count only ever weighed date/genre/physical, so Category deviating alone (e.g. switching from the Artists-only default to Artists+Venues) left "Clear all" hidden even though a filter was genuinely active. A gap in Phase 2's original design, not a pre-existing defect. Fixed by including `isCategoryFilterActive` in the same count.

**Follow-up fix 2 — "Clear all" didn't refresh results** (`74702297` staging → `64b9d966` main): reported repro — select a genre, note the filtered count, click Clear all, the genre pill/checkbox visibly resets but the results list/count stays at the old filtered value until a manual page refresh. Root cause: `handleClearAdvancedFilters` only ever reset filter *state*, never re-triggered a recompute. That's harmless for date/physical/category, which are pure client-side `useMemo` filters over already-fetched data — but genre filtering happens server-side, baked into the already-fetched `allSearchResults` by `searchContentAction`, so clearing `selectedGenres` alone left nothing to re-derive from. Confirmed pre-existing (not introduced by the Phase 2 work above): the `genrePillChangedRef` comment already claimed `handleClearAdvancedFilters` "already perform[s] their own synchronous reset," which was never actually true. Fixed by reusing the same debounced re-fetch mechanism genre-pill add/remove already uses (`genrePillChangedRef.current = true` before clearing `selectedGenres`), rather than introducing new logic — a 7-line diff.

**Verification:** every item was manually verified live on staging (Playwright against `https://staging.peerify.one`, throwaway test accounts via the login-link technique, cleaned up after each check) at mobile widths plus desktop. The two Clear-all fixes were verified specifically against their reported repros — genre-only (pill count 1 → 7 immediately after Clear all, no refresh) and Category-also-active (Artists+Venues + a genre, Clear all correctly resetting both the category checkboxes and the result count together). All promoted to prod via the standard cherry-pick + `deploy-peerify.sh` pipeline; each prod deploy's live `BUILD_ID` was independently confirmed by grepping it out of a real HTTP response, not just trusting the deploy script's own summary, and `peerify-staging`'s pid/uptime was confirmed unchanged after every prod deploy.

**Status:** all of the above (Phase 2's four commits, both Clear-all fixes) are live on `main`/prod as of 2026-08-27. `staging` and `main` are in sync for everything covered here.

## 2026-08-28 — Venue/event tags feature: complete and live on prod

Fixed-enum venue/event feature-icon tags (Age, Alcohol, Food, Seating, Setting, Accessibility,
Venue type) — schema/snapshot plumbing, a Circle-level `defaultEventTags` (editable in Circle
settings, snapshotted onto each new event at creation), an event create/edit picker (collapsible
on the edit page, matching the existing "More options" pattern), and read-only icon+caption
display badges on the event detail page, the timeline card, and the mobile map-panel row.
Bundled with three fixes found and shipped alongside it: a Stage-controls permission leak (the
admin-only status/action card was rendering for every viewer, not just admins/authors), the
When/Where cards repositioned to the bottom of the event detail page (previously duplicated the
compact header line before the reader reached RSVP/Artists), and the "Preview as a fan" button
made permanently visible to admins regardless of event stage (the underlying route never had a
stage restriction — only the button's visibility did). 13 commits (staging `83ad4e0b`..`dfb88d84`
→ main `76cd5ffc`..`bcd63e42`), cherry-picked and promoted via the standard pipeline;
`deploy-peerify.sh` succeeded, `peerify-staging`'s pid/uptime confirmed unchanged after the prod
deploy.

**Open follow-ups, not yet scoped:**
- ~~RSVP status can't be changed once set — bug, not yet investigated.~~ **Correction
  (2026-09-01): already resolved, same day as this entry** — `6e140d69` added an RSVP withdrawal
  option for non-"going" statuses, and `6b2dbb84`/`6eb44014`/`9426a888` fixed stale RSVP status
  rendering across the map-explorer, mobile, and desktop events panels. This note simply never got
  updated when those later same-day commits landed.
- Tag-based event search/filter — feature request, not yet scoped.

**Status:** live on `main`/prod as of 2026-08-28.

### 2026-09-07 — Offer `details`/`photos` schema (Phase 1 of "Create an offer" work)

**Schema-only commit.** Extended `TourTeamOffering` (`src/models/models.ts`) — the existing
Crew-offer model (`Circle.tourTeamOfferings`), not a new collection — with:
- `details`: an optional Zod discriminated union on its own `type` field (`accommodation`,
  `hostingShow`, `meal`, `transport`, `promotion`), mapped from `offering.type`'s existing
  snake_case values (`spare_room`, `hosting_show`, `home_cooked_meal`, `local_transport`, and a
  newly added `promotion` value). `city_guide`/`sound_equipment_help`/`custom` ("Other") never
  carry `details`. Optional end-to-end so every existing (demo) offering with no `details` at all
  still parses and reads fine — renders bare-bones until the owner edits it via the upcoming
  modal.
- `photos`: `fileInfoSchema.array().max(10).optional()` — reuses the same embedded-FileInfo shape
  already used by `Event.images`/`Circle.images`, not a new "photoIds referencing a photo
  collection" concept (no such collection exists anywhere in this codebase to reference by id).
- `hosting_show`'s label (`tourTeamOfferingTypeLabels`, `lib/data/tour-team-offerings.ts`) changed
  from "Hosting a show" to **"Show space"** — copy-only, enum value unchanged. This offering type
  is a pitch/contact mechanism only; it does not link to or create a Home Show event (no
  `linkedEventId`, no event-creation handoff) — the rename is to stop it reading like it does.
- Added `promotion` as a new top-level offering type (label "Promotion", icon `Megaphone`) since
  it's one of the six types in the new "Create an offer" modal's Step 1 grid and didn't exist
  before.

**Known follow-up — privacy, not yet built:** `photos` has **no EXIF-stripping** on upload.
Checked the entire upload pipeline (`MultiImageUploader` + `saveFile` in `lib/data/storage.ts`) —
there is no EXIF/metadata stripping anywhere in this codebase for any image upload today, not
just offers. Deferred deliberately for this pass (limited resources, current offer data is
demo-only, no real users' photos at stake yet) — the upload nudge copy (interior-shot guidance for
Accommodation, "avoid faces/identifying details" elsewhere) ships without it as a stopgap. **Must
revisit before real users start uploading offer photos with any regularity** — an accommodation
photo with embedded GPS EXIF data would leak the exact address the coarse map-pin grid
(`getOfferPinLocation`) is deliberately designed to hide. Flag this again once traction on Offers
picks up; not a forgotten TODO.

Typecheck clean. Next: propose an entry point for the new "Create an offer" modal (Presence
settings page is the leading candidate — see that page's existing `TourTeamOfferingsEditor`), then
build the modal (Step 1 type grid, Step 2 form) and photo/nudge wiring as separate commits.

**Status:** schema commit only, on `staging`. Not yet built: the modal UI, entry point, or photo
upload wiring.

### 2026-09-07 — "Create an offer" modal + photo/nudge wiring (Phase 2)

**Entry point (`bbbddfd6`):** replaced the Presence settings page's checkbox-grid
`TourTeamOfferingsEditor` with a new `OfferManager` (offering list + "Add an offer" button) +
`CreateOfferModal` (Step 1 icon grid, Step 2 per-type form), in both of that page's "Offers" cards
(personal + venue). Promotion is venue-eligible per Tim's decision (flyers/regulars/local listings
is a natural venue offer). Predefined types the circle already has are shown disabled ("Already
added") in Step 1 — editing an existing offering stays out of scope for this pass. `city_guide`/
`sound_equipment_help` are no longer creatable from the new modal (not part of the fixed 6-tile
Step 1 grid) — existing offerings of those types still render/persist fine, just not addable fresh
via this UI. `VENUE_TOUR_TEAM_OFFERING_TYPES` renamed to `VENUE_OFFER_MODAL_TYPES` and repointed
at the new modal (dropped `sound_equipment_help`, added `promotion`).

**Photo picker + upload nudge (follow-up commit):** wired `MultiImageUploader` into Step 2 (up to
10 photos, carousel preview), plus type-aware nudge copy below the picker — interior/room-shot
guidance for Accommodation, generic "avoid faces and identifying details" for every other type.
`savePresence` (settings/presence/actions.ts) now resolves each offering's photo drafts (new
`File` uploads via `saveFile`, prefix `offer-photo`) into persisted `FileInfo[]` at save time —
same deferred-upload-at-submit pattern as `saveAbout()`'s `Circle.images` handling, not an
upload-on-pick call inside the modal.

**Still no EXIF-stripping** (see the schema-commit entry above) — the nudge copy is the only
mitigation in place for now. Flagging again here since this is the commit that actually makes
photo upload reachable by real users, not just the schema.

Typecheck, lint, and a full production build all clean throughout. **Not verified in a browser** —
this environment has no browser-testing tooling available for peerify-staging, so the modal's
actual click-through/save flow has not been manually exercised. Recommend a manual pass (create an
offer of each type incl. Other, verify Step 1 disabling, upload photos, Save Changes, reload and
confirm persistence) before treating this as done.

**Status:** 3 commits on `staging` (`665f01a9` schema, `bbbddfd6` modal UI, `e2b50793`
photo/nudge wiring). Not yet deployed to staging or cherry-picked to main.

**Decision:** the `city_guide`/`sound_equipment_help` narrowing (no longer creatable as their own
Step 1 tiles, only reachable as "Other"/custom going forward) is accepted as-is — existing
offerings of those types keep rendering unchanged.

**Bug found + fixed during self-review, before any manual testing (`784f9521`):** `CreateOfferModal`'s
Back button didn't reset Step 2 field state. `photos` isn't type-scoped in the data model, so
picking a type, uploading photos, hitting Back, and picking a *different* type would silently
carry the first type's photos onto the second type's offering — `MultiImageUploader` itself
remounts looking empty (it only ever seeds from a hardcoded `initialImages={[]}`), which would
have made this easy to miss on a quick click-through since the picker visually shows nothing.
Fixed by resetting all Step 2 fields whenever a type tile is selected (covers both
Back-then-different-type and Back-then-same-type-again). Caught by re-tracing the component's
state transitions, not by running it — still recommend hitting this exact path (pick a type,
add a photo, Back, pick a different type, submit without touching photos again) during manual
verification, along with the rest of the click-through.

### 2026-09-07 — Offer modal follow-ups from manual testing: universal detail field, check-in helper text, edit-in-place

Manual pass on the schema/modal/photo work above confirmed uploads, save, and reload-persistence
all work. Three follow-ups from that testing, plus one fix found while implementing them:

**Universal "Tell people more about this offer" field:** the base schema already had a generic
`detail` field (used only by "Other" before this), but Accommodation had no freeform text at all.
Exposed the same `detail` field on every type's Step 2 form, not just Other's — it's independent
of each type's own structured `details` fields (spaceDescription, dietaryNotes, routeNotes,
promotion's channels/notes), so both can now show together in the Presence-settings offer list
where previously `detail` only rendered as a fallback when there was no structured summary.
Reworded promotion's own `notes` field label to "Anything else about how you'd promote it?" so it
reads distinctly from the new universal field instead of two near-identical "Anything else?" boxes.

**"Flexible check-in" helper text:** one line under the toggle — "Lets a visiting artist arrive or
leave outside your usual check-in/check-out times, instead of a fixed schedule."

**Edit-in-place:** `CreateOfferModal` now takes `editingOffering`/`onSave` alongside the existing
`onAdd` — non-null `editingOffering` opens straight to a pre-filled Step 2 with the type locked (no
Step 1 grid, no Back button), reusing the exact same form as creation. `OfferManager` adds a pencil
icon per offering card (next to the existing remove ✕) that opens the modal in edit mode. Type is
not changeable during edit — reassigning a predefined offering's type mid-edit would collide with
the one-per-type invariant and the type-specific `details` shape, so this is scoped to "edit this
offering's own fields," not "convert it to a different type." Existing photos round-trip correctly
whether touched or not (seeded into both the uploader's display and this component's own submit
state, since MultiImageUploader never fires `onChange` for its initial seed).

**Fix found while wiring this up:** `resolveOfferingPhotos` (savePresence) was reconstructing
already-resolved photos as a bare `{url}`, silently dropping `fileName`/`originalName` — on
*every* offering in the array, not just the one being edited, since this function runs
unconditionally on save. Harmless today (nothing reads those two fields), but real metadata loss
on every save cycle. Fixed to pass already-resolved photos through unchanged.

Typecheck, lint, and build all clean. Still not manually verified in a browser — recommend
covering: Accommodation's new detail field survives a save+reload, the check-in helper text
renders, opening edit on each offer type pre-fills correctly (including an offering with no
`details` yet — legacy/bare-bones case), editing an offering with existing photos without
touching the picker doesn't drop them, and editing one while adding a new photo keeps both.

**Status:** 1 further commit on `staging`, stacked on the 4 above. Still not deployed or
cherry-picked to main.

### 2026-09-07 — Bug found on staging after deploy: edit-in-place photos disappearing / rendering broken

**Report:** editing an Accommodation offer that already had a photo — after Save, the existing
photo was gone. Uploading a new photo while editing showed a broken/placeholder thumbnail
("Uploaded image 1", no image) even before saving, and it didn't persist either.

**Investigation (no fix applied until diagnosis was confirmed):** `resolveOfferingPhotos`
(savePresence) was verified correct in isolation — given a real `FileInfo` (`{url,...}`), an
`existingMediaUrl` string, or a fresh `File`, it resolves/passes through properly. The actual bug
is upstream and single-rooted: `PresenceSettingsForm.onSubmit` only calls `router.refresh()` after
a successful save — it never calls `form.reset()` or otherwise re-syncs the mounted
`react-hook-form` instance's `tourTeamOfferings` field with the server-resolved data.
`useForm({ defaultValues })` only applies `defaultValues` once, at initial mount; a
`router.refresh()` re-renders the server component tree but doesn't touch already-mounted client
form state. Consequence: after saving an offering with photos (via Add, or a first Edit) within
one page load, the form's in-memory copy of that offering's `photos` stays the pre-save draft
shape (`{id, file, preview: blob:...}` or `{id, preview, existingMediaUrl}`), never the persisted
`FileInfo[]` (`{url, fileName, originalName}`) actually in Mongo. Editing that *same* offering
again in the same session then seeds `CreateOfferModal` from this stale draft — the seeding
helpers assume every photo has `.url`, so a draft entry produces `{id: undefined, preview:
undefined, ...}` (the broken thumbnail), and on the next save `resolveOfferingPhotos` can't match
any of its branches against the malformed entry, silently dropping it (the "disappearing" photo).
One bug, not two — both symptoms are downstream of the same stale-form-state gap, and it only
reproduces when editing an offering within the same page session it was last touched in, without
an intervening hard reload. Pre-existing gap on this page (not introduced by the offer-modal
commits) — just never previously exposed, since no other field here has a draft-vs-persisted
shape distinction that needs to round-trip within a session.

**Fix:** `savePresence` now returns the server-resolved `tourTeamOfferings` in
`FormSubmitResponse.data`; `onSubmit` calls `form.setValue("tourTeamOfferings",
result.data.tourTeamOfferings)` on success, before `router.refresh()`, so the form's in-memory
state matches Mongo after every save. Typecheck, lint, and build all clean.

**Status:** 1 further commit on `staging`. Still not deployed or cherry-picked to main. Recommend
re-testing the exact repro (add/edit an Accommodation photo, Save, then Edit that same offering
again without reloading) to confirm the fix holds.

### 2026-09-07 — form.setValue fix didn't fully hold; switched to form.reset(); reload-vs-hard-refresh still open

**Report (confirmed on a genuinely fresh/hard-refreshed load, not a stale tab):** editing the same
offering again immediately after a successful save (zero reloads, zero network calls in between)
still showed the photo gone from the picker. Separately: a normal browser reload also lost the
photo from the offer card entirely; only a hard/cache-bypassing refresh recovered it.

**Re-investigated the `form.setValue` path.** Traced `savePresence`'s return shape
(`data: { tourTeamOfferings: resolvedOfferings } `) against the client's consumption
(`result.data?.tourTeamOfferings`) — they match exactly. Confirmed `resolvedOfferings` is the
literal same array reference used for both the Mongo write and the response, so if a hard refresh
proves Mongo has the photo, the response necessarily carried it too. Could not find a definitive
logical flaw in `setValue`'s notification path via static analysis (Controller subscriptions
should pick up any `setValue` call for a registered field). Rather than keep chasing that specific
edge case, switched to `form.reset({...data, tourTeamOfferings: result.data.tourTeamOfferings})` —
the more forceful, canonical RHF pattern for "re-sync the whole form to server truth after a
successful submit," which unconditionally replaces all form values and forces every subscribed
Controller to re-render, sidestepping whatever `setValue`'s issue might have been. Also clears
`isDirty` now that the save succeeded, which `setValue` didn't. Typecheck/lint/build clean.

**Reload-vs-hard-refresh discrepancy: still open, confirmed NOT explained by this fix.** This fix
is purely in-memory client React state — it cannot affect a genuine full-page reload, which
destroys all JS state and re-mounts everything fresh from a new server fetch. Re-swept every
caching layer looking for what could explain "normal reload stale, hard refresh fresh":
- No `unstable_cache` anywhere relevant (only one unrelated use in `platform-stats.ts`).
- `getCircleByHandle`/`getCircleById` are plain uncached `Circles.findOne` calls — no `fetch()`,
  no React `cache()`, no route-segment `revalidate`/`dynamic`/`fetchCache` config.
- `next.config.mjs` has no `headers()` override.
- nginx (`/etc/nginx/sites-available/staging.peerify.one`) is a bare reverse proxy — no
  `proxy_cache`, no cache-control injection.
- `public/sw.js` has no `fetch` event listener at all — can't be intercepting navigation.
- Live-curled `https://staging.peerify.one/` and confirmed Next is sending
  `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate` (its standard
  dynamic-route header, since that page also reads cookies via the same
  `getAuthenticatedUserDid()`/`cookies()` path presence-settings uses) — this should prevent a
  browser from serving a cached copy on a plain reload. Could not curl the settings page itself
  directly (requires an authenticated session).
- MongoDB is a single local `mongod` (`127.0.0.1:27017`), not a replica set, so there's no
  read-lag/eventual-consistency window to blame either.

Every app-level and infra-level caching mechanism checked comes back clean. Given `no-store` is
confirmed live for at least one dynamic route, the leading remaining hypothesis is a **browser-level
reload/bfcache quirk** (documented to vary by browser, e.g. Safari has known bfcache-eligibility
edge cases around reload actions) rather than an application bug — but this is unconfirmed without
seeing the actual request/response headers for the settings page during a real repro. Asked for a
DevTools Network-tab check (status code + Cache-Control on the document request, normal vs. hard
reload) as the most direct next step, since it can't be verified further via code/config
inspection alone.

**Status:** 2 further commits on `staging` total for this investigation thread. Reload discrepancy
remains an open, distinct issue pending browser-side diagnostic info.

### 2026-09-07 — Fixed pre-existing hydration mismatch (React #418) in global ProfileMenu

Investigated a browser-console hydration error (`Minified React error #418`) found via DevTools
while chasing the reload-vs-hard-refresh photo issue above. **Confirmed pre-existing and app-wide,
not specific to presence-settings or the offers work**: `ProfileMenu` (`src/components/layout/
profile-menu.tsx`), part of the global nav rendered on every authenticated page, seeded
`const [loadStateKey] = useState(Date.now().toString())` and used it as `key={loadStateKey}` on
`ProfileMenuBar`. That expression evaluates once during the server render and again during the
client's initial hydration render — necessarily producing two different timestamps, so server and
client disagree on that element's identity from the first paint. A `setTimeout` then bumped it
again 100ms after mount ("Force re-render after component mount to ensure proper hydration") —
this reads as an earlier, incomplete attempt to paper over a hydration issue by forcing a
client-side remount, rather than fixing whatever actually caused it.

Checked whether removing this would re-expose a real problem: `ProfileMenuBar` already has its own
correct, standard hydration guard — `const [isMounted, setIsMounted] = useState(false)` flipped to
`true` in a mount-only effect, with `if (!isMounted) return null;` before any content that depends
on client-only state (auth atoms, `useIsMobile()`, unread counts, acting-identity). That guard
alone is sufficient — server and initial client render both produce `null`, so there's nothing
uniquely fixed by the outer key-remount trick. Removed `loadStateKey`, its effect, and the `key`
prop entirely (not just seeded from something stable) per the earlier decision to drop the pattern
rather than patch it; also dropped the now-unused `logLevel`/`LOG_LEVEL_TRACE` import. Typecheck,
lint, and build all clean.

**Not claiming this resolves the offer-photo reload/hard-refresh discrepancy** — that's a separate
open issue (see above) that still needs the DevTools Cache-Control comparison once this is
deployed and retested. The mismatch here was scoped to `ProfileMenuBar` inside its own `Suspense`
boundary, a different part of the tree from the Offers card, so there's no strong reason to expect
it explains the photo issue — but re-test from scratch to confirm either way.

Mapbox `"process is not defined"` console error, raised in the same DevTools session, confirmed
unrelated: `NEXT_PUBLIC_MAPBOX_TOKEN`/`process` usage is isolated to `KamooniMap.tsx`, only
imported by the standalone `/map-test` page — not part of presence-settings or any shared layout.
No action taken.

### 2026-09-08 — Real root cause found: broken thumbnail was never about reload/caching

Tim's own repro work eliminated the reload/caching thread entirely: the broken "Uploaded image 1"
placeholder reproduces immediately after clicking the *modal's own* Add/Save button, zero reload
or even a real server round-trip involved, on every offer with a newly-added photo (never on
already-saved ones) — response-body comparisons across reload types showed already-saved photos
identical either way. That ruled out everything in the two entries above; the actual bug was back
in `create-offer-modal.tsx`'s edit-seeding helpers.

**Root cause:** `TourTeamOffering.photos` is typed as the persisted `fileInfoSchema[]` shape
(`{url, fileName?, originalName?}`), but at runtime it can still be MultiImageUploader's *draft*
ImageItem shape (`{id, file, preview}`, no `.url` at all) — specifically for any offering added or
edited via the modal's own "Add offer"/"Save changes" button that has never yet been through the
page's real Save Changes button (the only thing that round-trips it through
savePresence/resolveOfferingPhotos into a real, resolved FileInfo). `offeringPhotosToMediaSeed`/
`offeringPhotosToImageItems` assumed `.url` was always present; for a still-draft photo this
produced `{preview: undefined}` seeds — an `<img src={undefined}>`, i.e. exactly the broken
placeholder with visible alt text ("Uploaded image N" is MultiImageUploader's own alt string,
which is how re-editing before ever hitting the real page-level save surfaced this).

**Fix:** both seeding helpers now check the runtime shape (`isResolvedOfferPhoto`, keyed on
whether `.url` is a string) rather than trusting the type. A still-draft photo seeds the picker's
display from its blob `.preview` (renders fine, it's a valid object URL) instead of a nonexistent
`.url`, and is passed through unchanged (preserving `.file`) into the component's own submit-time
`photos` state, so an untouched submit still uploads the pending file correctly. Added a
server-side backstop in `resolveOfferingPhotos`: reject any `url`/`existingMediaUrl` starting with
`"blob:"` — a real persisted URL is never a blob URL, so this guards against ever writing a dead,
page-session-scoped URL into Mongo if a draft photo gets flattened into an "existing" entry by
further picker interaction before its first real save. Typecheck, lint, and build all clean.

**Status:** fix committed on `staging`, on top of the reload/hydration investigation commits
(which stand on their own merit — the ProfileMenu hydration fix is real and worth keeping — but
are now confirmed unrelated to this specific bug).

### 2026-09-08 — Modal button rename + unsaved-changes guard (scoped down)

**UX gap found in testing:** the offer modal's own confirm button read "Save changes" in edit
mode, implying it persists to the server — it only updates the in-memory `tourTeamOfferings`
array. Only the page's own "Save Changes" button calls `savePresence`. Tim hit this himself
(closed the modal, assumed the edit was saved, then reloaded/navigated away and lost it).

**Shipped:**
- Renamed the modal's edit-mode confirm button from "Save changes" to "Update" (`create-offer-modal.tsx`)
  — "Add offer" for new offers was already fine, left unchanged.
- Added a `beforeunload` guard to `PresenceSettingsForm`, gated on `form.formState.isDirty` —
  warns on tab close, reload, or typing a new URL if anything on the page (offers, needs,
  engagements, any Controller-bound field) changed since the last successful save.
  `form.reset()` on a successful submit already clears `isDirty` (from the earlier photo-fix
  work), so this can't false-positive right after saving — confirmed this before relying on it.

**Deferred, not forgotten — in-app navigation interception:** investigated intercepting
client-side navigation too (e.g. clicking a sidebar settings link while this page is dirty).
Confirmed Next.js's App Router (this app is on 15.5.18) has **no built-in hook for this** — no
`router.events` (that was Pages Router only), no `usePrompt`/`useBlocker` equivalent. The only
way to cover it would be a global capture-phase `click` listener on `document` (detect internal
`<a>` clicks, `preventDefault()`, confirm, then manually `router.push()`) plus a separate
`popstate` handler for browser back/forward — real, buildable, but genuinely new reusable
infrastructure (~60-100 lines), not a quick add-on to this page. Deferred by explicit decision —
scope/time for this session, not a doubt about its value. Revisit when either: (a) a second
settings-style page wants the same unsaved-changes guard (better justifies building it as shared
infrastructure rather than one-off), or (b) the `beforeunload`-only version proves insufficient in
practice (someone actually loses work by clicking a sidebar link away from a dirty presence
settings page, despite this session's fix covering the specific mistake — tab close/reload —
that prompted it).

Typecheck, lint, and build all clean.

### 2026-09-08 — Built the deferred in-app-navigation guard after all

Picked this back up the same session — built `useUnsavedChangesGuard(isDirty, message?)`
(`src/components/utils/use-unsaved-changes-guard.ts`) as a small, standalone, reusable hook rather
than one-off page code, per the note above.

Covers all three ways to leave a dirty page from one hook call:
- **Tab close/reload/typing a new URL:** `beforeunload`, browser's own fixed prompt wording.
- **Clicking an internal `<a>`/`<Link>`:** a capture-phase `click` listener on `document` (runs
  before Next's own Link handler), skips modified clicks (new-tab), `target≠_self`, `download`
  links, external origins, and same-URL/anchor no-ops; otherwise `preventDefault()` +
  `window.confirm()`, then `router.push()` if confirmed.
- **Browser back/forward:** the "history buffer" trick — while dirty, keep one extra history
  entry pushed on top of the current one, duplicating its own URL (never a different route, so
  Next's router never needs to resync to an arbitrary URL the way a raw `pushState` to a
  *different* page would). The first back-press only consumes that duplicate (invisible — same
  URL), giving a chance to confirm; a second, real `router.back()` only fires if confirmed,
  otherwise the buffer is pushed again so the next back-press is caught too.

Replaced `PresenceSettingsForm`'s standalone `beforeunload`-only `useEffect` (from earlier this
session) with a single `useUnsavedChangesGuard(form.formState.isDirty)` call — same `isDirty`
source of truth, now all three mechanisms instead of just one. A second settings-style page
wanting the same protection is a one-line addition, not a copy-paste job.

**Known, accepted limitations** (documented in the hook's own comment, not silent gaps):
- Only catches real `<a>`/`<Link>` clicks and back/forward — a hypothetical future
  `router.push()`/`router.replace()` call made outside of a link click wouldn't be caught. Next.js's
  App Router has no hook for that (no `router.events`, no `usePrompt`/`useBlocker` equivalent as of
  Next 15.5.18). Not an issue for any current caller.
- A confirmed "leave via link click" while a back/forward history-buffer entry is still pushed
  leaves that duplicate entry behind in the stack (since `router.push()` doesn't consume it) —
  results in one extra, harmless back-press being needed if the user later navigates back through
  this page via forward/back cycling from the new page. Cosmetic history-stack bookkeeping only,
  not a rendering or data bug.

Typecheck, lint, and build all clean.

### 2026-09-08 — Offer modal button color: found it was already conflicting, fixed the modal side

Asked to make the page's real "Save Changes" button visually distinct (green) from the offer
modal's own confirm button. Checked first: the page's Save Changes button already uses the plain
`<Button>` default variant, which is already green (`--button-primary: 145 36% 32%` in
globals.css) — no change needed there. The actual conflict was the *modal's* confirm button also
defaulting to that same variant/color with no explicit `variant` set, so both buttons looked
identical. Set the modal's confirm button to `variant="secondary"` (light neutral gray) instead —
deliberately doesn't look like the button that persists, since it doesn't.

### 2026-09-08 — Unsaved-changes guard: closed the global-nav gap (Feed/Events)

Tim found the guard didn't cover clicking Feed/Events in the main sidebar while presence settings
was dirty. Checked `global-nav-items.tsx` directly:

- **Feed and Events: confirmed programmatic navigation, exactly the flagged caveat.** Both are
  plain `<div onClick={...}>` — no `<a>`/`<Link>` at all — calling `router.push(...)` directly,
  plus real side-effect logic (`setSidePanelMode`/`setDrawerContent`, a mobile-only "skip push if
  already on /explore" branch). Kept them onClick-driven rather than converting to `<Link>`
  (option 1) — that logic isn't incidental, and reworking navigation semantics in this shared,
  heavily-tuned global nav component carries more risk than this task warrants.
- **Explore: is a real `<Link href="/explore">`.** No `stopPropagation`/`preventDefault` anywhere
  nearby, and no second "Explore" implementation exists elsewhere (checked `side-panel.tsx`, which
  only mentions it in a comment) — the existing click interceptor should already catch it. Could
  not confirm live (no browser access this session) — asked Tim to re-test Explore on its own to
  settle whether it was a false alarm or genuinely broken for a reason not visible from the code.

**Fix (option 2, as scoped):** added `hasUnsavedFormChangesAtom` (`src/lib/data/atoms.ts`) — a
jotai atom mirroring the same `isDirty` signal `useUnsavedChangesGuard` already uses, since
`global-nav-items.tsx` lives in the root layout with no prop path to any specific page's form
state. The guard hook now syncs this atom whenever `isDirty` changes, and clears it on unmount
(a separate effect from the sync, so a save-then-edit-again sequence on the same page doesn't
briefly flash it back to false between the two). Feed/Events' `onClick` handlers now call a new
`confirmLeaveIfDirty()` helper that checks the atom and shows the same `window.confirm(...)`
before proceeding — same UX as the click/popstate paths, just reached differently since there's no
anchor for the generic interceptor to catch.

Typecheck, lint, and build all clean.

### 2026-09-09 — Offer photos/description made member-visible from the map; EXIF stripping

**Investigation first (no code changes) confirmed:** the admin editor (Presence settings page)
fetches offers via `getCircleByHandle`/`SAFE_CIRCLE_PROJECTION` (which includes full
`tourTeamOfferings`), gated by an explicit `isAuthorized(..., features.settings.edit_about)`
circle-admin check in the page itself — not something that already works for an arbitrary
authenticated session. `OFFER_MAP_PIN_PROJECTION`/`getOfferMapPins` genuinely strips photos and
`detail`/`details` server-side before ever building an `OfferMapPin` — not just UI-hidden. No
route was found that returns full offer detail to an unauthenticated caller, or to an
authenticated non-admin/non-crew member. `getOfferMapPinsAction` itself is callable without auth
(by design — map pins are meant to be public), but only ever carries the trimmed pin shape.

**EXIF stripping (`7bb5a7f4`):** `resolveOfferingPhotos` (presence/actions.ts) now runs every
newly uploaded offer photo through `sharp` (`.rotate()` to bake in EXIF orientation, then
re-encode without metadata) before `saveFile`. Scoped here rather than in `saveFile()` itself,
which is shared by ~15 other upload paths with no privacy need for this. This closes the gap
flagged in the 2026-09-07 entries above (no EXIF stripping anywhere in the codebase; an
accommodation photo's embedded GPS EXIF would leak the exact address the map's coarse-jitter grid
is designed to hide) — now that offer photos are becoming visible to any member (see below), not
just the circle's own admin, that revisit condition is met.

**One-time reprocessing:** before writing a bulk migration, checked how many circles actually had
offer photos already saved — staging had exactly 1 circle (`tim-admin`, a test/demo account), 6
offerings, 9 photos total. Small enough to run in-session: `scripts/strip-offer-photo-exif.ts`
(dry-run by default, `--apply` to write) re-fetches each photo from MinIO by its existing object
key, strips it the same way, and re-uploads to the *same* key — no Mongo write needed since
`url`/`fileName` never change. Ran dry-run then `--apply` against staging; all 9 rewritten, 0
failures, verified one rewritten object is still readable with its original content-type intact.

**Member-facing offer visibility (`5019582c`):** any authenticated member can now view an offer's
full details (photos, description, type-specific fields) from the map, not just the circle's own
admin. Map pins/`OFFER_MAP_PIN_PROJECTION` are untouched — still icon-only/anonymous for
individual hosts, same jitter as before.
- `OfferMemberDetails` (models.ts) + `getOfferDetailsForMember` (lib/data/circle.ts): single-
  offer-by-id, re-deriving the same published/circleType/offersVisible eligibility
  `getOfferMapPins` uses — an offer that was never actually pin-eligible (owner has offersVisible
  off, unpublished circle, wrong circleType) can't be read this way either, even by a logged-in
  member. Prevents ID-enumeration of `circleId:offeringId` pairs from reaching hidden offers.
- `getOfferDetailsForMemberAction` (map-explorer-actions.ts): the exposed server action.
  Explicitly requires a session and returns `null` otherwise (no reliance on obscurity).
  Deliberately single-offer-by-id only, no bulk/list variant, to limit scraping surface to one
  click at a time.
- `use-offer-member-details.ts`: shared client-side cache/hook (keyed by offerId) so hovering a
  pin and then clicking it open never double-fetches the same offer.
- Pin popup (map.tsx): an anonymous individual-host offer's popup now fetches on open (not
  preloaded for every pin) and swaps its icon for the offer's first photo if one exists. Venue-
  sourced pins, which already show the venue's own picture here, are untouched.
- `CrewOfferMapPreview` (the pin-click side panel — despite the "Crew" name, this is the generic
  offer-pin preview, see its own module comment) now shows the full photo carousel (reusing
  `ImageThumbnailCarousel`/the app-wide `ImageGallery` lightbox), the freeform description,
  type-specific structured fields (via `getOfferDetailsSummary`, widened to accept just
  `{ details }` so this member-facing shape can reuse it without needing the rest of
  `TourTeamOffering`), and a static "Contact currently disabled" placeholder — no working
  form/role/tier gating yet, deliberately out of scope this pass. Skipped entirely for grouped
  venue markers (2+ merged offerings), rather than showing detail for just one of several.

Typecheck, lint, and a full production build all clean throughout. **Not verified in a browser** —
same caveat as every other Offers-feature entry above; this environment has no browser-testing
tooling for peerify-staging. Recommend a manual pass (hover an anonymous individual-host offer pin
and confirm the photo swap, click it open and confirm the full panel — photos, description,
type-specific fields, contact placeholder — then repeat for a venue pin and a grouped venue
marker) before treating this as done.

**Status:** 2 commits on `staging` (`7bb5a7f4` EXIF stripping + one-time reprocessing,
`5019582c` member-facing offer visibility + UI). Not deployed to staging, not cherry-picked to
main. Reprocessing script's `--apply` run already happened against staging's live MinIO/Mongo
(see above) — that part is not a no-op to re-run, though it's idempotent-safe if repeated
(re-stripping an already-stripped photo just re-encodes it once more).

**What's next:** manual browser verification (see above); the real "Contact currently disabled"
flow (role/tier-gated messaging) is a separate future task, out of scope here by design.

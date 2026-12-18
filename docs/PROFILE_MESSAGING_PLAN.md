# Messaging as a profile, and private venues (BACKLOG 23 and 24)

**Status:** plan, agreed with Tim on 17 December 2026. **The build starts in January 2027**, after this week's last prod release, so staging stays releasable. It is built on staging and not released to prod before 2 January.

**Background:**
- Messages ignore the profile switcher today. Acting as A Friendly Few on prod, the recipient saw the personal account.
- Since `b6542b45` (17 December), the Messages box says "Sending as <name>", plus "not as <profile>" while acting as one. The test `sending-as.test.tsx` fails once messages can be sent as a profile, as a reminder to update that line.

**Tim's decisions:**
- Private venues are regular venue profiles (their own identity and did) with a "private" setting. The host speaks as the venue, never as their personal account, until they choose to reveal themselves.
- The same mechanism lets artists, bands and venues message as the profile.
- Messages must show clearly which identity a conversation belongs to, and which is the default.
- Superadmins may see who's behind a private venue, for abuse cases only.

**Done before the freeze (17 December 2026), not part of the build below:**
- The Team card note names its author only if they opted in to the card; otherwise "The team" ("The host" for a venue). This is question 8.
- Honest venue map labels; "Approximate" is a real rough pin.
- The neutral-spot hint and the 250 m warning for venue pins.

The source is the report `20261217-host-contact-plan.tar.gz`, part 2. The file references there were checked on 17 December 2026 and will drift.

## a) How messaging works today

**Where it's stored.** Conversations, messages and read positions are in MongoDB:
- Each conversation lists its participants by their personal ids.
- Each message stores one sender id (`senderDid`).
- A reaction stores the reacting person's id.

**How a conversation starts:**

| Kind | How it starts | Who's in it |
|---|---|---|
| Direct message | Needs a connection, an earlier message, or a grant (pledge, Crew, enquiry, event guest) | The two people's personal accounts |
| Contact thread ("<person> · about <profile>") | "Contact" on a profile | The person plus every admin of the profile, each as themselves. Venues can't receive these today. |
| Booking enquiry | "Book" on an artist | The booker plus every artist admin. Artists only. |
| Guest → "Message the organisers" | Event page | A direct message with the organiser's personal account |
| Organiser → guest | Guest list | The organiser's personal account; the dialog even says "The message comes from the organiser's own profile, not the venue" |

**Why messages ignore the acting identity:**
- The switcher's choice lives only in your browser (localStorage).
- Posts send it with each request, and the server checks it (`resolveActingAuthor`).
- No chat action takes it. Every send, attachment, reply, reaction, edit and delete uses the signed-in person's id.
- So acting as A Friendly Few, the recipient sees you. That matches what you saw on prod.

**The only "as the profile" case today:** in booking enquiries to artists, the message's displayed author is swapped for the artist. But the raw sender id, the reaction senders and the room's participant list still carry each admin's personal id.

**How messages reach the browser:** the open chat asks the server for new messages every 4 seconds. There's no live connection. Each message carries:
- the sender's id;
- an author card: the public list card, which includes more than name and picture;
- the reaction senders' ids;
- the reply's author.

Each room also sends every participant's id and profile, which feeds the @mention picker and the members panel.

**Notifications for new messages:**
- The bell says "<name> sent you a direct message", with the sender's name, handle and picture, reduced to identity by the IMY fix.
- Push says the same.
- The email digest gives counts only.
- There are no read receipts shown to others; only your own unread position is stored.

**Guards today:**
- Starting or sending needs a signed-in account with a complete profile ("verified" here means picture and bio). No messaging path checks for a confirmed email.
- There are no rate limits on messaging.
- There is no Block. Reports exist for reviews only.

## b) Design: conversations owned by a profile

**The idea in one line:** a profile (artist, band or venue) becomes a participant in its own right. Its admins share its inbox, and anything they send there goes out as the profile. The server stores which admin wrote it, but never sends that to the other side.

**Data:**
- A conversation gets an owner profile when it's with a profile: a contact thread, a booking enquiry, an event guest's message to the organisers, or a profile starting a conversation.
- The participants are the other person and the profile's id, not each admin's.
- A message sent as the profile has the profile's id as sender, plus a new field, "written by" (the admin's personal id), that only that profile's admins ever receive.
- The same applies to reactions and attachments: the profile reacts, and files are stored under the profile.

**Who can read and send:**
- The profile's current admins (the same set as the profile switcher).
- The server checks admin status on every request. It never trusts the browser, the same as posting as a band.
- A removed admin loses access at once.

**One identity per conversation, fixed (recommended):**
- In a profile conversation you always speak as the profile; there's no switching mid-thread.
- In your personal conversations you're always yourself.
- The switcher no longer decides who a message comes from: the conversation does.
- This removes the "forgot to switch" leak entirely. The composer line from part 1 becomes "Sending as **A Friendly Few**" with the profile's avatar.

**The inbox:**
- Filter chips at the top: **All · Me · A Friendly Few · The Secret Lounge**, one per profile you admin, each with an unread count.
- Each row in a profile conversation shows the profile's small avatar on the corner of the other person's picture, plus "as A Friendly Few" under the name.
- Personal conversations show nothing extra.
- The chat header says "You're replying as A Friendly Few".

**Default identity:**
- Starting from a person's page ("Message"): **you**, with a "Send as" choice listing your profiles. It's preselected to the switcher's current profile, so acting as the band means the band by default.
- Replying: always the conversation's identity.
- Guests contacting a profile always reach the profile.

**Starting a conversation as a profile:** from the "Send as" choice above, or from the profile's own inbox chip ("New message as A Friendly Few"). The same connection rules apply to the profile as to a person; for venues, a guest confirmed for one of its events counts as a connection.

**Notifications:**
- **To the profile's admins:** every admin except the writer gets a bell and push "<guest> messaged The Secret Lounge", opening the shared conversation. One admin replying clears it for the others? Recommended: no, each admin keeps their own unread state.
- **To the other person:** the actor is the profile's identity (name, handle, picture), never the admin: "The Secret Lounge sent you a message".
- No message text in bells for profile conversations. The push body is the profile name plus "sent you a message". That follows the IMY lesson: nothing private embedded in stored notifications.

**Can co-admins see which admin wrote?**
- Recommended: **yes, for co-admins only.** A small "written by Tim" under the message, visible to the profile's admins.
- The other party never receives the field, not even hidden in the data the browser downloads.
- This helps teams answer consistently and keeps people accountable.

**Revealing yourself (private venues, item 24):**
- An explicit "Introduce yourself" action in a profile conversation posts a system line, "The host (Tim Olsson) has shared their profile", with a link.
- It needs a confirmation and can't be undone.
- Until then nothing about the admin reaches the guest.

**Existing conversations:** they stay as they are: personal, and labelled as such. Only new ones are profile-owned. Converting old threads would change who appears in them after the fact.

## c) Private venues: every leak path and how it's closed

**The setting:** a venue's Settings get "Private venue: don't show who runs it" (e.g. `venueProfile.hideHost: true`). Venues are already their own identity with their own id, so this builds on what exists.

**The rule for every path:** anything a guest or visitor can receive goes through an **allow-listed shape** that only knows the venue's identity (name, handle, picture), never the admin's. This is the IMY pattern: list what may go out, rather than strip what mustn't.

| # | Path | Today | Closed by |
|---|---|---|---|
| 1 | Team card on About (opted-in admins) | names, handles, pictures of opted-in admins | Hidden entirely for a private venue, whatever an admin opted into |
| 2 | Team card note author | (was: "– Tim Olsson" always shown) | **Done 17 Dec 2026:** named only if the author opted in to the card; otherwise "– The team" / "– The host" |
| 3 | "Created by" | not in public shapes | Already closed; leak test only |
| 4 | Follower list | admins, moderators and platform admins only | Fine (guests visible to the host by design) |
| 5 | Admin / moderator lists, About "Admins" card | names and pictures | Hidden for a private venue, except to its own admins |
| 6 | Event host lines and event creator | creator removed for non-managers | Leak test; "Hosted by The Secret Lounge" only |
| 7 | Guest → "Message the organisers" | a direct message with the organiser personally | Opens the venue's profile conversation (b) |
| 8 | Organiser → guest message | the organiser's personal account | Sent as the venue |
| 9 | Bells, push, emails to guests (messages, spot confirmed or declined, event updates) | the actor is the admin who clicked | For anything done on behalf of the venue, the actor is the venue's identity. Audit every notification type a guest can receive. |
| 10 | Message sender id, author card, reply author | the admin's personal id and card | The profile's id and identity; "written by" only to the venue's admins |
| 11 | Reaction senders | the admin's id | The venue's id when reacting in a venue conversation |
| 12 | Room participant ids and profiles | every admin's id and profile, sent to the guest | The guest receives only themselves and the venue |
| 13 | Group members panel | every member's name, handle, picture | Same as 12 |
| 14 | @mention picker in the room | offers the admins by name | Built from what the viewer may see (12) |
| 15 | Thread name and picture | the venue's for the guest already, but the picture can fall back to another participant | Always the venue's name and picture for the guest |
| 16 | Attachments | in direct messages, the file address contains the sender's personal profile id, which `/api/profile-link/<id>` turns into a handle | Stored under the venue's id when sent as the venue |
| 17 | Chat contacts and mention search | anyone you've had a direct message with becomes a contact | Profile conversations never create personal contacts |
| 18 | Read receipts | not shown to anyone | Nothing to do; leak test only |
| 19 | Link previews of the venue and its events and posts | venue name and description only | Leak test only |
| 20 | Search and lists | creator not included | Leak test only |
| 21 | Posts, comments and likes while acting as the venue | posts and comments go out as the venue | Check likes and reactions on posts: if they use the person, they show "Tim liked" on the venue's own post. Audit with a test. |
| 22 | The admin's own personal profile | "Circles" list owner-only | Leak test: a guest on the host's personal page sees no link to the private venue |
| 23 | Platform admin views | superadmins see everything | Allowed for abuse cases. Recommend a line in the admin panel ("Run by …") shown only to superadmins, and no other admin role. |
| 24 | Account deletion | deleting an account deletes the messages it sent | Venue messages belong to the venue: deleting an admin clears "written by" but keeps the venue's side of the conversation. Deleting the venue removes its conversations as today. |
| 25 | Data export | none exists | When built, "written by" only for the admin themselves |
| 26 | Offer map pins | carry the venue's name, handle and picture | Fine (venue identity); leak test |

**Private spaces share their address by message (Tim, 18 December 2026; BACKLOG 96):** a house venue, private space or place-to-stay offer stores no private address, only a public meeting spot near the home. After a guest is confirmed (spot confirmed, RSVP accepted or stay agreed), the host sends the real address in that guest's conversation, **as the venue** (path 8 above), never from their personal account. Peerify keeps no copy outside that message. A later convenience such as a saved "address message" template must not store the address either; it stays in the host's own message.

## d) Guest side

- **Guests are visible to the host.** They're the ones getting in touch; the venue's admins see their name, handle and picture as today.
- **Who may contact a private venue:** signed-in people with a **confirmed email** (`isEmailVerified`, a new check; messaging doesn't use it today) and a complete profile.
- **Rate limits (new; the existing login limiter can be reused):**
  - a guest can start at most 5 new venue conversations a day;
  - at most 30 messages an hour into venue conversations;
  - a venue receives at most 50 new conversations a day;
  - over the limit: a plain "Try again later".
- **Block (new):** a venue's admins can block a guest. The guest can't start or send in that venue's conversations, and isn't told why ("This venue isn't taking messages from you"). The block belongs to the venue, not the admin. People can block a venue too.
- **Report (new):** "Report" on a message or conversation goes to the superadmin queue that reviews already use. The reporter is never shown to the other side.

## e) Proposed commits, leak tests, staging checklist

**Commits (on staging, January; not released to prod before 2 January):**
1. Data: owner profile on conversations; "written by" on messages; one allow-listed **conversation shape per viewer**, with every chat response built through it.
2. Send, attach, react, edit and delete as the conversation's identity, with the server checking admin status. Edit and delete allowed for any current admin of the profile? Recommended: only the writer, plus moderation by any admin.
3. Inbox: identity chips, row badges, the header line; the composer says "Sending as <profile>"; the part 1 guard test is updated.
4. Start as a profile ("Send as" choice). Contact threads and booking enquiries become profile conversations. Venues can be contacted. "Message the organisers" and messaging a guest go through the venue.
5. Notifications: admins notified as a group; the other party sees the profile as actor; no message text in profile bells.
6. Private venue setting, plus the Team card, note author and admin lists closed (paths 1, 2, 5).
7. Guest gates: confirmed email, rate limits.
8. Block, for venues and people.
9. Report a message or conversation.
10. Deletion: an admin's deletion keeps the venue's messages; "written by" cleared.

**Leak tests, one per path.** Each loads what a guest actually receives (server responses, polled messages, notifications, push payload, previews) for a private venue whose admin has known personal id, name, handle and avatar. It fails if any of the four appears anywhere in the JSON:
- Team card and note;
- About admin list;
- event page and event host line;
- guest "Message the organisers";
- organiser → guest;
- message author, sender id, reply author;
- reactions;
- room participants;
- members panel;
- mention picker;
- thread name and picture;
- attachment address;
- chat contacts and search;
- bell, push, email;
- link previews;
- search and lists;
- likes on venue posts;
- the host's personal page;
- offer pins.

Each test is also run with the protection removed (mutation check).

**Staging checklist (after commits 1–6):**
1. As Tim, create a private venue; post as it, and create an event at it.
2. As a second account (confirmed email), open the venue page and its event. Check that no Team names, no admin list and no note author appear.
3. Message the venue. Check that Tim gets a bell "… messaged The Secret Lounge", and so does a co-admin.
4. Tim replies. Check that the guest sees "The Secret Lounge", its picture, and no "written by". The co-admin sees "written by Tim".
5. React to and attach a file in the conversation as Tim. Check that the guest sees the venue.
6. Open the members panel and the @ picker as the guest. Check that only the venue and the guest appear.
7. Tim uses "Introduce yourself". Check that the guest now sees the link to Tim's profile.
8. Block the guest. Check that the guest can't send.
9. Report a message. Check that it appears in the superadmin queue.
10. Try the rate limit: a 6th new conversation in a day is refused.
11. On iPhone: steps 3, 4 and 6.

## Answers to the open questions (Tim, 17 December 2026: all as recommended)

1. **Do co-admins see who wrote a message?** Yes, the profile's admins only. The other party never receives the field.
2. **Does the identity follow the conversation or the switcher?** The conversation.
3. **Do existing contact threads and bookings convert?** No, only new ones are profile-owned.
4. **Private for venues only, or also artists and offers?** Venues and offers first; artists rarely need to hide who they are.
   - **Offers (Tim):** host anonymity for offers works by attaching the offer to the person's **private venue profile**, not their personal account. So an anonymous host makes a private venue profile and puts their offers there. Offers on a personal account stay as they are today: an anonymous pin, but contact goes to the person.
5. **Is "Introduce yourself" one-way?** Yes, with a confirmation.
6. **Can superadmins see who's behind a private venue?** Yes, superadmins only, for abuse cases.
7. **Is a confirmed email needed for all profile contact, or for private venues only?** All profile contact.
8. **Should the Team card note author be hidden unless they opted in?** Yes. Done 17 December 2026 for all profiles (see above).
9. **Do event guest confirmations come from the venue?** Yes, for all venues.

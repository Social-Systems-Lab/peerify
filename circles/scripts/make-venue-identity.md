# Run sheet: turn one plain circle into a venue (dry run first)

> **Not needed: don't run (18 December 2026).** the-secret-lounge is already a working venue identity on prod. The check that said otherwise (`check-profile-type.mongosh.js`) misread it: it wrapped mongosh's projection in `{ projection: … }`, so only the id came back (BACKLOG 98). Its missing pin was only the Private display setting. If run, this script would refuse ("already a managed identity"). It stays in the repo for now; Tim decides whether to remove it.

**Why:** the-secret-lounge on prod is a published circle with members, posts and an event, but it never went through Create → Add a space → Venue. It has no circleType, creator, modules or Peerify flags. So it isn't a venue: no venue location section in Settings, and no map pin. And in the browser, every access check on it fails, because it has no stored access rules.

**What it changes:** only that one circle, and only fields it doesn't have yet. It gives it what a venue made through Create → Venue has:
- the type `circle`, a parent (its admin's personal profile), the level `profile_child`, `published`;
- its admin as creator, and `createdAt` from its id;
- the venue modules, the default groups and access rules, an empty questionnaire, admins not shown publicly;
- the default venue picture if it has none;
- a did if it has none;
- `metadata.peerify`: managed identity, type `venue`, an empty `venueProfile`.

Fields it already has are kept. Members, posts, events, guest lists, reviews and chat are not touched.

**What it prints:** field names, counts and yes/no. No names, handles, ids, dids or coordinates.

**Safety checks:**
- Dry run unless `APPLY=1`, and `APPLY=1` needs `EXPECT_COUNT=1`.
- `EXPECT_DB` must be the database in `MONGODB_URI`.
- `FOCUS_HANDLE` must match exactly one circle.
- That circle must still be plain: not a venue, artist, project or account.
- It needs exactly one admin with a personal profile.
- It writes with one update, whose filter repeats the shape check. A second run refuses ("already a managed identity").
- Any command-line argument refuses.

Self-contained: only the `mongodb` package and node's crypto. It runs from `/tmp` with the app's `node_modules` linked in, like `backfill-managed-identity-dids.ts`. The full steps, with backup, windows and expected output, are in the report `20261217-secret-lounge-fix.tar.gz`.

```
Dry run: (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db> FOCUS_HANDLE=<handle> bun scripts/make-venue-identity.ts)
Apply:   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db> FOCUS_HANDLE=<handle> APPLY=1 EXPECT_COUNT=1 bun scripts/make-venue-identity.ts)
```

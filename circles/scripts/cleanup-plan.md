# Run sheet: cleanup plan (read-only)

**What it does:** counts what accounts and artist circles that no longer exist have left behind. It cleans up nothing. You decide what to clean, per server, after reading the output.

**A. Chat leftovers of accounts that no longer exist.** Most come from the admin Users-tab delete, which removed only the account row until commit 3e2a46e3.

| Line | What it counts |
|---|---|
| A1 | Their messages |
| A2 | Chats nobody is left in (their own Announcements and Welcome chats, mostly) |
| A3 | Chats where they are still listed next to people who exist |
| A4 | Chat membership rows |
| A5 | Read markers |
| A6 | Circle memberships |
| A7 | Chats about a profile that no longer exists (contact threads, booking enquiries) |

**B. Songs of artist circles that no longer exist.** Deleting an artist circle left them behind until commit 5e6738b0.

| Line | What it counts |
|---|---|
| B1 | The song rows |
| B2 | Their comments and reactions (ovations, favourites) |
| B3 | Their audio files in the private bucket |
| B4 | Audio folders of deleted circles that have no song row |
| B5 | Files in existing circles' folders that no song uses |

**What it prints:** counts, sizes and dates only. It prints no ids, names, titles, emails or message text.

**It only reads:**
- `find()` with projections and `aggregate()` with `$match`/`$group`;
- `bucketExists()` and `listObjectsV2()` on the bucket's `audio/` folder: names, sizes and dates. No file is opened.

A test (`scripts/cleanup-plan.test.ts`) fails if a write, delete or file-open call is added.

**Safety checks:** it refuses to run in any of these cases:
- `EXPECT_DB` isn't the database in `MONGODB_URI`;
- the env isn't loaded.

If MinIO can't be reached, section A still prints, and B3 says "not checked" with the reason.

**Where it runs:** from `/tmp`, with the app's own `node_modules` linked in. This is the same method as the missing-audio check: nothing under `/srv/peerify` is changed.

## On staging (peerify-staging)

1. **As yourself (tim):**
   ```
   cd /tmp && tar xzf ~/cc-reports/outbox/cleanup-plan.tar.gz
   ln -s /srv/peerify/app/circles/node_modules /tmp/cleanup-plan/check/node_modules
   ```
2. **Become peerify:**
   ```
   sudo -iu peerify
   ```
3. **Run it:**
   ```
   cd /tmp/cleanup-plan/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=peerify_staging bun scripts/cleanup-plan.ts)
   ```
4. **Clean up:** `exit` (back to tim), then:
   ```
   rm -r /tmp/cleanup-plan
   ```

## On prod (peerify-prod)

1. **On your Mac:** fetch the archive from staging, then copy it to prod.
   ```
   scp peerify-staging:~/cc-reports/outbox/cleanup-plan.tar.gz ~/Downloads/
   scp ~/Downloads/cleanup-plan.tar.gz peerify-prod:/tmp/
   ```
2. **On peerify-prod, as yourself (not peerify):**
   ```
   cd /tmp && tar xzf /tmp/cleanup-plan.tar.gz
   ln -s /srv/peerify/app/circles/node_modules /tmp/cleanup-plan/check/node_modules
   ```
3. **Become peerify:**
   ```
   sudo -iu peerify
   ```
4. **Run it:**
   ```
   cd /tmp/cleanup-plan/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=circles bun scripts/cleanup-plan.ts)
   ```
5. **Clean up:** `exit` (back to yourself), then:
   ```
   rm -r /tmp/cleanup-plan /tmp/cleanup-plan.tar.gz
   ```

## What to expect

It takes a few seconds. The first two lines must look right before you read the rest:

```
Database: peerify_staging. Bucket: peerify-media. Read-only; nothing was written or deleted.
Accounts and profiles loaded: 120 (if this is 0 or 1, the check is broken: stop).
```

- **The database:** `circles` on prod, `peerify_staging` on staging.
- **Accounts and profiles loaded:** if it says 0 or 1, the check is broken. Stop and paste me the output.
- **If it starts with `Refusing to run:`**, nothing was read. Paste me the line.

Paste me the whole output. It has no personal data in it.

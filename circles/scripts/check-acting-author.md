# Run sheet: can each artist/venue circle be posted as? (read-only)

**What it does:** for every artist/venue circle (not a personal circle; has Peerify artist/venue metadata or owns songs) it checks what posting *as the circle* needs:
- `NOT_MANAGED_IDENTITY`: `metadata.peerify.managedIdentity` isn't `true`.
- `NO_DID`: the circle has no did. **This is the prime suspect for The Marsmallow Valentines on prod.**
- `DID_SHARED_WITH_ANOTHER_CIRCLE`: another circle has the same did.
- `NO_ADMIN_MEMBER`: nobody is in the circle's `admins` group.
- `DUPLICATE_MEMBER_DOCS`: one account has two members docs for the circle (the server may read the one without `admins`).
- `MEMBER_DOCS_WITH_OBJECTID_CIRCLEID`: members docs the server never finds.

Part B counts posts in those circles' Noticeboard, Community and Crew feeds that were written by a current admin **as a person** rather than as the circle (what the silent fallback produces), split by feed, by whether the circle has a did now, and by before/after 2026-07-21 (when new artist circles started getting a did). Comments by admins are counted as "possible": an admin may comment as themselves on purpose.

**What it prints:** counts and circle handles only. No names, DIDs, emails or post text.

**It only reads:** `find()`, `distinct()`, `countDocuments()` with projections. A test (`scripts/check-acting-author.test.ts`) fails if a write call is added.

**Safety checks:** it refuses to run if the env isn't loaded, if `EXPECT_DB` isn't the database in `MONGODB_URI`, or if it's given any argument.

**Where it runs:** from `/tmp`, with the app's own `node_modules` linked in, so it works on prod (which doesn't have the script) and nothing under `/srv/peerify` changes.

## On prod (peerify-prod)

1. **On your Mac:** fetch the archive from staging, then copy it to prod.
   ```
   scp peerify-staging:~/cc-reports/outbox/acting-author-1214.tar.gz ~/Downloads/
   scp ~/Downloads/acting-author-1214.tar.gz peerify-prod:/tmp/
   ```
2. **On peerify-prod, as yourself (not peerify):**
   ```
   cd /tmp && tar xzf /tmp/acting-author-1214.tar.gz
   ln -s /srv/peerify/app/circles/node_modules /tmp/acting-author-1214/check/node_modules
   ```
3. **Become peerify:**
   ```
   sudo -iu peerify
   ```
4. **Run it:**
   ```
   cd /tmp/acting-author-1214/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=circles bun scripts/check-acting-author.ts)
   ```
5. **Paste the output back.** Then `exit` (back to yourself) and clean up:
   ```
   rm -r /tmp/acting-author-1214 /tmp/acting-author-1214.tar.gz
   ```

## On staging (peerify-staging)

1. **As yourself (tim):**
   ```
   cd /tmp && tar xzf ~/cc-reports/outbox/acting-author-1214.tar.gz
   ln -s /srv/peerify/app/circles/node_modules /tmp/acting-author-1214/check/node_modules
   ```
2. **Become peerify:**
   ```
   sudo -iu peerify
   ```
3. **Run it:**
   ```
   cd /tmp/acting-author-1214/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=peerify_staging bun scripts/check-acting-author.ts)
   ```
4. **Paste the output back.** Then `exit` and clean up: `rm -r /tmp/acting-author-1214`

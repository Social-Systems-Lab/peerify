# Run sheet: give old artist/venue circles a did (dry run first)

**Why:** artist, band and venue circles made before 2026-07-21 have no did. Posting as such a circle is now refused with a message, and the profile switcher doesn't offer it. Before, the post silently went up as the person behind it. This gives each of these circles a did, so it can be posted as again.

**What it changes:** it only sets `did` on artist/venue circles (`metadata.peerify.managedIdentity: true`) that have none. Nothing else. Existing posts keep their author.

**What it prints:** a count, and the circle handles. No dids, names or user data.

**Safety checks:**
- Dry run unless you add `--apply`.
- `EXPECT_DB` must be the database in `MONGODB_URI`.
- `--apply` needs `EXPECT_COUNT` = the count from the dry run. If the count has changed since the dry run, nothing is written.
- Any other argument refuses (a typo of `--apply` never applies).
- Each write only touches a circle that still has no did, so a second run changes nothing.

**Where it runs:** from `/tmp`, with the app's own `node_modules` linked in. Nothing under `/srv/peerify` changes.

## Staging first (peerify-staging)

1. **As yourself (tim):**
   ```
   cd /tmp && tar xzf ~/cc-reports/outbox/acting-author-fixes-1214.tar.gz
   ln -s /srv/peerify/app/circles/node_modules /tmp/acting-author-fixes-1214/check/node_modules
   ```
2. **Become peerify:**
   ```
   sudo -iu peerify
   ```
3. **Dry run (writes nothing):**
   ```
   cd /tmp/acting-author-fixes-1214/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=peerify_staging bun scripts/backfill-managed-identity-dids.ts)
   ```
   Paste the output back. If the count is 0, stop here: staging needs nothing.
4. **Apply.** Only after we've looked at the dry run together. Put the dry run's count in place of `N`:
   ```
   cd /tmp/acting-author-fixes-1214/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=peerify_staging EXPECT_COUNT=N bun scripts/backfill-managed-identity-dids.ts --apply)
   ```
5. **Check:** run the dry run (step 3) again. Expected: `Artist/venue circles without a did: 0`.
6. `exit`, then `rm -r /tmp/acting-author-fixes-1214`

## Prod (peerify-prod): writes to the prod database

1. **On your Mac:**
   ```
   scp peerify-staging:~/cc-reports/outbox/acting-author-fixes-1214.tar.gz ~/Downloads/
   scp ~/Downloads/acting-author-fixes-1214.tar.gz peerify-prod:/tmp/
   ```
2. **On peerify-prod, as yourself:**
   ```
   cd /tmp && tar xzf /tmp/acting-author-fixes-1214.tar.gz
   ln -s /srv/peerify/app/circles/node_modules /tmp/acting-author-fixes-1214/check/node_modules
   sudo -iu peerify
   ```
3. **Dry run (writes nothing):**
   ```
   cd /tmp/acting-author-fixes-1214/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=circles bun scripts/backfill-managed-identity-dids.ts)
   ```
   Paste the output back. `marsmallowvalentine` should be in the list.
4. **Apply.** Only after we've checked the dry run together:
   ```
   cd /tmp/acting-author-fixes-1214/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=circles EXPECT_COUNT=N bun scripts/backfill-managed-identity-dids.ts --apply)
   ```
5. **Check:** the dry run again (expect 0), then the read-only check from `acting-author-1214` (expect `NO_DID: 0`).
6. `exit`, then `rm -r /tmp/acting-author-fixes-1214 /tmp/acting-author-fixes-1214.tar.gz`

The backfill works with the code that's on prod now: the old code then posts as the band too. The new code (the refusal and the switcher filter) can follow with the next release.

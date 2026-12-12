# Run sheet: clean up what deleted accounts and artist circles left behind

**What it does:** removes what full erasure and deleteCircle would have removed, had they run. The rules are in `src/lib/data/leftover-cleanup.ts`:

| Line | What goes |
|---|---|
| A1 | Messages sent by accounts that no longer exist, and replies in threads they started |
| A2 | Chats nobody is left in, with their messages, membership rows and read markers |
| A3 | Their ids, pulled from the participant lists (and DM grants) of chats that go on |
| A4 | Their chat membership rows |
| A5 | Their read markers |
| A6 | Their circle memberships; member counts are recounted |
| A7 | Circle chats of profiles that no longer exist, with their messages. **Contact threads and booking enquiries are kept.** |
| A8 | Their emoji reactions on other people's messages, and reaction rows on deleted messages |
| B1–B4 | Songs of deleted artist circles, with comments and reactions, their audio files, and the audio folders of deleted circles |
| B5 | **Not deleted.** Files in existing circles' audio folders that no song uses: listed with the circle, size and date, for you to review |

It also removes:
- message email reminders for deleted messages and for these accounts;
- the attachment files of deleted messages, unless a kept message uses the same file.

It also recounts the reply counts of threads that lost replies.

**Two modes:**
- **Dry run (the default):** prints what it would do, with counts, sizes and dates. It ends with a `TOTAL` and writes nothing.
- **`--delete`:** really deletes. It needs `EXPECT_TOTAL=<the dry run's TOTAL>`. If anything changed since the dry run, the total differs and it refuses without changing anything.

**Safety checks:** it refuses to run in any of these cases:
- `EXPECT_DB` isn't the database in `MONGODB_URI`;
- the env isn't loaded;
- 0 or 1 accounts are loaded (everyone would look deleted);
- an argument is unknown (a typo of `--delete` never deletes).

**Order of work:** files go first. If storage fails, the run stops before any row is deleted, and running it again finishes the job. Rows are deleted by the ids the plan found, never by a broad filter.

**Where it runs:** from `/tmp`, with the app's own `node_modules` linked in, the same way as the cleanup plan. It works on a server whose deployed code is older, and nothing under `/srv/peerify` is changed.

## On staging (peerify-staging)

1. **Backup first. As yourself (tim):**
   ```
   sudo peerify-backup --tag pre-cleanup
   sudo peerify-backup --restic snapshots --tag pre-cleanup --compact
   ```
2. **Unpack, as tim:**
   ```
   cd /tmp && tar xzf ~/cc-reports/outbox/cleanup-run.tar.gz
   ln -s /srv/peerify/app/circles/node_modules /tmp/cleanup-run/check/node_modules
   ```
3. **Become peerify:**
   ```
   sudo -iu peerify
   ```
4. **Dry run:**
   ```
   cd /tmp/cleanup-run/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=peerify_staging bun scripts/cleanup-run.ts)
   ```
   Paste me the output before the real run. Check it against your plan numbers. The last line gives the `EXPECT_TOTAL` to use.
5. **Real run.** Replace `<TOTAL>` with the number from the dry run:
   ```
   cd /tmp/cleanup-run/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=peerify_staging EXPECT_TOTAL=<TOTAL> bun scripts/cleanup-run.ts --delete)
   ```
6. **Check:** run the dry run again (step 4). Its `TOTAL` should be 0, with only B5 still listed.
7. **Clean up:** `exit` (back to tim), then:
   ```
   rm -r /tmp/cleanup-run
   ```

## On prod (peerify-prod)

1. **On your Mac:** fetch the archive from staging, then copy it to prod.
   ```
   scp peerify-staging:~/cc-reports/outbox/cleanup-run.tar.gz ~/Downloads/
   scp ~/Downloads/cleanup-run.tar.gz peerify-prod:/tmp/
   ```
2. **Backup first. On peerify-prod, as yourself:**
   ```
   sudo peerify-backup --tag pre-cleanup
   sudo peerify-backup --restic snapshots --tag pre-cleanup --compact
   ```
3. **Unpack, as yourself (not peerify):**
   ```
   cd /tmp && tar xzf /tmp/cleanup-run.tar.gz
   ln -s /srv/peerify/app/circles/node_modules /tmp/cleanup-run/check/node_modules
   ```
4. **Become peerify:**
   ```
   sudo -iu peerify
   ```
5. **Dry run:**
   ```
   cd /tmp/cleanup-run/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=circles bun scripts/cleanup-run.ts)
   ```
   Paste me the output before the real run.
6. **Real run**, with the dry run's `TOTAL`:
   ```
   cd /tmp/cleanup-run/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=circles EXPECT_TOTAL=<TOTAL> bun scripts/cleanup-run.ts --delete)
   ```
7. **Check:** run the dry run again. Its `TOTAL` should be 0.
8. **Clean up:** `exit`, then:
   ```
   rm -r /tmp/cleanup-run /tmp/cleanup-run.tar.gz
   ```

## Reading the output

The first line names the database, the two buckets and the mode. The database must be `circles` on prod and `peerify_staging` on staging. The second line must show more than 1 account loaded.

**Why the dry run can differ from the plan numbers:** the cleanup also counts the rows that go with something deleted. For example, membership rows and read markers of the deleted chats are added to A4 and A5. Messages are counted per line, and in total once.

**If it starts with `Refusing`,** nothing was changed. Paste me the line.

**If a storage error stops the real run,** no row has been deleted yet. Run the dry run again, then the real run with its new `TOTAL`.

**Undo** is only possible from the backup. The restore runbook is `scripts/backup/RESTORE-RUNBOOK.md`.

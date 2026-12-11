# Run sheet: songs with a missing audio file (read-only)

**What it does:** for every song in `tracks`, checks whether its two files are in the private audio bucket (`MINIO_PRIVATE_BUCKET`, default `peerify-media`):
- **preview:** the MP3 that plays. If it's missing, the song can't be played (the audio route answers 404).
- **original:** the uploaded file. If it's missing, the song can't be processed again.

**What it prints:** one line per song, songs with a problem first:
- the artist circle's handle and name;
- the song title;
- the track id;
- both files' state.

Artist names, handles and titles are what the artist pages show anyway. It prints no DIDs, emails or user data.

**It only reads:**
- `find()` with projections on `tracks` and `circles`;
- `bucketExists()` and `statObject()` on the bucket.

It never opens, writes, copies or deletes anything. A test (`scripts/check-missing-audio.test.ts`) fails if a write, copy, open or delete call is added.

**Safety checks:** it refuses to run in any of these cases:
- `EXPECT_DB` isn't the database in `MONGODB_URI`;
- the env isn't loaded;
- the bucket doesn't exist.

It only counts a file as **missing** when MinIO says it isn't there (`NotFound`/`NoSuchKey`). Any other failure, such as wrong keys or MinIO down, shows as `error: <code>`, never as missing.

**Where it runs:** from `/tmp`, with the app's own `node_modules` linked in. That way it works on a server whose deployed code doesn't have the script (prod runs older code), and nothing under `/srv/peerify` is changed.

## On staging (peerify-staging)

1. **As yourself (tim):**
   ```
   cd /tmp && tar xzf ~/cc-reports/outbox/missing-audio-check.tar.gz
   ln -s /srv/peerify/app/circles/node_modules /tmp/missing-audio-check/check/node_modules
   ```
2. **Become peerify:**
   ```
   sudo -iu peerify
   ```
3. **Run it:**
   ```
   cd /tmp/missing-audio-check/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=peerify_staging bun scripts/check-missing-audio.ts)
   ```
4. **Clean up:** `exit` (back to tim), then:
   ```
   rm -r /tmp/missing-audio-check
   ```

## On prod (peerify-prod)

1. **On your Mac:** fetch the archive from staging, then copy it to prod.
   ```
   scp peerify-staging:~/cc-reports/outbox/missing-audio-check.tar.gz ~/Downloads/
   scp ~/Downloads/missing-audio-check.tar.gz peerify-prod:/tmp/
   ```
2. **On peerify-prod, as yourself (not peerify):**
   ```
   cd /tmp && tar xzf /tmp/missing-audio-check.tar.gz
   ln -s /srv/peerify/app/circles/node_modules /tmp/missing-audio-check/check/node_modules
   ```
3. **Become peerify:**
   ```
   sudo -iu peerify
   ```
4. **Run it:**
   ```
   cd /tmp/missing-audio-check/check && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=circles bun scripts/check-missing-audio.ts)
   ```
5. **Clean up:** `exit` (back to yourself), then:
   ```
   rm -r /tmp/missing-audio-check /tmp/missing-audio-check.tar.gz
   ```

Once this commit is deployed, you can also run it in place. As peerify:
```
cd /srv/peerify/app/circles && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<circles on prod, peerify_staging on staging> bun scripts/check-missing-audio.ts)
```

## What to expect

It takes a few seconds: two file checks per song. Example (staging, as found on 2026-12-11):

```
Database: peerify_staging. Bucket: peerify-media. Read-only; nothing was written.
Songs: 12. Preview missing: 1, preview check errors: 0. Original missing: 1, original check errors: 0.

Songs with a problem: 1
NO PLAY  the-rank-amaterurs  "The Rank Amaterurs"  "Script"  6a82af408dd4b5fc8dda9545  preview=missing  original=missing

Songs with both files: 11
OK       the-rank-amateurs  "The Rank Amateurs"  "…"  6b1c2b1beb5b673e87ec4ae5  preview=ok  original=ok
...
```

The counts and the other songs above are made up.
- **Script:** its track id is real, and its preview is confirmed missing (the audio route answers 404).
- **Script's original:** unknown until you run this.

**The first line** must name the database you meant: `circles` on prod, `peerify_staging` on staging.

**If it starts with `Refusing to run:`**, nothing was read. Paste me the line. Common causes:
- the env wasn't sourced;
- `EXPECT_DB` is wrong;
- the bucket name differs.

## Reading the result

| Label | Meaning |
|---|---|
| `NO PLAY` | The preview is missing (or its key is empty): the song shows but can't be played. Re-upload the song, or delete it. |
| `NO ORIG` | The preview is there, so the song plays. The original is missing, so it can't be processed again. |
| `error: <code>` | The file couldn't be checked: not a verdict. All errors usually means wrong MinIO keys or host for this box. |
| `(circle deleted)` | The song's artist circle no longer exists: a leftover row. |
| `no key` | The song row has no key for that file. |

Paste me the output. It has no personal data in it.

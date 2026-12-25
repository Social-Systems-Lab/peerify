# count-unused-audio: run sheet

Read-only. It counts audio files that no song uses (live, hidden or held aside), and prints counts only. **Nobody has run it yet.** Run it on staging first.

**Once this commit is deployed** (staging now; prod after its release), run it in place. Become peerify (`sudo -iu peerify`), then:

```
cd /srv/peerify/app/circles && (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=peerify_staging bun scripts/count-unused-audio.ts)
```

On prod, use `EXPECT_DB=circles`. If the env file points at a different database, it refuses to run.

**Before prod has it deployed:** the report archive `20261224-leftover-audio.tar.gz` has a copy in `count-unused-audio/scripts/`. Use the same steps as `check-missing-audio.md` ("On prod"): unpack it in `/tmp`, link `/srv/peerify/app/circles/node_modules` into `/tmp/count-unused-audio/`, run it from there as peerify, then delete the folder.

**What the lines mean:**
- **used by no song**: files no song points at.
  - **already recorded for the hourly retry**: a deletion recorded them, and the `audio-cleanup` timer will remove them.
  - **not recorded**: nothing will remove these by itself.
    - **in the folder of a profile that still exists**: most likely left over from a song deleted before 25 December 2026 (best-effort file deletion), or from an upload that failed halfway.
    - **in the folder of a profile that no longer exists**: probably from profile deletions before 11 December 2026, when deleting a profile didn't yet delete its songs.
- **uploaded less than an hour ago**: these may be uploads in progress. Run it again later before acting on them.
- **with a file missing from the bucket**: songs that can't play. `scripts/check-missing-audio.ts` lists them.
- **older than 3 days**: recorded deletions the retry keeps failing on. The superadmins get an email about these.

Removing the unrecorded ones is a separate step, with your go-ahead.

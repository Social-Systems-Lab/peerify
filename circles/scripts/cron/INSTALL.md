# Installing the Peerify cron timer

Reviews build plan, step 10 (2026-12-08). Nothing on the servers runs the app's cron routes: the repo's `crontab` and `Dockerfile.cron` only apply under Docker, and staging and prod run the app under PM2. This installs a small systemd timer per route. Each run calls the route on `127.0.0.1` with the Bearer secret and logs the app's answer (counts only) to the journal.

**What gets installed:**
- `/usr/local/sbin/peerify-cron`: the script. It reads only `CRON_SECRET` from the app env and passes it to curl on stdin, never on a command line.
- `/etc/systemd/system/peerify-cron@.service`: one run of one route. It runs as a throwaway user (`DynamicUser`); systemd hands it a private copy of `app.env` (`LoadCredential`). It can only reach localhost.
- `/etc/systemd/system/peerify-cron@.timer`: hourly at about :05, one timer per route.
- **Staging only:** `/etc/systemd/system/peerify-cron@.service.d/staging.conf` sets the port to 3001 (prod's 3000 is the default).

**Routes:**
- `email-reminders`: the daily email digest. It is safe since step 9b: only unread, never-emailed notifications from 24–48 hours ago, at most one email per user per 20 hours.
- `audio-cleanup` (2026-12-25): audio files that song deletions couldn't remove yet (`src/lib/data/audio-deletion.ts`). Each run retries them; superadmins get an email (Postmark template `audio-deletion-stuck`) at most once a day about files still there after 3 days. Never removes a file a song still uses. Its own section is at the end.
- `event-review-prompts`: "Review this show" (step 11). For one-off open events that ended 24–48 hours ago, once per event: guests who came and crew who worked it get a bell and push notice; if guests said they're going but nobody was confirmed, the organisers are asked to tick who came.

**How to use this:**
- Paste **one command at a time** and check its output against "You should see".
- Every block is for **box: staging**, **user: tim**. For prod, the same later, without the staging drop-in, and only after a dry run there.

---

## 1. Create CRON_SECRET (before deploying)

The app reads `CRON_SECRET` from `/srv/peerify/env/app.env` when it starts. Create it before you deploy the code, so the deploy loads it.

Check whether it's already there. This prints only a count, never the value.

```
sudo grep -c '^CRON_SECRET=' /srv/peerify/env/app.env
```

You should see `0`. If you see `1`, skip the next command.

Add a random secret. Nobody needs to see or type it. The command first adds a newline if the file doesn't end with one.

```
sudo bash -c 'f=/srv/peerify/env/app.env; [ -z "$(tail -c1 "$f")" ] || echo >> "$f"; printf "CRON_SECRET=%s\n" "$(openssl rand -hex 32)" >> "$f"'
```

Check: one line, and a 64-character value (the command prints only the length).

```
sudo bash -c 'grep -c "^CRON_SECRET=" /srv/peerify/env/app.env; set -a; . /srv/peerify/env/app.env >/dev/null 2>&1; echo ${#CRON_SECRET}'
```

You should see `1`, then `64`.

## 2. Deploy staging

Deploy staging as usual. The deploy loads the env file, so the app now has `CRON_SECRET`.

If you had already deployed before step 1, deploy again: the app only reads the env file when the deploy (re)starts it.

## 3. Install the script and the units

```
sudo install -m 755 -o root -g root /srv/peerify/app/circles/scripts/cron/peerify-cron.sh /usr/local/sbin/peerify-cron
```

```
sudo install -m 644 -o root -g root -t /etc/systemd/system /srv/peerify/app/circles/scripts/cron/systemd/peerify-cron@.service /srv/peerify/app/circles/scripts/cron/systemd/peerify-cron@.timer
```

Staging only:

```
sudo install -d -m 755 /etc/systemd/system/peerify-cron@.service.d
```

```
sudo install -m 644 -o root -g root /srv/peerify/app/circles/scripts/cron/systemd/peerify-cron@.service.d/staging.conf /etc/systemd/system/peerify-cron@.service.d/staging.conf
```

```
sudo systemctl daemon-reload
```

## 4. Dry run (counts only, sends nothing)

Runs the digest with `?dryRun=1`, with the same sandbox as the timer.

```
sudo systemd-run --wait --pipe --quiet -p LoadCredential=app.env:/srv/peerify/env/app.env -p DynamicUser=yes -p IPAddressDeny=any -p IPAddressAllow=localhost -E PEERIFY_APP_PORT=3001 /usr/local/sbin/peerify-cron email-reminders --dry-run
```

You should see `peerify-cron: GET /api/cron/email-reminders?dryRun=1` and a JSON line like:
`{"success":true,"dryRun":true,"emailConfigured":true,...,"windowNotifications":3,"usersWithWindowNotifications":2,"eligibleUsers":2,"sent":0,...}`

`eligibleUsers` is how many digests a real run would send now. On prod, use `-E PEERIFY_APP_PORT=3000`.

The same for the review prompts:

```
sudo systemd-run --wait --pipe --quiet -p LoadCredential=app.env:/srv/peerify/env/app.env -p DynamicUser=yes -p IPAddressDeny=any -p IPAddressAllow=localhost -E PEERIFY_APP_PORT=3001 /usr/local/sbin/peerify-cron event-review-prompts --dry-run
```

You should see `{"success":true,"dryRun":true,...,"events":0,"promptedEvents":0,"reviewPrompts":0,"attendancePrompts":0}`: `events` is how many shows ended 24–48 hours ago and haven't been prompted; the prompt counts are how many people a real run would notify.

## 5. One real run by hand

```
sudo systemctl start peerify-cron@email-reminders.service
```

```
sudo journalctl -u peerify-cron@email-reminders.service -n 5 --no-pager
```

You should see the same JSON with `"dryRun":false` and `"sent"` equal to the dry run's `eligibleUsers`. On staging, those emails are in the **Captured emails** tab. Start it again: `sent` is now `0`, because nothing is emailed twice.

## 6. Switch on the timers

```
sudo systemctl enable --now peerify-cron@email-reminders.timer peerify-cron@event-review-prompts.timer
```

```
systemctl list-timers 'peerify-cron@*' --no-pager
```

You should see two lines, one per timer, with the next run at about :05 past the next hour.

## Later: checking and switching off

- **Last runs:** `sudo journalctl -u 'peerify-cron@*' --since today --no-pager`
- **A failed run** shows as `failed` in `systemctl list-units 'peerify-cron@*' --all --no-pager`. The journal has the app's answer, for example `401` when `CRON_SECRET` is missing or differs from the app's.
- **Switch one off:** `sudo systemctl disable --now peerify-cron@email-reminders.timer`

## Adding the audio-cleanup timer (2026-12-25)

For a box where the timers above are already installed. **box: staging** first; prod the same way after its release, with `PEERIFY_APP_PORT=3000`. Needs the deploy that has the route.

1. **Postmark:** create the template `audio-deletion-stuck` on the server (alias exactly that). Its model: `count` (files or folders still waiting), `oldest_days`, `last_error`. A subject like "Peerify: {{count}} audio file(s) not deleted for {{oldest_days}} days" and a body that shows `last_error` is enough.

2. **Install the updated script** (it now knows the route):

```
sudo install -m 755 -o root -g root /srv/peerify/app/circles/scripts/cron/peerify-cron.sh /usr/local/sbin/peerify-cron
```

3. **Dry run:**

```
sudo systemd-run --wait --pipe --quiet -p LoadCredential=app.env:/srv/peerify/env/app.env -p DynamicUser=yes -p IPAddressDeny=any -p IPAddressAllow=localhost -E PEERIFY_APP_PORT=3001 /usr/local/sbin/peerify-cron audio-cleanup --dry-run
```

You should see `{"success":true,"dryRun":true,"removed":0,...,"due":0,"left":0,"stuck":0,"alerted":0}`. `due` is how many a real run would try now; `left` is everything still recorded.

4. **Switch the timer on:**

```
sudo systemctl enable --now peerify-cron@audio-cleanup.timer
```

```
systemctl list-timers 'peerify-cron@*' --no-pager
```

You should see a line for `peerify-cron@audio-cleanup.timer` next to the others.

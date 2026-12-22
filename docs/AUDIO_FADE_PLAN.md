# Audio fade between songs: parked plan

**Status:** built on staging on 2026-12-19 (BACKLOG 76), as below with Tim's decisions; on prod at `1bdec9b2` (2026-12-22). Tim's iPhone test passed (lock screen and silent switch), which settles decision 3: the fade stays on for iPhones (`SONG_FADES_ON_IOS = true`).

**As built (2026-12-19):**
- `src/lib/audio/audio-graph.ts`: the shared context (unlocked and resumed on every tap), `gainFor` (connects once, only while the context is running and only for same-origin songs), gain ramps, and the switches `SONG_FADES_ENABLED` (decision 2's fallback) and `SONG_FADES_ON_IOS` (decision 3: set to `false` if the lock-screen test fails). It also sets `navigator.audioSession.type = "playback"` once a song is connected (risk 3).
- `src/lib/audio/audio-manager.ts`: the handover as in "Proposed design" §2. One change: a song that was **resumed** part-way goes back to where it was resumed, not to 0:00.
- `src/lib/audio/fade.ts`: the scroll-away and close fades ramp the gain (timer, not rAF) where the song is connected; otherwise the old volume ramp.
- `src/lib/audio/ovation-tick.ts`: uses the shared context.
- The four players (Playlist, compact song rows, Discover's preview rows and compact row) show the spinner while the new song waits for the fade.
- Tests: `src/lib/audio/audio-manager.test.ts`.

## Tim's decisions (2026-12-11)

1. **Strict order:** the old song fades out over 1.5 s, then the new one starts with a 0.5 s fade-in. No overlap.
2. **Web Audio everywhere**, desktop and Android included, with the fallback switch to today's instant change.
3. **If the iPhone lock-screen test fails:** keep lock-screen playback and drop the fade on iPhone.
4. **Discover's existing fades stay as they are:** 0.45 s for scroll-away, 0.25 s for close-and-navigate.

## Before building

- Re-check the file list against the code as it is then. Item 72 will touch the music players.
- After the first build: the iPhone device test in "Suggested order" below, then settle decision 3.

---

## The plan (investigation of 2026-12-11)

Investigation only. Based on `staging` at `8c391b13`.

### Short answer

- **Yes, iPhone needs Web Audio.** On iOS Safari `audio.volume` can't be set: it always reads 1. A
  `GainNode` on the existing `<audio>` element (`createMediaElementSource`) is the only way to fade
  there.
- **The signed audio route and the play-only player stay as they are.** The stream is same-origin
  (`/api/peerify/audio?t=…`, streamed directly, no redirect), so Web Audio can read it without CORS
  changes. The `<audio>` element is still what loads and plays it: same token, same Range requests,
  same `controlsList="nodownload noplaybackrate"`. Web Audio only changes the volume on the way out.
  Nothing new is exposed.
- **Existing fades don't work on iPhone either.** Today's fades (Discover's scroll-away fade at
  450 ms and the preview's close fade at 250 ms, in `src/lib/audio/fade.ts`) also use
  `audio.volume`. On an iPhone they wait silently and then cut off. They would get real fades from
  this work too.
- **The main risks are on iOS and can only be settled on a real iPhone:** lock screen and background
  playback, the silent switch, and the AudioContext needing a tap. See "Risks". I'd build it behind
  one switch, so it can fall back to today's instant switch per browser if a device test fails.

### How it works today

- `src/lib/audio/audio-manager.ts`: every player registers its `<audio>` element. On any element's
  `play` event, every other playing element is `pause()`d at once. That is the only place where one
  song replaces another.
- Players registered there:

| Where | Component | Notes |
|---|---|---|
| Playlist | `playlist-row.tsx` | hidden `<audio>`, own button, fetches the stream URL on tap |
| Music tab, About page | `track-row.tsx` (also used by `AboutPage.tsx`) | hidden `<audio>`, own button (compact rows since 2026-12-14) |
| Discover expanded card, map popup | `track-preview-row.tsx` (via `content-preview.tsx`) | hidden `<audio>`, own button |
| Discover compact row | `discover/artist-card.tsx` | hidden `<audio>`, fetches the track list, then `play()` |

- `src/lib/audio/fade.ts`: fade out via `audio.volume` on `requestAnimationFrame`, then `pause()`.
  - Used by the Discover scroll-away fade (450 ms) and the preview's close-and-navigate fade (250 ms).
  - Neither works on iOS. rAF also stops in a background tab, so a fade started just before
    switching tabs freezes half-way until the tab returns.
- `src/lib/audio/ovation-tick.ts` already has a lazily created AudioContext, resumed inside the tap,
  with the iOS notes. I'd share one context with it (iOS limits how many a page may have).

### Proposed design

#### 1. One shared audio graph: `src/lib/audio/audio-graph.ts` (new)

- **One AudioContext for the site:** created and `resume()`d synchronously inside a user tap. A
  one-time `pointerdown`/`touchend` listener on `document` unlocks it on the first tap anywhere. The
  ovation tick reuses the same context.
- **`gainFor(el)`:** connects the element once: `createMediaElementSource(el) → GainNode →
  destination`. The result is cached in a `WeakMap`, because an element can only be connected once;
  a second call throws.
- **Only connect when the context is "running".** Once connected, an element plays only through the
  context. If the context were suspended, the song would play **silently**. If it isn't running, the
  element stays unconnected and behaves exactly as today, with an instant switch.
- **Fades are scheduled on the audio clock**, not with rAF: `gain.setValueAtTime` plus
  `linearRampToValueAtTime`. They keep going in a background tab and stop exactly on time. The
  `pause()` at the end of a fade runs on a timer, with a check that nothing else started or paused
  the song in between.
- **Where `audio.volume` works** (desktop, Android): the same API can fall back to the volume ramp.
  That's a choice (see question 2).

#### 2. The handover: `audio-manager.ts`

The trigger is unchanged: the new element's `play` event, which every player already fires.

1. **The new song starts in the tap**, because iOS only allows starting audio from a tap. Its gain is
   set to 0 at once, so nothing is heard.
2. **The old song fades from its current level to 0 over 1.5 s**, then pauses.
3. **The new song loads meanwhile.**
   - Once it can play and the old fade has finished, it is put back to 0:00 and fades in over 0.5 s.
   - If it loads faster than 1.5 s, it waits for the fade to finish.
   - If it loads slower, the old song is already silent and the new one fades in as soon as it can
     play.
4. **Pressing Pause still stops at once.** A pause from the person always goes straight through.
   Only the manager's own "replaced" pause is faded.
5. **Starting a third song during a fade:** the fading one keeps fading (or stops at once), the
   waiting one is dropped, and the newest one takes its place. Nothing is ever restarted that the
   person didn't tap.
6. **Unchanged:** the scroll-away and close fades use the same gain ramp, so they now work on iPhone
   too. Same durations as today.

**"Holding" the new song.** Playing it silently from the tap and then seeking it back to 0:00 when
the fade ends costs one extra Range request. The other way is to pause it as soon as it starts and
play it again after the fade; iOS allows that once an element has been started by a tap. The pause
would flash every button to "paused" for a moment, so I'd suppress that in the players' own state.
**Recommended:** silent and back to 0:00, because no player UI has to change.

#### 3. The players

- **The new song's button shows "loading" while the old one fades.**
  - The Playlist row and Discover rows have a spinner or "playing" state already; it should show
    during the wait, not a pause flicker.
  - Native `<audio controls>` (Music tab, About page) shows its own state; nothing to change there.
- **No other change to the players:** same `<audio>` elements, same tokens, no `crossOrigin`
  attribute needed (same origin).

### Files to touch

| File | Change |
|---|---|
| `src/lib/audio/audio-graph.ts` (new) | shared context, unlock on first tap, `gainFor`, ramps, fallback |
| `src/lib/audio/audio-manager.ts` | fade-out of the replaced song, hold and fade-in of the new one, third-tap handling |
| `src/lib/audio/fade.ts` | same API (`fadeOutAndPause`, `fadeOutPlayingAudio`, `cancelFade`), ramp on gain, timer instead of rAF |
| `src/lib/audio/ovation-tick.ts` | use the shared context |
| `src/components/modules/music/playlist-row.tsx`, `track-preview-row.tsx`, `discover/artist-card.tsx` | show "loading" while waiting for the fade, not a pause |
| `src/lib/audio/audio-manager.test.ts` (new) | fake elements and a fake AudioContext |

The audio route and the token code are not touched.

**Tests (new):**
- The old song fades over 1.5 s and pauses.
- The new song is silent until then and fades in over 0.5 s.
- A slow load: the new song starts as soon as it can play.
- A pause from the person: instant.
- A third tap during a fade.
- A suspended context: no connect, instant switch, and never a silent song.
- The scroll-away and close fades still work.
- Nothing ever calls `play()` on a song the person didn't start.

### Risks (iOS ones to test on a real iPhone before release)

1. **Silent playback if the context isn't running.** This is the worst case.
   - Guarded by: only connecting when the context state is "running", and resuming it on every tap.
   - iOS can also put the context into "interrupted" state (a phone call, Siri, another app's
     audio). The next tap resumes it; a song connected before then plays silently until it does.
2. **Lock screen and background.** Today a song keeps playing when the iPhone is locked or Safari
   goes to the background, because the `<audio>` element owns playback. WebKit has been reported to
   suspend Web Audio when the page is hidden. A song routed through the gain node might then go
   silent on lock, or stop. This decides whether the design is acceptable on iPhone.
   - Ways out if it fails: re-route on `visibilitychange` is not possible (a connection is
     permanent), so the choice would be no fades on iOS, or only connecting a song at the moment it
     is replaced (which costs the fade-in for the new one).
3. **The silent switch.** The `<audio>` element ignores the iPhone's ring/silent switch, like a music
   app does. Web Audio respects it by default. Routed through the gain node, music might go quiet
   with the switch on silent.
   - Fix: `navigator.audioSession.type = "playback"` (Safari 16.4+), to be confirmed on the device.
4. **The lock-screen player** (title, play/pause): still fed by the `<audio>` element. There is no
   Media Session code today, so nothing changes there, but check it on the device.
5. **Plays started after a server round trip.** The Playlist fetches the URL, and Discover fetches
   the track list, and only then call `play()`. iOS accepts this today, as Tim's phone shows. The
   context must be unlocked in the tap itself, before the await. The document-level unlock listener
   covers that.
6. **Native controls on desktop:** the player's own volume slider multiplies with the gain. That's
   fine; the fade is relative.
7. **Contexts per page:** one shared context. iOS refuses after about 4–6, and the ovation tick
   currently has its own.
8. **Browsers without Web Audio,** or where it throws: fall back to today's instant switch.
9. **Desktop background tabs:** ramps on the audio clock keep going. A song can only be started by a
   tap, so a fade starts in a visible tab anyway.

### Questions (answered: see "Tim's decisions" at the top)

1. **Strict order,** as described: old fades 1.5 s, then new starts with a 0.5 s fade-in. Or new
   starts as soon as it's loaded, overlapping the old song's last moments (a short crossfade, and
   less waiting)? I'd follow your description: strict order.
2. **Desktop and Android:** Web Audio there too, so everyone runs one code path tested the same way?
   Or `audio.volume` there and Web Audio only where volume can't be set (iPhone/iPad)? The second
   keeps the iOS risks on iOS only. **I'd go with Web Audio everywhere,** with the fallback switch,
   so what you test on desktop is what runs on the phone.
3. **If the lock-screen test fails on iPhone:** no fades on iPhone (as today), or fades but songs
   stop when the phone locks? I'd keep lock-screen playback and drop the fade on iPhone.
4. **Should the scroll-away fade on Discover and the close fade** stay at 0.45 s and 0.25 s, now
   that they will really work on iPhone?

### Suggested order

1. Build `audio-graph.ts` and the manager change, with tests, in one or two commits.
2. Deploy staging and test on your iPhone:
   - song A → song B on each surface;
   - Pause during the fade;
   - lock screen during a song;
   - silent switch on;
   - a phone call during a song;
   - Safari in the background, then back.
3. Then decide question 3 from what the phone does.

# Venue location and space types: build plan (BACKLOG 96 and 97)

**Status:** plan, written 22 December 2026 for January. Nothing here is built yet. The decisions are Tim's (BACKLOG 96, 18 and 19 December; BACKLOG 97). Code references are at `1bdec9b2`.

**Goal:** every space has one public location. A venue or pop-up is pinned at its public address; a house venue or private space is pinned at a public meeting spot near, but not at, the home. A venue's type (Venue, Pop-up, Private space) is visible and can be changed by its admins.

## Step 0: the count, before anything changes (ready now)

- **Script:** `circles/scripts/count-venue-locations.mongosh.js`. It is read-only and prints counts only (tests: `circles/scripts/count-venue-locations.test.ts`, in the fake mongosh).
- **What it counts:**
  - venue identities, by "Public location display" and by stored precision;
  - how many keep their pin after the change (only Public, confirmed Exact, with a point);
  - how many get no pin until the owner picks a spot;
  - the pin a signed-out visitor sees today.
- **Staging command** (on `peerify-staging`, run by Tim or with his OK, since it reads the live staging database):

      sudo env EXPECT_DB=peerify_staging mongosh --nodb --norc --quiet --file /home/tim/work/peerify/circles/scripts/count-venue-locations.mongosh.js

- **Prod:** the same run on `peerify-prod` with `EXPECT_DB=circles`, only with Tim's go-ahead (copy the one file to `/tmp` first; see the script's header).
- **Read the output for:**
  - "keep their pin as is" is the number of venues whose pin stays.
  - "of which with a point stored (must not become public)" is the number of venues where the build must hide the stored point, not show it.

## Step 1: the rule in one place (server)

- **New helper:** `lib/venue-location.ts`. It has:
  - `getVenuePublicPin(circle)`: the one public pin, or nothing;
  - `venueKeepsPin(circle)`: true for display Public + precision 4 + `exactConfirmedAt` + a valid point, or for a pin saved under the new picker (marked as the artist spot is, `publicSpotAt`).
- **Who uses it:**
  - `redactCircleLocationForViewer` (`lib/utils.ts`) and `getOfferPinLocation` call it for venues, in place of today's `addressVisibility` branches.
  - Every other venue (Private, Approximate, missing display, below confirmed Exact) gets city level with no point, so no pin.
  - That is a change only for Approximate venues and Public-but-unconfirmed venues: they lose today's rough pin, as Tim decided on 19 December.
- **What it retires:**
  - `getVenueApproximatePinOffset` and the city_area branch (BACKLOG 95 lapses for venues);
  - the Public-but-unconfirmed ~5 km grid pin for venues.
- **Tests:** one signed-out test per group the count script reports, checking pin or no pin (BACKLOG 96, "Why the count matters").

## Step 2: the Settings form (venues)

- **One map picker in Settings → About:**
  - Labelled "Address" for type Venue or Pop-up, and "Public meeting spot (not your home)" for type Private.
  - For Venue or Pop-up it uses `audience="artist-spot"` and `toPickedArtistSpot` (`lib/artist-map-spot.ts`), as artists have: one exact pin labelled with the city.
- **Removed:**
  - "Public location display" (`venueProfile.addressVisibility`; the stored value is left alone until step 5);
  - the precision slider;
  - "Show my exact location publicly".
- **Kept:**
  - the neutral-spot hint;
  - the 250 m warning (`ARTIST_SPOT_NEAR_PERSONAL_METERS`).
- **Server:** `normalizePeerifyVenueLocation` (`settings/about/actions.ts`) stores what the picker sends as one public spot, and never a street for type Private.
- **Prompt:** a venue without a kept pin shows "Pick a public spot for your venue" at the top of its Settings → About, and has no pin until the owner saves one.

## Step 3: space type (BACKLOG 97)

- **Stored:** `venueProfile.spaceType: "venue" | "popup" | "private"`. Missing means venue, so nothing existing changes.
- **Selector:** in Settings → About, admins only.
- **Type pill:** on the profile header for everyone ("Venue", "Pop-up", "Private space").
- **Explore:** groups venue profiles by `spaceType` under Venues, Pop-ups or Private spaces. Spaces documents (`lib/data/space.ts`, `getSpaceMapPins`) keep their own `type`.
- **Changing to Private:** asks for a meeting spot before saving. The old address, street and point are cleared in the same save (server, not just the form).
- **Private type:** the Full address field is shown disabled, with BACKLOG 96's text. The server refuses an address for it.

## Step 4: the on-device "not too close to home" check

- **Button:** an optional "Check it isn't too close to home (do this at home)" next to the meeting-spot picker.
- **How it works:** it asks the browser for the position once and compares it with the spot on the device. Under about 300 m apart, it shows a warning.
- **Privacy:** nothing is sent, stored or logged. A test proves the action makes no request.

## Step 5: the clean-up script (dry run first)

- **Script:** `scripts/clear-private-space-addresses.ts`, as BACKLOG 96 step 4 describes:
  - node driver, counts only;
  - `APPLY=1 EXPECT_COUNT=<n>` to write;
  - backup first;
  - unsets only the listed fields.
- **Runs:** rehearsed on staging, then run on prod with Tim's go-ahead.
- **Order:** it runs after steps 1–3 are on prod, so nothing reads the cleared fields any more.

## Order and what waits for whom

- **Steps 1–3 first.** They need nothing from items 23/24.
- **Then step 4.**
- **Step 5 last.**
- **Waits for items 23/24:** sending the real address to confirmed guests "by message, as the venue" (January item 3).
- **Until then:** a house venue's address is shared the way it is today, outside Peerify.
- **Personal profiles (item 99):** a separate script. The "Your area" search is January item 2.

## Tim's part (from 3 January)

1. **The staging count:** run it, or OK Claude running it, with the command above. Then the prod run, if he wants the real numbers before the build.
2. **Copy check:**
   - the "Pick a public spot for your venue" prompt;
   - the picker labels;
   - the disabled-address text;
   - the type pill names.

   These are as BACKLOG 96/97 has them unless he changes them.
3. **Staging checks** after each step, and the release.

## Open question (no decision needed before building)

- **The pin-loss notice:** should Approximate and Public-but-unconfirmed venues get a notification when they lose their rough pin, or only the Settings prompt? The plan assumes the prompt only, which needs no new notification type.

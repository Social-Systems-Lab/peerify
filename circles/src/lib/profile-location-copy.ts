// The "Show my exact location publicly" checkbox on a profile location (LocationPicker, profileLocation),
// 2026-11-29 (F2/F6/F7). Both states are described every time, and each description matches what the
// public view really gets (capLocationToPrecision, lib/utils.ts):
// - precision 4 with exactConfirmedAt: the street and the exact pin;
// - precision 4 without it: city level with a pin snapped to a ~5 km grid;
// - precision 0-3: no pin at all (city at most), so a circle saved that way is not on the Explore map.

// Who the location belongs to, for the wording and, in the compact picker, the unticked precision:
// - "personal": a personal profile. Never on the Explore map (getSwipeCircles), whatever is ticked.
//   Unticked saves city level.
// - "map-approximate": a profile meant for the Explore map: artist/band onboarding, the quick-create
//   artist dialog and the circle wizard. Unticked saves precision 4 without the opt-in, so the public sees
//   the city and an approximate pin (fixed ~5 km grid), the same as Settings' Exact slider.
// - "default": the other compact pickers (the venue create dialog, whose public precision its address
//   visibility caps anyway). Unticked saves city level, with no pin.
// - "artist-spot" (2026-11-30): artist, band, DJ and producer profiles, in onboarding, Create → Artist
//   and Settings. No checkbox and no precision slider: the owner picks a public spot and the pin is
//   shown exactly there, to anyone, down to street level; the label stops at the city and the street
//   name is never sent (lib/artist-map-spot.ts). The circle
//   wizard (circles, projects) keeps "map-approximate".
export type ProfileLocationAudience = "personal" | "map-approximate" | "default" | "artist-spot";

// Exact precision is 4; city is 2 (LocationPicker's PROFILE_DEFAULT_PRECISION).
export const getCompactProfilePrecision = (audience: ProfileLocationAudience, exactTicked: boolean): 2 | 4 =>
    exactTicked || audience === "map-approximate" || audience === "artist-spot" ? 4 : 2;

// Artist spot wording (Tim, 2026-11-30). The hint goes above the picker; the note sits under the map.
// The note (F25, Tim 2026-12-05) says what the public really gets (toPublicArtistSpotLocation): the
// exact pin, which the Explore map's "Zoom in" takes to street level (getFocusZoom), and a label that
// stops at the town or city. It must never suggest the street is hidden.
export const ARTIST_SPOT_HINT =
    "Search for your area, then tap the map to place your pin where you'd like fans to find you, such as your neighbourhood, a venue you play or a landmark. Please don't use your home address.";
export const ARTIST_SPOT_PUBLIC_NOTE =
    "Anyone, including people who aren't logged in, can see your pin exactly where you put it and zoom in to the street. Your profile shows only your town or city.";

export type ExactLocationCopy = { ticked: string; unticked: string };

// compact: the onboarding/create-dialog picker, where the checkbox is the only precision control.
// Not compact: Settings, where the checkbox appears once the slider is on Exact, so unticked is
// precision 4 without the opt-in there too.
export const getExactLocationCopy = (audience: ProfileLocationAudience, compact: boolean): ExactLocationCopy => {
    if (audience === "personal") {
        return {
            ticked: "Ticked: people who can see you, for example in a member list, see your street and exact position. Your personal profile is still never shown on the Explore map.",
            unticked:
                "Not ticked: others see only your town or city. Your personal profile is never shown on the Explore map.",
        };
    }
    const ticked =
        "Ticked: anyone, including people who aren't logged in, sees your street and the exact spot on the map.";
    if (audience === "map-approximate" || !compact) {
        return {
            ticked,
            unticked:
                "Not ticked: others see your town or city, and a map pin placed within about 5 km of the spot you chose. Only you see the exact spot.",
        };
    }
    return {
        ticked,
        unticked: "Not ticked: others see only your town or city, with no pin on the map. Only you see the exact spot.",
    };
};

// Shown above the picker on the onboarding location frames.
export const ROUGH_LOCATION_HINT =
    "It only needs to be roughly right: a nearby street or landmark is better than your home address.";

// Create -> Artist dialog (F22, Tim 2026-12-01): the map location isn't optional for publishing (it's
// on the publish checklist, "Set your map location"), so the dialog says so instead of "Optional".
export const ARTIST_MAP_LOCATION_LABEL = "Map location (needed to publish)";
export const ARTIST_MAP_LOCATION_NEEDED =
    "Needed before the profile can be published. You can pick it now or later in Settings.";

// Venue "Public location display" (Tim, 2026-12-17): each label says what visitors really get
// (redactCircleLocationForViewer, lib/utils.ts). Stored values are unchanged.
// - public: the venue's pin as the Map location below sets it (exact once "Show my exact location
//   publicly" is ticked, otherwise within about 5 km);
// - city_area: a pin 500 m–1 km from the saved point, in a fixed direction, and the city;
// - private: the city only, no pin.
export const VENUE_ADDRESS_VISIBILITY_OPTIONS = [
    { value: "private", label: "Private — no pin; city only" },
    { value: "city_area", label: "Approximate — a pin within about 1 km; city only" },
    { value: "public", label: "Public — show a pin on the map" },
] as const;

export const VENUE_ADDRESS_VISIBILITY_HELP: Record<"private" | "city_area" | "public", string> = {
    public: 'Visitors see a pin on the map. It\'s exact, with the street, only once you also set Map location to Exact and tick "Show my exact location publicly" below. Until then, they see your city and a pin within about 5 km.',
    city_area:
        "Visitors see your city and a pin placed 500 m to 1 km from your map location, always in the same direction, never your street or exact spot.",
    private: "Visitors see only your city. The venue has no pin on the map, and the street is never shown.",
};

// Neutral-spot hint (Tim, 2026-12-17) above the map picker for venues (Create Venue, venue Settings),
// in offer settings, and at the home-host onboarding location step, until item 30 (an area instead of
// a pin) exists.
export const NEUTRAL_SPOT_HINT =
    "Place your pin at a neutral spot nearby, like a park, a corner or a shop, not your front door. Guests get your address only when you confirm them.";

// Offer settings have no picker of their own: offer pins come from the profile's map location.
export const OFFER_PIN_SOURCE_NOTE = "Your offer pins come from your profile's map location.";

// The shared personal location step in onboarding (Tim, 2026-12-17): there's no separate home-host
// path, and offer pins (hosting a show, a place to stay) come from this location, so hosts get the
// neutral-spot hint here.
export const HOST_ONBOARDING_LOCATION_HINT = `Hosting shows or offering a place to stay? ${NEUTRAL_SPOT_HINT}`;

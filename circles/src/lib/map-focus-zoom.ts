// How close the Explore map zooms by itself (F20, Tim 2026-12-01): "Zoom in" on a pin, swiping to a card,
// and "my location". Pinching and scrolling are never limited (Mapbox's own maximum).
// - an exact pin zooms to 18, building level: a confirmed exact location (precision 4, was capped at
//   17), or an artist spot, which the public gets at precision 2 (labels stop at the city) with the
//   exactPin flag (toPublicArtistSpotLocation); it used to zoom only to 12, like an approximate pin;
// - a street-level pin (precision 3) to 15;
// - anything coarser stays at its own level: an approximate public pin is precision 2 (city, on a ~5 km
//   grid), so it stays at city zoom (12) and doesn't look exact;
// - "my location" to 15, the neighbourhood (it was 12, the city).

export const PRECISION_FOCUS_ZOOM = [3, 5, 12, 15, 18] as const;
export const MAX_FOCUSED_PIN_ZOOM = 18;
export const MY_LOCATION_ZOOM = 15;
const FALLBACK_FOCUS_ZOOM = 14;

export const getFocusZoom = (location?: { precision?: unknown; exactPin?: unknown } | null): number => {
    if (location?.exactPin === true) return MAX_FOCUSED_PIN_ZOOM;
    const precision = location?.precision;
    if (typeof precision !== "number" || !Number.isInteger(precision) || precision < 0 || precision > 4) {
        return FALLBACK_FOCUS_ZOOM;
    }
    return Math.min(PRECISION_FOCUS_ZOOM[precision], MAX_FOCUSED_PIN_ZOOM);
};

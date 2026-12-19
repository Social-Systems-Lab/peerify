"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { MapPin, Globe, Map as MapIcon, Building, Milestone } from "lucide-react";
import { PiCityLight } from "react-icons/pi";
import mapboxgl from "mapbox-gl";
import { cn } from "@/lib/utils";
import { mapboxKeyAtom } from "@/lib/data/atoms";
import { useAtom } from "jotai";
import { LngLat, Location } from "@/models/models";
import { AutoComplete, Option } from "@/components/ui/autocomplete";
import { LOG_LEVEL_TRACE, logLevel } from "@/lib/data/constants";
import { Checkbox } from "@/components/ui/checkbox";
import {
    ARTIST_SPOT_PUBLIC_NOTE,
    getCompactProfilePrecision,
    getExactLocationCopy,
    type ProfileLocationAudience,
} from "@/lib/profile-location-copy";
import {
    ARTIST_SPOT_NEAR_PERSONAL_WARNING,
    VENUE_SPOT_NEAR_PERSONAL_WARNING,
    toPickedArtistSpot,
} from "@/lib/artist-map-spot";
import { checkArtistSpotNearPersonalLocationAction } from "./artist-spot-actions";
import { PERSONAL_AREA_NOTE, PERSONAL_LOCATION_MAX_PRECISION } from "@/lib/personal-location";

export const precisionLevels = [
    { name: "Country", icon: Globe, zoom: 3 },
    { name: "Region", icon: MapIcon, zoom: 5 },
    { name: "City", icon: PiCityLight, zoom: 12 },
    { name: "Street", icon: Milestone, zoom: 15 },
    { name: "Exact", icon: MapPin, zoom: 18 },
];

type PrecisionLevel = 0 | 1 | 2 | 3 | 4;

interface LocationPickerProps {
    value?: Location;
    onChange: (value: Location) => void;
    compact?: boolean; // Add compact mode option
    // A circle's or person's own profile location. Defaults to City, and "Exact" is only shown
    // publicly after the owner ticks "Show my exact location publicly" (stored as
    // exactConfirmedAt — see hasConfirmedExactLocation in lib/utils.ts). Off for post, event,
    // task and issue locations, which have their own display rules.
    profileLocation?: boolean;
    // Profile locations only: whose location it is, which sets the checkbox wording and, in compact
    // mode, what unticked saves. See ProfileLocationAudience (lib/profile-location-copy.ts).
    audience?: ProfileLocationAudience;
    // False hides the clear (x) button, e.g. on a published artist profile, which must keep its map
    // spot (F14): picking a new spot still works.
    allowClear?: boolean;
    // Venues (Tim, 2026-12-17): after each pick, warn if the pin is within 250 m of the signed-in
    // person's own personal-profile location (the artists' check). A warning only; saving never waits.
    warnNearPersonal?: boolean;
}

// Public rule for profile locations (lib/utils.ts): exact only with an explicit opt-in.
const PROFILE_DEFAULT_PRECISION = 2;

// What the search box asks Mapbox for, the same in every picker. The search only moves the map and the
// pin: what's saved still follows the picker's precision, so a city-level picker can be found by street
// and still saves only the city. Asking only for coarser types at city precision (the old
// slice(0, precision + 1)) meant a street search found only cities (F16). Geocoding v5 no longer returns
// points of interest, so "poi" isn't asked for: the artist spot hint says to search for the area and then
// tap the map on the exact spot.
export const LOCATION_SEARCH_TYPES = ["country", "region", "postcode", "place", "locality", "neighborhood", "address"];
// Mapbox's default of 5 lets towns that share a street's name crowd the street out.
const LOCATION_SEARCH_LIMIT = 10;

const LocationPicker: React.FC<LocationPickerProps> = ({
    value,
    onChange,
    compact = false,
    profileLocation = false,
    audience = "default",
    allowClear = true,
    warnNearPersonal = false,
}) => {
    // Compact circle wizard: unticked is precision 4 without the opt-in (approximate public pin).
    const approximatePin = profileLocation && compact && audience === "map-approximate";
    // Artist, band, DJ and producer profiles (2026-11-30): the owner picks a public spot, shown exactly
    // to anyone (zoomable to street level), labelled with the city. No checkbox, no slider, no "Use
    // Current Location" (that is usually home). Only a pick changes the value (toPickedArtistSpot): an old location shown here is
    // left exactly as stored until the owner picks a spot, so it keeps its grid pin or no pin.
    const artistSpot = profileLocation && audience === "artist-spot";
    // Personal profiles (stopgap, Tim, 18 December 2026, before BACKLOG 99): Country, Region or City
    // only, no "Show my exact location publicly" tick, and no street sent. The server also caps every
    // personal save (toPersonalAreaLocation, lib/personal-location.ts); the tapped point is kept.
    const personalArea = profileLocation && audience === "personal";
    // Artist spot only: the picked spot is within 250 m of the person's own personal-profile location
    // (checkArtistSpotNearPersonalLocationAction). A warning; saving doesn't depend on it. The counter
    // drops answers to older picks that arrive late.
    const [spotNearPersonal, setSpotNearPersonal] = useState(false);
    const nearCheckRef = useRef(0);
    const checkSpotNearPersonal = (lngLat: LngLat) => {
        const check = ++nearCheckRef.current;
        setSpotNearPersonal(false);
        checkArtistSpotNearPersonalLocationAction({ lng: lngLat.lng, lat: lngLat.lat })
            .then((result) => {
                if (check === nearCheckRef.current) setSpotNearPersonal(result?.near === true);
            })
            .catch(() => undefined);
    };
    const map = useRef<mapboxgl.Map | null>(null);
    const mapContainer = useRef<HTMLDivElement | null>(null);
    const mapMarker = useRef<mapboxgl.Marker | null>(null);
    const [searchOptions, setSearchOptions] = useState<Option[]>([]);
    // Profile locations default to City; other locations keep the old Exact default.
    // An approximate-pin picker is always at 4, so a location saved earlier at city level (no public
    // pin) is moved to 4 the next time it's saved here.
    const [precision, setPrecision] = useState<PrecisionLevel>(
        approximatePin || artistSpot
            ? 4
            : personalArea
              ? (Math.min(
                    value?.precision ?? PROFILE_DEFAULT_PRECISION,
                    PERSONAL_LOCATION_MAX_PRECISION,
                ) as PrecisionLevel)
              : ((value?.precision as PrecisionLevel) ?? (profileLocation ? PROFILE_DEFAULT_PRECISION : 4)),
    );
    // Profile locations only: the owner's explicit opt-in to showing the exact location publicly.
    const [exactConfirmed, setExactConfirmed] = useState<boolean>(!personalArea && !!value?.exactConfirmedAt);
    const exactCheckboxId = React.useId();
    // Adds or removes exactConfirmedAt so it's only ever present on a confirmed, exact location.
    const withExactOptIn = useCallback(
        (location: Location): Location => {
            if (!profileLocation) return location;
            if (personalArea) {
                const { exactConfirmedAt: _noOptIn, street: _noStreet, ...area } = location;
                return area;
            }
            if (location.precision === 4 && exactConfirmed) {
                return { ...location, exactConfirmedAt: value?.exactConfirmedAt ?? new Date() };
            }
            const { exactConfirmedAt: _removed, ...rest } = location;
            return rest;
        },
        [profileLocation, personalArea, exactConfirmed, value?.exactConfirmedAt],
    );
    const [mapboxKey] = useAtom(mapboxKeyAtom);
    const [isLoading, setIsLoading] = useState(false);
    const [isLocating, setIsLocating] = useState(false);
    const [geolocationAvailable, setGeolocationAvailable] = useState<boolean | null>(null);
    const [isSecureContext, setIsSecureContext] = useState<boolean | null>(null);
    const [locationError, setLocationError] = useState<string | null>(null);
    const [autoCompleteValue, setAutoCompleteValue] = useState<Option>({
        value: value?.lngLat ? `${value.lngLat.lat},${value.lngLat.lng}` : "",
        label: "",
    });
    const [isLocationConfirmed, setIsLocationConfirmed] = useState(value?.lngLat ? true : false);
    // Transient "something happened" feedback for the Use Current Location button — it only
    // updates this form's local state via onChange, so without this the user has no signal that
    // anything happened until they notice the (easy-to-miss) confirmed-pin indicator elsewhere.
    const [justUsedCurrentLocation, setJustUsedCurrentLocation] = useState(false);

    useEffect(() => {
        if (logLevel >= LOG_LEVEL_TRACE) {
            console.log("useEffect.LocationPicker.1");
        }
    }, []);

    useEffect(() => {
        setGeolocationAvailable(typeof navigator !== "undefined" && "geolocation" in navigator);
        setIsSecureContext(typeof window !== "undefined" ? window.isSecureContext : null);
    }, []);

    useEffect(() => {
        if (!mapboxKey || !mapContainer.current) return;
        if (map?.current) return; // only initialize mapbox once

        mapboxgl.accessToken = mapboxKey;

        // Default to global view when no location is set
        const defaultCenter: [number, number] = [0, 20]; // Center on equator but slightly north for better world view
        const defaultZoom = 1; // Global view zoom level - 1 is the most zoomed out

        // Create the map with explicit defaults
        // Set two different zoom behaviors:
        // 1. For UI/slider - maintain precision at Exact (4) for user selection
        // 2. For map view - use zoom level 1 (global view) when no location set
        // This way we keep "Exact" precision selected but start with a zoomed out map
        const initialZoom = value?.lngLat ? precisionLevels[precision].zoom : 1;

        map.current = new mapboxgl.Map({
            container: mapContainer.current,
            style: "mapbox://styles/mapbox/streets-v11",
            center: value?.lngLat ?? defaultCenter,
            zoom: initialZoom,
            maxZoom: 18,
            minZoom: 0.5,
            trackResize: true,
        });

        // Log the initial zoom for debugging
        console.log("Initial map zoom:", value?.lngLat ? precisionLevels[precision].zoom : defaultZoom);

        // Create the marker but don't add it to the map yet if no location
        const marker = new mapboxgl.Marker();

        // If we have an initial location, set the marker and add it to map
        if (value?.lngLat) {
            marker.setLngLat(value.lngLat);
            marker.addTo(map.current);
        }

        // Store the marker reference for later use
        mapMarker.current = marker;

        // Make sure the map zoom is correct after load
        map.current.on("load", () => {
            const actualZoom = map.current?.getZoom() || 0;
            console.log("Map loaded with zoom:", actualZoom);

            // If the zoom is unexpectedly high and no location is set, reset it
            if (actualZoom > 5 && !value?.lngLat) {
                console.log("Correcting zoom to global view");
                map.current?.setZoom(1);
                map.current?.setCenter([0, 20]);
            }
        });
        mapMarker.current = marker;

        // Add click event listener to the map
        map.current.on("click", (e) => {
            // When a user clicks on the map, ensure the marker is added if it's the first click
            if (map.current && mapMarker.current && !mapMarker.current.getLngLat()) {
                // This is the first click, need to add the marker to the map
                mapMarker.current.setLngLat([e.lngLat.lng, e.lngLat.lat]);
                mapMarker.current.addTo(map.current);
            }

            updateLocation({ lng: e.lngLat.lng, lat: e.lngLat.lat }, false);
            setIsLocationConfirmed(true);
        });

        return () => {
            mapMarker.current?.remove();
            map.current?.remove();
            map.current = null;
        };
    }, [mapboxKey]);

    useEffect(() => {
        // change mapbox zoom based on precision
        if (map.current) {
            map.current.setZoom(precisionLevels[precision].zoom);
        }
    }, [precision]);

    const updateLocation = async (lngLat: LngLat, flyTo: boolean): Promise<boolean> => {
        if (!mapboxKey) {
            setLocationError("Map services are still loading. Try again in a moment.");
            return false;
        }

        try {
            const response = await fetch(
                `https://api.mapbox.com/geocoding/v5/mapbox.places/${lngLat.lng},${lngLat.lat}.json?access_token=${mapboxKey}`,
            );
            const data = await response.json();

            let newLocation: Location = {
                precision,
                lngLat,
            };

            if (data.features && data.features.length > 0) {
                const feature = data.features[0];

                // Try to safely get context data
                let country, countryCode, region, city, street;
                if (feature.context) {
                    const countryContext = feature.context.find((c: any) => c.id.startsWith("country"));
                    country = countryContext?.text;
                    // ISO 3166-1 alpha-2 — Mapbox includes this on the country context entry
                    // (e.g. "se"); uppercased to match the conventional ISO casing.
                    countryCode = countryContext?.short_code ? String(countryContext.short_code).toUpperCase() : undefined;
                    region = feature.context.find((c: any) => c.id.startsWith("region"))?.text;
                    city = feature.context.find((c: any) => c.id.startsWith("place"))?.text;
                }
                street = feature.text;

                newLocation = {
                    precision,
                    country,
                    countryCode,
                    region,
                    city,
                    street,
                    lngLat: lngLat,
                };
            }

            if (map.current && mapMarker.current) {
                // Update the map marker position
                mapMarker.current.setLngLat(lngLat);

                // Make sure the marker is added to the map if it hasn't been yet
                if (!mapMarker.current.getElement().parentNode) {
                    mapMarker.current.addTo(map.current);
                }

                if (flyTo) {
                    map.current.flyTo({ center: lngLat, zoom: precisionLevels[precision].zoom });
                }
            }

            setLocationError(null);
            // After map updates are done, update the location state
            if (artistSpot) {
                onChange(toPickedArtistSpot(newLocation));
                checkSpotNearPersonal(lngLat);
            } else {
                onChange(withExactOptIn(newLocation));
                if (warnNearPersonal) checkSpotNearPersonal(lngLat);
            }
            return true;
        } catch (error) {
            console.error("Error updating location:", error);
            setLocationError("Could not look up that location. Check your connection and try again.");
            return false;
        }
    };

    // This effect updates the location's precision (and exact opt-in) when the slider or checkbox
    // changes, or when a location arrives (e.g. a form prefilling it from a circle), so the stored
    // value takes the slider's precision. Not on onChange: parents often pass a new function on
    // every render, and a value this effect can't settle (an exactConfirmedAt on a non-profile
    // location) then looped until React gave up (#185, Create → Event, 2026-11-24).
    useEffect(() => {
        if (value && value.lngLat) {
            // Only update if we have an actual location and precision or opt-in has changed. Never
            // for an artist spot: only a pick changes it (see artistSpot above).
            const wantsConfirmed = profileLocation && precision === 4 && exactConfirmed;
            const hasHiddenStreet = personalArea && !!value.street;
            if (
                !artistSpot &&
                (value.precision !== precision || wantsConfirmed !== !!value.exactConfirmedAt || hasHiddenStreet)
            ) {
                onChange(withExactOptIn({ ...value, precision }));
            }

            // Always update the map view when precision changes
            if (map.current && mapMarker.current) {
                map.current.flyTo({ center: value.lngLat, zoom: precisionLevels[precision].zoom });
                mapMarker.current.setLngLat(value.lngLat);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- onChange and value left out on purpose (above)
    }, [precision, exactConfirmed, value?.lngLat]);

    // Reflects a `value` that arrived from outside this component's own onChange loop (e.g. a
    // parent prefilling from the creating circle's saved location only after this component has
    // already mounted and initialized its map with no location). The map-init effect above only
    // reads `value` once, at mount, so without this the marker/confirmed-state would silently
    // never catch up even though the address text does (see the effect above this one).
    useEffect(() => {
        if (!value?.lngLat) return;
        setIsLocationConfirmed(true);
        if (map.current && mapMarker.current) {
            mapMarker.current.setLngLat(value.lngLat);
            if (!mapMarker.current.getElement().parentNode) {
                mapMarker.current.addTo(map.current);
            }
            map.current.flyTo({ center: value.lngLat, zoom: precisionLevels[precision].zoom });
        }
    }, [value?.lngLat]);

    const fetchSuggestions = useCallback(
        async (query: string) => {
            if (!query) {
                setSearchOptions([]);
                return;
            }

            setIsLoading(true);
            try {
                const response = await fetch(
                    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${mapboxKey}&autocomplete=true&limit=${LOCATION_SEARCH_LIMIT}&types=${LOCATION_SEARCH_TYPES.join(",")}`,
                );
                const data = await response.json();
                // validate response
                if (!data.features) {
                    console.error("Invalid response from mapbox:", data);
                    return;
                }

                const options: Option[] = data.features.map((feature: any) => ({
                    value: `${feature.center[1]},${feature.center[0]}`,
                    label: feature.place_name,
                }));
                setSearchOptions(options);
            } catch (error) {
                console.error("Error fetching suggestions:", error);
            } finally {
                setIsLoading(false);
            }
        },
        [mapboxKey],
    );

    const handleSuggestionSelect = (option: Option) => {
        const [lat, lng] = option.value.split(",").map(Number);
        updateLocation({ lng, lat }, true);
        setIsLocationConfirmed(true);
    };

    const getGeolocationErrorMessage = (error: GeolocationPositionError): string => {
        if (error.code === error.PERMISSION_DENIED) {
            return "Location permission was denied. Allow location access in your browser, or search manually.";
        }
        if (error.code === error.POSITION_UNAVAILABLE) {
            return "Your browser could not determine your current location. Try again, check system location services, or search manually.";
        }
        if (error.code === error.TIMEOUT) {
            return "Could not find your current location in time. Try again, or search manually.";
        }
        return "Could not find your current location. Try again, or search manually.";
    };

    const getCurrentPosition = (options: PositionOptions): Promise<GeolocationPosition> =>
        new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, options);
        });

    const shouldRetryGeolocation = (error: GeolocationPositionError): boolean =>
        error.code === error.POSITION_UNAVAILABLE || error.code === error.TIMEOUT;

    const handleUseCurrentLocation = async () => {
        if (typeof window !== "undefined" && !window.isSecureContext) {
            setIsSecureContext(false);
            setLocationError("Current location requires HTTPS or localhost.");
            return;
        }

        if (typeof navigator === "undefined" || !navigator.geolocation) {
            setGeolocationAvailable(false);
            setLocationError("Current location is not available in this browser.");
            return;
        }

        setIsLocating(true);
        setLocationError(null);

        try {
            let position: GeolocationPosition;
            try {
                position = await getCurrentPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
            } catch (firstError) {
                const geolocationError = firstError as GeolocationPositionError;
                console.warn("LocationPicker geolocation failed on high-accuracy attempt", {
                    code: geolocationError.code,
                    message: geolocationError.message,
                });

                if (!shouldRetryGeolocation(geolocationError)) {
                    throw geolocationError;
                }

                position = await getCurrentPosition({
                    enableHighAccuracy: false,
                    timeout: 15000,
                    maximumAge: 300000,
                });
            }

            const { latitude, longitude } = position.coords;
            const updated = await updateLocation({ lng: longitude, lat: latitude }, true);
            if (updated) {
                setIsLocationConfirmed(true);
                setJustUsedCurrentLocation(true);
                window.setTimeout(() => setJustUsedCurrentLocation(false), 4000);
            }
        } catch (error) {
            const geolocationError = error as GeolocationPositionError;
            console.warn("LocationPicker geolocation failed", {
                code: geolocationError.code,
                message: geolocationError.message,
            });
            setLocationError(getGeolocationErrorMessage(geolocationError));
        } finally {
            setIsLocating(false);
        }
    };

    const getDisplayLocation = useCallback((location: Location | undefined, precisionLevel: PrecisionLevel) => {
        if (!location) return "";

        const parts = [];
        if (precisionLevel >= 3 && location.street) parts.push(location.street);
        if (precisionLevel >= 2 && location.city) parts.push(location.city);
        if (precisionLevel >= 1 && location.region) parts.push(location.region);
        if (precisionLevel >= 0 && location.country) parts.push(location.country);
        // No coordinates in the label (F7, 2026-11-29): the pin on the map shows the spot.

        return parts.length > 0 ? parts.join(", ") : "";
    }, []);

    // Update the autocomplete value when the location or precision changes
    // An artist spot's label stops at the city, as the public sees it.
    const memoizedDisplayLocation = useMemo(
        () => getDisplayLocation(value, artistSpot ? 2 : precision),
        [value, precision, artistSpot, getDisplayLocation],
    );

    useEffect(() => {
        setAutoCompleteValue({
            value: value?.lngLat ? `${value.lngLat.lat},${value.lngLat.lng}` : "",
            label: memoizedDisplayLocation,
        });
    }, [value?.lngLat, memoizedDisplayLocation]);

    const handleClearLocation = () => {
        nearCheckRef.current += 1;
        setSpotNearPersonal(false);
        onChange(artistSpot ? ({ precision } as Location) : withExactOptIn({ precision } as Location));
        setIsLocationConfirmed(false);
        setAutoCompleteValue({ value: "", label: "" });
    };

    return (
        <div className="space-y-4">
            <AutoComplete
                options={searchOptions}
                onValueChange={handleSuggestionSelect}
                value={autoCompleteValue}
                isLoading={isLoading}
                placeholder="Type or tap map to set location"
                emptyMessage="No results found"
                onSearch={fetchSuggestions}
                isLocationConfirmed={isLocationConfirmed}
                onClear={allowClear ? handleClearLocation : undefined}
            />
            {!artistSpot && (
                <Button
                    type="button"
                    variant="outline"
                    onClick={handleUseCurrentLocation}
                    disabled={isLocating || geolocationAvailable === false || isSecureContext === false}
                >
                    <MapPin className="mr-2 h-4 w-4" />
                    {isLocating ? "Finding Location..." : "Use Current Location"}
                </Button>
            )}
            {justUsedCurrentLocation && !locationError && (
                <p className="text-xs text-muted-foreground">Location set — remember to save your changes.</p>
            )}
            {locationError && <p className="text-xs text-destructive">{locationError}</p>}
            {!artistSpot && isSecureContext === false && !locationError && (
                <p className="text-xs text-muted-foreground">Current location requires HTTPS or localhost.</p>
            )}
            {!artistSpot && geolocationAvailable === false && !locationError && (
                <p className="text-xs text-muted-foreground">
                    Current location is not available in this browser. Search for a location or tap the map instead.
                </p>
            )}
            {/* Adjust map height based on compact mode */}
            <div className={`relative w-full ${compact ? "h-[200px]" : "h-[300px]"}`}>
                <div ref={mapContainer} style={{ width: "100%", height: "100%" }}></div>
            </div>

            {/* Only show precision controls if not in compact mode */}
            {!compact && !artistSpot && (
                <>
                    <div className="w-full max-w-sm space-y-4">
                        <div className="space-y-2">
                            <Label>Location Precision</Label>
                            <Slider
                                min={0}
                                max={personalArea ? PERSONAL_LOCATION_MAX_PRECISION : 4}
                                step={1}
                                value={[precision]}
                                onValueChange={(value) => setPrecision(value[0] as PrecisionLevel)}
                                className="w-full"
                            />
                        </div>
                        <div className="flex justify-between px-1">
                            {(personalArea
                                ? precisionLevels.slice(0, PERSONAL_LOCATION_MAX_PRECISION + 1)
                                : precisionLevels
                            ).map((level, index) => {
                                const IconComponent = level.icon;
                                return (
                                    <div
                                        key={level.name}
                                        className={cn(
                                            "text-center",
                                            index === precision ? "text-primary" : "text-muted-foreground",
                                        )}
                                    >
                                        <IconComponent
                                            className={cn(
                                                "h-6 w-6",
                                                index === precision ? "scale-125 transition-transform" : "",
                                            )}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    <div className="flex flex-col">
                        Precision Level: <span className="font-bold">{precisionLevels[precision].name}</span>
                    </div>
                </>
            )}

            {/* Compact: the checkbox is the only precision control (City or confirmed Exact).
                Full: shown once the slider is on Exact. */}
            {artistSpot && (
                <p className="rounded-md border p-3 text-xs text-foreground">{ARTIST_SPOT_PUBLIC_NOTE}</p>
            )}
            {artistSpot && spotNearPersonal && (
                <p
                    role="alert"
                    data-artist-spot-near-personal=""
                    className="rounded-lg border border-l-4 border-amber-200 border-l-amber-500 bg-amber-50 p-3 text-xs text-amber-950"
                >
                    {ARTIST_SPOT_NEAR_PERSONAL_WARNING}
                </p>
            )}

            {warnNearPersonal && !artistSpot && spotNearPersonal && (
                <p
                    role="alert"
                    data-venue-spot-near-personal=""
                    className="rounded-lg border border-l-4 border-amber-200 border-l-amber-500 bg-amber-50 p-3 text-xs text-amber-950"
                >
                    {VENUE_SPOT_NEAR_PERSONAL_WARNING}
                </p>
            )}

            {personalArea && (
                <p className="text-xs text-muted-foreground" data-testid="personal-area-note">
                    {PERSONAL_AREA_NOTE}
                </p>
            )}

            {profileLocation && !artistSpot && !personalArea && (compact || precision === 4) && (
                <div className="space-y-1 rounded-md border p-3">
                    <div className="flex items-center gap-2">
                        <Checkbox
                            id={exactCheckboxId}
                            checked={precision === 4 && exactConfirmed}
                            onCheckedChange={(checked) => {
                                const on = checked === true;
                                setExactConfirmed(on);
                                if (compact) setPrecision(getCompactProfilePrecision(audience, on));
                            }}
                        />
                        <Label htmlFor={exactCheckboxId}>Show my exact location publicly</Label>
                    </div>
                    {/* Both states, the current one first and in full colour (F6, 2026-11-29). */}
                    {(() => {
                        const copy = getExactLocationCopy(audience, compact);
                        const ticked = precision === 4 && exactConfirmed;
                        const [current, other] = ticked ? [copy.ticked, copy.unticked] : [copy.unticked, copy.ticked];
                        return (
                            <>
                                <p className="text-xs text-foreground">{current}</p>
                                <p className="text-xs text-muted-foreground">{other}</p>
                            </>
                        );
                    })()}
                </div>
            )}
        </div>
    );
};

export default LocationPicker;

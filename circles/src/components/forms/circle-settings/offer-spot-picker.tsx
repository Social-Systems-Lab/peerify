"use client";

import React, { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import { useAtom } from "jotai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { mapboxKeyAtom } from "@/lib/data/atoms";
import type { LngLat } from "@/models/models";
import { setOfferSpotAction } from "@/app/circles/[handle]/settings/presence/offer-spot-actions";
import {
    OFFER_SPOT_FAR_ENOUGH,
    OFFER_SPOT_HOME_CHECK_BUTTON,
    OFFER_SPOT_HOME_CHECK_PRIVACY,
    OFFER_SPOT_LABEL_HINT,
    OFFER_SPOT_LABEL_MAX_LENGTH,
    OFFER_SPOT_NONE_NOTE,
    OFFER_SPOT_PICKER_HINT,
    OFFER_SPOT_TOO_CLOSE_WARNING,
    isOfferSpotTooCloseToHere,
} from "@/lib/offer-spot";

// A personal profile's offer spot (lib/offer-spot.ts): one public spot for all its offer pins, shown
// exactly on the Offers map with its label. Tapping the map sets the point; nothing is reverse
// geocoded, so no street or address is ever looked up or saved. The search box only moves the map.
// Saved with its own button (setOfferSpotAction), never by the page's Save Changes.
// The home check asks the browser for the device's position once, compares it here with the spot and
// shows the result. The position stays in this function: it isn't kept in state, sent or stored.

const SEARCH_TYPES = "country,region,postcode,place,locality,neighborhood,address";

type SavedSpot = { lngLat: LngLat; label: string };
type HomeCheck = "idle" | "checking" | "too-close" | "far-enough" | "unavailable";

export function OfferSpotPicker({
    circleId,
    handle,
    initialSpot,
    initialCenter,
}: {
    circleId: string;
    handle?: string;
    initialSpot?: SavedSpot;
    // The profile's area (0.1° grid point), to start the map nearby. Never the stored point.
    initialCenter?: LngLat;
}): React.ReactElement {
    const { toast } = useToast();
    const [mapboxKey] = useAtom(mapboxKeyAtom);
    const mapContainer = useRef<HTMLDivElement | null>(null);
    const map = useRef<mapboxgl.Map | null>(null);
    const marker = useRef<mapboxgl.Marker | null>(null);
    const [saved, setSaved] = useState<SavedSpot | undefined>(initialSpot);
    const [picked, setPicked] = useState<LngLat | undefined>(initialSpot?.lngLat);
    const [label, setLabel] = useState(initialSpot?.label ?? "");
    const [search, setSearch] = useState("");
    const [saving, setSaving] = useState(false);
    const [homeCheck, setHomeCheck] = useState<HomeCheck>("idle");

    useEffect(() => {
        if (!mapboxKey || !mapContainer.current || map.current) return;
        mapboxgl.accessToken = mapboxKey;
        const start = initialSpot?.lngLat ?? initialCenter;
        map.current = new mapboxgl.Map({
            container: mapContainer.current,
            style: "mapbox://styles/mapbox/streets-v11",
            center: start ? [start.lng, start.lat] : [0, 20],
            zoom: initialSpot ? 16 : start ? 12 : 1,
            maxZoom: 19,
        });
        marker.current = new mapboxgl.Marker();
        if (initialSpot) marker.current.setLngLat(initialSpot.lngLat).addTo(map.current);
        map.current.on("click", (e: { lngLat: { lng: number; lat: number } }) => {
            const lngLat = { lng: e.lngLat.lng, lat: e.lngLat.lat };
            if (map.current) marker.current?.setLngLat(lngLat).addTo(map.current);
            setPicked(lngLat);
            setHomeCheck("idle");
        });
        return () => {
            marker.current?.remove();
            map.current?.remove();
            map.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- the map is created once
    }, [mapboxKey]);

    const runSearch = async () => {
        const query = search.trim();
        if (!query || !mapboxKey) return;
        try {
            const response = await fetch(
                `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${mapboxKey}&types=${SEARCH_TYPES}&limit=1`,
            );
            const data = await response.json();
            const center = data?.features?.[0]?.center;
            if (Array.isArray(center) && center.length === 2 && map.current) {
                map.current.flyTo({ center: [Number(center[0]), Number(center[1])], zoom: 16 });
            }
        } catch {
            toast({
                title: "Search failed",
                description: "Check your connection and try again.",
                variant: "destructive",
            });
        }
    };

    const save = async (input: SavedSpot | null) => {
        setSaving(true);
        const result = await setOfferSpotAction(circleId, input, handle);
        setSaving(false);
        if (!result.success) {
            toast({ title: "Error", description: result.message, variant: "destructive" });
            return;
        }
        if (input) {
            setSaved(result.data as SavedSpot);
        } else {
            setSaved(undefined);
            setPicked(undefined);
            setLabel("");
            marker.current?.remove();
            setHomeCheck("idle");
        }
        toast({ title: result.message ?? "Saved" });
    };

    // On-device only: the position never leaves this callback.
    const checkHome = () => {
        const spot = picked ?? saved?.lngLat;
        if (!spot) return;
        if (typeof navigator === "undefined" || !navigator.geolocation) {
            setHomeCheck("unavailable");
            return;
        }
        setHomeCheck("checking");
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const here = { lng: position.coords.longitude, lat: position.coords.latitude };
                setHomeCheck(isOfferSpotTooCloseToHere(here, spot) ? "too-close" : "far-enough");
            },
            () => setHomeCheck("unavailable"),
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
        );
    };

    const changed =
        !!picked &&
        (!saved ||
            saved.lngLat.lng !== picked.lng ||
            saved.lngLat.lat !== picked.lat ||
            saved.label !== label.replace(/\s+/g, " ").trim());

    return (
        <div className="space-y-3 rounded-lg border p-3 text-sm" data-testid="offer-spot-picker">
            <div>
                <p className="font-medium">Your offer spot</p>
                <p className="mt-1 text-muted-foreground" data-testid="offer-spot-hint">
                    {OFFER_SPOT_PICKER_HINT}
                </p>
            </div>
            <div className="flex gap-2">
                <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            void runSearch();
                        }
                    }}
                    placeholder="Search for an area, then tap the map on the spot"
                    aria-label="Search the map"
                />
                <Button type="button" variant="outline" onClick={() => void runSearch()}>
                    Find
                </Button>
            </div>
            <div ref={mapContainer} className="h-64 w-full overflow-hidden rounded-md border" />
            <div className="space-y-1">
                <Label htmlFor="offer-spot-label">Name of the spot</Label>
                <Input
                    id="offer-spot-label"
                    value={label}
                    maxLength={OFFER_SPOT_LABEL_MAX_LENGTH}
                    onChange={(e) => setLabel(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">{OFFER_SPOT_LABEL_HINT}</p>
            </div>
            <div className="flex flex-wrap gap-2">
                <Button
                    type="button"
                    disabled={!changed || !label.trim() || saving}
                    onClick={() => picked && void save({ lngLat: picked, label })}
                    data-testid="offer-spot-save"
                >
                    Save spot
                </Button>
                {saved && (
                    <Button
                        type="button"
                        variant="outline"
                        disabled={saving}
                        onClick={() => void save(null)}
                        data-testid="offer-spot-remove"
                    >
                        Remove spot
                    </Button>
                )}
            </div>
            {(picked || saved) && (
                <div className="space-y-1">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={checkHome}
                        disabled={homeCheck === "checking"}
                        data-testid="offer-spot-home-check"
                    >
                        {OFFER_SPOT_HOME_CHECK_BUTTON}
                    </Button>
                    <p className="text-xs text-muted-foreground">{OFFER_SPOT_HOME_CHECK_PRIVACY}</p>
                    {homeCheck === "too-close" && (
                        <p className="text-sm font-medium text-red-700" data-testid="offer-spot-too-close" role="alert">
                            {OFFER_SPOT_TOO_CLOSE_WARNING}
                        </p>
                    )}
                    {homeCheck === "far-enough" && (
                        <p className="text-sm text-muted-foreground" data-testid="offer-spot-far-enough">
                            {OFFER_SPOT_FAR_ENOUGH}
                        </p>
                    )}
                    {homeCheck === "unavailable" && (
                        <p className="text-sm text-muted-foreground" data-testid="offer-spot-check-unavailable">
                            Your browser didn&apos;t share its position, so the check couldn&apos;t run.
                        </p>
                    )}
                </div>
            )}
            {!saved && <p className="text-xs text-muted-foreground">{OFFER_SPOT_NONE_NOTE}</p>}
        </div>
    );
}

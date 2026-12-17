"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import LocationPicker from "@/components/forms/location-picker";
import { Location } from "@/models/models";
import {
    ARTIST_SPOT_HINT,
    HOST_ONBOARDING_LOCATION_HINT,
    ROUGH_LOCATION_HINT,
    type ProfileLocationAudience,
} from "@/lib/profile-location-copy";
import { savePilotLocationAction } from "@/app/onboarding/pilot/actions";

type LocationStepProps = {
    circleId: string;
    initialLocation?: Location;
    showSearchToggle: boolean;
    // "personal" or "artist-spot" (artist/band); see ProfileLocationAudience.
    audience: ProfileLocationAudience;
    initialSearchable?: boolean;
    onSaved?: (location: Location, searchable?: boolean) => void;
    onContinue: () => void;
    // Left out when the location is required (artist and band profiles, F3): no Skip for now, and
    // Continue waits for a spot on the map.
    onSkip?: () => void;
    required?: boolean;
};

export function LocationStep({
    circleId,
    initialLocation,
    showSearchToggle,
    audience,
    initialSearchable,
    onSaved,
    onContinue,
    onSkip,
    required = false,
}: LocationStepProps) {
    const { toast } = useToast();
    const [location, setLocation] = useState<Location | undefined>(initialLocation);
    const [searchable, setSearchable] = useState(initialSearchable ?? true);
    const [isSaving, setIsSaving] = useState(false);

    const hasSpot = Boolean(location?.lngLat);

    const handleContinue = async () => {
        if (!location?.lngLat) {
            if (!required) onContinue();
            return;
        }

        setIsSaving(true);
        try {
            const result = await savePilotLocationAction(circleId, location, showSearchToggle ? searchable : undefined);
            if (!result.success) {
                toast({ title: "Couldn't save location", description: result.message, variant: "destructive" });
                return;
            }
            onSaved?.(location, showSearchToggle ? searchable : undefined);
            onContinue();
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <p className="text-sm text-muted-foreground">
                {audience === "artist-spot" ? ARTIST_SPOT_HINT : ROUGH_LOCATION_HINT}
            </p>
            {audience === "personal" && (
                <p className="text-sm text-muted-foreground" data-testid="host-neutral-spot-hint">
                    {HOST_ONBOARDING_LOCATION_HINT}
                </p>
            )}
            <LocationPicker value={location} onChange={setLocation} compact profileLocation audience={audience} />

            {showSearchToggle ? (
                <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex items-center justify-between gap-4">
                        <Label htmlFor="onboarding-searchable" className="text-sm font-medium">
                            Show me in search
                        </Label>
                        <Switch id="onboarding-searchable" checked={searchable} onCheckedChange={setSearchable} />
                    </div>
                    <p className="text-xs text-muted-foreground">Let friends find you by name, handle, or email.</p>
                    <p className="text-xs text-muted-foreground">
                        Even with search on, your profile stays minimal. Just your name and avatar.
                    </p>
                </div>
            ) : null}

            {required && !hasSpot ? (
                <p className="text-sm text-muted-foreground">
                    Search for a place or tap the map to continue. Fans find artists by location.
                </p>
            ) : null}

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                {!required && onSkip ? (
                    <Button type="button" variant="outline" className="sm:flex-1" onClick={onSkip} disabled={isSaving}>
                        Skip for now
                    </Button>
                ) : null}
                <Button
                    type="button"
                    className="sm:flex-1"
                    onClick={handleContinue}
                    disabled={isSaving || (required && !hasSpot)}
                >
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Continue
                </Button>
            </div>
        </div>
    );
}

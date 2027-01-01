"use client";

import { HeartHandshake } from "lucide-react";
import { Button } from "@/components/ui/button";

const POINTS = [
    "If you choose to show your offers on the map, they appear anonymously. People you connect with, or ask to connect with, can see your offers on your profile. Artists can see them when you join their Crew.",
    "If you join an artist’s Crew, they can see your offers and message you to ask for help.",
    "You always choose whether to respond. Nothing happens without you saying yes.",
    "You can add, remove, or edit these at any time.",
];

type OffersExplainerStepProps = {
    onContinue: () => void;
};

// Frame F3-explainer, only shown after "Yes, tell me more" is selected in Frame F3.
export function OffersExplainerStep({ onContinue }: OffersExplainerStepProps) {
    return (
        <div className="space-y-6">
            <div className="flex justify-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <HeartHandshake className="h-6 w-6 text-primary" />
                </div>
            </div>

            <ol className="space-y-4">
                {POINTS.map((point, index) => (
                    <li key={index} className="flex gap-3 text-sm">
                        <span className="font-semibold text-primary">{index + 1}.</span>
                        <span>{point}</span>
                    </li>
                ))}
            </ol>

            <Button type="button" className="w-full" onClick={onContinue}>
                Got it — add my offers
            </Button>
        </div>
    );
}

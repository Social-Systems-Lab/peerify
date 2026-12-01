"use client";

// Settings → Account Settings: "Log out everywhere else" (F13). See src/lib/auth/session-version.ts.

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { logOutEverywhereElseAction } from "@/lib/auth/session-actions";

export const LOG_OUT_EVERYWHERE_DESCRIPTION =
    "Logs you out on every other phone, computer and browser where you're logged in. You stay logged in here.";

export function LogOutEverywhereCard() {
    const { toast } = useToast();
    const [isWorking, setIsWorking] = useState(false);

    const handleClick = async () => {
        setIsWorking(true);
        try {
            const result = await logOutEverywhereElseAction();
            if (result.success) {
                toast({ title: "Logged out everywhere else", description: "You're still logged in here." });
            } else {
                toast({ title: "Couldn't log out", description: result.message, variant: "destructive" });
            }
        } finally {
            setIsWorking(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Logins</CardTitle>
                <CardDescription>{LOG_OUT_EVERYWHERE_DESCRIPTION}</CardDescription>
            </CardHeader>
            <CardContent>
                <Button type="button" variant="outline" onClick={handleClick} disabled={isWorking}>
                    {isWorking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Log out everywhere else
                </Button>
            </CardContent>
        </Card>
    );
}

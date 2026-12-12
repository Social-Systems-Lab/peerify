"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";

import { cn } from "@/lib/utils";
import { Input, type InputProps } from "@/components/ui/input";

// A password field with a show/hide (eye) button. Every other prop goes to the <input>, so it is a
// drop-in for <Input type="password">, also inside <FormControl> (its id and aria-* land on the input).
// The button is 44px wide for fingers, has a spoken label that says what it will do, and keeps
// focus in the field on tap (onMouseDown preventDefault), so the phone keyboard stays open.
const PasswordInput = React.forwardRef<HTMLInputElement, Omit<InputProps, "type">>(
    ({ className, disabled, ...props }, ref) => {
        const [visible, setVisible] = React.useState(false);
        const Icon = visible ? EyeOff : Eye;

        return (
            <div className="relative">
                <Input
                    ref={ref}
                    type={visible ? "text" : "password"}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={disabled}
                    className={cn("pr-11", className)}
                    {...props}
                />
                <button
                    type="button"
                    data-password-toggle
                    aria-label={visible ? "Hide password" : "Show password"}
                    aria-pressed={visible}
                    title={visible ? "Hide password" : "Show password"}
                    disabled={disabled}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setVisible((v) => !v)}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b8def] disabled:opacity-50"
                >
                    <Icon className="h-4 w-4" aria-hidden />
                </button>
            </div>
        );
    },
);
PasswordInput.displayName = "PasswordInput";

export { PasswordInput };

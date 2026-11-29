// Run: IS_BUILD=true bun test src/components/modules/admin/tabs/user-name-cell.test.tsx
// F8 (2026-11-29): Admin → Users shows each person's @handle under their name.

import { describe, expect, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UserNameCell } from "./user-name-cell";

describe("UserNameCell", () => {
    test("name, then the @handle", () => {
        const html = renderToStaticMarkup(
            <UserNameCell name="Rehearsal Owls" handle="owls-1129" pictureUrl="/p.png" />,
        );
        expect(html).toContain("Rehearsal Owls");
        expect(html).toContain("@owls-1129");
        expect(html.indexOf("Rehearsal Owls") < html.indexOf("@owls-1129")).toBe(true);
        expect(html).toContain('src="/p.png"');
    });

    test("no handle: no stray @", () => {
        const html = renderToStaticMarkup(<UserNameCell name="No Handle" />);
        expect(html.includes("@")).toBe(false);
        expect(html.includes("<img")).toBe(false);
    });
});

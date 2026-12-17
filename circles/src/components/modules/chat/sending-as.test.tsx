// Run: IS_BUILD=true bun test src/components/modules/chat/sending-as.test.tsx
// Tim, 2026-12-17: the Messages box says who a message goes out from ("Sending as Tim Olsson", with
// the avatar). Messages always go out from the signed-in account, even while acting as a band or
// venue (sendMessageAction takes no acting identity), so the line names the person, and says so
// when the switcher is on a profile. Until messaging as a profile exists (BACKLOG 23/24).

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SendingAs } from "./sending-as";
import { UserPicture } from "@/components/modules/members/user-picture";

// The avatar loads its image only in a browser, so the check is on what it's given.
const avatarOf = (user: any, acting: any) => {
    const line = SendingAs({ user, acting }) as React.ReactElement<{ children: React.ReactNode }>;
    const picture = React.Children.toArray(line.props.children).find(
        (child) => React.isValidElement(child) && child.type === UserPicture,
    ) as React.ReactElement<{ name?: string; picture?: string }>;
    return { name: picture.props.name, picture: picture.props.picture };
};

const TIM = { _id: "user-tim", did: "did:test:tim", name: "Tim Olsson", picture: { url: "/tim.jpg" } } as any;
const BAND = { _id: "band-1", did: "did:test:band", name: "A Friendly Few", picture: { url: "/band.jpg" } } as any;

const render = (user: any, acting: any) => renderToStaticMarkup(<SendingAs user={user} acting={acting} />);

describe("Sending as", () => {
    test("as yourself: 'Sending as Tim Olsson', with Tim's avatar", () => {
        const html = render(TIM, TIM);
        expect(html).toContain("Sending as");
        expect(html).toContain("Tim Olsson");
        expect(avatarOf(TIM, TIM)).toEqual({ name: "Tim Olsson", picture: "/tim.jpg" });
        expect(html).not.toContain("not as");
    });

    test("acting as a band: still the person (that's who the message comes from), and it says not as the band", () => {
        const html = render(TIM, BAND);
        expect(html).toContain("Tim Olsson");
        expect(avatarOf(TIM, BAND)).toEqual({ name: "Tim Olsson", picture: "/tim.jpg" });
        expect(html).toContain("not as A Friendly Few");
    });

    test("nobody signed in: no line", () => {
        expect(render(undefined, undefined)).toBe("");
    });

    test("the send action still takes no acting identity, so the line tells the truth", () => {
        // If messaging as a profile is added (BACKLOG 23/24), this fails: update SendingAs to show the profile.
        const actions = readFileSync("src/components/modules/chat/actions.ts", "utf8");
        const signature = actions.slice(actions.indexOf("export const sendMessageAction = async ("));
        expect(/postAs|acting|asCircle/i.test(signature.slice(0, signature.indexOf(")")))).toBe(false);
    });

    test("the Messages box shows it (not while editing a message)", () => {
        const chatRoom = readFileSync("src/components/modules/chat/chat-room.tsx", "utf8");
        expect(chatRoom).toContain("{!editingMessage && <SendingAs user={user} acting={actingIdentity} />}");
        expect(chatRoom).toContain("const actingIdentity = useActingIdentity();");
    });
});

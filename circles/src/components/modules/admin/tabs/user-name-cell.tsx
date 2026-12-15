// The name cell of Admin → Users: picture, name and, under it, the @handle (F8, 2026-11-29), so two
// people with the same name can be told apart and the handle can be copied for a login or a link.
// With href (2026-12-15) the name is a link to their profile in a new tab, so Cmd-click and
// middle-click work too; Preview still opens the side panel.

type UserNameCellProps = {
    name?: string;
    handle?: string;
    pictureUrl?: string;
    href?: string;
};

export function UserNameCell({ name, handle, pictureUrl, href }: UserNameCellProps) {
    return (
        <>
            {pictureUrl && <img src={pictureUrl} alt={name} className="h-8 w-8 rounded-full object-cover" />}
            <div className="flex min-w-0 flex-col">
                {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {name}
                    </a>
                ) : (
                    <span>{name}</span>
                )}
                {handle ? (
                    <span className="select-all text-xs font-normal text-muted-foreground">@{handle}</span>
                ) : null}
            </div>
        </>
    );
}

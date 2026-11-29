// The name cell of Admin → Users: picture, name and, under it, the @handle (F8, 2026-11-29), so two
// people with the same name can be told apart and the handle can be copied for a login or a link.

type UserNameCellProps = {
    name?: string;
    handle?: string;
    pictureUrl?: string;
};

export function UserNameCell({ name, handle, pictureUrl }: UserNameCellProps) {
    return (
        <>
            {pictureUrl && <img src={pictureUrl} alt={name} className="h-8 w-8 rounded-full object-cover" />}
            <div className="flex min-w-0 flex-col">
                <span>{name}</span>
                {handle ? (
                    <span className="select-all text-xs font-normal text-muted-foreground">@{handle}</span>
                ) : null}
            </div>
        </>
    );
}

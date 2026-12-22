import { useId } from "react";
import { Switch } from "@components/ui";

export const preferences = [
    ["reactions", "Reactions to my kukis", "One line per kuki, grouped. No numbers."],
    [
        "comments",
        "Comments and replies",
        "Comments on my kukis, replies and mentions. Grouped, no numbers.",
    ],
    ["follows", "New followers", "When someone follows one of your tracks or all of them."],
    [
        "new_tracks",
        "New tracks from people I follow",
        "Only for people whose tracks you picked one by one.",
    ],
    [
        "book_clubs",
        "Book clubs",
        "Join requests for reads you host, new chapters, and changes to your place in a read.",
    ],
] as const;

export const preferenceRow =
    "flex min-h-14.25 items-center gap-3 border-t border-line-soft text-label font-medium desktop:min-h-0 desktop:items-start desktop:py-2.5 desktop:text-sm desktop:leading-ui desktop:font-semibold desktop:last-of-type:pb-0";
export const preferenceHelp =
    "mt-0.5 hidden text-caption leading-help font-normal text-secondary desktop:block";

export function Preference({
    label,
    help,
    ...props
}: {
    label: string;
    help: string;
    checked: boolean;
    disabled: boolean;
    onCheckedChange: (checked: boolean) => void;
}) {
    const id = useId();

    return (
        <div className={preferenceRow}>
            <div className="flex-1">
                <label htmlFor={id}>{label}</label>
                <small className={preferenceHelp} id={id + "-help"}>
                    {help}
                </small>
            </div>
            <Switch id={id} aria-describedby={id + "-help"} {...props} />
        </div>
    );
}

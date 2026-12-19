import { Check, Circle, Clock } from "lucide-react";
import { Popover } from "radix-ui";
import type { Schema } from "../../api/types";

export function Probation({
    progress,
}: {
    progress: NonNullable<Schema<"Standing">["probation"]>;
}) {
    const { people = 0, posts = 0, folded, days_left: days = 0 } = progress;
    let timeLabel = "A week since your first kuki";

    if (days === 1) {
        timeLabel = "1 more day";
    } else if (days) {
        timeLabel = days + " more days";
    }

    const goals = [
        {
            met: people >= 3,
            label: people + " " + (people === 1 ? "member" : "members") + " valued your kukis",
        },
        {
            met: posts >= 2,
            label: "Across " + posts + " " + (posts === 1 ? "kuki" : "kukis"),
        },
        { met: !folded, label: folded ? "A kuki is folded" : "Nothing folded" },
        {
            met: !days,
            label: timeLabel,
        },
    ];

    return (
        <Popover.Root>
            <Popover.Trigger className="probation">
                <Clock size={13} /> Probation{" "}
                <span className="flex gap-0.75" aria-hidden="true">
                    {goals.map((goal) => (
                        <i
                            className="size-1.75 rounded-full bg-line-strong data-[met=true]:bg-ink"
                            key={goal.label}
                            data-met={goal.met}
                        />
                    ))}
                </span>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content
                    className="probation-progress"
                    align="start"
                    sideOffset={9}
                    collisionPadding={12}
                    aria-label="Probation progress"
                >
                    <strong className="font-semibold">On probation</strong>
                    <p className="mt-1.5 mb-2.5">Your kukis reach only your followers for now.</p>
                    <ul>
                        {goals.map((goal) => {
                            return (
                                <li
                                    key={goal.label}
                                    className="my-1 flex items-center gap-2 text-body"
                                >
                                    {goal.met ? (
                                        <Check size={13} aria-label="Complete" />
                                    ) : (
                                        <Circle size={11} aria-label="Pending" />
                                    )}
                                    {goal.label}
                                </li>
                            );
                        })}
                    </ul>
                    <footer className="mt-2.5 border-t border-line-soft pt-2.5 font-semibold">
                        An invite from a full member ends it now.
                    </footer>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

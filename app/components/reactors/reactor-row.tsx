import { Link } from "react-router";
import type { ThreadData } from "@api/types";
import { relativeDate } from "@app/dates";
import type { reactions } from "@components/reaction-picker/reactions";
import { Avatar } from "@components/ui";

type Reactor = NonNullable<NonNullable<ThreadData["reactors"]>["people"]>[number];

export function ReactorRow({
    person,
    kind,
}: {
    person: Reactor;
    kind?: (typeof reactions)[number];
}) {
    return (
        <li>
            <Link className="flex items-center gap-3 py-2 desktop:py-2.5" to={"/@" + person.handle}>
                <div className="relative flex-none">
                    <Avatar person={person} tint />
                    <span
                        className="absolute -right-1 -bottom-1 grid size-6.5 place-items-center rounded-full border-2 border-card bg-[var(--reaction,var(--bg-soft))] text-xs leading-none"
                        data-kind={kind?.id}
                    >
                        {kind?.emoji}
                    </span>
                </div>
                <div className="min-w-0 wrap-anywhere">
                    <strong className="text-label leading-ui font-semibold">{person.name}</strong>{" "}
                    <span className="hidden text-label text-muted desktop:inline">
                        @{person.handle}
                    </span>
                    <small className="block truncate text-xs leading-help text-secondary desktop:text-caption">
                        {kind?.label}
                        {person.track_title && " · learning " + person.track_title}
                    </small>
                </div>
                <time
                    className="ml-auto text-xs leading-help whitespace-nowrap text-muted desktop:text-caption"
                    dateTime={person.at}
                >
                    {relativeDate(person.at)}
                </time>
            </Link>
        </li>
    );
}

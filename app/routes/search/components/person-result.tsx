import { Link } from "react-router";
import { Avatar } from "@components/ui";
import { resultCard } from "@routes/search/utils/styles";
import { Match } from "./match";
import type { loader } from "..";

type Data = Awaited<ReturnType<typeof loader>>;

export function PersonResult({
    person,
    query,
}: {
    person: NonNullable<Data["people"]>[number];
    query: string;
}) {
    return (
        <Link
            className={resultCard + " result-person gap-3 desktop:px-4"}
            prefetch="intent"
            to={"/@" + person.handle}
        >
            <Avatar person={person} />
            <div>
                <strong>
                    <Match text={person.name} query={query} />
                </strong>{" "}
                <span className="text-muted">@{person.handle}</span>
                {person.bio && (
                    <p className="my-1 text-sm leading-copy text-body">
                        <Match text={person.bio} query={query} />
                    </p>
                )}
                <small className="hidden text-caption text-muted desktop:block">
                    {person.tracks} {person.tracks === 1 ? "track" : "tracks"}
                </small>
            </div>
        </Link>
    );
}

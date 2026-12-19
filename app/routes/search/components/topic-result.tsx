import { Link } from "react-router";
import { resultDetail } from "@routes/search/utils/styles";
import { Match } from "./match";
import type { loader } from "..";

type Data = Awaited<ReturnType<typeof loader>>;

export function TopicResult({
    topic,
    query,
}: {
    topic: NonNullable<Data["topics"]>[number];
    query: string;
}) {
    return (
        <Link
            className="flex min-h-18.5 items-center gap-2.5 rounded-tile border border-line bg-card px-3.5 py-2 text-label desktop:min-h-15.5 desktop:px-4 desktop:py-3"
            to={"/t/" + topic.slug}
        >
            <span
                className="grid size-7.5 flex-none place-items-center rounded-input bg-soft font-semibold desktop:size-8"
                aria-hidden="true"
            >
                #
            </span>
            <div>
                <strong className="font-semibold">
                    <Match text={topic.name} query={query} />
                </strong>
                <small className={resultDetail}>{topic.learners} learning this</small>
            </div>
        </Link>
    );
}

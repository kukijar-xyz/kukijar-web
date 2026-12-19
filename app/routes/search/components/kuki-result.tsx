import { Link } from "react-router";
import { Avatar } from "@components/ui";
import { relativeDate } from "@app/dates";
import { resultCard, resultDetail } from "@routes/search/utils/styles";
import { Match } from "./match";
import type { loader } from "..";

type Data = Awaited<ReturnType<typeof loader>>;

export function KukiResult({
    post,
    query,
}: {
    post: NonNullable<Data["kukis"]>[number];
    query: string;
}) {
    return (
        <Link
            className={resultCard + " result-post flex-col gap-2 desktop:px-5"}
            prefetch="intent"
            to={"/p/" + post.id}
        >
            <div className="flex items-center gap-1 text-xs leading-ui max-desktop:text-secondary desktop:gap-2.5 desktop:text-sm desktop:leading-ui">
                <Avatar person={post.author} size="small" />
                <strong>{post.author?.name}</strong>
                <span className="result-post-track min-w-0 truncate rounded-md text-caption text-muted desktop:order-1 desktop:ml-auto desktop:bg-soft desktop:px-2 desktop:text-xs desktop:leading-5.25 desktop:font-semibold desktop:text-body">
                    {post.track?.title}
                </span>
                <time className="text-caption text-muted" dateTime={post.created_at}>
                    {relativeDate(post.created_at)}
                </time>
            </div>
            {post.title && (
                <h3 className="text-lg leading-ui font-bold">
                    <Match text={post.title} query={query} />
                </h3>
            )}
            <p className="line-clamp-3 leading-excerpt">
                <Match text={post.excerpt} query={query} />
            </p>
            {(post.position ?? 1) > 1 && (
                <small className={resultDetail}>Match in chunk {post.position}</small>
            )}
        </Link>
    );
}

import { Link } from "react-router";
import { Avatar } from "../../../components/ui";
import { FollowButton } from "../../../components/follow-button";
import { Activity } from "../../../components/activity";
import { resultDetail, resultTag } from "../utils/styles";
import { Match } from "./match";
import type { loader } from "..";

type Data = Awaited<ReturnType<typeof loader>>;

export function TrackResult({
    track,
    query,
}: {
    track: NonNullable<Data["tracks"]>[number];
    query: string;
}) {
    return (
        <article className="grid grid-cols-search-mobile items-start gap-x-2.5 gap-y-2 px-3.5 py-3 max-desktop:rounded-tile max-desktop:border max-desktop:border-line max-desktop:bg-card desktop:grid-cols-search-track desktop:items-center desktop:gap-x-4 desktop:gap-y-1.75 desktop:border-t desktop:border-line-soft desktop:px-5 desktop:py-4 first:border-t-transparent">
            <Avatar person={track.owner} />
            <div className="col-start-2">
                <h3 className="mb-0.5 text-base leading-title font-bold desktop:mb-2 desktop:text-subtitle desktop:leading-ui">
                    <Link prefetch="intent" to={`/@${track.owner?.handle}/${track.slug}`}>
                        <Match text={track.title} query={query} />
                    </Link>
                </h3>
                <small className={resultDetail}>
                    <span className="max-desktop:hidden">by </span>
                    {track.owner?.name} ·{" "}
                    <span className="inline-block capitalize">{track.status}</span>
                    <span className="desktop:hidden">
                        {" "}
                        · {track.posts} {track.posts === 1 ? "kuki" : "kukis"}
                    </span>
                </small>
            </div>
            {!!track.topics?.length && (
                <div className="flex min-w-0 gap-1.5 max-desktop:col-span-full max-desktop:flex-wrap desktop:col-start-2">
                    {track.topics.map((topic) => (
                        <span className={resultTag} key={topic} title={topic}>
                            {topic}
                        </span>
                    ))}
                </div>
            )}
            <div className="discovery-activity col-start-3 row-span-2 row-start-1 max-desktop:hidden text-xs leading-ui text-secondary">
                <Activity weeks={track.activity?.weeks} />
                <small className="mt-1.25 block text-xs leading-ui text-muted">
                    {track.posts} {track.posts === 1 ? "kuki" : "kukis"} on this track
                </small>
            </div>
            {!track.mine && (
                <div className="discovery-follow max-desktop:col-span-full desktop:col-start-4 desktop:row-span-2 desktop:row-start-1 desktop:w-34">
                    <FollowButton author={track.owner} id={track.id!} following={track.following} />
                </div>
            )}
        </article>
    );
}

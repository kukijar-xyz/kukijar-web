import { clsx } from "clsx";
import { Link } from "react-router";
import { Activity } from "./activity";
import { FollowButton } from "./follow-button";
import type { Schema } from "../api/types";
import { Avatar } from "./ui";

export function TrackCard({
    track,
    showStatus = false,
}: {
    showStatus?: boolean;
    track: Schema<"ExploreTrack">;
}) {
    const count = track.network ?? 0;
    const others = count - 1;

    return (
        <article
            className={clsx(
                "explore-track grid grid-cols-[36px_minmax(0,1fr)_auto]",
                "max-desktop:items-center gap-x-2.5 gap-y-2 rounded-[14px] border border-line bg-card px-3.5 pt-5",
                "pb-3.5",
                "desktop:grid-cols-[48px_minmax(0,1fr)_auto] desktop:gap-x-4 desktop:rounded-card desktop:px-5",
                "desktop:pt-6 desktop:pb-4.5",
            )}
        >
            <Avatar person={track.owner} initialsColor="var(--color-white)" />
            <div className="wrap-anywhere [&_a:hover]:underline">
                <h2 className="text-label leading-ui font-bold desktop:mb-0.5 desktop:text-lg desktop:leading-ui">
                    <Link prefetch="intent" to={`/@${track.owner?.handle}/${track.slug}`}>
                        {track.title}
                    </Link>
                </h2>
                <p className="text-xs leading-[inherit] text-secondary desktop:text-sm desktop:leading-[inherit]">
                    <Link prefetch="intent" to={"/@" + track.owner?.handle}>
                        by {track.owner?.name}
                    </Link>
                    {showStatus && track.status && ` · ${track.status}`}
                </p>
            </div>
            <div className="discovery-follow w-26.5 desktop:w-31">
                <FollowButton author={track.owner} id={track.id!} following={track.following} />
            </div>
            {count > 0 && (
                <p className="col-span-full row-start-3 text-xs leading-ui font-medium text-body desktop:col-start-2 desktop:row-auto desktop:text-caption">
                    Followed by{" "}
                    {track.network_name ||
                        `${count} ${count === 1 ? "person" : "people"} you follow`}
                    {track.network_name && others > 0 && (
                        <>
                            {" "}
                            and {others} {others === 1 ? "other" : "others"}
                            <span className="desktop-only"> you follow</span>
                        </>
                    )}
                </p>
            )}
            {(track.activity?.weeks?.length ||
                track.posts != null ||
                track.saves_total != null) && (
                <div className="discovery-activity col-span-full text-xs leading-ui text-secondary desktop:col-start-2">
                    {track.activity?.weeks && <Activity weeks={track.activity.weeks} />}
                    {track.posts != null && (
                        <span>
                            {track.posts} {track.posts === 1 ? "kuki" : "kukis"}
                            <span className="desktop-only"> on this track</span>
                        </span>
                    )}
                    {track.saves_total != null && (
                        <span className="desktop-only">
                            {" "}
                            · saved {track.saves_total} {track.saves_total === 1 ? "time" : "times"}
                        </span>
                    )}
                </div>
            )}
        </article>
    );
}

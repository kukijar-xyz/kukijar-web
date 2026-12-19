import { SlidersHorizontal } from "lucide-react";
import { Link } from "react-router";
import type { Schema } from "../../../api/types";
import { TabLink } from "../../../components/ui";

export function FeedTabs({
    following,
    track,
}: {
    following?: Schema<"FollowedTrack">[];
    track: string;
}) {
    return (
        <>
            <h1 className="sr-only">Feed</h1>
            <div className="feed-filters flex items-center gap-1 border-b border-line max-desktop:-mx-3 max-desktop:bg-subtle">
                <nav
                    className="flex min-w-0 flex-1 items-center gap-6 overflow-x-auto px-4 desktop:gap-5.5 desktop:px-1"
                    aria-label="Tracks you follow"
                >
                    <TabLink to="/" aria-current={!track ? "page" : undefined}>
                        All followed
                    </TabLink>
                    {following?.map((item) => (
                        <TabLink
                            key={item.id}
                            className="shrink-0"
                            to={"/?track=" + item.id}
                            aria-current={item.id === track ? "page" : undefined}
                        >
                            <span className="max-w-30 truncate" title={item.title}>
                                {item.title}
                            </span>
                        </TabLink>
                    ))}
                </nav>
                <Link
                    className="hidden size-11 items-center justify-center text-body desktop:flex"
                    to="/following"
                    aria-label="Manage what you follow"
                >
                    <SlidersHorizontal size={22} />
                </Link>
            </div>
        </>
    );
}

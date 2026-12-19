import { BookOpen, ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { Link } from "react-router";
import type { TrackInfo } from "@api/types";
import { BookCover } from "@components/book-cover";
import { FollowButton } from "@components/follow-button";
import { TabLink, Avatar } from "@components/ui";
import { Followers } from "./followers";
import { TrackControls } from "./track-controls";
import { TrackRss } from "./track-rss";
import { TrackStatus } from "./track-status";

export function TrackHeader({ detail, roadmap = false }: { detail: TrackInfo; roadmap?: boolean }) {
    const { track, owner, is_owner: own, club } = detail;

    if (!track || !owner) {
        return null;
    }

    const profile = "/@" + owner.handle;
    const base = profile + "/" + track.slug;

    return (
        <>
            <div className="track-mobile-head -mx-3 flex min-h-16.25 items-center gap-1 border-b border-line bg-subtle px-2 py-2.5 desktop:hidden">
                <Link prefetch="intent" to={profile} aria-label="Back to profile">
                    <ChevronLeft />
                </Link>
                <strong className="flex-1 truncate text-label">{track.title}</strong>
                {!own ? (
                    <FollowButton author={owner} id={track.id!} following={detail.following} />
                ) : (
                    !roadmap && <TrackRss href={base + "/rss.xml"} />
                )}
            </div>
            <header className="track-header">
                <div className="track-byline flex min-h-5.5 items-center gap-5.5 text-caption text-body desktop:min-h-7 desktop:text-sm desktop:leading-ui">
                    <Link className="flex items-center gap-2" prefetch="intent" to={profile}>
                        <Avatar person={owner} tint />
                        {owner.name}
                    </Link>
                    <TrackStatus track={track} editable={!!own && !club && !roadmap} />
                    <TrackRss href={base + "/rss.xml"} />
                </div>
                <div className="track-name mt-2 flex items-end justify-between gap-2.5 desktop:mt-3">
                    <div>
                        <h1 className="text-2xl leading-[1.15] font-bold tracking-[-0.03em] desktop:text-3xl desktop:leading-[1.15]">
                            {track.title}
                        </h1>
                        {track.description && (
                            <p className="mt-1.5 text-label leading-normal text-secondary desktop:mt-2">
                                {track.description}
                            </p>
                        )}
                    </div>
                    {!own && (
                        <FollowButton author={owner} id={track.id!} following={detail.following} />
                    )}
                </div>
                {club && (
                    <Link
                        className="track-club mt-3 flex w-full max-w-full items-center gap-2.5 rounded-input border border-line bg-subtle p-2 text-sm leading-title font-semibold desktop:w-fit desktop:py-1.5 desktop:pr-2.5"
                        prefetch="intent"
                        to={"/reads/" + club.slug}
                    >
                        <BookCover book={club} />
                        <span>
                            <small className="text-xs leading-title tracking-section text-muted uppercase">
                                <BookOpen size={12} />
                                From a book club
                            </small>
                            {club.title}
                        </span>
                        <ChevronRight className="ml-auto flex-none" size={16} />
                    </Link>
                )}
                {!!track.topics?.length && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {track.topics.map((topic) => (
                            <span
                                className="rounded-md bg-soft px-2.5 py-1.75 text-caption font-medium desktop:py-1.5"
                                key={topic}
                            >
                                {topic}
                            </span>
                        ))}
                    </div>
                )}
                {own && (
                    <div className="track-tools mt-2.5 mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm leading-ui font-medium max-desktop:text-body desktop:my-3 desktop:gap-x-5 desktop:gap-y-2">
                        <Link to={"/write?track=" + track.id}>
                            <Pencil size={14} />
                            Post a kuki
                        </Link>
                        <TrackControls trackId={track.id} club={!!club} />
                        {detail.followers != null && (
                            <Followers
                                id={track.id!}
                                title={track.title}
                                count={detail.followers}
                            />
                        )}
                    </div>
                )}
                <nav
                    className="mt-2.5 flex items-center border-t border-line-soft desktop:-mx-1 desktop:mt-4 desktop:gap-5.5"
                    aria-label="Track sections"
                >
                    <TabLink to={base} aria-current={!roadmap ? "page" : undefined}>
                        Kukis
                    </TabLink>
                    <TabLink to={base + "/roadmap"} aria-current={roadmap ? "page" : undefined}>
                        Roadmap
                    </TabLink>
                </nav>
            </header>
        </>
    );
}

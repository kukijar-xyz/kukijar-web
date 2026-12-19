import { JarMark } from "./shell/jar-mark";
import { Rss } from "lucide-react";
import { Link } from "react-router";
import type { ThreadData } from "../api/types";
import { FollowButton } from "./follow-button";
import { authorColor } from "./ui/colors";
import { contrastInk } from "./ui";

export function ReaderRail({ post, excerpt }: { post: ThreadData; excerpt: string }) {
    const { author, track, topic } = post;

    if (!track) {
        return null;
    }

    const path = "/@" + author?.handle + "/" + track.slug;
    const color = authorColor(author?.color);

    return (
        <div className="hidden grid-cols-1 gap-4 text-sm leading-copy wrap-anywhere desktop:grid">
            <section className="reader-about grid gap-3 rounded-card border border-line bg-card p-4.5 pt-6">
                <h2 className="text-xl leading-tight font-bold tracking-heading">
                    <Link prefetch="intent" to={path}>
                        {track.title}
                    </Link>
                </h2>
                {track.description && <p className="text-secondary">{track.description}</p>}
                <div className="flex flex-wrap items-center gap-2">
                    {track.status && (
                        <span className="capitalize" data-status={track.status}>
                            {track.status}
                        </span>
                    )}
                    {post.total != null && (
                        <span>
                            {post.total} {post.total === 1 ? "kuki" : "kukis"} on this track
                        </span>
                    )}
                </div>
                <footer className="flex items-center gap-2">
                    {!post.own && track.id && (
                        <FollowButton author={author} id={track.id} following={post.following} />
                    )}
                    <a
                        className="grid size-10 place-items-center rounded-input border border-line text-(--rx-dope-ring)"
                        href={path + "/rss.xml"}
                        aria-label="RSS feed for this track"
                    >
                        <Rss size={15} />
                    </a>
                </footer>
            </section>
            <section className="share-preview">
                <h3 className="text-caption leading-ui font-semibold text-muted">
                    Share card preview
                </h3>
                <div
                    className="my-2 flex aspect-[1.91] flex-col justify-between rounded-tile p-4.5 text-xs leading-ui wrap-anywhere"
                    style={{ background: color, color: contrastInk(color) }}
                >
                    <small className="truncate text-[11px] font-medium">
                        {track.title}
                        {post.number != null && " · #" + post.number}
                    </small>
                    <div className="flex flex-col gap-1.5 py-2">
                        {post.title && (
                            <strong className="line-clamp-2 text-subtitle leading-tight font-bold tracking-book only:line-clamp-3 only:text-2xl only:leading-tight">
                                {post.title}
                            </strong>
                        )}
                        {excerpt && (
                            <p className="line-clamp-2 text-[12.5px] leading-summary only:line-clamp-4 only:text-base only:leading-summary only:font-semibold">
                                {excerpt}
                            </p>
                        )}
                    </div>
                    <footer className="flex items-center justify-between gap-3">
                        <span className="truncate text-caption font-semibold">
                            @{author?.handle}
                        </span>
                        <b className="flex items-center gap-1.25 font-extrabold tracking-[-0.04em]">
                            <JarMark size={15} />
                            kukijar
                        </b>
                    </footer>
                </div>
                <p className="text-caption text-secondary">
                    Shown on LinkedIn and X. Links back here.
                </p>
            </section>
            {topic?.slug && !!topic.others && (
                <section className="rounded-card border border-line bg-card px-4 py-3.5">
                    <strong>{topic.others}</strong> others are learning {topic.name}.{" "}
                    <Link className="font-semibold underline" to={"/t/" + topic.slug}>
                        See their tracks →
                    </Link>
                </section>
            )}
        </div>
    );
}

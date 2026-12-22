import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { BookOpen } from "lucide-react";
import { useState } from "react";
import type { PostCardData } from "@api/types";
import { date, relativeDate } from "@app/dates";
import { postPath } from "@app/post-path";
import { PostContent } from "@components/post-content";
import { ReactBar } from "@components/react-bar";
import { Avatar, TextLink } from "@components/ui";
import { FoldedCard } from "./folded-card";

export function PostCard({ post, onTrack = false }: { post: PostCardData; onTrack?: boolean }) {
    const path = postPath(post);
    const reduced = useReducedMotion();
    const [foldHeight, setFoldHeight] = useState<number>();

    if (post.folded && foldHeight == null) {
        return <FoldedCard post={post} onOpen={setFoldHeight} />;
    }

    return (
        <m.article
            className="post-card relative flex flex-col rounded-card border border-line bg-card"
            initial={
                foldHeight && !reduced
                    ? { height: foldHeight, opacity: 0.6, overflow: "hidden" }
                    : false
            }
            animate={
                foldHeight
                    ? {
                          height: "auto",
                          opacity: 1,
                          transitionEnd: { overflow: "visible" },
                      }
                    : undefined
            }
            transition={{ duration: reduced ? 0 : 0.26, ease: [0.2, 0.8, 0.25, 1] }}
        >
            <TextLink
                prefetch="intent"
                to={path}
                className="post-open absolute inset-0 z-0 rounded-card"
                aria-label={`Open the full kuki by ${post.author?.name || "this author"}`}
            >
                <span className="sr-only">Open kuki</span>
            </TextLink>
            <div className="post-body flex flex-col gap-2.5 px-4 pt-3.5 pb-3 desktop:gap-3 desktop:px-5 desktop:pt-4 desktop:pb-3.5">
                <div className="post-author grid flex-wrap items-center gap-x-2.5 max-desktop:grid-cols-[36px_1fr] desktop:flex desktop:gap-y-2.5">
                    <Avatar person={post.author} tint />
                    <div className="post-byline flex flex-wrap items-baseline gap-1 text-sm leading-ui text-muted max-desktop:col-start-2 desktop:gap-1.5">
                        <TextLink
                            prefetch="intent"
                            to={"/@" + post.author?.handle}
                            className="post-author-name font-semibold text-content no-underline hover:text-content"
                        >
                            {post.author?.name}
                        </TextLink>
                        <span className="post-handle max-desktop:hidden">
                            @{post.author?.handle}
                        </span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={post.created_at} title={date(post.created_at)}>
                            {relativeDate(post.created_at)}
                        </time>
                    </div>
                    {!onTrack && (
                        <TextLink
                            prefetch="intent"
                            to={`/@${post.author?.handle}/${post.track?.slug}`}
                            className="post-track col-start-2 text-xs leading-ui font-semibold text-secondary no-underline desktop:ml-auto desktop:rounded-lg desktop:bg-soft desktop:px-2.5 desktop:py-1 desktop:text-caption desktop:text-body desktop:hover:text-body"
                        >
                            {post.track?.title}
                        </TextLink>
                    )}
                </div>
                {onTrack && post.chapter && (
                    <div className="post-chapter">
                        <BookOpen size={13} />
                        Chapter {post.chapter.n} · {post.chapter.title}
                    </div>
                )}
                {post.title && (
                    <h2 className="text-subtitle leading-summary font-bold tracking-book text-content desktop:text-lg desktop:leading-summary">
                        <TextLink className="no-underline" prefetch="intent" to={path}>
                            {post.title}
                        </TextLink>
                    </h2>
                )}
                <PostContent html={post.html} />
            </div>
            {!onTrack && <ReactBar post={post} comment />}
        </m.article>
    );
}

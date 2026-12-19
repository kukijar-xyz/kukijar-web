import { Bookmark } from "lucide-react";
import { Link } from "react-router";
import { client } from "../../../api/client";
import type { PostCardData } from "../../../api/types";
import { ApiButton } from "../../../components/api-form";
import { relativeDate } from "../../../dates";
import { Avatar } from "../../../components/ui";
import type { loader } from "..";

export function SavedRow({
    post,
    onRemove,
}: {
    post: NonNullable<Awaited<ReturnType<typeof loader>>["items"]>[number];
    onRemove: (post: Pick<PostCardData, "id" | "author">) => void;
}) {
    return (
        <article className="max-desktop:flex max-desktop:flex-col max-desktop:gap-1.5 max-desktop:rounded-tile max-desktop:border max-desktop:border-line max-desktop:bg-card max-desktop:px-4 max-desktop:pt-3.5 max-desktop:pb-1">
            <Link
                className="max-desktop:grid max-desktop:min-w-0 max-desktop:gap-1.5"
                prefetch="intent"
                to={"/p/" + post.id}
            >
                <small className="block">
                    <b className="font-semibold text-content desktop:hidden">
                        {post.author?.name} ·{" "}
                    </b>
                    {post.track?.title}
                </small>
                {post.title && (
                    <h2 className="overflow-hidden text-base leading-summary font-bold tracking-book text-ellipsis desktop:mb-0.5 desktop:truncate desktop:leading-5.5">
                        {post.title}
                    </h2>
                )}
                <p className="line-clamp-3 text-label leading-normal wrap-anywhere desktop:leading-5.75">
                    {post.excerpt}
                </p>
            </Link>
            <footer className="max-desktop:mt-auto max-desktop:justify-between">
                {post.author && (
                    <Link
                        className="relative mr-auto hidden items-center gap-2 truncate text-sm leading-ui font-semibold text-content desktop:flex"
                        prefetch="intent"
                        to={"/@" + post.author.handle}
                    >
                        <Avatar person={post.author} size="small" tint />
                        {post.author.name}
                    </Link>
                )}
                {post.saved_at && <span>Saved {relativeDate(post.saved_at, "long")}</span>}
                <ApiButton
                    variant="ghost"
                    aria-pressed="true"
                    aria-label="Remove from saved"
                    action={() =>
                        client.DELETE("/api/v1/posts/{id}/save", {
                            params: { path: { id: post.id! } },
                        })
                    }
                    pending="Removing…"
                    onSuccess={() => onRemove({ id: post.id, author: post.author })}
                >
                    <Bookmark size={16} fill="currentColor" />
                </ApiButton>
            </footer>
        </article>
    );
}

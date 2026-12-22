import type { ReactNode } from "react";
import { Link } from "react-router";
import { postPath } from "@app/post-path";
import { CommentIcon } from "@components/comments/comment-icon";
import type { PostCardData } from "@api/types";
import { ReactButton } from "./react-button";
import { ReactionSummary } from "./reaction-summary";
import { SaveButton } from "./save-button";
import { ShareButton } from "./share-button";

export function ReactBar({
    post,
    comment = false,
    children,
}: {
    children?: ReactNode;
    // Cards link to the kuki's comments; the kuki page has them below.
    comment?: boolean;
    post: Pick<PostCardData, "author" | "id" | "saved" | "own" | "reactions" | "share_url">;
}) {
    return (
        <div className="post-actions relative z-1 rounded-b-card border-t border-line-soft bg-card px-2.5 py-2 desktop:px-4 desktop:py-2.5">
            <div className="post-actions-row flex flex-wrap items-center gap-1 desktop:gap-2">
                {!post.own && <ReactButton key={post.id} post={post} />}
                <ReactionSummary reactions={post.reactions} />
                {children}
                <span className="post-actions-spacer flex-1" />
                <div
                    role="group"
                    aria-label="Kuki actions"
                    className="post-share flex items-center"
                >
                    {comment && (
                        <Link
                            className="comment-link inline-flex items-center justify-center"
                            prefetch="intent"
                            to={postPath(post) + "#comments"}
                        >
                            <CommentIcon size={17} />
                            Comment
                        </Link>
                    )}
                    <SaveButton post={post} />
                    <ShareButton post={post} />
                </div>
            </div>
        </div>
    );
}

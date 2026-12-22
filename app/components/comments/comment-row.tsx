import { MessageSquare } from "lucide-react";
import { Link } from "react-router";
import { useViewer } from "@app/context";
import { date, relativeDate } from "@app/dates";
import { PostContent } from "@components/post-content";
import { Avatar } from "@components/ui";
import { CommentReaction } from "./comment-reaction";
import { useComments } from "./context";
import { linkMentions } from "./mentions";
import type { Comment } from "./threads";

const gone = {
    deleted: "Comment deleted by its author",
    removed: "Comment removed by the kuki’s author",
};

export function Gone({ children }: { children: string }) {
    return (
        <div className="comment-gone">
            <span aria-hidden="true">
                <MessageSquare size={16} />
            </span>
            {children}
        </div>
    );
}

export function CommentRow({
    comment,
    down,
    onReply,
}: {
    comment: Comment;
    down?: boolean;
    onReply: () => void;
}) {
    const me = useViewer();
    const { lit } = useComments();
    const level = comment.parent_id ? 2 : 1;
    const author = comment.author;

    return (
        <div
            role="listitem"
            aria-level={level}
            id={"comment-" + comment.id}
            className="comment-row"
            data-down={down || undefined}
        >
            {lit === comment.id && <span aria-hidden="true" className="comment-lit" />}
            {comment.state !== "live" || !author ? (
                <Gone>{gone[comment.state === "removed" ? "removed" : "deleted"]}</Gone>
            ) : (
                <div className="comment">
                    <Avatar person={author} size={level === 1 ? "comment" : "reply"} tint />
                    <div>
                        <header>
                            <div>
                                <Link to={"/@" + author.handle} prefetch="intent">
                                    {author.name}
                                </Link>
                                {comment.kuki_author && (
                                    <span className="comment-badge">Author</span>
                                )}
                                <span>
                                    <span className="max-desktop:hidden">@{author.handle} · </span>
                                    <time
                                        dateTime={comment.created_at}
                                        title={date(comment.created_at)}
                                    >
                                        {relativeDate(comment.created_at)}
                                    </time>
                                    {comment.edited && " · edited"}
                                </span>
                            </div>
                        </header>
                        <PostContent html={linkMentions(comment.html || "", comment.mentions)} />
                        <div className="comment-actions">
                            {me ? (
                                <>
                                    <CommentReaction comment={comment} />
                                    <button
                                        type="button"
                                        aria-label={"Reply to " + author.name}
                                        onClick={onReply}
                                    >
                                        Reply
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link to="/login" aria-label="Sign in to react">
                                        React
                                    </Link>
                                    <Link to="/login" aria-label="Sign in to reply">
                                        Reply
                                    </Link>
                                </>
                            )}
                            {!!comment.reactions?.top?.length && (
                                <span
                                    role="img"
                                    className="comment-top"
                                    aria-label={
                                        "Reactions: " +
                                        comment.reactions.top.map((kind) => kind.label).join(", ")
                                    }
                                >
                                    {comment.reactions.top.slice(0, 3).map((kind) => (
                                        <span key={kind.id} aria-hidden="true">
                                            {kind.emoji}
                                        </span>
                                    ))}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

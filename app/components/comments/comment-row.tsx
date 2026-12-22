import { useMutation } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { client } from "@api/client";
import { capture } from "@app/analytics";
import { useViewer } from "@app/context";
import { date, relativeDate } from "@app/dates";
import { PostContent } from "@components/post-content";
import { Avatar, ErrorToast } from "@components/ui";
import { CommentBox } from "./comment-box";
import { CommentMenu, type Mode } from "./comment-menu";
import { CommentReaction } from "./comment-reaction";
import { useComments } from "./context";
import { linkMentions } from "./mentions";
import { eraseComment, replaceComment, type Comment } from "./threads";
import { commentTools, replyTools } from "./write";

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
    const { lit, setThreads } = useComments();
    const [mode, setMode] = useState<Mode>("read");
    const level = comment.parent_id ? 2 : 1;
    const author = comment.author;
    const own = comment.actions?.includes("delete");
    const kept = level === 1 && (!!comment.replies?.length || comment.earlier);

    const erase = useMutation({
        mutationFn: async () =>
            client.DELETE("/api/v1/comments/{id}", { params: { path: { id: comment.id! } } }),
        onSuccess: () => {
            capture("comment_deleted", { comment_id: comment.id, removed: !own });
            setThreads((current) => eraseComment(current, comment, own ? "delete" : "remove"));
        },
    });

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
                            {me && <CommentMenu comment={comment} onMode={setMode} />}
                        </header>
                        {mode === "edit" ? (
                            <CommentBox
                                initial={comment.content?.blocks}
                                images={comment.image_urls}
                                tools={level === 1 ? commentTools : replyTools}
                                label="Edit your comment"
                                submit="Save"
                                open
                                focus
                                onCancel={() => setMode("read")}
                                save={async (content) => {
                                    const { data } = await client.PUT("/api/v1/comments/{id}", {
                                        params: { path: { id: comment.id! } },
                                        body: { content },
                                    });

                                    capture("comment_edited", { comment_id: comment.id });

                                    setThreads((current) =>
                                        replaceComment(current, { ...comment, ...data }),
                                    );

                                    setMode("read");
                                }}
                            />
                        ) : (
                            <PostContent
                                html={linkMentions(comment.html || "", comment.mentions)}
                            />
                        )}
                        {mode === "ask" && (
                            <div
                                role="alertdialog"
                                aria-label={own ? "Delete comment" : "Remove comment"}
                                className="comment-confirm"
                            >
                                <span>
                                    {own ? "Delete your comment?" : "Remove this comment?"}
                                    {kept && " Replies stay."}
                                </span>
                                <button type="button" autoFocus onClick={() => setMode("read")}>
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={erase.isPending}
                                    aria-busy={erase.isPending}
                                    onClick={() => erase.mutate()}
                                >
                                    {own ? "Delete" : "Remove"}
                                </button>
                            </div>
                        )}
                        {erase.error && (
                            <ErrorToast
                                key={erase.submittedAt}
                                title={
                                    own
                                        ? "Couldn’t delete the comment"
                                        : "Couldn’t remove the comment"
                                }
                            >
                                {erase.error.message}
                            </ErrorToast>
                        )}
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

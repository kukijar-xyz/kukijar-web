import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { client } from "@api/client";
import type { Schema } from "@api/types";
import { useViewer } from "@app/context";
import { Avatar, ErrorToast } from "@components/ui";
import { CommentBox } from "./comment-box";
import { CommentsContext, type CommentsPost } from "./context";
import { Gone } from "./comment-row";
import { Thread } from "./thread";
import { appendPage, type Comment } from "./threads";
import { commentTools, postComment } from "./write";

// The linked thread comes first; the pages leave it out so it shows once.
function firstThreads(page: Schema<"CommentPage"> | null) {
    const items = page?.items ?? [];

    if (!page?.linked) {
        return items;
    }

    return [page.linked, ...items.filter((thread) => thread.id !== page.linked?.id)];
}

export function Comments({
    post,
    page,
}: {
    post: CommentsPost;
    page: Schema<"CommentPage"> | null;
}) {
    const me = useViewer();
    const [params] = useSearchParams();
    const [threads, setThreads] = useState<Comment[]>(() => firstThreads(page));
    const [next, setNext] = useState(page?.next);
    const [writing, setWriting] = useState(false);
    const [lit, setLit] = useState(page?.linked ? params.get("comment") : null);

    useEffect(() => {
        if (lit) {
            document.getElementById("comment-" + lit)?.scrollIntoView({ block: "center" });
        }
    }, []);

    const more = useMutation({
        mutationFn: async (cursor: string) => {
            const { data } = await client.GET("/api/v1/posts/{id}/comments", {
                params: { path: { id: post.id! }, query: { cursor } },
            });

            return data;
        },
        onSuccess: (data) => {
            setThreads((current) => appendPage(current, data?.items ?? []));
            setNext(data?.next);
        },
    });

    let empty =
        "Ask " + post.author?.name + " about the work, or share what you learned doing the same.";

    if (post.own) {
        empty = "Nobody has commented on this kuki yet.";
    }

    return (
        <CommentsContext.Provider value={{ post, setThreads, lit, setLit }}>
            <section id="comments" className="comments" aria-labelledby="comments-title">
                <h2 id="comments-title">Comments</h2>
                {me ? (
                    <div className="comments-composer">
                        <Avatar person={me} size="comment" tint />
                        <CommentBox
                            tools={commentTools}
                            label="Add a comment"
                            placeholder={
                                post.own
                                    ? "Add a comment…"
                                    : "Ask a question or add what you learned…"
                            }
                            submit="Comment"
                            open={writing}
                            onOpen={() => setWriting(true)}
                            onCancel={() => setWriting(false)}
                            save={async (content) => {
                                const comment = await postComment(post.id!, content, me);

                                setThreads((current) => [...current, comment]);
                                setLit(comment.id!);
                                setWriting(false);
                            }}
                        />
                    </div>
                ) : (
                    <>
                        <div className="comments-signed-out">
                            <span>Anyone can read comments. Members can write them.</span>
                            <Link to="/login">Sign in</Link>
                        </div>
                        <Link to="/login" className="comments-sign-in">
                            Sign in to comment
                        </Link>
                    </>
                )}
                {page?.linked_gone && (
                    <div className="comment-row">
                        <Gone>This comment is no longer here</Gone>
                    </div>
                )}
                {threads.length ? (
                    <div role="list" aria-label="Comments, oldest first" className="comment-list">
                        {threads.map((thread) => (
                            <Thread key={thread.id} thread={thread} />
                        ))}
                    </div>
                ) : (
                    <div className="comments-empty">
                        <p>No comments yet</p>
                        <p>{empty}</p>
                    </div>
                )}
                {next && (
                    <button
                        type="button"
                        className="comments-more"
                        disabled={more.isPending}
                        aria-busy={more.isPending}
                        onClick={() => more.mutate(next)}
                    >
                        Show more comments
                    </button>
                )}
                {more.error && (
                    <ErrorToast key={more.submittedAt} title="Couldn’t load more comments">
                        {more.error.message}
                    </ErrorToast>
                )}
            </section>
        </CommentsContext.Provider>
    );
}

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { client } from "@api/client";
import { useViewer } from "@app/context";
import { Avatar, ErrorToast } from "@components/ui";
import { CommentBox } from "./comment-box";
import { CommentRow } from "./comment-row";
import { useComments } from "./context";
import { addEarlier, addReply, type Comment } from "./threads";
import { postComment, replyTools } from "./write";

// A comment and its replies, as flat list rows the thread lines join.
export function Thread({ thread }: { thread: Comment }) {
    const me = useViewer();
    const { post, setThreads, setLit } = useComments();
    const [target, setTarget] = useState<Comment | null>(null);
    const replies = thread.replies ?? [];
    const name = target?.author?.name;
    const handle = target?.author?.handle;
    let initial: { type: "text"; md: string }[] = [];

    // Replying to a reply starts with its author's handle, so they hear of it.
    if (target?.parent_id && handle && handle !== me?.handle) {
        initial = [{ type: "text", md: "@" + handle + " " }];
    }

    const earlier = useMutation({
        mutationFn: async () => {
            const { data } = await client.GET("/api/v1/comments/{id}/replies", {
                params: { path: { id: thread.id! }, query: { cursor: replies[0]?.id } },
            });

            return data;
        },
        onSuccess: (data) =>
            setThreads((current) =>
                addEarlier(current, thread.id!, data?.items ?? [], !!data?.next),
            ),
    });

    return (
        <>
            <CommentRow
                comment={thread}
                down={replies.length > 0 || thread.earlier || !!target}
                onReply={() => setTarget(thread)}
            />
            {thread.earlier && (
                <div role="listitem" aria-level={2} className="comment-row comment-earlier">
                    <button
                        type="button"
                        disabled={earlier.isPending}
                        aria-busy={earlier.isPending}
                        onClick={() => earlier.mutate()}
                    >
                        Show earlier replies
                    </button>
                    {earlier.error && (
                        <ErrorToast key={earlier.submittedAt} title="Couldn’t load the replies">
                            {earlier.error.message}
                        </ErrorToast>
                    )}
                </div>
            )}
            {replies.map((reply) => (
                <CommentRow key={reply.id} comment={reply} onReply={() => setTarget(reply)} />
            ))}
            {target && me && (
                <div role="listitem" aria-level={2} className="comment-row comment-reply-box">
                    <Avatar person={me} size="reply" tint />
                    <CommentBox
                        key={target.id}
                        initial={initial}
                        tools={replyTools}
                        label={"Reply to " + name}
                        placeholder={"Reply to " + name + "…"}
                        submit="Reply"
                        open
                        focus
                        onCancel={() => setTarget(null)}
                        save={async (content) => {
                            const reply = await postComment(post.id!, content, me, thread.id);

                            setThreads((current) => addReply(current, reply));
                            setLit(reply.id!);
                            setTarget(null);
                        }}
                    />
                </div>
            )}
        </>
    );
}

import { useMutation } from "@tanstack/react-query";
import { client } from "@api/client";
import { ErrorToast } from "@components/ui";
import { CommentRow } from "./comment-row";
import { useComments } from "./context";
import { addEarlier, type Comment } from "./threads";

// A comment and its replies, as flat list rows the thread lines join.
export function Thread({ thread }: { thread: Comment }) {
    const { setThreads } = useComments();
    const replies = thread.replies ?? [];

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
            <CommentRow comment={thread} down={replies.length > 0 || thread.earlier} />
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
                <CommentRow key={reply.id} comment={reply} />
            ))}
        </>
    );
}

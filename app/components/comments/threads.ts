import type { Schema } from "@api/types";

export type Comment = Schema<"Comment">;

// Local updates after a write, so loaded pages and earlier replies stay open.
export function replaceComment(threads: Comment[], next: Comment): Comment[] {
    return threads.map((thread) => {
        if (thread.id === next.id) {
            return { ...next, replies: thread.replies, earlier: thread.earlier };
        }

        return {
            ...thread,
            replies: thread.replies?.map((reply) => (reply.id === next.id ? next : reply)),
        };
    });
}

export function addReply(threads: Comment[], reply: Comment): Comment[] {
    return threads.map((thread) =>
        thread.id === reply.parent_id
            ? { ...thread, replies: [...(thread.replies ?? []), reply] }
            : thread,
    );
}

export function addEarlier(threads: Comment[], id: string, older: Comment[], earlier: boolean) {
    return threads.map((thread) =>
        thread.id === id
            ? { ...thread, replies: [...older, ...(thread.replies ?? [])], earlier }
            : thread,
    );
}

// Mirrors the API: a comment with replies stays as a placeholder; the last reply under a
// placeholder takes the placeholder with it.
export function eraseComment(
    threads: Comment[],
    comment: Comment,
    action: "delete" | "remove",
): Comment[] {
    if (!comment.parent_id) {
        if (!comment.replies?.length && !comment.earlier) {
            return threads.filter((thread) => thread.id !== comment.id);
        }

        return replaceComment(threads, {
            id: comment.id,
            parent_id: null,
            state: action === "delete" ? "deleted" : "removed",
            author: null,
            html: "",
            created_at: comment.created_at,
            reactions: {},
            actions: [],
        });
    }

    return threads.flatMap((thread) => {
        if (thread.id !== comment.parent_id) {
            return [thread];
        }

        const replies = thread.replies?.filter((reply) => reply.id !== comment.id) ?? [];

        if (thread.state !== "live" && !replies.length && !thread.earlier) {
            return [];
        }

        return [{ ...thread, replies }];
    });
}

// A later page may repeat a comment the viewer just wrote or the linked thread.
export function appendPage(threads: Comment[], page: Comment[]) {
    const shown = new Set(threads.map((thread) => thread.id));

    return [...threads, ...page.filter((thread) => !shown.has(thread.id))];
}

import { capture } from "@app/analytics";
import { client } from "@api/client";
import type { Me } from "@api/types";
import type { Chunk } from "@editor/content";
import type { Tool } from "@editor/toolbar/format-tools";

// Mobile hides link, math and list in CSS; the boards keep the order below.
export const commentTools: Tool[] = ["bold", "italic", "code", "link", "math", "list"];
export const replyTools: Tool[] = ["bold", "italic", "code"];

export async function postComment(
    post: string,
    content: Chunk,
    me: Me | null | undefined,
    parent?: string,
) {
    const { data } = await client.POST("/api/v1/posts/{id}/comments", {
        params: { path: { id: post } },
        body: { content, parent_id: parent },
    });

    if (!data?.id) {
        throw new Error("The server did not confirm your comment. Please try again.");
    }

    capture("comment_posted", {
        kuki_id: post,
        comment_id: data.id,
        reply: !!parent,
        probation: !!me?.standing?.probation,
        blocks: [...new Set(content.blocks.map((block) => block.type))].filter(
            (type) => type !== "text",
        ),
    });

    return data;
}

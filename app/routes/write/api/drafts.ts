import { capture } from "../../../analytics";
import { client, RequestError } from "../../../api/client";

export async function postDraft(id: string, revision: number, postsLimit?: number) {
    const { data: post } = await client
        .POST("/api/v1/drafts/{id}/post", {
            params: { path: { id } },
            body: { revision },
        })
        .catch((error) => {
            if (error instanceof RequestError && error.status === 429) {
                capture("rate_limited", { limit: postsLimit });
            }

            throw error;
        });

    if (!post?.id) {
        throw new Error("The server didn't confirm the post. Your draft is still here.");
    }

    return post;
}

export async function discardDraft(id: string) {
    try {
        await client.POST("/api/v1/drafts/{id}/discard", {
            params: { path: { id } },
        });
    } catch (error) {
        if (!(error instanceof RequestError && error.status === 404)) {
            throw error;
        }
    }
}

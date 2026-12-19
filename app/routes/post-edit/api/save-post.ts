import { client } from "../../../api/client";
import { checkContent, type Content } from "../../../editor/content";

export async function savePost(id: string, content: Content) {
    const error = checkContent(content);

    if (error) {
        throw new Error(error);
    }

    const response = await client.PUT("/api/v1/posts/{id}", {
        params: { path: { id } },
        body: { content },
    });

    if (response.data?.id !== id) {
        throw new Error("Couldn’t confirm the update. Your changes are still here.");
    }
}

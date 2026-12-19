import type { Schema } from "./types";

export function authorProperties(author?: Schema<"Person">) {
    return {
        author_id: author?.id,
        author_handle: author?.handle,
    };
}

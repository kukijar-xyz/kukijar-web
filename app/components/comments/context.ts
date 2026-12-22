import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
import type { PostCardData } from "@api/types";
import type { Comment } from "./threads";

export type CommentsPost = Pick<PostCardData, "id" | "own" | "author">;

export const CommentsContext = createContext<{
    post: CommentsPost;
    setThreads: Dispatch<SetStateAction<Comment[]>>;
    // A linked or just posted comment, drawn on a tint.
    lit: string | null;
    setLit: (id: string | null) => void;
} | null>(null);

export function useComments() {
    const context = useContext(CommentsContext);

    if (!context) {
        throw new Error("useComments needs CommentsContext");
    }

    return context;
}

import { createHash } from "node:crypto";
import { DomUtils, parseDocument } from "htmlparser2";
import type { Schema, ThreadData } from "@api/types";

// A version changes whenever a card would look different, so sites fetch the new card.
function hash(values: unknown[]) {
    return createHash("sha256").update(JSON.stringify(values)).digest("hex").slice(0, 16);
}

export function postExcerpt(post: ThreadData) {
    return DomUtils.innerText(parseDocument(post.chunks?.[0]?.html || "").children)
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 260);
}

export function postCardVersion(post: ThreadData) {
    return hash([
        post.updated_at,
        post.title,
        postExcerpt(post),
        post.author?.handle,
        post.author?.color,
        post.track?.title,
        post.number,
    ]);
}

export function bookCardVersion(read: Schema<"ReadPage">) {
    return hash([
        read.title,
        read.authors,
        read.cover_url,
        read.starts_on,
        read.pace_days,
        read.chapters,
        read.current,
        read.ended,
        read.chapter_list?.find((chapter) => chapter.n === read.current)?.title,
        read.host?.name,
        read.host?.handle,
        read.host?.color,
    ]);
}

import { DomUtils, parseDocument } from "htmlparser2";
import type { Schema } from "../../../api/types";

export type Notice = Schema<"Notification"> & {
    excerpt?: string;
};

// Shared by the loader and "Show older", which loads later pages in the browser.
export function withExcerpts(items: Schema<"Notification">[] = []) {
    return items.map(({ post_html, ...item }) => ({
        ...item,
        excerpt: post_html
            ? DomUtils.innerText(parseDocument(post_html).children).trim()
            : undefined,
    }));
}

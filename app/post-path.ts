export function postPath(post: { id?: string; share_url?: string }) {
    try {
        const path = new URL(post.share_url || "", "https://kukijar.invalid").pathname;

        if (path.startsWith("/p/")) {
            return path;
        }
    } catch {
        /* Use the immutable id if a share URL is absent. */
    }

    return "/p/" + encodeURIComponent(post.id || "");
}

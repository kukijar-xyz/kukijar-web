import type { Notice } from "./excerpts";

export function noticePath(notice: Notice) {
    if (notice.read) {
        return (
            "/reads/" +
            notice.read.slug +
            (notice.chapter ? "/" + notice.chapter : "") +
            (notice.kind === "club_request" ? "?host=requests" : "")
        );
    }

    if (notice.post_id && notice.comment_id) {
        return "/p/" + notice.post_id + "?comment=" + notice.comment_id;
    }

    if (notice.post_id) {
        return "/p/" + notice.post_id;
    }

    if (notice.track?.handle) {
        return `/@${notice.track.handle}/${notice.track.slug}`;
    }

    return "/rules";
}

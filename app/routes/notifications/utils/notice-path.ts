import type { Notice } from "./excerpts";

export function noticePath(x: Notice) {
  if (x.read) {
    return (
      "/reads/" +
      x.read.slug +
      (x.chapter ? "/" + x.chapter : "") +
      (x.kind === "club_request" ? "?host=requests" : "")
    );
  }

  if (x.post_id) {
    return "/p/" + x.post_id;
  }

  if (x.track?.handle) {
    return `/@${x.track.handle}/${x.track.slug}`;
  }

  return "/rules";
}

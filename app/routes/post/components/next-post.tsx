import { Link } from "react-router";
import type { loader } from "..";

type Post = Awaited<ReturnType<typeof loader>>["post"];

export function NextPost({ post: p }: { post: Post }) {
  if (p.next) {
    return (
      <Link prefetch="intent" to={"/p/" + p.next.id}>
        <span>Next in track →</span>
        {p.next.excerpt}
      </Link>
    );
  }

  return (
    <div className="no-next text-right">
      <span>Next in track →</span>
      {p.following || p.own ? "Nothing yet" : "Nothing yet · follow to get it"}
    </div>
  );
}

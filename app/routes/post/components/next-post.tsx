import { Link } from "react-router";
import type { loader } from "..";

type Post = Awaited<ReturnType<typeof loader>>["post"];

export function NextPost({ post }: { post: Post }) {
    if (post.next) {
        return (
            <Link prefetch="intent" to={"/p/" + post.next.id}>
                <span>Next in track →</span>
                {post.next.excerpt}
            </Link>
        );
    }

    return (
        <div className="no-next text-right">
            <span>Next in track →</span>
            {post.following || post.own ? "Nothing yet" : "Nothing yet · follow to get it"}
        </div>
    );
}

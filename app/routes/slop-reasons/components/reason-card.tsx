import { Link } from "react-router";
import { PostContent } from "../../../components/post-content";
import { relativeDate } from "../../../dates";
import type { loader } from "..";

type Post = NonNullable<Awaited<ReturnType<typeof loader>>["posts"]>[number];

export function ReasonCard({ post }: { post: Post }) {
    const count = post.reasons?.length ?? 0;
    const age = relativeDate(post.posted_at);

    return (
        <article className="rounded-tile border border-line bg-card px-4 py-3.5 text-caption text-secondary desktop:rounded-card desktop:px-5.5 desktop:pt-4.5">
            <div className="flex items-center gap-1 max-desktop:text-xs max-desktop:leading-normal max-desktop:font-semibold">
                <strong className="font-semibold">{post.track_title}</strong> ·{" "}
                <span className="max-desktop:hidden">posted </span>
                {age}
                <span className="max-desktop:hidden"> ago</span>
                <b
                    className="ml-auto rounded-full border border-line-strong bg-soft px-2 py-0.5 text-xs leading-ui font-semibold whitespace-nowrap desktop:px-2.5 desktop:py-0.75"
                    data-folded={!!post.folded}
                >
                    {post.folded ? "Folded" : "Still open"}
                </b>
            </div>
            <Link
                className="my-2.5 block underline decoration-line-strong underline-offset-3 desktop:mb-3.25"
                to={"/p/" + post.post_id}
            >
                <PostContent html={post.post_html} />
            </Link>
            <p>
                🗑️ {count} {count === 1 ? "reader" : "readers"} marked this as slop
            </p>
            <section className="mt-2.5 grid gap-2 desktop:-mx-5.5 desktop:mt-4.5 desktop:border-t desktop:border-line-soft desktop:px-5.5 desktop:pt-3.5">
                {post.reasons?.map((reason, index) => (
                    <blockquote key={index}>
                        <q>{reason.text}</q>
                        <small>A reader · {relativeDate(reason.at)}</small>
                    </blockquote>
                ))}
            </section>
        </article>
    );
}

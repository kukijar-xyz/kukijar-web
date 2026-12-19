import { createHash } from "node:crypto";
import { capture } from "../../analytics";
import { authorProperties } from "../../api/event-context";
import { useEffect } from "react";
import { DomUtils, parseDocument } from "htmlparser2";
import { Reactors } from "../../components/reactors";
import { FoldedPost } from "../../components/folded-post";
import { ChevronLeft, ChevronRight, Route } from "lucide-react";
import { redirect, Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, appOrigin, result } from "../../api/http.server";
import { useViewer } from "../../context";
import { PostContent } from "../../components/post-content";
import { ReactBar } from "../../components/react-bar";
import { date, relativeDate } from "../../dates";
import { postPath } from "../../post-path";
import { Avatar, Stack } from "../../components/ui";
import { metadata } from "../../meta";
import { NextPost } from "./components/next-post";
import { OwnerMenu } from "./components/owner-menu";
import { ReaderFollow } from "./components/reader-follow";

export const loader = ({ request, params, url }: LoaderFunctionArgs) =>
    page(async () => {
        const post = await result(
            api(request).GET("/api/v1/posts/{id}", {
                params: { path: { id: params.id! } },
            }),
        );

        const path = postPath(post);

        if (post.share_url && path !== url.pathname && /^\/p\/[a-zA-Z0-9_-]+$/.test(path)) {
            throw redirect(path + url.search, 301);
        }

        const excerpt = DomUtils.innerText(parseDocument(post.chunks?.[0]?.html || "").children)
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 260);

        const origin = appOrigin(request);

        const version = createHash("sha256")
            .update(
                JSON.stringify([
                    post.updated_at,
                    post.title,
                    excerpt,
                    post.author?.handle,
                    post.author?.color,
                    post.track?.title,
                    post.number,
                ]),
            )
            .digest("hex")
            .slice(0, 16);

        return {
            post,
            excerpt,
            version,
            url: origin + path,
        };
    });

export const meta = ({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) => {
    if (!data) {
        return metadata("Kuki · kukijar");
    }

    const { post, excerpt, url } = data;
    const origin = new URL(url).origin;
    const title = post.title || excerpt.slice(0, 70) || "Kuki";
    const author = post.author?.name;
    let image;

    if (post.id) {
        image = origin + "/og/p/" + post.id + ".png?v=" + data.version;
    }

    let rss;

    if (post.author?.handle && post.track?.slug) {
        rss = origin + "/@" + post.author.handle + "/" + post.track.slug + "/rss.xml";
    }

    return metadata(
        [title, author, "kukijar"].filter(Boolean).join(" · "),
        excerpt.slice(0, 200),
        url,
        {
            type: "article",
            image,
            rss,
            noindex: post.indexable === false || post.folded,
        },
    );
};

export default function Post() {
    const { post } = useLoaderData<typeof loader>();
    const me = useViewer();

    // A loader also runs on hover and revalidation. Count only a mounted post.
    useEffect(() => {
        if (post.id) {
            let author = post.author;

            if (post.own && me) {
                author = me;
            }

            capture("kuki_opened", {
                kuki_id: post.id,
                track_id: post.track?.id,
                ...authorProperties(author),
            });
        }
    }, [post.id]);

    if (post.own && post.folded) {
        return <FoldedPost post={post} />;
    }

    const track = "/@" + post.author?.handle + "/" + post.track?.slug;
    const age = relativeDate(post.created_at);

    return (
        <Stack className="reader">
            <Link to="/" className="reader-back text-sm leading-ui font-medium text-secondary">
                ← Back to feed
            </Link>
            <article className="overflow-hidden bg-card desktop:rounded-sheet desktop:border desktop:border-line">
                <header className="flex flex-col gap-3 border-b border-line-soft px-2 pt-2.5 pb-4.5 leading-ui desktop:gap-3.5 desktop:px-7 desktop:py-5.5">
                    <div className="reader-track flex items-center gap-1 desktop:gap-3">
                        <Link to="/" aria-label="Back to feed">
                            <ChevronLeft size={22} />
                        </Link>
                        <Link
                            className="mr-auto text-sm leading-ui font-semibold text-body max-desktop:truncate desktop:text-label"
                            prefetch="intent"
                            to={track}
                        >
                            {post.track?.title}
                        </Link>
                        {post.number != null && (
                            <span className="text-xs leading-ui font-medium text-muted">
                                kuki {post.number} on this track
                            </span>
                        )}
                        {post.own ? (
                            <OwnerMenu id={post.id} />
                        ) : (
                            post.track?.id && (
                                <div className="reader-follow">
                                    <ReaderFollow post={post} />
                                </div>
                            )
                        )}
                    </div>
                    {post.step_title && (
                        <Link
                            className="reader-step flex items-center gap-1.25 text-caption leading-welcome font-medium wrap-anywhere text-body max-desktop:px-3 max-desktop:pt-1.75 max-desktop:pb-0.5 desktop:-mt-1.25 desktop:mb-1.25"
                            prefetch="intent"
                            to={track + "/roadmap" + (post.step_id ? "#" + post.step_id : "")}
                        >
                            <Route size={14} aria-hidden />
                            <strong>Roadmap</strong>
                            <ChevronRight size={12} aria-hidden />
                            <span>{post.step_title}</span>
                        </Link>
                    )}
                    {post.title && (
                        <h1 className="text-2xl leading-tight font-bold tracking-heading max-desktop:px-3 desktop:mt-0.5 desktop:text-title">
                            {post.title}
                        </h1>
                    )}
                    <div className="reader-author flex items-center gap-2.5 max-desktop:px-3 max-desktop:text-label desktop:gap-3">
                        <Avatar person={post.author} />
                        <div>
                            <Link
                                className="font-semibold"
                                prefetch="intent"
                                to={"/@" + post.author?.handle}
                            >
                                {post.author?.name}
                            </Link>
                            <div className="text-xs leading-ui text-secondary desktop:text-caption">
                                @{post.author?.handle}{" "}
                                {age && (
                                    <>
                                        ·{" "}
                                        <time
                                            title={date(post.created_at)}
                                            dateTime={post.created_at}
                                        >
                                            <span className="max-desktop:hidden">
                                                {relativeDate(post.created_at, "long")}
                                            </span>
                                            <span className="desktop:hidden">{age}</span>
                                        </time>
                                    </>
                                )}{" "}
                                {post.read_minutes != null && <>· {post.read_minutes} min read</>}
                            </div>
                        </div>
                    </div>
                </header>
                <div className="reader-chunks px-4 py-1 desktop:px-7 desktop:py-2">
                    {post.chunks?.map((chunk) => (
                        <section
                            className="flex gap-3 py-4 not-first:border-t not-first:border-line-soft before:w-0.75 before:rounded-xs before:bg-band desktop:gap-4.5 desktop:py-5"
                            key={chunk.position}
                        >
                            <PostContent html={chunk.html} />
                        </section>
                    ))}
                </div>
                <ReactBar post={post}>
                    {post.own && post.reactors && <Reactors post={post} />}
                </ReactBar>
            </article>
            {(post.prev || post.next) && (
                <nav
                    className="flex flex-wrap gap-3 max-desktop:px-4"
                    aria-label="More in this track"
                >
                    {post.prev && (
                        <Link prefetch="intent" to={"/p/" + post.prev.id}>
                            <span>← Previous in track</span>
                            {post.prev.excerpt}
                        </Link>
                    )}
                    <NextPost post={post} />
                </nav>
            )}
        </Stack>
    );
}

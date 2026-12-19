import { ChevronLeft, FoldVertical, LockKeyhole, Pencil } from "lucide-react";
import { Link } from "react-router";
import type { ThreadData } from "../api/types";
import { PostContent } from "./post-content";
import { relativeDate } from "../dates";
import { Avatar, LinkButton } from "./ui";

export function FoldedPost({ post }: { post: ThreadData }) {
    const profile = "/@" + post.author?.handle;

    return (
        <div className="fold-page">
            <Link
                className="flex items-center gap-3 text-label leading-ui font-semibold desktop:gap-1 desktop:text-sm desktop:leading-ui desktop:font-medium desktop:text-body"
                to={profile + "/" + post.track?.slug}
            >
                <ChevronLeft className="max-desktop:w-6.5" size={18} />
                {post.track?.title}
            </Link>
            <section className="fold-info grid gap-3.5 rounded-tile border border-line bg-card p-4 desktop:gap-4 desktop:rounded-card desktop:px-5.5 desktop:py-5">
                <div className="fold-heading flex items-center gap-2.5 desktop:gap-3">
                    <span className="grid size-8 flex-none place-items-center rounded-full bg-soft text-muted desktop:size-9">
                        <FoldVertical size={16} />
                    </span>
                    <h1 className="text-base leading-ui font-[650] desktop:text-lg desktop:leading-ui">
                        Readers folded this kuki
                    </h1>
                    <small>
                        <LockKeyhole size={12} />
                        Only you
                    </small>
                </div>
                <p>
                    It stays in your track
                    <span className="max-desktop:hidden">
                        {" "}
                        and on your profile. In feeds it shows collapsed, and it’s left out of
                        Explore and topic pages
                    </span>
                    <span className="desktop:hidden">
                        , collapsed in feeds and left out of Explore
                    </span>
                    . Nothing is deleted.
                </p>
                {!!post.slop_reasons?.length && (
                    <div className="contents desktop:grid desktop:gap-2.5">
                        <h2>What readers said</h2>
                        <div>
                            {post.slop_reasons.map((reason, index) => (
                                <blockquote className="not-first:mt-2" key={index}>
                                    <q>{reason.text}</q>
                                    <small className="max-desktop:hidden">
                                        A reader · {relativeDate(reason.at)}
                                    </small>
                                </blockquote>
                            ))}
                        </div>
                        <small className="text-xs leading-ui text-muted desktop:text-caption">
                            Readers who sent reasons stay anonymous to you.
                        </small>
                    </div>
                )}
                <div className="contents desktop:grid desktop:gap-1.5">
                    <h2 className="max-desktop:hidden">How it opens again</h2>
                    <p>
                        Edit it to show your own work
                        <span className="max-desktop:hidden">
                            : code you wrote, a mistake you made, a source you read
                        </span>
                        . After an edit it opens in your followers’ feeds again, and new reactions
                        decide whether it stays open.
                    </p>
                </div>
                <LinkButton
                    variant="primary"
                    className="min-h-12 max-desktop:rounded-xl max-desktop:text-label desktop:min-h-10 desktop:justify-self-start"
                    to={"/p/" + post.id + "/edit"}
                >
                    <Pencil size={14} /> Edit kuki
                </LinkButton>
                <small className="text-xs leading-ui text-muted desktop:text-caption">
                    A fold lowers your trust a little.{" "}
                    <Link className="text-content underline" to={profile}>
                        See your standing
                    </Link>
                </small>
            </section>
            <article className="grid gap-3.5 rounded-tile border border-line bg-card p-4 desktop:rounded-card desktop:px-6 desktop:py-5.5">
                <div className="flex items-center gap-2 max-desktop:text-caption desktop:gap-2.5">
                    <Avatar person={post.author} tint />
                    <strong>{post.author?.name}</strong> · {relativeDate(post.created_at)}
                    <b className="ml-auto rounded-full border border-line-strong bg-card px-2.5 py-1 text-[11px] leading-ui font-medium whitespace-nowrap text-secondary desktop:text-xs desktop:leading-ui">
                        Folded
                    </b>
                </div>
                {post.title && <h2>{post.title}</h2>}
                {post.chunks?.map((chunk) => (
                    <section
                        className="border-l-3 border-line pl-3 text-label [&+section]:mt-2.5"
                        key={chunk.position}
                    >
                        <PostContent html={chunk.html} />
                    </section>
                ))}
            </article>
        </div>
    );
}

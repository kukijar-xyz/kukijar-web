import { ChevronRight, Plus } from "lucide-react";
import { Link } from "react-router";
import type { PostCardData } from "../../../api/types";
import { PostContent } from "../../../components/post-content";
import { date } from "../../../dates";
import { postPath } from "../../../post-path";
import { StepControl } from "./step-control";
import type { loader } from "..";

export type Step = NonNullable<
    NonNullable<Awaited<ReturnType<typeof loader>>["roadmap"]>["steps"]
>[number];

export function RoadmapStep({
    step,
    id,
    editable,
    own,
    open,
}: {
    step: Step;
    // The track id.
    id: string;
    editable?: boolean;
    own?: boolean;
    open: boolean;
}) {
    const checked = !!step.checked_at;
    const posts: PostCardData[] = step.kukis ?? [];

    return (
        <li
            className="relative pl-9.5"
            id={step.id}
            data-checked={checked}
            data-quiet={checked && !posts.length}
        >
            <div className="step-check absolute top-4.5 left-0.25 flex items-center desktop:top-3.75 desktop:left-0.75">
                <StepControl step={step} trackId={id} editable={editable} />
            </div>
            <details open={open}>
                <summary className="flex min-h-14.5 cursor-pointer list-none items-center gap-2 py-2.25 text-label leading-summary font-semibold desktop:min-h-12.5 desktop:gap-2.5 desktop:py-2">
                    <div className="flex-1">
                        {step.title}
                        {checked && !posts.length && (
                            <small className="mt-0.75 block text-xs leading-ui font-normal text-muted">
                                Checked, no kuki yet
                            </small>
                        )}
                    </div>
                    {!!posts.length && (
                        <span>
                            🍪 {posts.length} {posts.length === 1 ? "kuki" : "kukis"}
                        </span>
                    )}
                    <ChevronRight className="flex-none text-faint" size={16} />
                </summary>
                <div className="step-details flex flex-col gap-2 pt-1 pb-3 text-sm leading-normal">
                    {step.body_html && <PostContent html={step.body_html} />}
                    {!!posts.length && (
                        <h3 className="mt-3 text-xs leading-ui font-bold tracking-eyebrow text-body uppercase">
                            Kukis on this step
                        </h3>
                    )}
                    {posts.map((post) => (
                        <Link
                            className="underline underline-offset-2"
                            key={post.id}
                            prefetch="intent"
                            to={postPath(post)}
                        >
                            {post.title || "Kuki"} · {date(post.created_at)}
                        </Link>
                    ))}
                    {own && (
                        <Link
                            className="flex min-h-7.5 items-center gap-1.5 text-sm leading-ui font-medium"
                            to={"/write?" + new URLSearchParams({ track: id, step: step.id! })}
                        >
                            <Plus size={14} /> Post a kuki to this step
                        </Link>
                    )}
                    {!step.body_html && !posts.length && !own && <small>No kukis yet.</small>}
                </div>
            </details>
        </li>
    );
}

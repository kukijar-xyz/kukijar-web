import { ChevronDown, FoldVertical } from "lucide-react";
import type { PostCardData } from "../../api/types";
import { relativeDate } from "../../dates";

export function FoldedCard({
    post,
    onOpen,
}: {
    post: PostCardData;
    // Gets the height of the folded card, so the open card can grow from it.
    onOpen: (height: number) => void;
}) {
    return (
        <button
            type="button"
            className="flex w-full items-center gap-2 rounded-card border border-line bg-card px-3 py-2.25 text-left text-caption leading-help font-normal text-secondary desktop:gap-3 desktop:px-4 desktop:py-2.5 desktop:text-sm desktop:leading-help"
            onClick={(event) => onOpen(event.currentTarget.offsetHeight)}
        >
            <span className="grid size-8 flex-none place-items-center rounded-full bg-soft text-muted">
                <FoldVertical size={15} />
            </span>
            <span>
                <strong className="font-semibold text-content max-desktop:block">
                    Folded by readers.
                </strong>{" "}
                <i className="not-italic max-desktop:hidden">A kuki from </i>
                <em className="not-italic desktop:underline">{post.author?.name}</em> ·{" "}
                {post.track?.title} · {relativeDate(post.created_at)}
            </span>
            <span className="ml-auto flex flex-none items-center gap-1.5 text-caption leading-ui font-medium whitespace-nowrap text-body">
                Show <ChevronDown size={14} />
            </span>
        </button>
    );
}

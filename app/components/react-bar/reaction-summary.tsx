import type { PostCardData } from "../../api/types";

export function ReactionSummary({ reactions }: { reactions: PostCardData["reactions"] }) {
    return (
        <div className="reaction-summary flex items-center gap-2 text-caption leading-ui text-secondary max-desktop:ml-px">
            <span className="reaction-top flex items-center">
                {reactions?.top?.map((reaction) => (
                    <span
                        className="flex size-8 items-center justify-center rounded-full border border-line bg-card text-lg leading-ui not-first:-ml-2"
                        key={reaction.id}
                    >
                        {reaction.emoji}
                    </span>
                ))}
            </span>
            <span>{reactions?.summary}</span>
        </div>
    );
}

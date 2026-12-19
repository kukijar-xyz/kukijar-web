import { Smile } from "lucide-react";
import type { PostCardData } from "@api/types";
import { useViewer } from "@app/context";
import { ReactionPicker } from "@components/reaction-picker";
import { LinkButton } from "@components/ui";

export function ReactButton({ post }: { post: Pick<PostCardData, "author" | "id" | "reactions"> }) {
    const me = useViewer();

    if (me) {
        return (
            <ReactionPicker
                author={post.author}
                key={post.id}
                id={post.id!}
                mine={post.reactions?.mine}
            />
        );
    }

    return (
        <LinkButton to="/login" variant="ghost" className="guest-react">
            <Smile size={16} />
            React
        </LinkButton>
    );
}

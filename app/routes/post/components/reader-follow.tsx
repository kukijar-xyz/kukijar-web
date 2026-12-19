import { Check } from "lucide-react";
import { capture } from "../../../analytics";
import { client } from "../../../api/client";
import { authorProperties } from "../../../api/event-context";
import { ApiButton } from "../../../components/api-form";
import { LinkButton } from "../../../components/ui";
import { useViewer } from "../../../context";
import type { loader } from "..";

type Post = Awaited<ReturnType<typeof loader>>["post"];

// The follow button that a reader sees on someone else's kuki.
export function ReaderFollow({ post }: { post: Post }) {
    const me = useViewer();
    const followParams = { path: { id: post.track?.id || "" } };

    if (!me) {
        return (
            <LinkButton to={"/login?next=" + encodeURIComponent("/p/" + post.id)}>
                Follow
            </LinkButton>
        );
    }

    if (post.following) {
        return (
            <ApiButton
                aria-label="Following, unfollow track"
                aria-pressed
                variant="secondary"
                pending="Unfollowing…"
                onSuccess={() =>
                    capture("follow_changed", {
                        ...authorProperties(post.author),
                        track_id: post.track?.id,
                        following: false,
                    })
                }
                action={() =>
                    client.DELETE("/api/v1/tracks/{id}/follow", {
                        params: followParams,
                    })
                }
            >
                <Check size={14} /> Following
            </ApiButton>
        );
    }

    return (
        <ApiButton
            variant="primary"
            pending="Following…"
            onSuccess={() =>
                capture("follow_created", {
                    ...authorProperties(post.author),
                    track_id: post.track?.id,
                    mode: "selected",
                })
            }
            action={() =>
                client.PUT("/api/v1/tracks/{id}/follow", {
                    params: followParams,
                })
            }
        >
            Follow
        </ApiButton>
    );
}

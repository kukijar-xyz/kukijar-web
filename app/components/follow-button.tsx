import { capture } from "../analytics";
import type { Schema } from "../api/types";
import { authorProperties } from "../api/event-context";
import { Check } from "lucide-react";
import { client } from "../api/client";
import { useViewer } from "../context";
import { ApiButton } from "./api-form";
import { FollowLabel } from "./follow-label";
import { LinkButton } from "./ui";

export function FollowButton({
    id,
    following,
    author,
}: {
    id: string;
    following?: boolean;
    author?: Schema<"Person">;
}) {
    const me = useViewer();

    if (!me) {
        return (
            <LinkButton to="/login">
                <FollowLabel />
            </LinkButton>
        );
    }

    if (following) {
        return (
            <ApiButton
                action={() =>
                    client.DELETE("/api/v1/tracks/{id}/follow", {
                        params: { path: { id } },
                    })
                }
                pending="Unfollowing…"
                onSuccess={() =>
                    capture("follow_changed", {
                        ...authorProperties(author),
                        track_id: id,
                        following: false,
                    })
                }
                errorTitle="Couldn’t unfollow this track"
                aria-pressed={true}
                aria-label="Following, unfollow track"
            >
                <Check size={14} aria-hidden="true" />
                Following
            </ApiButton>
        );
    }

    return (
        <ApiButton
            action={() =>
                client.PUT("/api/v1/tracks/{id}/follow", {
                    params: { path: { id } },
                })
            }
            pending="Following…"
            onSuccess={() =>
                capture("follow_created", {
                    ...authorProperties(author),
                    track_id: id,
                    mode: "selected",
                })
            }
            errorTitle="Couldn’t follow this track"
            aria-pressed={false}
        >
            <FollowLabel />
        </ApiButton>
    );
}

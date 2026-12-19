import { capture } from "../../../analytics";
import { client } from "../../../api/client";
import { authorProperties } from "../../../api/event-context";
import { ApiButton } from "../../../components/api-form";
import { Row } from "../../../components/ui";
import type { Notice } from "../utils/excerpts";

export function FollowPrompt({ notice }: { notice: Notice }) {
    return (
        <Row className="gap-2">
            <ApiButton
                action={() =>
                    client.POST("/api/v1/follow-prompts/{track}", {
                        params: { path: { track: notice.track!.id! } },
                        body: { add: true },
                    })
                }
                variant="primary"
                className="h-11 rounded-input leading-ui desktop:h-9 desktop:rounded-button desktop:px-3.5 desktop:text-caption"
                pending="Adding…"
                onSuccess={() =>
                    capture("follow_changed", {
                        ...authorProperties(notice.actors?.[0]),
                        track_id: notice.track?.id,
                        mode: "selected",
                    })
                }
            >
                <span className="max-desktop:hidden">Add to my feed</span>
                <span className="desktop:hidden">Add track</span>
            </ApiButton>
            <ApiButton
                action={() =>
                    client.POST("/api/v1/follow-prompts/{track}", {
                        params: { path: { track: notice.track!.id! } },
                        body: { add: false },
                    })
                }
                variant="ghost"
                className="h-11 rounded-input px-3 leading-ui font-medium desktop:h-9 desktop:rounded-button desktop:text-caption"
                pending="Dismissing…"
            >
                Not now
            </ApiButton>
        </Row>
    );
}

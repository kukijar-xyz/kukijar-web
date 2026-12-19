import { capture } from "../../../analytics";
import { client } from "../../../api/client";
import { authorProperties } from "../../../api/event-context";
import type { Schema } from "../../../api/types";
import { ApiButton } from "../../../components/api-form";
import { Row } from "../../../components/ui";

export function TrackPrompt({
    track,
    owner,
}: {
    track?: Schema<"TrackRef">;
    owner?: Schema<"Person">;
}) {
    if (!track?.id || !owner?.name) {
        return null;
    }

    const params = { path: { track: track.id } };

    return (
        <section className="feed-prompt flex items-center justify-between gap-2.5 rounded-tile border border-line bg-card px-3.5 py-3 text-caption leading-help desktop:flex-col desktop:items-stretch desktop:justify-start desktop:p-4 desktop:text-sm desktop:leading-normal">
            <span className="text-xs leading-ui font-semibold tracking-section text-muted uppercase max-desktop:hidden">
                New track
            </span>
            <p>
                <strong>{owner.name}</strong> started <strong>{track.title}</strong>
                <span className="max-desktop:hidden">. Add it to your feed?</span>
            </p>
            <Row className="gap-2">
                <ApiButton
                    variant="primary"
                    pending="Adding…"
                    onSuccess={() =>
                        capture("follow_changed", {
                            ...authorProperties(owner),
                            track_id: track.id,
                            mode: "selected",
                        })
                    }
                    action={() =>
                        client.POST("/api/v1/follow-prompts/{track}", {
                            params,
                            body: { add: true },
                        })
                    }
                >
                    <span className="hidden desktop:inline">Add track</span>
                    <span className="desktop:hidden">Add</span>
                </ApiButton>
                <ApiButton
                    variant="ghost"
                    pending="Dismissing…"
                    action={() =>
                        client.POST("/api/v1/follow-prompts/{track}", {
                            params,
                            body: { add: false },
                        })
                    }
                >
                    Not now
                </ApiButton>
            </Row>
        </section>
    );
}

import type { Schema } from "../../../api/types";
import { emptyContent } from "../../../editor/content";

export function composerData(url: URL, id: string, draft?: Schema<"Draft">) {
    return {
        id,
        images: draft?.image_urls,
        existing: !!draft,
        revision: draft?.revision || 0,
        initial: {
            content: draft?.content || {
                ...emptyContent(),
                step_id: url.searchParams.get("step") || "",
            },
            track_id: draft?.track_id || url.searchParams.get("track") || null,
        },
    };
}

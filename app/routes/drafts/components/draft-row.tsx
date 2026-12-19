import { Trash2 } from "lucide-react";
import { Link } from "react-router";
import { client } from "../../../api/client";
import type { Schema } from "../../../api/types";
import { ApiButton } from "../../../components/api-form";
import { relativeDate } from "../../../dates";

export function DraftRow({
    draft,
    onDelete,
}: {
    draft: Schema<"DraftItem">;
    onDelete: (id?: string) => void;
}) {
    return (
        <article className="max-desktop:grid max-desktop:min-h-16.5 max-desktop:items-center max-desktop:gap-2.5 max-desktop:px-4 max-desktop:not-first:border-t max-desktop:not-first:border-line-soft">
            <Link to={"/write?draft=" + draft.id}>
                <small className="hidden desktop:block">{draft.track}</small>
                <h2 className="mb-0.5 truncate text-label leading-5 font-semibold desktop:line-clamp-3 desktop:leading-5.75 desktop:font-normal desktop:wrap-anywhere desktop:whitespace-normal">
                    {draft.title || draft.preview || "Untitled draft"}
                </h2>
                {draft.preview && draft.title && (
                    <p className="hidden text-label leading-5.75 wrap-anywhere desktop:line-clamp-2">
                        {draft.preview}
                    </p>
                )}
                <span className="block truncate text-caption text-muted desktop:hidden">
                    {relativeDate(draft.updated_at, "long")}
                    {draft.track && " · " + draft.track}
                </span>
            </Link>
            <footer>
                <span className="max-desktop:hidden">
                    Edited {relativeDate(draft.updated_at, "long")}
                </span>
                <ApiButton
                    variant="ghost"
                    aria-label={"Delete " + (draft.title || "draft")}
                    action={() =>
                        client.DELETE("/api/v1/drafts/{id}", {
                            params: { path: { id: draft.id! } },
                        })
                    }
                    onSuccess={() => onDelete(draft.id)}
                    pending="Deleting…"
                >
                    <Trash2 size={17} />
                </ApiButton>
            </footer>
        </article>
    );
}

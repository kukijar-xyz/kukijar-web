import { Pencil } from "lucide-react";
import { EmptyState } from "../../../components/ui";

export function EmptyTrack({ title, own }: { title?: string; own?: boolean }) {
    return (
        <EmptyState
            className="track-empty"
            icon={Pencil}
            title={"No kukis on " + (title || "this track") + " yet"}
        >
            {own && (
                <p className="max-w-110 text-sm leading-normal text-body">
                    Post what you learn as you go: a note, a snippet, a mistake. Each kuki shows
                    here and in your followers’ feeds.
                </p>
            )}
        </EmptyState>
    );
}

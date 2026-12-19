import { BookOpen } from "lucide-react";
import { EmptyState } from "../../../components/ui";

export function ChapterNote({
    empty,
    title,
    upcoming,
    start,
}: {
    empty: boolean;
    title?: string;
    upcoming: boolean;
    start: string;
}) {
    if (empty) {
        return (
            <EmptyState icon={BookOpen} title={"No kukis on " + title + " yet"}>
                <p className="max-w-110">
                    {upcoming && "The club starts this chapter on " + start + ". "}
                    Members post what they learn here as they read.
                </p>
            </EmptyState>
        );
    }

    return (
        <small className="text-center text-caption text-muted">
            Newest first. Each kuki lives on its member’s own track.
        </small>
    );
}

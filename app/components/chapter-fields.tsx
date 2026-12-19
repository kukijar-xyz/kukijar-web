import { Plus } from "lucide-react";
import { ChapterRow } from "./chapter-row";
import { SortableList } from "./sortable-list";
import { date } from "@app/dates";
import { Button } from "./ui";

export type ChapterInput = { id: string; title: string; open?: boolean };

export function dayOfRead(start: string, offset: number) {
    if (start) {
        return date(new Date(Date.parse(start) + offset * 86400000).toISOString());
    }

    return "";
}

export function ChapterFields({
    chapters,
    setChapters,
    start,
    pace,
}: {
    chapters: ChapterInput[];
    setChapters: (chapters: ChapterInput[]) => void;
    start?: string;
    pace?: number;
}) {
    const locked = chapters.filter((chapter) => chapter.open);
    const upcoming = chapters.filter((chapter) => !chapter.open);

    return (
        <div className="plan-steps chapter-fields">
            {locked.map((chapter, index) => (
                <div className="sortable-entry" key={chapter.id}>
                    <ChapterRow
                        chapter={chapter}
                        index={index}
                        chapters={chapters}
                        setChapters={setChapters}
                        start={start}
                        pace={pace}
                    />
                </div>
            ))}
            <SortableList items={upcoming} onChange={(next) => setChapters([...locked, ...next])}>
                {(chapter, index) => (
                    <ChapterRow
                        chapter={chapter}
                        index={index + locked.length}
                        chapters={chapters}
                        setChapters={setChapters}
                        start={start}
                        pace={pace}
                    />
                )}
            </SortableList>
            <footer className="flex min-h-12 items-center justify-between gap-2">
                <Button
                    type="button"
                    variant="ghost"
                    className="px-1.5 text-content"
                    disabled={chapters.length >= 40}
                    onClick={() => {
                        setChapters([...chapters, { id: "new-" + crypto.randomUUID(), title: "" }]);
                    }}
                >
                    {" "}
                    <Plus size={15} />
                    Add chapter
                </Button>
                <small className="text-caption text-muted max-desktop:text-xs max-desktop:leading-[inherit]">
                    {chapters.length} {chapters.length === 1 ? "chapter" : "chapters"} · up to 40
                </small>
            </footer>
        </div>
    );
}

import { LockKeyhole, Plus, Trash2 } from "lucide-react";
import { SortableList } from "./sortable-list";
import { date } from "./posts";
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

  function row(chapter: ChapterInput, index: number) {
    return (
      <div className="chapter-field grid min-h-[53px] grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5 py-1 pl-6.5 text-caption text-secondary desktop:flex desktop:min-h-11 desktop:gap-3 desktop:py-0 desktop:pl-9 desktop:has-[>svg]:pr-3 desktop:has-[button]:gap-1.25">
        {chapter.open && (
          <LockKeyhole className="absolute left-1 desktop:left-2.5" size={13} />
        )}
        <span className="w-4.5 max-desktop:row-start-1 max-desktop:row-end-3">
          {index + 1}
        </span>
        <input
          className="min-w-0 flex-1 text-label leading-ui font-medium text-content max-desktop:px-1.5"
          aria-label={"Chapter " + (index + 1)}
          name="chapters"
          placeholder="Chapter title"
          value={chapter.title}
          required
          maxLength={80}
          pattern=".*\S.*"
          onChange={(event) =>
            setChapters(
              chapters.map((item) => {
                if (item.id === chapter.id) {
                  return { ...item, title: event.target.value };
                }

                return item;
              }),
            )
          }
        />
        {start && pace && (
          <small className="text-muted max-desktop:col-start-2 max-desktop:px-1.5 desktop:min-w-24.5 desktop:justify-end">
            {chapter.open ? "Open" : "Opens " + dayOfRead(start, index * pace)}
          </small>
        )}
        {!chapter.open && (
          <Button
            className="w-8 min-h-9 max-desktop:col-start-3 max-desktop:row-start-1 max-desktop:row-end-3"
            size="icon"
            variant="ghost"
            type="button"
            disabled={chapters.length === 1}
            aria-label={"Remove chapter " + (index + 1)}
            onClick={() =>
              setChapters(chapters.filter((item) => item.id !== chapter.id))
            }
          >
            <Trash2 size={15} />
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="plan-steps chapter-fields">
      {locked.map((chapter, index) => (
        <div className="sortable-entry" key={chapter.id}>
          {row(chapter, index)}
        </div>
      ))}
      <SortableList
        items={upcoming}
        onChange={(next) => setChapters([...locked, ...next])}
      >
        {(chapter, index) => row(chapter, index + locked.length)}
      </SortableList>
      <footer className="flex min-h-12 items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          className="px-1.5 text-content"
          disabled={chapters.length >= 40}
          onClick={() => {
            setChapters([
              ...chapters,
              { id: "new-" + crypto.randomUUID(), title: "" },
            ]);
          }}
        >
          {" "}
          <Plus size={15} />
          Add chapter
        </Button>
        <small className="text-caption text-muted max-desktop:text-xs max-desktop:leading-[inherit]">
          {chapters.length} {chapters.length === 1 ? "chapter" : "chapters"} ·
          up to 40
        </small>
      </footer>
    </div>
  );
}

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
  const locked = chapters.filter((c) => c.open);
  const upcoming = chapters.filter((c) => !c.open);

  function row(chapter: ChapterInput, index: number) {
    return (
      <div className="chapter-field">
        {chapter.open && <LockKeyhole size={13} />}
        <span>{index + 1}</span>
        <input
          aria-label={"Chapter " + (index + 1)}
          name="chapters"
          placeholder="Chapter title"
          value={chapter.title}
          required
          maxLength={80}
          pattern=".*\S.*"
          onChange={(e) =>
            setChapters(
              chapters.map((c) => {
                if (c.id === chapter.id) {
                  return { ...c, title: e.target.value };
                }

                return c;
              }),
            )
          }
        />
        {start && pace && (
          <small>
            {chapter.open ? "Open" : "Opens " + dayOfRead(start, index * pace)}
          </small>
        )}
        {!chapter.open && (
          <Button
            size="icon"
            variant="ghost"
            type="button"
            disabled={chapters.length === 1}
            aria-label={"Remove chapter " + (index + 1)}
            onClick={() =>
              setChapters(chapters.filter((c) => c.id !== chapter.id))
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
      {locked.map((chapter, i) => (
        <div className="sortable-entry" key={chapter.id}>
          {row(chapter, i)}
        </div>
      ))}
      <SortableList
        items={upcoming}
        onChange={(next) => setChapters([...locked, ...next])}
      >
        {(c, i) => row(c, i + locked.length)}
      </SortableList>
      <footer>
        <Button
          type="button"
          variant="ghost"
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
        <small>
          {chapters.length} {chapters.length === 1 ? "chapter" : "chapters"} ·
          up to 40
        </small>
      </footer>
    </div>
  );
}

import { LockKeyhole, Smile } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { ThreadData } from "@api/types";
import { reactions } from "@components/reaction-picker/reactions";
import { Button, Dialog, EmptyState } from "@components/ui";
import { ReactorRow } from "./reactor-row";

const filterClass =
    "flex min-h-11 items-center gap-1.25 border-b-2 border-transparent px-2.25 font-medium aria-pressed:border-ink aria-pressed:font-semibold desktop:gap-1.5 desktop:px-2.5";

export function Reactors({ post }: { post: ThreadData }) {
    const [filter, setFilter] = useState("");
    const { people = [], counts = {}, total } = post.reactors ?? {};
    const positive = reactions.filter((kind) => kind.id !== "slop");

    const visible = people.filter(
        (person) => person.kind !== "slop" && (!filter || person.kind === filter),
    );

    return (
        <Dialog
            sheet
            title="Reactions"
            trigger={
                <Button variant="ghost" className="show-reactors">
                    See who reacted
                </Button>
            }
        >
            <div className="reactors flex min-h-0 flex-1 flex-col text-sm leading-help font-normal">
                {post.title && (
                    <p className="-mt-1 mr-7 mb-0.5 truncate max-desktop:hidden">
                        to “{post.title}”
                    </p>
                )}
                <div
                    className="-mx-4 flex flex-none items-center overflow-auto border-b border-line px-1.5 desktop:-mx-5 desktop:gap-1.5 desktop:px-3"
                    role="group"
                    aria-label="Filter reactions"
                >
                    <button
                        className={filterClass}
                        aria-pressed={!filter}
                        onClick={() => setFilter("")}
                    >
                        All{" "}
                        <span className="text-caption text-secondary">
                            {total ?? people.length}
                        </span>
                    </button>
                    {positive.map((kind) => (
                        <button
                            className={filterClass}
                            key={kind.id}
                            aria-label={kind.label}
                            aria-pressed={filter === kind.id}
                            onClick={() => setFilter(kind.id)}
                        >
                            <span className="text-lg leading-7 text-secondary" aria-hidden>
                                {kind.emoji}
                            </span>
                            <span className="text-caption text-secondary">
                                {counts[kind.id] ??
                                    people.filter((person) => person.kind === kind.id).length}
                            </span>
                        </button>
                    ))}
                </div>
                <small className="mt-2.5 mb-0.5 flex items-center gap-1.5 text-xs leading-ui text-secondary desktop:mb-1">
                    <LockKeyhole size={13} />
                    <span>
                        Only you see who reacted and how many.
                        {post.reactions?.summary && (
                            <span className="max-desktop:hidden">
                                {" "}
                                Readers see the top 3 and “{post.reactions.summary}”.
                            </span>
                        )}
                    </span>
                </small>
                <ul className="min-h-0 flex-initial overflow-auto max-desktop:pt-1">
                    {visible.map((person) => (
                        <ReactorRow
                            key={person.handle}
                            person={person}
                            kind={positive.find((kind) => kind.id === person.kind)}
                        />
                    ))}
                </ul>
                {!visible.length && (
                    <EmptyState
                        icon={Smile}
                        role="status"
                        title="No reactions here yet."
                        className="mt-2 overflow-auto py-5 desktop:py-6"
                    />
                )}
                {!!counts.slop && (
                    <footer className="mt-2 -mx-2 flex items-start gap-2.5 border-t border-line-soft px-2 pt-3 text-caption leading-copy text-body desktop:-mx-5 desktop:-mb-0.5 desktop:items-center desktop:px-5">
                        <span
                            className="grid size-7 flex-none place-items-center rounded-full bg-soft text-sm leading-copy text-content"
                            aria-hidden="true"
                        >
                            🗑️
                        </span>
                        <span>
                            {counts.slop} {counts.slop === 1 ? "reader" : "readers"} marked this as
                            slop. Readers stay anonymous.{" "}
                            <Link
                                className="font-semibold text-content underline underline-offset-2"
                                to="/slop-reasons"
                            >
                                Read the {counts.slop === 1 ? "reason" : "reasons"}
                            </Link>
                        </span>
                    </footer>
                )}
            </div>
        </Dialog>
    );
}

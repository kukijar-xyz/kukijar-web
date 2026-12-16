import { LockKeyhole } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { ThreadData } from "../api/types";
import { relativeDate } from "./posts";
import { reactions } from "./reaction-picker";
import { Avatar, Button, Dialog } from "./ui";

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
      <div className="reactors">
        {post.title && <p>to “{post.title}”</p>}
        <div role="group" aria-label="Filter reactions">
          <button aria-pressed={!filter} onClick={() => setFilter("")}>
            All <span>{total ?? people.length}</span>
          </button>
          {positive.map((kind) => (
            <button
              key={kind.id}
              aria-label={kind.label}
              aria-pressed={filter === kind.id}
              onClick={() => setFilter(kind.id)}
            >
              <span className="reactor-emoji" aria-hidden>
                {kind.emoji}
              </span>
              <span>
                {counts[kind.id] ??
                  people.filter((p) => p.kind === kind.id).length}
              </span>
            </button>
          ))}
        </div>
        <small>
          <LockKeyhole size={13} />
          <span>
            Only you see who reacted and how many.
            {post.reactions?.summary && (
              <span>
                {" "}
                Readers see the top 3 and “{post.reactions.summary}”.
              </span>
            )}
          </span>
        </small>
        <ul>
          {visible.map((person) => {
            const kind = positive.find((k) => k.id === person.kind);

            return (
              <li key={person.handle}>
                <Link to={"/@" + person.handle}>
                  <div>
                    <Avatar person={person} tint />
                    <span data-kind={kind?.id}>{kind?.emoji}</span>
                  </div>
                  <div>
                    <strong>{person.name}</strong> <span>@{person.handle}</span>
                    <small>
                      {kind?.label}
                      {person.track_title &&
                        " · learning " + person.track_title}
                    </small>
                  </div>
                  <time dateTime={person.at}>{relativeDate(person.at)}</time>
                </Link>
              </li>
            );
          })}
        </ul>
        {!visible.length && <p role="status">No reactions here yet.</p>}
        {!!counts.slop && (
          <footer>
            <span aria-hidden="true">🗑️</span>
            <span>
              {counts.slop} {counts.slop === 1 ? "reader" : "readers"} marked
              this as slop. Readers stay anonymous.{" "}
              <Link to="/slop-reasons">
                Read the {counts.slop === 1 ? "reason" : "reasons"}
              </Link>
            </span>
          </footer>
        )}
      </div>
    </Dialog>
  );
}

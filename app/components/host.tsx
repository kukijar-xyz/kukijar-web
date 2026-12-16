import { Check, ChevronLeft, CircleAlert, LockKeyhole } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { client } from "../api/client";
import type { Schema } from "../api/types";
import { ApiButton } from "./api-form";
import { BookCover } from "./book-cover";
import { date } from "./posts";
import { TabLink, Avatar, Button, Confirm } from "./ui";

type Read = Schema<"ReadPage">;

export function Host({ read, children }: { read: Read; children?: ReactNode }) {
  const [search] = useSearchParams();

  let tab: "chapters" | "members" | "requests";
  if (children) {
    tab = "chapters";
  } else if (search.get("host") === "members") {
    tab = "members";
  } else {
    tab = "requests";
  }

  const path = "/reads/" + read.slug;
  const count = read.requests?.length ?? 0;
  const current = read.chapter_list?.find((c) => c.n === read.current);
  const full = read.members === read.cap;

  function renderPanel() {
    if (tab === "members") {
      return <Members read={read} />;
    }

    return <Requests read={read} />;
  }

  return (
    <div className="club-page host-page grid gap-3 desktop:gap-4">
      <Link className="club-back flex desktop:hidden" to={path}>
        <ChevronLeft size={22} />
        Host tools{" "}
        <small>
          <LockKeyhole size={12} />
          Only you
        </small>
      </Link>
      <header className="club-info">
        <BookCover book={read} />
        <span>Book club · You host</span>
        <h1>{read.title}</h1>
        <div>
          <span>
            A chapter every {read.pace_days === 14 ? "2 weeks" : "week"},{" "}
            {date(read.starts_on)} to {date(read.ends_on)}.{" "}
          </span>
          {current && (
            <strong>
              Now: {current.title}
              <span>.</span>
            </strong>
          )}
        </div>
        <nav>
          {read.track?.slug && read.host && (
            <Link to={"/@" + read.host.handle + "/" + read.track.slug}>
              <Check size={14} />
              Hosting · your track
            </Link>
          )}
          <Link to={path}>See the club page</Link>
        </nav>
        <small>
          {read.members} reading · {read.cap} places{full && " · full"}
        </small>
      </header>
      <section className="host-tools">
        <h2>
          Host tools{" "}
          <small>
            <LockKeyhole size={12} />
            Only you see this
          </small>
        </h2>
        <nav>
          <TabLink
            to={path + "?host=requests"}
            aria-current={tab === "requests" ? "page" : undefined}
          >
            Requests {!!count && <b>{count}</b>}
          </TabLink>
          <TabLink
            to={path + "?host=members"}
            aria-current={tab === "members" ? "page" : undefined}
          >
            Members
          </TabLink>
          <TabLink
            to={path + "/chapters/edit"}
            aria-current={tab === "chapters" ? "page" : undefined}
          >
            Chapters
          </TabLink>
        </nav>
        {children ?? renderPanel()}
      </section>
      {!read.ended && (
        <section className="host-end">
          <div>
            <h3>End the read early</h3>Every chapter opens today and requests
            close. Tracks
            <span className="hidden desktop:inline">
              , kukis and chapter pages
            </span>
            <span className="desktop:hidden"> and kukis</span> stay. You can’t
            undo it.
          </div>
          <Confirm
            title="End the read now?"
            cancel="Keep reading"
            description={
              <>
                {`Every chapter opens today, so members can post to any chapter. Requests close${count ? ", including the " + count + " waiting now" : ""}. `}
                <span>
                  Every track, kuki and chapter page stays. Nobody can restart
                  or delete the read.
                </span>
              </>
            }
            trigger={<Button>End the read…</Button>}
          >
            <ApiButton
              variant="danger"
              action={() =>
                client.POST("/api/v1/reads/{slug}/end", {
                  params: { path: { slug: read.slug! } },
                })
              }
              pending="Ending…"
            >
              End the read
            </ApiButton>
          </Confirm>
        </section>
      )}
    </div>
  );
}

function Requests({ read }: { read: Read }) {
  const requests = read.requests ?? [];
  const full = read.members === read.cap;
  const last = read.chapter_list?.at(-1);

  function renderRequestCount() {
    if (requests.length === 0) {
      return "No pending requests.";
    }

    return (
      (requests.length === 1
        ? "1 person asked to join."
        : requests.length + " people asked to join.") +
      " Only you see their answers, and each answer is deleted when you decide."
    );
  }

  return (
    <div className="host-list">
      {full && (
        <div className="host-full" role="status">
          <CircleAlert size={16} aria-hidden />
          <span>
            <strong>All {read.cap} places are taken.</strong> You can approve
            again when{" "}
            <span className="hidden desktop:inline">
              a member leaves or you remove someone.
            </span>
            <span className="desktop:hidden">someone leaves.</span> You can
            still decline.
          </span>
        </div>
      )}
      <p>{renderRequestCount()}</p>
      {requests.map((q) => {
        const params = { path: { slug: read.slug!, user: q.user_id! } };

        return (
          <article key={q.user_id}>
            <header>
              <Avatar person={q} initialsColor="var(--color-white)" />
              <Link to={"/@" + q.handle}>
                {q.name}
                <small>
                  @{q.handle} · asked {date(q.at)}
                </small>
              </Link>
              {q.again && <b>Asked again</b>}
            </header>
            <h4>
              <span>{read.question}</span>
              <span>Their answer</span>
            </h4>
            <p>{q.answer}</p>
            <small>Track name: {q.track_name}</small>
            {q.again && (
              <small>
                You declined {q.name} once. Declining again means they can’t ask
                to join this read any more.
              </small>
            )}
            <footer>
              <ApiButton
                variant="primary"
                disabled={full}
                className="host-approve"
                action={() =>
                  client.POST("/api/v1/reads/{slug}/requests/{user}/approve", {
                    params,
                  })
                }
                pending="Approving…"
              >
                Approve
              </ApiButton>
              <ApiButton
                action={() =>
                  client.POST("/api/v1/reads/{slug}/requests/{user}/decline", {
                    params,
                  })
                }
                pending="Declining…"
              >
                Decline
              </ApiButton>
            </footer>
          </article>
        );
      })}
      {last && !last.open && (
        <small>
          <span>
            People can ask{" "}
            <span className="hidden desktop:inline">to join </span>until chapter{" "}
            {last.n} opens on {date(last.opens_on)}.{" "}
            <span className="hidden desktop:inline">
              Someone you approve late gets every chapter that is already open.
            </span>
            <span className="desktop:hidden">
              Late members get every open chapter.
            </span>
          </span>
        </small>
      )}
    </div>
  );
}

function Members({ read }: { read: Read }) {
  const [showAll, setShowAll] = useState(false);
  const people = read.people ?? [];
  let visible = people;

  if (!showAll) {
    visible = people.slice(0, 6);
  }

  const left = (read.cap ?? 0) - (read.members ?? 0);

  return (
    <div className="host-list">
      <p>
        {read.members} {read.members === 1 ? "member" : "members"}, you included
        · {left} {left === 1 ? "place" : "places"} left
      </p>
      <section>
        {visible.map((p) => (
          <header key={p.user_id}>
            <Avatar person={p} />
            <div className="member-info">
              <Link to={"/@" + p.handle}>{p.name}</Link>
              {p.host && (
                <>
                  {" "}
                  (you) <b>Host</b>
                </>
              )}
              <small>
                {p.track?.slug && p.handle && (
                  <Link to={"/@" + p.handle + "/" + p.track.slug}>
                    {p.track.title}
                  </Link>
                )}
                {(!p.track?.slug || !p.handle) && p.track?.title}
                {p.track?.title && " · "}
                {p.host ? "Started the read" : "Joined " + date(p.joined_at)}
              </small>
            </div>
            {!p.host && (
              <Confirm
                title={"Remove " + p.name + " from this read?"}
                description={
                  <>
                    Their track “{p.track?.title}” stays theirs and becomes a
                    normal track with its own roadmap. Their kukis stay on it
                    but leave the chapter pages.{" "}
                    <small>
                      {p.name?.split(" ")[0]} gets a notification. One place
                      opens up.
                    </small>
                  </>
                }
                trigger={<Button>Remove</Button>}
              >
                <ApiButton
                  variant="danger"
                  action={() =>
                    client.DELETE("/api/v1/reads/{slug}/members/{user}", {
                      params: { path: { slug: read.slug!, user: p.user_id! } },
                    })
                  }
                  pending="Removing…"
                >
                  Remove from read
                </ApiButton>
              </Confirm>
            )}
          </header>
        ))}
        {visible.length < people.length && (
          <button type="button" onClick={() => setShowAll(true)}>
            Show all members
          </button>
        )}
      </section>
      <p className="member-note">
        Removing someone gives them back their track with its own roadmap. Their
        kukis stay on it and leave the chapter pages. They get a notification.
        <span className="hidden desktop:inline">
          {" "}
          You can't leave a read you host.
        </span>
      </p>
    </div>
  );
}

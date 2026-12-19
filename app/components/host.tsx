import { capture } from "../analytics";
import {
  Check,
  ChevronLeft,
  CircleAlert,
  LockKeyhole,
  UserPlus,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { client } from "../api/client";
import type { Schema } from "../api/types";
import { ApiButton } from "./api-form";
import { BookCover } from "./book-cover";
import { date } from "./posts";
import { TabLink, Avatar, Button, Confirm, EmptyState } from "./ui";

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
  const current = read.chapter_list?.find(
    (chapter) => chapter.n === read.current,
  );
  const full = read.members === read.cap;

  function renderPanel() {
    if (tab === "members") {
      return <Members read={read} />;
    }

    return <Requests read={read} />;
  }

  return (
    <div className="club-page host-page grid gap-3 text-sm leading-normal text-body desktop:gap-4">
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
        <span className="max-desktop:hidden">Book club · You host</span>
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
        <nav
          aria-label="Book club"
          className="mt-2.5 mb-3 hidden items-center gap-3.5 font-semibold text-ink desktop:flex"
        >
          {read.track?.slug && read.host && (
            <Link
              className="flex items-center gap-1.5 rounded-input border px-3.5 py-1.75"
              to={"/@" + read.host.handle + "/" + read.track.slug}
            >
              <Check size={14} />
              Hosting · your track
            </Link>
          )}
          <Link className="text-content underline" to={path}>
            See the club page
          </Link>
        </nav>
        <small>
          {read.members} reading · {read.cap} places{full && " · full"}
        </small>
      </header>
      <section className="host-tools min-w-0 desktop:rounded-card desktop:border desktop:border-line desktop:bg-card">
        <h2 className="max-desktop:sr-only items-center justify-between gap-2.5 px-6 pt-4 text-lg leading-normal font-bold text-content desktop:flex">
          Host tools{" "}
          <small>
            <LockKeyhole size={12} />
            Only you see this
          </small>
        </h2>
        <nav
          aria-label="Host tools"
          className="flex items-center rounded-xl bg-soft p-1 desktop:gap-6.5 desktop:rounded-none desktop:border-b desktop:border-line desktop:bg-transparent desktop:px-6 desktop:py-0"
        >
          <TabLink
            to={path + "?host=requests"}
            aria-current={tab === "requests" ? "page" : undefined}
          >
            Requests{" "}
            {!!count && (
              <b className="grid size-5 place-items-center rounded-full bg-ink text-xs leading-normal text-on-ink">
                {count}
              </b>
            )}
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
        <section className="host-end flex flex-col items-start justify-between gap-3 rounded-tile border border-line bg-card p-3.5 desktop:flex-row desktop:items-center desktop:gap-5 desktop:rounded-card desktop:px-6 desktop:py-4">
          <div>
            <h2 className="text-base leading-normal font-bold text-content max-desktop:mb-2 max-desktop:leading-ui">
              End the read early
            </h2>
            Every chapter opens today and requests close. Tracks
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
              onSuccess={() =>
                capture("read_ended", {
                  club_id: read.id,
                  club_slug: read.slug,
                  early: true,
                })
              }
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
        <div
          className="host-full flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-(--warning-text) bg-(--warning-bg) inset-ring inset-ring-(--warning-border)"
          role="status"
        >
          <CircleAlert className="mt-0.5 flex-none" size={16} aria-hidden />
          <span>
            <strong className="font-semibold">
              All {read.cap} places are taken.
            </strong>{" "}
            You can approve again when{" "}
            <span className="hidden desktop:inline">
              a member leaves or you remove someone.
            </span>
            <span className="desktop:hidden">someone leaves.</span> You can
            still decline.
          </span>
        </div>
      )}
      {!requests.length && (
        <EmptyState
          icon={UserPlus}
          title="No pending requests."
          role="status"
        />
      )}
      {requests.length > 0 && <p>{renderRequestCount()}</p>}
      {requests.map((request) => {
        const params = { path: { slug: read.slug!, user: request.user_id! } };

        return (
          <article
            className="grid gap-2.5 rounded-tile border border-line bg-card p-3.5 wrap-anywhere desktop:gap-1.5 desktop:rounded-card desktop:border-line-soft desktop:p-4"
            key={request.user_id}
          >
            <header className="flex items-center gap-2.5 text-label leading-title font-semibold text-content desktop:mb-1.5 desktop:gap-4">
              <Avatar person={request} initialsColor="var(--color-white)" />
              <Link className="min-w-0 flex-1" to={"/@" + request.handle}>
                {request.name}
                <small>
                  @{request.handle} · asked {date(request.at)}
                </small>
              </Link>
              {request.again && (
                <b className="rounded-panel border border-line-strong px-2 py-1 text-xs leading-ui font-semibold whitespace-nowrap text-secondary">
                  Asked again
                </b>
              )}
            </header>
            <h3 className="text-xs leading-ui font-semibold tracking-section text-muted uppercase desktop:text-secondary">
              <span className="max-desktop:hidden">{read.question}</span>
              <span className="desktop:hidden">Their answer</span>
            </h3>
            <p className="rounded-input border border-line-soft bg-subtle px-3 py-2.5 whitespace-pre-wrap">
              {request.answer}
            </p>
            <small className="desktop:mt-0.5">
              Track name: {request.track_name}
            </small>
            {request.again && (
              <small>
                You declined {request.name} once. Declining again means they
                can’t ask to join this read any more.
              </small>
            )}
            <footer className="grid grid-cols-2 items-center gap-2 desktop:flex desktop:flex-wrap desktop:gap-2.5">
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
                onSuccess={() =>
                  capture("read_joined", {
                    distinct_id: request.user_id,
                    club_id: read.id,
                    club_slug: read.slug,
                  })
                }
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
      {!people.length && (
        <EmptyState icon={Users} title="No members to show." />
      )}
      <section className="min-w-0 rounded-card bg-card empty:hidden max-desktop:border max-desktop:border-line max-desktop:px-3.5">
        {visible.map((person) => (
          <header
            className="flex min-h-20 items-center gap-2.5 py-4.5 text-label font-semibold text-content not-first:border-t not-first:border-line-soft desktop:gap-3"
            key={person.user_id}
          >
            <Avatar person={person} />
            <div className="member-info min-w-0 flex-1">
              <Link to={"/@" + person.handle}>{person.name}</Link>
              {person.host && (
                <>
                  {" "}
                  (you){" "}
                  <b className="rounded-panel bg-soft px-2 py-1 text-xs leading-ui font-semibold whitespace-nowrap text-body">
                    Host
                  </b>
                </>
              )}
              <small>
                {person.track?.slug && person.handle && (
                  <Link
                    className="desktop:text-secondary desktop:underline"
                    to={"/@" + person.handle + "/" + person.track.slug}
                  >
                    {person.track.title}
                  </Link>
                )}
                {(!person.track?.slug || !person.handle) && person.track?.title}
                {person.track?.title && " · "}
                {person.host
                  ? "Started the read"
                  : "Joined " + date(person.joined_at)}
              </small>
            </div>
            {!person.host && (
              <Confirm
                title={"Remove " + person.name + " from this read?"}
                description={
                  <>
                    Their track “{person.track?.title}” stays theirs and becomes
                    a normal track with its own roadmap. Their kukis stay on it
                    but leave the chapter pages.{" "}
                    <small>
                      {person.name?.split(" ")[0]} gets a notification. One
                      place opens up.
                    </small>
                  </>
                }
                trigger={<Button>Remove</Button>}
              >
                <ApiButton
                  variant="danger"
                  action={() =>
                    client.DELETE("/api/v1/reads/{slug}/members/{user}", {
                      params: {
                        path: { slug: read.slug!, user: person.user_id! },
                      },
                    })
                  }
                  pending="Removing…"
                  onSuccess={() =>
                    capture("read_left", {
                      distinct_id: person.user_id,
                      club_id: read.id,
                      club_slug: read.slug,
                      removed: true,
                    })
                  }
                >
                  Remove from read
                </ApiButton>
              </Confirm>
            )}
          </header>
        ))}
        {visible.length < people.length && (
          <button
            className="w-full border-t border-line-soft py-3.75 text-left font-semibold text-content"
            type="button"
            onClick={() => setShowAll(true)}
          >
            Show all members
          </button>
        )}
      </section>
      <p className="member-note text-caption text-secondary">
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

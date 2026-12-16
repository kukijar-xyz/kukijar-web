import { ErrorToast } from "./ui/error-toast";
import { Navigation } from "./shell";
import { BookCover } from "./book-cover";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  LockKeyhole,
  Pencil,
  SquarePen,
  Rss,
  Search,
  Users,
  X,
} from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { Link, useRevalidator } from "react-router";
import { client } from "../api/client";
import type { Schema, TrackInfo } from "../api/types";
import { FollowButton } from "./follow-button";
import { TabLink, Avatar, Status } from "./ui";

export function TrackHeader({
  detail,
  roadmap = false,
}: {
  detail: TrackInfo;
  roadmap?: boolean;
}) {
  const { track, owner, is_owner: own, club } = detail;
  if (!track || !owner) {
    return null;
  }

  const profile = "/@" + owner.handle;
  const base = profile + "/" + track.slug;
  const rss = (
    <a className="track-rss" aria-label="RSS feed" href={base + "/rss.xml"}>
      <Rss size={16} />
    </a>
  );
  const follow = <FollowButton id={track.id!} following={detail.following} />;

  const renderTrackControls = () => {
    if (club) {
      return (
        <span className="club-managed">
          <LockKeyhole size={13} />
          <span>Set by the club</span>
        </span>
      );
    }

    return (
      <Link to={"/tracks/" + track.id + "/edit"}>
        <SquarePen size={15} />
        Edit<span> track</span>
      </Link>
    );
  };

  return (
    <>
      <div className="track-mobile-head -mx-3 flex min-h-16.25 items-center gap-1 border-b border-line bg-subtle px-2 py-2.5 desktop:hidden">
        <Link prefetch="intent" to={profile} aria-label="Back to profile">
          <ChevronLeft />
        </Link>
        <strong className="flex-1 truncate text-label">{track.title}</strong>
        {!own ? follow : !roadmap && rss}
      </div>
      <header className="track-header">
        <div className="track-byline flex min-h-5.5 items-center gap-5.5 text-caption text-body desktop:min-h-7 desktop:text-sm desktop:leading-ui">
          <Link
            className="flex items-center gap-2"
            prefetch="intent"
            to={profile}
          >
            <Avatar person={owner} tint />
            {owner.name}
          </Link>
          <TrackStatus track={track} editable={!!own && !club && !roadmap} />
          {rss}
        </div>
        <div className="track-name mt-2 flex items-end justify-between gap-2.5 desktop:mt-3">
          <div>
            <h1 className="text-2xl leading-[1.15] font-bold tracking-[-0.03em] desktop:text-3xl desktop:leading-[1.15]">
              {track.title}
            </h1>
            {track.description && (
              <p className="mt-1.5 text-label leading-normal text-secondary desktop:mt-2">
                {track.description}
              </p>
            )}
          </div>
          {!own && follow}
        </div>
        {club && (
          <Link
            className="track-club mt-3 flex w-full max-w-full items-center gap-2.5 rounded-input border border-line bg-subtle p-2 text-sm leading-title font-semibold desktop:w-fit desktop:py-1.5 desktop:pr-2.5"
            prefetch="intent"
            to={"/reads/" + club.slug}
          >
            <BookCover book={club} />
            <span>
              <small className="text-xs leading-title tracking-section text-muted uppercase">
                <BookOpen size={12} />
                From a book club
              </small>
              {club.title}
            </span>
            <ChevronRight className="ml-auto flex-none" size={16} />
          </Link>
        )}
        {!!track.topics?.length && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {track.topics.map((topic) => (
              <span
                className="rounded-md bg-soft px-2.5 py-1.75 text-caption font-medium desktop:py-1.5"
                key={topic}
              >
                {topic}
              </span>
            ))}
          </div>
        )}
        {own && (
          <div className="track-tools mt-2.5 mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm leading-ui font-medium max-desktop:text-body desktop:my-3 desktop:gap-x-5 desktop:gap-y-2">
            <Link to={"/write?track=" + track.id}>
              <Pencil size={14} />
              Post a kuki
            </Link>
            {renderTrackControls()}
            {detail.followers != null && (
              <Followers
                id={track.id!}
                title={track.title}
                count={detail.followers}
              />
            )}
          </div>
        )}
        <nav
          className="mt-2.5 flex items-center border-t border-line-soft desktop:-mx-1 desktop:mt-4 desktop:gap-5.5"
          aria-label="Track sections"
        >
          <TabLink to={base} aria-current={!roadmap ? "page" : undefined}>
            Kukis
          </TabLink>
          <TabLink
            to={base + "/roadmap"}
            aria-current={roadmap ? "page" : undefined}
          >
            Roadmap
          </TabLink>
        </nav>
      </header>
    </>
  );
}

function TrackStatus({
  track,
  editable,
}: {
  track: Schema<"TrackDetail">;
  editable: boolean;
}) {
  const revalidator = useRevalidator();
  const save = useMutation({
    mutationFn: (status: NonNullable<typeof track.status>) =>
      client.PUT("/api/v1/tracks/{id}/status", {
        params: { path: { id: track.id! } },
        body: { status },
      }),
    onSuccess: () => revalidator.revalidate(),
  });
  const status = save.isPending ? save.variables : track.status;

  function renderStatus() {
    if (editable) {
      return (
        <>
          <select
            aria-label="Track status"
            value={status}
            disabled={save.isPending}
            onChange={(e) =>
              save.mutate(e.target.value as NonNullable<typeof track.status>)
            }
          >
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
          </select>
          <ChevronDown size={13} />
        </>
      );
    }

    return status;
  }

  return (
    <div className="track-status" data-status={status}>
      {renderStatus()}
      <Status error={save.isError}>
        {save.error?.message || (save.isPending ? "Updating…" : null)}
      </Status>
    </div>
  );
}

function Followers({
  id,
  title,
  count,
}: {
  id: string;
  title?: string;
  count: number;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [limit, setLimit] = useState(10);
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["followers", id],
    enabled: open,
    queryFn: async () =>
      (
        await client.GET("/api/v1/tracks/{id}/followers", {
          params: { path: { id } },
        })
      ).data,
  });
  const total = data?.total ?? count;
  const all = data?.all_tracks ?? 0;
  const heading = total + " " + (total === 1 ? "follower" : "followers");
  const people =
    data?.people?.filter(
      (person) =>
        (filter === "All" ||
          !!person.all_tracks === (filter === "All your tracks")) &&
        (person.name + " @" + person.handle)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    ) ?? [];

  function renderFollowers() {
    if (isPending) {
      return <Status>Loading followers…</Status>;
    }

    if (error) {
      return (
        <>
          <ErrorToast title="Couldn’t load followers">
            {error.message}
          </ErrorToast>
          <button onClick={() => void refetch()}>Retry</button>
        </>
      );
    }

    return (
      <>
        <div className="follower-filters">
          {Object.entries({
            All: total,
            "All your tracks": all,
            "Only this track": total - all,
          }).map(([name, n]) => (
            <button
              key={name}
              aria-pressed={name === filter}
              onClick={() => setFilter(name)}
            >
              {name} <span>{n}</span>
            </button>
          ))}
        </div>
        <div className="follower-list">
          {people.slice(0, limit).map((p) => (
            <Link
              key={p.handle}
              to={"/@" + p.handle}
              onClick={() => setOpen(false)}
            >
              <Avatar person={p} tint />
              <div>
                <strong>{p.name}</strong> <span>@{p.handle}</span>
                <small>
                  <span>Follows </span>
                  {p.all_tracks ? "All your tracks" : "Only this track"}
                  {p.followed_at && (
                    <>
                      {" "}
                      · <span>since </span>
                      {new Date(p.followed_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </>
                  )}
                </small>
              </div>
            </Link>
          ))}
          {!people.length && <p role="status">No followers found.</p>}
        </div>
        <footer>
          <span>
            Newest first. “All your tracks” means they follow everything you
            post. Tap a name to see their profile.
          </span>
          {people.length > limit && (
            <button onClick={() => setLimit(limit + 10)}>Show more</button>
          )}
        </footer>
      </>
    );
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="track-followers">
        <Users size={16} />
        {heading}
        <LockKeyhole size={11} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="followers-overlay" />
        <Dialog.Content className="followers-panel">
          <header>
            <div>
              <Dialog.Title>{heading}</Dialog.Title>
              <p>of {title}</p>
            </div>
            <Dialog.Close aria-label="Close followers">
              <X size={18} />
              <ChevronLeft />
            </Dialog.Close>
          </header>
          <Dialog.Description>
            <LockKeyhole size={13} />
            Only you see this list and the number.
            <span> Readers never see follower counts.</span>
          </Dialog.Description>
          <label>
            <Search size={17} />
            <input
              type="search"
              aria-label="Search followers"
              placeholder="Search followers"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {renderFollowers()}
          <Navigation mobile />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

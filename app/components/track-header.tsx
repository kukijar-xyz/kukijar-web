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
import type { Schema } from "../api/types";
import { FollowButton } from "./follow-button";
import { Avatar, Status } from "./ui";

type TrackInfo = {
  track?: Schema<"TrackDetail">;
  owner?: Schema<"Person">;
  following?: boolean;
  followers?: number | null;
  is_owner?: boolean;
  club?: { title: string; slug: string; cover_url?: string | null };
};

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
  return (
    <>
      <div className="track-mobile-head">
        <Link to={profile} aria-label="Back to profile">
          <ChevronLeft />
        </Link>
        <strong>{track.title}</strong>
        {!own ? follow : !roadmap && rss}
      </div>
      <header className="track-header">
        <div className="track-byline">
          <Link to={profile}>
            <Avatar person={owner} tint />
            {owner.name}
          </Link>
          <TrackStatus track={track} editable={!!own && !club && !roadmap} />
          {rss}
        </div>
        <div className="track-name">
          <div>
            <h1>{track.title}</h1>
            {track.description && <p>{track.description}</p>}
          </div>
          {!own && follow}
        </div>
        {club && (
          <Link className="track-club" to={"/reads/" + club.slug}>
            <BookCover book={club} />
            <span>
              <small>
                <BookOpen size={12} />
                From a book club
              </small>
              {club.title}
            </span>
            <ChevronRight size={16} />
          </Link>
        )}
        {!!track.topics?.length && (
          <div className="track-topics">
            {track.topics.map((topic) => (
              <span key={topic}>{topic}</span>
            ))}
          </div>
        )}
        {own && (
          <div className="track-tools">
            <Link to={"/write?track=" + track.id}>
              <Pencil size={14} />
              Post a kuki
            </Link>
            {club ? (
              <span className="club-managed">
                <LockKeyhole size={13} />
                <span>Name, description and roadmap set by the book club</span>
                <span>Set by the club</span>
              </span>
            ) : (
              <Link to={"/tracks/" + track.id + "/edit"}>
                <SquarePen size={15} />
                Edit<span> track</span>
              </Link>
            )}
            {!roadmap && detail.followers != null && (
              <Followers
                id={track.id!}
                title={track.title}
                count={detail.followers}
              />
            )}
          </div>
        )}
        <nav aria-label="Track sections">
          <Link to={base} aria-current={!roadmap ? "page" : undefined}>
            Kukis
          </Link>
          <Link
            to={base + "/roadmap"}
            aria-current={roadmap ? "page" : undefined}
          >
            Roadmap
          </Link>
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
  return (
    <div className="track-status" data-status={status}>
      {editable ? (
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
      ) : (
        status
      )}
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
          {isPending ? (
            <Status>Loading followers…</Status>
          ) : error ? (
            <div role="alert">
              {error.message}{" "}
              <button onClick={() => void refetch()}>Retry</button>
            </div>
          ) : (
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
                            {new Date(p.followed_at).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric" },
                            )}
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
                  Newest first. “All your tracks” means they follow everything
                  you post. Tap a name to see their profile.
                </span>
                {people.length > limit && (
                  <button onClick={() => setLimit(limit + 10)}>
                    Show more
                  </button>
                )}
              </footer>
            </>
          )}
          <Navigation mobile />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

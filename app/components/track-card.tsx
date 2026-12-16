import { Link } from "react-router";
import { Activity } from "./posts";
import { FollowButton } from "./follow-button";
import type { Schema } from "../api/types";
import { Avatar } from "./ui";

export function TrackCard({
  track,
  showStatus = false,
}: {
  showStatus?: boolean;
  track: Schema<"ExploreTrack"> & { network_name?: string };
}) {
  const count = track.network ?? 0;
  const others = count - 1;

  return (
    <article className="explore-track">
      <Avatar person={track.owner} />
      <div className="explore-title">
        <h2>
          <Link prefetch="intent" to={`/@${track.owner?.handle}/${track.slug}`}>
            {track.title}
          </Link>
        </h2>
        <p>
          <Link prefetch="intent" to={"/@" + track.owner?.handle}>
            by {track.owner?.name}
          </Link>
          {showStatus && track.status && ` · ${track.status}`}
        </p>
      </div>
      <div className="discovery-follow">
        <FollowButton id={track.id!} following={track.following} />
      </div>
      {count > 0 && (
        <p className="explore-network">
          Followed by{" "}
          {track.network_name ||
            `${count} ${count === 1 ? "person" : "people"} you follow`}
          {track.network_name && others > 0 && (
            <>
              {" "}
              and {others} {others === 1 ? "other" : "others"}
              <span className="desktop-only"> you follow</span>
            </>
          )}
        </p>
      )}
      {(track.activity?.weeks?.length ||
        track.posts != null ||
        track.saves_total != null) && (
        <div className="discovery-activity">
          {track.activity?.weeks && <Activity weeks={track.activity.weeks} />}
          {track.posts != null && (
            <span>
              {track.posts} {track.posts === 1 ? "kuki" : "kukis"}
              <span className="desktop-only"> on this track</span>
            </span>
          )}
          {track.saves_total != null && (
            <span className="desktop-only">
              {" "}
              · saved {track.saves_total}{" "}
              {track.saves_total === 1 ? "time" : "times"}
            </span>
          )}
        </div>
      )}
    </article>
  );
}

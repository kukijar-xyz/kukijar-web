import type { LoaderFunctionArgs } from "react-router";
import { Link, useLoaderData, useSearchParams } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { Activity } from "../components/posts";
import { FollowButton } from "../components/follow-button";
import { RailSearch } from "../components/shell";
import { PostContent } from "../components/post-content";
import type { Schema } from "../api/types";
import { Avatar, Heading, Text } from "../components/ui";
import { metadata } from "../meta";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    const u = new URL(request.url);
    const topic = params.topic || u.searchParams.get("topic") || undefined;
    const sort = (u.searchParams.get("sort") || "consistent") as
      "consistent" | "saved" | "network" | "new";
    return {
      explore: await result(
        api(request).GET("/api/v1/explore", {
          params: { query: { sort, topic } },
        }),
      ),
      url: appOrigin(request) + u.pathname,
      topic,
      sort,
    };
  });
export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    (data?.explore.topic?.name || "Explore") + " · kukijar",
    "Find tracks to follow.",
    data?.url,
  );
const sorts = [
  ["consistent", "Most consistent"],
  ["saved", "Most saved"],
  ["network", "Your network"],
  ["new", "Newest"],
];

export default function Explore() {
  const { explore, sort, topic } = useLoaderData<typeof loader>();
  const tracks = explore.tracks ?? [];
  const [params] = useSearchParams();
  const preview = tracks.length > 4 && !params.has("all");
  const all = new URLSearchParams(params);
  all.set("all", "1");
  return (
    <section className="explore-page">
      <div className="discovery-search">
        <RailSearch />
      </div>
      {explore.topic ? (
        <Heading>{explore.topic.name}</Heading>
      ) : (
        <h1 className="sr-only">Explore</h1>
      )}
      <nav aria-label="Sort tracks" className="explore-sort">
        {sorts.map(([value, label]) => (
          <Link
            key={value}
            aria-current={sort === value ? "page" : undefined}
            to={
              "?" +
              new URLSearchParams(
                topic ? { sort: value, topic } : { sort: value },
              )
            }
          >
            {label}
          </Link>
        ))}
      </nav>
      <p className="explore-hint">Ranked by effort, not popularity</p>
      <div className="explore-list" data-preview={preview || undefined}>
        {tracks.map((track) => (
          <ExploreTrack key={track.id} track={track} />
        ))}
        {!tracks.length && <Text>No tracks here yet.</Text>}
      </div>
      {preview && (
        <Link className="explore-more" to={"?" + all} preventScrollReset>
          Show all {tracks.length} tracks
        </Link>
      )}
    </section>
  );
}

function ExploreTrack({
  track,
}: {
  track: Schema<"ExploreTrack"> & { network_name?: string };
}) {
  const count = track.network ?? 0;
  const others = count - 1;
  return (
    <article className="explore-track">
      <Avatar person={track.owner} />
      <div className="explore-title">
        <h2>
          <Link to={`/@${track.owner?.handle}/${track.slug}`}>
            {track.title}
          </Link>
        </h2>
        <Link to={"/@" + track.owner?.handle}>by {track.owner?.name}</Link>
      </div>
      <div className="discovery-follow">
        <FollowButton id={track.id!} following={track.following} />
      </div>
      {track.latest_html && (
        <div className="explore-latest">
          Latest: <PostContent html={track.latest_html} />
        </div>
      )}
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
      <div className="discovery-activity">
        <Activity weeks={track.activity?.weeks} />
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
    </article>
  );
}

import type { LoaderFunctionArgs } from "react-router";
import { Link, useLoaderData, useSearchParams } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { RailSearch } from "../components/shell";
import { TrackCard } from "../components/track-card";
import { Heading, Text } from "../components/ui";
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
          <TrackCard key={track.id} track={track} />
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

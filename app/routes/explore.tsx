import { Compass } from "lucide-react";
import type { LoaderFunctionArgs } from "react-router";
import { Link, useLoaderData, useSearchParams } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { RailSearch } from "../components/shell";
import { TrackCard } from "../components/track-card";
import { EmptyState, Heading } from "../components/ui";
import { metadata } from "../meta";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    const u = new URL(request.url);
    const topic = params.topic || u.searchParams.get("topic") || undefined;

    return {
      explore: await result(
        api(request).GET("/api/v1/explore", {
          params: { query: { sort: "consistent", topic } },
        }),
      ),
      url: appOrigin(request) + u.pathname,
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

export default function Explore() {
  const { explore } = useLoaderData<typeof loader>();
  const tracks = explore.tracks ?? [];
  const [params] = useSearchParams();
  const preview = tracks.length > 4 && !params.has("all");
  const all = new URLSearchParams(params);
  all.set("all", "1");

  function renderTitle() {
    if (explore.topic) {
      return <Heading className="mb-3.5">{explore.topic.name}</Heading>;
    }

    return <h1 className="sr-only">Explore</h1>;
  }

  return (
    <section className="explore-page leading-ui">
      <div className="discovery-search max-desktop:-mx-3 max-desktop:bg-subtle max-desktop:px-4 max-desktop:pt-3.5 max-desktop:pb-2.5 desktop:mb-3.5 full:hidden">
        <RailSearch />
      </div>
      {renderTitle()}
      <div
        className="explore-list grid grid-cols-1 gap-3 desktop:gap-4"
        data-preview={preview || undefined}
      >
        {tracks.map((track) => (
          <TrackCard key={track.id} track={track} />
        ))}
        {!tracks.length && (
          <EmptyState icon={Compass} title="No tracks here yet." />
        )}
      </div>
      {preview && (
        <Link
          className="mx-auto my-6 hidden text-center text-sm leading-ui font-semibold desktop:block"
          to={"?" + all}
          preventScrollReset
        >
          Show all {tracks.length} tracks
        </Link>
      )}
    </section>
  );
}

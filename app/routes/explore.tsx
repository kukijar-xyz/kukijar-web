import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { TrackCard } from "../components/posts";
import { Heading, Stack, Tabs, Text } from "../components/ui";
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
export default function Explore() {
  const { explore, sort, topic } = useLoaderData<typeof loader>();
  return (
    <Stack>
      <Heading>{explore.topic?.name || "Explore"}</Heading>
      <Tabs
        value={sort}
        items={[
          ["consistent", "Consistent"],
          ["saved", "Most saved"],
          ["network", "Your network"],
          ["new", "New"],
        ].map(([value, label]) => ({
          value,
          label,
          to:
            "?sort=" +
            value +
            (topic ? "&topic=" + encodeURIComponent(topic) : ""),
        }))}
      />
      {explore.tracks?.map((track) => (
        <TrackCard key={track.id} track={track} />
      ))}
      {!explore.tracks?.length && <Text>No tracks here yet.</Text>}
    </Stack>
  );
}

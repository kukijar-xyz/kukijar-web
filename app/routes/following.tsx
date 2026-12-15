import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { TrackCard } from "../components/track-card";
import { Heading, Stack, Text, TextLink } from "../components/ui";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    return result(api(request).GET("/api/v1/me/following"));
  });
export default function Following() {
  const { tracks } = useLoaderData<typeof loader>();
  return (
    <Stack>
      <Heading>Tracks you follow</Heading>
      {tracks?.length ? (
        <div className="explore-list">
          {tracks.map((track) => (
            <TrackCard
              key={track.id}
              track={{ ...track, following: true }}
              showStatus
            />
          ))}
        </div>
      ) : (
        <Text>
          You aren’t following any tracks yet.{" "}
          <TextLink to="/explore">Explore</TextLink>
        </Text>
      )}
    </Stack>
  );
}

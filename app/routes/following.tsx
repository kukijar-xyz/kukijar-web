import { metadata } from "../meta";
import { Layers } from "lucide-react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { TrackCard } from "../components/track-card";
import { EmptyState, Heading, Stack, TextLink } from "../components/ui";

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);

    return result(api(request).GET("/api/v1/me/following"));
  });

export const meta = () => metadata("Tracks you follow · kukijar");

export default function Following() {
  const { tracks } = useLoaderData<typeof loader>();

  function renderTracks() {
    if (tracks?.length) {
      return (
        <div className="explore-list grid grid-cols-1 gap-3 desktop:gap-4">
          {tracks.map((track) => (
            <TrackCard
              key={track.id}
              track={{ ...track, following: true }}
              showStatus
            />
          ))}
        </div>
      );
    }

    return (
      <EmptyState icon={Layers} title="You aren’t following any tracks yet.">
        <TextLink to="/explore">Explore</TextLink>
      </EmptyState>
    );
  }

  return (
    <Stack>
      <Heading>Tracks you follow</Heading>
      {renderTracks()}
    </Stack>
  );
}

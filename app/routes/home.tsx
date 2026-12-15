import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result, viewer } from "../api/http.server";
import type { Schema } from "../api/types";
import { Pagination, PostCard } from "../components/posts";
import {
  Card,
  Heading,
  LinkButton,
  Row,
  Stack,
  Tabs,
  Text,
  TextLink,
} from "../components/ui";
import { metadata } from "../meta";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    const me = await viewer(request);
    const q = new URL(request.url).searchParams;
    const feed = me
      ? await result(
          api(request).GET("/api/v1/feed", {
            params: {
              query: {
                track: q.get("track") || undefined,
                cursor: q.get("cursor") || undefined,
              },
            },
          }),
        )
      : await result(
          api(request).GET("/api/v1/feed/public", {
            params: {
              query: {
                topic: q.get("topic") || undefined,
                cursor: q.get("cursor") || undefined,
              },
            },
          }),
        );
    return {
      feed,
      me,
      track: q.get("track") || "",
      url: appOrigin(request) + "/",
    };
  });
export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    "kukijar · Learn and build in public.",
    "Short notes from people doing the work. Follow the tracks you care about, not everything they post.",
    data?.url,
  );
export default function Home() {
  const { feed, me, track } = useLoaderData<typeof loader>();
  const following =
    (feed as { following?: Schema<"FollowedTrack">[] }).following || [];
  return (
    <Stack>
      {me ? (
        <Tabs
          value={track}
          items={[
            { value: "", label: "All followed", to: "/" },
            ...(following || []).map((t) => ({
              value: t.id || "",
              label: t.title || "",
              to: "/?track=" + t.id,
            })),
          ]}
        />
      ) : (
        <Card className="feed-welcome">
          <Stack>
            <Heading>Learn and build in public.</Heading>
            <Text>
              Short notes from people doing the work. Follow the tracks you care
              about, not everything they post.
            </Text>
            <Row>
              <LinkButton to="/login" variant="primary">
                Sign in to follow
              </LinkButton>
              <LinkButton to="/rules">How it works</LinkButton>
            </Row>
            <Text muted>
              Free to read. Anyone can post: start a track, or{" "}
              <TextLink to="/reads">join a book club</TextLink>.{" "}
              <TextLink to="/rules" className="welcome-mobile-rules">
                How it works
              </TextLink>
            </Text>
          </Stack>
        </Card>
      )}
      {(feed.items || []).map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      {!feed.items?.length && (
        <Card>
          <Text>
            {me
              ? "No kukis in your feed yet. Explore tracks to follow."
              : "No kukis here yet."}
          </Text>
          <LinkButton to="/explore">Explore</LinkButton>
        </Card>
      )}
      <Pagination next={feed.next} />
    </Stack>
  );
}

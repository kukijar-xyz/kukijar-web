import type { LoaderFunctionArgs } from "react-router";
import { SlidersHorizontal } from "lucide-react";
import { Link, useLoaderData } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result, viewer } from "../api/http.server";
import type { Schema, PostCardData } from "../api/types";
import { client } from "../api/client";
import { ApiButton } from "../components/api-form";
import { Pagination, PostCard } from "../components/posts";
import {
  TabLink,
  Card,
  Heading,
  LinkButton,
  Row,
  Stack,
  Text,
  TextLink,
} from "../components/ui";
import { metadata } from "../meta";

type Feed = {
  items?: PostCardData[];
  next?: string;
  following?: Schema<"FollowedTrack">[];
  prompts?: { track?: Schema<"TrackRef">; owner?: Schema<"Person"> }[];
};

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    const me = await viewer(request);
    const q = new URL(request.url).searchParams;

    let feed: Feed;
    if (me) {
      feed = await result(
        api(request).GET("/api/v1/feed", {
          params: {
            query: {
              track: q.get("track") || undefined,
              cursor: q.get("cursor") || undefined,
            },
          },
        }),
      );
    } else {
      feed = await result(
        api(request).GET("/api/v1/feed/public", {
          params: {
            query: {
              topic: q.get("topic") || undefined,
              cursor: q.get("cursor") || undefined,
            },
          },
        }),
      );
    }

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
  const { following, prompts } = feed;

  function renderFeedHeader() {
    if (me) {
      return (
        <>
          <div className="feed-filters">
            <nav aria-label="Tracks you follow">
              <TabLink to="/" aria-current={!track ? "page" : undefined}>
                All followed
              </TabLink>
              {following?.map((item) => (
                <TabLink
                  key={item.id}
                  className="shrink-0"
                  to={"/?track=" + item.id}
                  aria-current={item.id === track ? "page" : undefined}
                >
                  <span className="max-w-30 truncate" title={item.title}>
                    {item.title}
                  </span>
                </TabLink>
              ))}
            </nav>
            <Link to="/following" aria-label="Manage what you follow">
              <SlidersHorizontal size={22} />
            </Link>
          </div>
          {prompts?.map(({ track, owner }) => {
            if (!track?.id || !owner?.name) {
              return null;
            }

            const params = { path: { track: track.id } };

            return (
              <section className="feed-prompt" key={track.id}>
                <span>New track</span>
                <p>
                  <strong>{owner.name}</strong> started{" "}
                  <strong>{track.title}</strong>
                  <span>. Add it to your feed?</span>
                </p>
                <Row>
                  <ApiButton
                    variant="primary"
                    pending="Adding…"
                    success="Added to your feed"
                    action={() =>
                      client.POST("/api/v1/follow-prompts/{track}", {
                        params,
                        body: { add: true },
                      })
                    }
                  >
                    <span className="hidden desktop:inline">Add track</span>
                    <span className="desktop:hidden">Add</span>
                  </ApiButton>
                  <ApiButton
                    variant="ghost"
                    pending="Dismissing…"
                    success="Dismissed"
                    action={() =>
                      client.POST("/api/v1/follow-prompts/{track}", {
                        params,
                        body: { add: false },
                      })
                    }
                  >
                    Not now
                  </ApiButton>
                </Row>
              </section>
            );
          })}
        </>
      );
    }

    return (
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
    );
  }

  return (
    <Stack className={me ? "followed-feed" : "guest-feed"}>
      {renderFeedHeader()}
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
      {!!feed.items?.length && !feed.next && !track && (
        <p className="feed-note">
          {me
            ? "Newest first, only from tracks you follow. Reactions sort and fold kukis. Counts are never shown."
            : "Newest first, from every topic. Sign in to follow just the tracks you want."}
        </p>
      )}
    </Stack>
  );
}

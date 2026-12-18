import { capture } from "../analytics";
import { authorProperties } from "../api/event-context";
import type { LoaderFunctionArgs } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CircleAlert,
  LoaderCircle,
  Newspaper,
  SlidersHorizontal,
} from "lucide-react";
import { Link, useLoaderData, useLocation } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result, viewer } from "../api/http.server";
import type { Schema, PostCardData } from "../api/types";
import { client } from "../api/client";
import { ApiButton } from "../components/api-form";
import { PostCard } from "../components/posts";
import {
  Button,
  EmptyState,
  TabLink,
  Card,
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
    "kukijar · Learn and build in public",
    "Short notes from people doing the work: what they learned, built and got wrong. Follow the tracks you care about, not everything they post.",
    data?.url,
    { image: data && data.url + "static/img/og-home.png" },
  );

export default function Home() {
  const { feed, me, track } = useLoaderData<typeof loader>();
  const { search } = useLocation();
  const { following, prompts } = feed;

  let emptyTitle = "No kukis here yet.";
  if (me) {
    emptyTitle = "No kukis in your feed yet.";
  }

  function renderFeedHeader() {
    if (me) {
      return (
        <>
          <h1 className="sr-only">Feed</h1>
          <div className="feed-filters flex items-center gap-1 border-b border-line max-desktop:-mx-3 max-desktop:bg-subtle">
            <nav
              className="flex min-w-0 flex-1 items-center gap-6 overflow-x-auto px-4 desktop:gap-5.5 desktop:px-1"
              aria-label="Tracks you follow"
            >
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
            <Link
              className="hidden size-11 items-center justify-center text-body desktop:flex"
              to="/following"
              aria-label="Manage what you follow"
            >
              <SlidersHorizontal size={22} />
            </Link>
          </div>
          {prompts?.map(({ track, owner }) => {
            if (!track?.id || !owner?.name) {
              return null;
            }

            const params = { path: { track: track.id } };

            return (
              <section
                className="feed-prompt flex items-center justify-between gap-2.5 rounded-tile border border-line bg-card px-3.5 py-3 text-caption leading-help desktop:flex-col desktop:items-stretch desktop:justify-start desktop:p-4 desktop:text-sm desktop:leading-normal"
                key={track.id}
              >
                <span className="text-xs leading-ui font-semibold tracking-section text-muted uppercase max-desktop:hidden">
                  New track
                </span>
                <p>
                  <strong>{owner.name}</strong> started{" "}
                  <strong>{track.title}</strong>
                  <span className="max-desktop:hidden">
                    . Add it to your feed?
                  </span>
                </p>
                <Row className="gap-2">
                  <ApiButton
                    variant="primary"
                    pending="Adding…"
                    onSuccess={() =>
                      capture("follow_changed", {
                        ...authorProperties(owner),
                        track_id: track.id,
                        mode: "selected",
                      })
                    }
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
      <Card className="feed-welcome rounded-tile p-4 desktop:rounded-card desktop:px-6 desktop:py-5.5">
        <Stack className="gap-2.5 desktop:gap-3">
          <h1 className="text-xl leading-tight font-bold tracking-heading text-action desktop:text-display desktop:leading-welcome">
            Learn and build in public.
          </h1>
          <Text className="text-sm leading-normal desktop:text-label desktop:leading-intro">
            Short notes from people doing the work. Follow the tracks you care
            about, not everything they post.
          </Text>
          <Row className="gap-2.5 max-desktop:block">
            <LinkButton
              className="h-11 min-h-10 rounded-touch text-label leading-ui max-desktop:flex desktop:h-10 desktop:min-h-10 desktop:rounded-input desktop:text-sm desktop:leading-5"
              to="/login"
              variant="primary"
            >
              Sign in to follow
            </LinkButton>
            <LinkButton
              className="h-10 min-h-10 rounded-input border-ink text-action max-desktop:hidden desktop:min-h-10"
              to="/rules"
            >
              How it works
            </LinkButton>
          </Row>
          <Text
            muted
            className="text-xs leading-ui max-desktop:text-center desktop:text-caption desktop:leading-normal"
          >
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
        <EmptyState icon={Newspaper} title={emptyTitle}>
          {me && <p>Explore tracks to follow.</p>}
          <LinkButton to="/explore">Explore</LinkButton>
        </EmptyState>
      )}
      {/* The key starts over when the track or topic changes. */}
      <OlderPosts key={search} next={feed.next} signedIn={!!me}>
        {!!feed.items?.length && !track && (
          <p className="mx-1 my-1.5 text-caption leading-copy text-muted max-desktop:hidden">
            {me
              ? "Newest first, only from tracks you follow. Reactions sort and fold kukis. Counts are never shown."
              : "Newest first, from every topic. Sign in to follow just the tracks you want."}
          </p>
        )}
      </OlderPosts>
    </Stack>
  );
}

// Loads the next page when the end of the feed scrolls into view.
// Shows children after the last page.
function OlderPosts({
  next: first,
  signedIn,
  children,
}: {
  next?: string;
  signedIn: boolean;
  children: ReactNode;
}) {
  const { search } = useLocation();
  const [older, setOlder] = useState<{ items: PostCardData[]; next?: string }>({
    items: [],
    next: first,
  });
  const end = useRef<HTMLDivElement>(null);
  const { mutate, isPending, isError } = useMutation({
    mutationFn: async (cursor: string) => {
      const q = new URLSearchParams(search);
      let feed: Feed | undefined;
      if (signedIn) {
        ({ data: feed } = await client.GET("/api/v1/feed", {
          params: { query: { track: q.get("track") || undefined, cursor } },
        }));
      } else {
        ({ data: feed } = await client.GET("/api/v1/feed/public", {
          params: { query: { topic: q.get("topic") || undefined, cursor } },
        }));
      }

      return feed!;
    },
    onSuccess: (feed) =>
      setOlder((prev) => ({
        items: [...prev.items, ...(feed.items ?? [])],
        next: feed.next,
      })),
  });

  useEffect(() => {
    if (!older.next || isPending || isError) {
      return;
    }

    const cursor = older.next;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          mutate(cursor);
        }
      },
      { rootMargin: "600px" },
    );
    observer.observe(end.current!);

    return () => observer.disconnect();
  }, [older.next, isPending, isError, mutate]);

  let status = null;
  if (isError) {
    status = (
      <div className="flex items-center justify-center gap-2 text-sm">
        <CircleAlert className="flex-none text-danger" size={18} />
        <span role="alert">Couldn’t load older kukis</span>
        <Button
          variant="ghost"
          className="text-ink underline underline-offset-3"
          onClick={() => mutate(older.next!)}
        >
          Try again
        </Button>
      </div>
    );
  } else if (isPending) {
    status = (
      <p
        className="flex min-h-11 items-center justify-center gap-2 text-sm text-secondary"
        role="status"
      >
        <LoaderCircle className="motion-safe:animate-spin" size={16} />
        Loading older kukis…
      </p>
    );
  }

  return (
    <>
      {older.items.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      {status}
      {older.next && <div ref={end} />}
      {!older.next && children}
    </>
  );
}

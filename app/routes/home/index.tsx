import type { LoaderFunctionArgs } from "react-router";
import { Newspaper } from "lucide-react";
import { useLoaderData, useLocation } from "react-router";
import { page } from "../../api/forms.server";
import { api, appOrigin, result, viewer } from "../../api/http.server";
import { PostCard } from "../../components/post-card";
import { EmptyState, LinkButton, Stack } from "../../components/ui";
import { metadata } from "../../meta";
import type { Feed } from "./api/feed";
import { FeedTabs } from "./components/feed-tabs";
import { OlderPosts } from "./components/older-posts";
import { TrackPrompt } from "./components/track-prompt";
import { Welcome } from "./components/welcome";

export const loader = ({ request }: LoaderFunctionArgs) =>
    page(async () => {
        const me = await viewer(request);
        const query = new URL(request.url).searchParams;

        let feed: Feed;

        if (me) {
            feed = await result(
                api(request).GET("/api/v1/feed", {
                    params: {
                        query: {
                            track: query.get("track") || undefined,
                        },
                    },
                }),
            );
        } else {
            feed = await result(
                api(request).GET("/api/v1/feed/public", {
                    params: {
                        query: {
                            topic: query.get("topic") || undefined,
                        },
                    },
                }),
            );
        }

        return {
            feed,
            me,
            track: query.get("track") || "",
            url: appOrigin(request) + "/",
        };
    });

export const meta = ({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) =>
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

    return (
        <Stack className={me ? "followed-feed" : "guest-feed"}>
            {me ? (
                <>
                    <FeedTabs following={following} track={track} />
                    {prompts?.map((prompt) => (
                        <TrackPrompt key={prompt.track?.id} {...prompt} />
                    ))}
                </>
            ) : (
                <Welcome />
            )}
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

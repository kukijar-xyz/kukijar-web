import { Pencil } from "lucide-react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { TrackHeader } from "../components/track-header";
import { Pagination, PostCard } from "../components/posts";
import { metadata } from "../meta";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    if (!params.handle?.startsWith("@")) {
      throw new Response("Not found", { status: 404 });
    }

    const detail = await result(
      api(request).GET("/api/v1/users/{handle}/tracks/{slug}", {
        params: {
          path: { handle: params.handle.slice(1), slug: params.slug! },
          query: {
            cursor:
              new URL(request.url).searchParams.get("cursor") || undefined,
          },
        },
      }),
    );

    return {
      detail,
      url: appOrigin(request) + new URL(request.url).pathname,
    };
  });

export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    (data?.detail.track?.title || "Track") + " · kukijar",
    data?.detail.track?.description,
    data?.url,
    false,
    data?.url + "/rss.xml",
  );

export default function Track() {
  const { detail } = useLoaderData<typeof loader>();

  function renderEmptyTrack() {
    if (!detail.is_owner) {
      return <p>No kukis on this track yet.</p>;
    }

    return (
      <section className="track-empty">
        <Pencil size={24} strokeWidth={1.8} aria-hidden />
        <h2>No kukis on {detail.track?.title || "this track"} yet</h2>
        <p>
          Post what you learn as you go: a note, a snippet, a mistake. Each kuki
          shows here and in your followers’ feeds.
        </p>
      </section>
    );
  }

  return (
    <div className="track-page">
      <TrackHeader detail={detail} />
      {detail.items?.map((post) => (
        <PostCard key={post.id} post={post} onTrack />
      ))}
      {!detail.items?.length && !detail.next && renderEmptyTrack()}
      <Pagination next={detail.next} />
    </div>
  );
}

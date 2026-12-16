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
      <section className="track-empty flex flex-col items-center gap-2 rounded-card border border-dashed border-line-dashed bg-subtle px-4 py-7 text-center desktop:gap-2.5 desktop:px-6 desktop:py-10">
        <Pencil
          className="box-content rounded-full bg-soft p-3 text-secondary"
          size={24}
          strokeWidth={1.8}
          aria-hidden
        />
        <h2 className="mt-1 text-subtitle leading-title font-bold text-ink desktop:text-lg desktop:leading-title">
          No kukis on {detail.track?.title || "this track"} yet
        </h2>
        <p className="max-w-110 text-sm leading-normal text-body">
          Post what you learn as you go: a note, a snippet, a mistake. Each kuki
          shows here and in your followers’ feeds.
        </p>
      </section>
    );
  }

  return (
    <div className="track-page flex flex-col gap-3 leading-ui wrap-anywhere desktop:gap-4">
      <TrackHeader detail={detail} />
      {detail.items?.map((post) => (
        <PostCard key={post.id} post={post} onTrack />
      ))}
      {!detail.items?.length && !detail.next && renderEmptyTrack()}
      <Pagination next={detail.next} />
    </div>
  );
}

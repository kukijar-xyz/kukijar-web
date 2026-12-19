import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, appOrigin, result } from "../../api/http.server";
import { TrackHeader } from "../../components/track-header";
import { Pagination } from "../../components/pagination";
import { PostCard } from "../../components/post-card";
import { metadata } from "../../meta";
import { EmptyTrack } from "./components/empty-track";

export const loader = ({ request, params, url }: LoaderFunctionArgs) =>
    page(async () => {
        if (!params.handle?.startsWith("@")) {
            throw new Response("Not found", { status: 404 });
        }

        const detail = await result(
            api(request).GET("/api/v1/users/{handle}/tracks/{slug}", {
                params: {
                    path: { handle: params.handle.slice(1), slug: params.slug! },
                    query: {
                        cursor: url.searchParams.get("cursor") || undefined,
                    },
                },
            }),
        );

        return {
            detail,
            url: appOrigin(request) + url.pathname,
        };
    });

export const meta = ({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) =>
    metadata(
        [data?.detail.track?.title || "Track", data?.detail.owner?.name, "kukijar"]
            .filter(Boolean)
            .join(" · "),
        data?.detail.track?.description,
        data?.url,
        {
            noindex: data?.detail.indexable === false,
            rss: data && data.url + "/rss.xml",
        },
    );

export default function Track() {
    const { detail } = useLoaderData<typeof loader>();

    return (
        <div className="track-page flex flex-col gap-3 leading-ui wrap-anywhere desktop:gap-4">
            <TrackHeader detail={detail} />
            {detail.items?.map((post) => (
                <PostCard key={post.id} post={post} onTrack />
            ))}
            {!detail.items?.length && !detail.next && (
                <EmptyTrack title={detail.track?.title} own={detail.is_owner} />
            )}
            <Pagination next={detail.next} />
        </div>
    );
}

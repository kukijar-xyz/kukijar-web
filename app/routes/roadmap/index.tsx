import { metadata } from "../../meta";
import { TrackHeader } from "../../components/track-header";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { appOrigin, api, ApiError, result } from "../../api/http.server";
import { EmptyRoadmap } from "./components/empty-roadmap";
import { RoadmapPanel } from "./components/roadmap-panel";

export const loader = ({ request, params, url }: LoaderFunctionArgs) =>
    page(async () => {
        if (!params.handle?.startsWith("@")) {
            throw new Response("Not found", { status: 404 });
        }

        const path = { handle: params.handle.slice(1), slug: params.slug! };

        const detail = await result(
            api(request).GET("/api/v1/users/{handle}/tracks/{slug}", {
                params: { path },
            }),
        );

        let roadmap = null;

        try {
            roadmap = await result(
                api(request).GET("/api/v1/users/{handle}/tracks/{slug}/roadmap", {
                    params: { path },
                }),
            );
        } catch (error) {
            if (!(error instanceof ApiError && error.status === 404)) {
                throw error;
            }
        }

        return {
            detail,
            roadmap,
            url: appOrigin(request) + url.pathname,
        };
    });

export const meta = ({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) =>
    metadata(
        "Roadmap · " +
            [data?.detail.track?.title || "Track", data?.detail.owner?.name, "kukijar"]
                .filter(Boolean)
                .join(" · "),
        data?.detail.track?.description,
        data?.url,
        {
            noindex: data?.detail.indexable === false,
            rss: data?.url.replace(/\/roadmap$/, "/rss.xml"),
        },
    );

export default function Roadmap() {
    const { detail, roadmap } = useLoaderData<typeof loader>();
    const steps = roadmap?.steps ?? [];
    const editable = detail.is_owner && !detail.club && !roadmap?.club;
    const id = detail.track!.id!;
    const edit = "/tracks/" + id + "/roadmap/edit";

    return (
        <div className="track-page flex flex-col gap-3 leading-ui wrap-anywhere desktop:gap-4">
            <TrackHeader detail={detail} roadmap />
            {steps.length ? (
                <RoadmapPanel
                    steps={steps}
                    id={id}
                    editable={editable}
                    edit={edit}
                    own={detail.is_owner}
                />
            ) : (
                <EmptyRoadmap editable={editable} edit={edit} />
            )}
        </div>
    );
}

import type { LoaderFunctionArgs, ShouldRevalidateFunctionArgs } from "react-router";
import { Outlet, useLoaderData, useRouteLoaderData } from "react-router";
import { api, ApiError, result, viewer } from "../../api/http.server";
import { reportServerError } from "../../analytics.server";
import type { loader as postLoader } from "../post";
import { ReaderRail } from "../../components/reader-rail";

import { Shell } from "../../components/shell";

export async function loader({ request }: LoaderFunctionArgs) {
    try {
        const me = await viewer(request);

        const [followed, topics] = await Promise.all([
            me ? result(api(request).GET("/api/v1/me/following")) : null,
            !me ? result(api(request).GET("/api/v1/topics")) : null,
        ]);

        return {
            me,
            following: followed?.tracks || [],
            topics: topics?.topics || [],
        };
    } catch (error) {
        if (error instanceof ApiError) {
            if (error.status >= 500) {
                reportServerError(error, request);
            }

            throw new Response(error.message, { status: error.status });
        }

        throw error;
    }
}

// Navigation reuses the layout data. Only actions and revalidate() (same URL) load it again.
export function shouldRevalidate({
    currentUrl,
    nextUrl,
    formMethod,
    defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
    if (formMethod || currentUrl.href === nextUrl.href) {
        return defaultShouldRevalidate;
    }

    return false;
}

export default function AppLayout() {
    const data = useLoaderData<typeof loader>();
    const dataForPost = useRouteLoaderData<typeof postLoader>("routes/post/index");
    const post = dataForPost?.post;

    return (
        <Shell
            {...data}
            aside={
                post &&
                !(post.folded && post.own) && (
                    <ReaderRail post={post} excerpt={dataForPost.excerpt} />
                )
            }
        >
            <Outlet />
        </Shell>
    );
}

export const headers = () => ({ "Cache-Control": "private, no-store" });

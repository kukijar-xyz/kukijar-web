import type { LoaderFunctionArgs } from "react-router";
import { Outlet, useLoaderData, useRouteLoaderData } from "react-router";
import { api, ApiError, result, viewer } from "../api/http.server";
import type { Me } from "../api/types";
import { useAppContext } from "../context";
import type { loader as postLoader } from "./post";
import { ReaderRail } from "../components/reader-rail";

import { Shell } from "../components/shell";

export async function loader({ request }: LoaderFunctionArgs) {
  try {
    const me = (await viewer(request)) as Me | null;
    const [followed, topics] = await Promise.all([
      me ? result(api(request).GET("/api/v1/me/following")) : null,
      !me ? result(api(request).GET("/api/v1/topics")) : null,
    ]);

    return {
      me,
      following: followed?.tracks || [],
      topics: topics?.topics || [],
    };
  } catch (e) {
    if (e instanceof ApiError) {
      throw new Response(e.message, { status: e.status });
    }

    throw e;
  }
}

export function useViewer() {
  return useAppContext().viewer;
}

export default function AppLayout() {
  const data = useLoaderData<typeof loader>();
  const dataForPost = useRouteLoaderData<typeof postLoader>("routes/post");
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

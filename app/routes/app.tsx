import { Outlet, useLoaderData, useRouteLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { api, viewer, result, ApiError } from "../api/http.server";
import { Shell } from "../components/shell";
import type { Me } from "../api/types";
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
    if (e instanceof ApiError)
      throw new Response(e.message, { status: e.status });
    throw e;
  }
}
export function useViewer() {
  return useRouteLoaderData<typeof loader>("routes/app")?.me || null;
}
export default function AppLayout() {
  const data = useLoaderData<typeof loader>();
  return (
    <Shell {...data}>
      <Outlet />
    </Shell>
  );
}
export const headers = () => ({ "Cache-Control": "private, no-store" });
